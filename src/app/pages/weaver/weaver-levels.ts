import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';
import { pick, randomInt, shuffle, type Random } from '../../core/random';
import {
  BEAD_IDS,
  beadLook,
  DISC,
  ROW_BEADS,
  ROW_GAP,
  rowOf,
  TILE,
  type BeadId,
} from './weaver-beads';

// ---- Tasks -----------------------------------------------------------------------------------------

/** Go on with a ribbon: `blanks` empty pegs after the beads that show. */
export interface NextTask {
  readonly kind: 'next';
  readonly unit: readonly BeadId[];
  readonly shown: number;
  readonly blanks: number;
  readonly tray: readonly BeadId[];
}
/** One bead of the ribbon is wrong: find it, then thread the right one. */
export interface MendTask {
  readonly kind: 'mend';
  readonly unit: readonly BeadId[];
  readonly length: number;
  readonly at: number;
  readonly wrong: BeadId;
  readonly tray: readonly BeadId[];
}
/** Frame the smallest piece that repeats, then stamp it along the whole ribbon. */
export interface PieceTask {
  readonly kind: 'piece';
  readonly unit: readonly BeadId[];
  readonly shown: number;
}
/** A border whose two sides face each other. `blanks` are pegs, in the order they are threaded. */
export interface MirrorTask {
  readonly kind: 'mirror';
  readonly half: readonly BeadId[];
  readonly blanks: readonly number[];
  readonly tray: readonly BeadId[];
}
/** Build the next step of a staircase of tiles. Step n has `start + (n - 1) * step` tiles. */
export interface BuildTask {
  readonly kind: 'build';
  readonly start: number;
  readonly step: number;
  readonly shown: number;
}
/** How many tiles does a step further on have? */
export interface TallTask {
  readonly kind: 'tall';
  readonly start: number;
  readonly step: number;
  readonly shown: number;
  readonly target: number;
  readonly options: readonly number[];
}
/** A ribbon of numbers with one rule. `options[n]` is the tray for blank n. */
export interface RuleTask {
  readonly kind: 'rule';
  readonly op: 'add' | 'double' | 'halve';
  /** The jump, below 0 when the numbers get smaller; 0 for doubling and halving. */
  readonly by: number;
  readonly terms: readonly number[];
  readonly shown: number;
  readonly options: readonly (readonly number[])[];
}
/** Which bead comes at a place far along the ribbon? Places count from 1. */
export interface PlaceTask {
  readonly kind: 'place';
  readonly unit: readonly BeadId[];
  readonly shown: number;
  readonly target: number;
  readonly tray: readonly BeadId[];
}
export type Task =
  | NextTask
  | MendTask
  | PieceTask
  | MirrorTask
  | BuildTask
  | TallTask
  | RuleTask
  | PlaceTask;
export type TaskKind = Task['kind'];
export type Answer = BeadId | number;

/** Beads on a ribbon that is stamped, and the most the longest ribbon holds. */
export const RIBBON = 12;
/** The biggest piece the stamp frame can take in. */
export const MAX_PIECE = 6;

/** The bead at `index` (from 0) of a ribbon made of `unit`. */
export const beadAt = (unit: readonly BeadId[], index: number): BeadId => unit[index % unit.length];
/** How many tiles step `n` (from 1) of a staircase has. */
export const tilesAt = (task: { start: number; step: number }, n: number): number =>
  task.start + (n - 1) * task.step;
/** The bead on the other side of the mirror. */
export const mirrorBead = (half: readonly BeadId[], slot: number): BeadId =>
  slot < half.length ? half[slot] : half[2 * half.length - 1 - slot];

/** What has to be threaded, in order. Turns made with the stamp or the tile buttons have none. */
export function answersOf(task: Task): readonly Answer[] {
  switch (task.kind) {
    case 'next':
      return Array.from({ length: task.blanks }, (_, n) => beadAt(task.unit, task.shown + n));
    case 'mend':
      return [beadAt(task.unit, task.at)];
    case 'mirror':
      return task.blanks.map((slot) => mirrorBead(task.half, slot));
    case 'rule':
      return task.terms.slice(task.shown);
    case 'tall':
      return [tilesAt(task, task.target)];
    case 'place':
      return [beadAt(task.unit, task.target - 1)];
    case 'piece':
    case 'build':
      return [];
  }
}

/** What lies in the basket for answer number `index`. */
export function trayOf(task: Task, index: number): readonly Answer[] {
  switch (task.kind) {
    case 'next':
    case 'mend':
    case 'mirror':
    case 'place':
      return task.tray;
    case 'rule':
      return task.options[Math.min(index, task.options.length - 1)];
    case 'tall':
      return task.options;
    case 'piece':
    case 'build':
      return [];
  }
}

// ---- Slips -----------------------------------------------------------------------------------------

/** The slips the help knows by name; the rest get the rule of their kind of turn. */
export type Slip =
  | 'again'
  | 'restart'
  | 'copy'
  | 'fits'
  | 'neighbour'
  | 'twice'
  | 'sameStep'
  | 'proportion'
  | 'oneJump'
  | 'addAgain';

/** Which classic slip a wrong answer from the basket is, or null. */
export function slipOf(task: Task, index: number, answer: Answer): Slip | null {
  switch (task.kind) {
    case 'next': {
      const slot = task.shown + index;
      if (answer === beadAt(task.unit, slot - 1)) return 'again';
      return answer === task.unit[0] ? 'restart' : null;
    }
    case 'mirror': {
      const slot = task.blanks[index];
      const size = task.half.length;
      const copied = slot < size ? mirrorBead(task.half, slot + size) : task.half[slot - size];
      return answer === copied ? 'copy' : null;
    }
    case 'place':
      return answer === beadAt(task.unit, task.shown) ? 'neighbour' : null;
    case 'tall': {
      const right = tilesAt(task, task.target);
      if (task.target % 2 === 0 && answer === 2 * tilesAt(task, task.target / 2))
        return 'proportion';
      return answer === right + task.step || answer === right - task.step ? 'oneJump' : null;
    }
    case 'rule': {
      const [before, last] = task.terms.slice(task.shown + index - 2);
      return task.op !== 'add' && answer === last + (last - before) ? 'addAgain' : null;
    }
    default:
      return null;
  }
}

/** Whether a framed piece of `size` beads weaves the ribbon that shows. */
export function judgePiece(task: PieceTask, size: number): 'right' | 'twice' | 'wrong' {
  if (size === task.unit.length) return 'right';
  return size > 0 && size % task.unit.length === 0 ? 'twice' : 'wrong';
}
/** The beads that show and would come out different if the first `size` beads were repeated. */
export function clashes(task: PieceTask, size: number): readonly number[] {
  return Array.from({ length: task.shown }, (_, n) => n).filter(
    (n) => beadAt(task.unit, n) !== beadAt(task.unit, n % size),
  );
}

// ---- Reading a ribbon ----------------------------------------------------------------------------

/** The length of the smallest piece that makes `beads` when it is repeated (at worst its length). */
export function smallestPiece(beads: readonly unknown[]): number {
  for (let size = 1; size < beads.length; size++)
    if (beads.every((bead, n) => bead === beads[n % size])) return size;
  return beads.length;
}

/** Every single swap that turns `beads` into a ribbon whose piece shows at least twice. */
export function repairs(
  beads: readonly BeadId[],
  choices: readonly BeadId[],
): readonly { readonly at: number; readonly bead: BeadId }[] {
  return beads.flatMap((old, at) =>
    choices
      .filter((bead) => bead !== old)
      .filter((bead) => {
        const mended = beads.map((other, n) => (n === at ? bead : other));
        return smallestPiece(mended) * 2 <= mended.length;
      })
      .map((bead) => ({ at, bead })),
  );
}

// ---- Making tasks --------------------------------------------------------------------------------

/** How one turn of a level is made. Letters stand for beads: `AAB` is two of one, then another. */
export type Recipe =
  | {
      readonly kind: 'next';
      readonly shape: string;
      readonly blanks: number;
      /** Adds a bead to the basket that is not on the ribbon. */
      readonly extra?: boolean;
    }
  | {
      readonly kind: 'mend';
      readonly shape: string;
      /** The wrong bead is one the ribbon has nowhere else, so it stands out. */
      readonly stranger?: boolean;
    }
  | { readonly kind: 'piece'; readonly shape: string }
  | { readonly kind: 'mirror'; readonly half: number; readonly sides: 'right' | 'both' }
  | { readonly kind: 'build'; readonly steps: readonly number[]; readonly shown?: number }
  | { readonly kind: 'tall'; readonly steps: readonly number[]; readonly target: number }
  | { readonly kind: 'rule'; readonly op: 'add'; readonly by: readonly number[] }
  | { readonly kind: 'rule'; readonly op: 'double' | 'halve' }
  | { readonly kind: 'place'; readonly shape: string; readonly targets: readonly number[] };

/** Swaps the letters of a shape for beads: `AAB` becomes leaf, leaf, star. */
function unitOf(shape: string, beads: readonly BeadId[]): readonly BeadId[] {
  return [...shape].map((letter) => beads[letter.charCodeAt(0) - 65]);
}
const kinds = (beads: readonly BeadId[]) => [...new Set(beads)];

/** The basket: every bead of the ribbon and strangers until it holds `size`. */
function basket(random: Random, unit: readonly BeadId[], strangers: readonly BeadId[], size = 3) {
  const own = kinds(unit);
  return shuffle(random, [...own, ...strangers.slice(0, Math.max(0, size - own.length))]);
}

/** Three wrong numbers beside the right one, the likeliest slips first. */
function choices(random: Random, right: number, slips: readonly number[]): readonly number[] {
  const wrong = [...new Set([...slips, right + 1, right - 1, right + 2, right + 3])]
    .filter((n) => Number.isInteger(n) && n > 0 && n !== right)
    .slice(0, 3);
  return shuffle(random, [right, ...wrong]);
}

function makeRule(random: Random, recipe: Extract<Recipe, { kind: 'rule' }>): RuleTask {
  const shown = 4;
  let length = 6;
  let terms: number[];
  let by = 0;
  if (recipe.op === 'add') {
    by = pick(random, recipe.by);
    const reach = Math.abs(by) * (length - 1);
    // Never from 0 or from the jump itself every time: 4, 7, 10 is not a times table.
    const low = randomInt(random, 1, Math.min(12, 100 - reach));
    const start = by > 0 ? low : low + reach;
    terms = Array.from({ length }, (_, n) => start + n * by);
  } else {
    // From 4 on, a sixth number would leave the hundred.
    const start = randomInt(random, recipe.op === 'double' ? 2 : 1, 6);
    if (start > 3) length = 5;
    terms = Array.from({ length }, (_, n) => start * 2 ** n);
    if (recipe.op === 'halve') terms.reverse();
  }
  const options = terms.slice(shown).map((right, n) => {
    const last = terms[shown + n - 1];
    const before = terms[shown + n - 2];
    const slips =
      recipe.op === 'add'
        ? shuffle(random, [last + Math.sign(by), right + Math.sign(by), right - 1, right + 10])
        : [last + (last - before), ...shuffle(random, [last + 2, right + 2, last + 10, right - 2])];
    return choices(
      random,
      right,
      slips.filter((slip) => slip !== last),
    );
  });
  return { kind: 'rule', op: recipe.op, by, terms, shown, options };
}

/** Makes a task from its recipe. */
export function makeTask(recipe: Recipe, random: Random = Math.random): Task {
  const beads = shuffle(random, BEAD_IDS);
  const letters = 'shape' in recipe ? new Set(recipe.shape).size : 0;
  const strangers = beads.slice(letters);
  switch (recipe.kind) {
    case 'next': {
      const unit = unitOf(recipe.shape, beads);
      const size = unit.length;
      // Two whole pieces show, and mostly a bit of the third, so going on is not starting over.
      const most = Math.min(size - 1, RIBBON - 2 * size - recipe.blanks);
      const shown = 2 * size + randomInt(random, Math.min(1, most), most);
      const tray = basket(random, unit, strangers, recipe.extra ? letters + 1 : 3);
      return { kind: 'next', unit, shown, blanks: recipe.blanks, tray };
    }
    case 'mend': {
      const unit = unitOf(recipe.shape, beads);
      const tray = basket(random, unit, strangers);
      const own = kinds(unit);
      const found: MendTask[] = [];
      for (let length = Math.max(8, unit.length * 3); length <= RIBBON; length++)
        for (let at = unit.length; at < length; at++)
          for (const wrong of recipe.stranger ? strangers.slice(0, 1) : own) {
            const right = beadAt(unit, at);
            if (wrong === right) continue;
            const ribbon = Array.from({ length }, (_, n) => (n === at ? wrong : beadAt(unit, n)));
            // Only one bead may be to blame: no other swap may make a pattern of it.
            if (repairs(ribbon, kinds(ribbon)).length === 1)
              found.push({ kind: 'mend', unit, length, at, wrong, tray });
          }
      return pick(random, found);
    }
    case 'piece': {
      const unit = unitOf(recipe.shape, beads);
      const size = unit.length;
      // At least one bead more than the frame can take in, so no wrong piece ever fits by chance.
      const least = Math.max(MAX_PIECE + 1, 2 * size + 1);
      const shown = randomInt(random, least, Math.min(RIBBON - 2, least + 1));
      return { kind: 'piece', unit, shown };
    }
    case 'mirror': {
      const size = recipe.half;
      const right = Array.from({ length: size }, (_, n) => size + n);
      for (;;) {
        const half = Array.from({ length: size }, () => beads[randomInt(random, 0, 2)]);
        const blanks =
          recipe.sides === 'right'
            ? right
            : right
                .map((slot) => (random() < 0.5 ? slot : 2 * size - 1 - slot))
                .sort((a, b) => a - b);
        // Copying one side onto the other must go wrong on two pegs, or it would look right.
        const wrong = blanks.filter((slot) => mirrorBead(half, slot) !== half[slot % size]);
        const copied = blanks.filter(
          (slot) => mirrorBead(half, slot) !== mirrorBead(half, (slot + size) % (2 * size)),
        );
        if (Math.min(wrong.length, copied.length) < 2 && size > 1) continue;
        return { kind: 'mirror', half, blanks, tray: basket(random, half, beads.slice(3)) };
      }
    }
    case 'build': {
      const step = pick(random, recipe.steps);
      const shown = recipe.shown ?? 3;
      const start = randomInt(random, 1, Math.min(4, 11 - shown * step));
      return { kind: 'build', start, step, shown };
    }
    case 'tall': {
      const step = pick(random, recipe.steps);
      const start = randomInt(random, 1, 3);
      const { target } = recipe;
      const task = { start, step };
      const right = tilesAt(task, target);
      const options = choices(random, right, [
        2 * tilesAt(task, Math.floor(target / 2)),
        right + step,
        right - step,
      ]);
      return { kind: 'tall', start, step, shown: 3, target, options };
    }
    case 'rule':
      return makeRule(random, recipe);
    case 'place': {
      const unit = unitOf(recipe.shape, beads);
      const size = unit.length;
      const shown = 2 * size + (size < 4 ? randomInt(random, 0, 1) : 0);
      return {
        kind: 'place',
        unit,
        shown,
        target: pick(random, recipe.targets),
        tray: basket(random, unit, strangers),
      };
    }
  }
}

/** Two turns with the same key would be the same question. */
export function taskKey(task: Task): string {
  switch (task.kind) {
    case 'next':
    case 'piece':
      return `${task.kind}:${task.unit.join()}:${task.shown}`;
    case 'mend':
      return `mend:${task.unit.join()}:${task.at}`;
    case 'mirror':
      return `mirror:${task.half.join()}`;
    case 'build':
      return `stairs:${task.start}:${task.step}:${task.shown + 1}`;
    case 'tall':
      return `stairs:${task.start}:${task.step}:${task.target}`;
    case 'rule':
      return `rule:${task.terms.join()}`;
    case 'place':
      return `place:${task.unit.join()}:${task.target}`;
  }
}

/** The bead that stands for a rule's jump on the blanket. */
const jumpBead = ({ op, by }: Extract<Task, { kind: 'rule' }>) => {
  if (op === 'double') return beadLook('star');
  if (op === 'halve') return beadLook('drop');
  return beadLook(BEAD_IDS[(Math.abs(by) + (by < 0 ? 3 : 0)) % BEAD_IDS.length]);
};

/** The row a finished turn adds to the blanket: the child's own ribbon, laid along the loom. */
export function clothRow(task: Task): string {
  switch (task.kind) {
    case 'next':
    case 'mend':
    case 'piece':
    case 'place':
      return rowOf(task.unit);
    case 'mirror':
      return rowOf(
        Array.from({ length: 2 * task.half.length }, (_, n) => mirrorBead(task.half, n)),
      );
    case 'build':
    case 'tall': {
      const steps = [1, 2, 3, 4].map((n) => TILE.code.repeat(tilesAt(task, n)));
      return steps.join(ROW_GAP).slice(0, ROW_BEADS).padEnd(ROW_BEADS, ROW_GAP);
    }
    case 'rule':
      // Number beads with the jump between them: the same jump is the same bead, all along.
      return `${DISC.code}${jumpBead(task).code}`.repeat(ROW_BEADS / 2);
  }
}

// ---- Levels -----------------------------------------------------------------------------------------

export type DemoKind = 'next' | 'mend' | 'piece' | 'mirror' | 'build' | 'rule' | 'place';

export interface WeaverStage {
  readonly stage: number;
  readonly group: MessageKey;
  /** Six turns and the festival ribbon, which pays double. */
  readonly turns: readonly Recipe[];
  readonly example: string;
  readonly demo: DemoKind;
  readonly masteryStars: 2 | 3;
}

const next = (shape: string, blanks: number, extra = false): Recipe => ({
  kind: 'next',
  shape,
  blanks,
  extra,
});
const mend = (shape: string, stranger = false): Recipe => ({ kind: 'mend', shape, stranger });
const piece = (shape: string): Recipe => ({ kind: 'piece', shape });
const mirror = (half: number, sides: 'right' | 'both' = 'right'): Recipe => ({
  kind: 'mirror',
  half,
  sides,
});
const build = (...steps: number[]): Recipe => ({ kind: 'build', steps });
const tall = (target: number, ...steps: number[]): Recipe => ({ kind: 'tall', steps, target });
const add = (...by: number[]): Recipe => ({ kind: 'rule', op: 'add', by });
const double: Recipe = { kind: 'rule', op: 'double' };
const halve: Recipe = { kind: 'rule', op: 'halve' };
const place = (shape: string, ...targets: number[]): Recipe => ({ kind: 'place', shape, targets });

export const weaverStages: readonly WeaverStage[] = [
  {
    stage: 1,
    group: 'weaverRepeat',
    turns: [
      next('AB', 2),
      next('AB', 2),
      next('AAB', 2),
      next('AB', 3),
      next('ABB', 2),
      next('AAB', 3),
      next('ABB', 3),
    ],
    example: '● ▲ ● ▲ ● ?',
    demo: 'next',
    masteryStars: 2,
  },
  {
    stage: 2,
    group: 'weaverRepeat',
    turns: [
      next('ABC', 2),
      next('AAB', 3, true),
      next('ABC', 3, true),
      next('AABB', 3, true),
      next('ABBC', 3, true),
      next('AABC', 3, true),
      next('ABAC', 3, true),
    ],
    example: '● ▲ ■ ● ▲ ■ ?',
    demo: 'next',
    masteryStars: 2,
  },
  {
    stage: 3,
    group: 'weaverRepeat',
    turns: [
      mend('AB', true),
      mend('AAB', true),
      mend('AB'),
      mend('ABC'),
      mend('ABB'),
      mend('AAB'),
      mend('ABC'),
    ],
    example: '● ▲ ● ● ● ▲',
    demo: 'mend',
    masteryStars: 2,
  },
  {
    stage: 4,
    group: 'weaverPiece',
    turns: [
      piece('AB'),
      piece('AAB'),
      piece('ABC'),
      piece('ABB'),
      piece('AB'),
      piece('ABC'),
      piece('AAB'),
    ],
    example: '[● ● ▲] ● ● ▲',
    demo: 'piece',
    masteryStars: 2,
  },
  {
    stage: 5,
    group: 'weaverPiece',
    turns: [
      piece('AABB'),
      piece('ABAC'),
      mend('AABB'),
      piece('AABC'),
      piece('ABBC'),
      piece('AAB'),
      piece('ABAC'),
    ],
    example: '[● ▲ ● ■] ● ▲',
    demo: 'piece',
    masteryStars: 2,
  },
  {
    stage: 6,
    group: 'weaverMirror',
    turns: [mirror(2), mirror(3), mirror(3), mirror(3), mirror(4), mirror(3), mirror(4)],
    example: '● ▲ | ▲ ?',
    demo: 'mirror',
    masteryStars: 2,
  },
  {
    stage: 7,
    group: 'weaverMirror',
    turns: [
      mirror(3, 'both'),
      mirror(3, 'both'),
      mirror(4, 'both'),
      mirror(4),
      mirror(4, 'both'),
      mirror(4, 'both'),
      mirror(4, 'both'),
    ],
    example: '● ? ■ | ? ▲ ●',
    demo: 'mirror',
    masteryStars: 2,
  },
  {
    stage: 8,
    group: 'weaverGrow',
    turns: [build(1), build(2), build(2), build(3), tall(5, 1, 2), build(2, 3), tall(6, 2)],
    example: '1, 3, 5, ?',
    demo: 'build',
    masteryStars: 2,
  },
  {
    stage: 9,
    group: 'weaverGrow',
    turns: [add(2), add(3), add(5, 10), add(-2), add(4), add(-3), add(6, -5)],
    example: '4, 7, 10, 13, ?',
    demo: 'rule',
    masteryStars: 2,
  },
  {
    stage: 10,
    group: 'weaverGrow',
    turns: [double, add(3, 4), double, halve, add(-4, -5), halve, double],
    example: '3, 6, 12, 24, ?',
    demo: 'rule',
    masteryStars: 2,
  },
  {
    stage: 11,
    group: 'weaverFar',
    turns: [
      place('AB', 9, 10),
      place('AAB', 10),
      place('ABC', 10),
      place('AB', 11, 12),
      place('ABC', 11, 12, 13),
      place('AABB', 13, 14, 15),
      place('AAB', 20),
    ],
    example: '● ▲ ● ▲ … 10?',
    demo: 'place',
    masteryStars: 2,
  },
  {
    stage: 12,
    group: 'weaverFar',
    turns: [
      piece('ABAC'),
      add(3, 4, -3),
      mend('ABC'),
      tall(10, 1, 2),
      mirror(4, 'both'),
      place('ABC', 20),
      tall(10, 2),
    ],
    example: '3, 5, 7 … 10?',
    demo: 'place',
    masteryStars: 3,
  },
];

export const TOTAL_STAGES = weaverStages.length;
export const ROUND_LENGTH = 7;

export function weaverStage(id: string | null | undefined): WeaverStage | undefined {
  return weaverStages.find((stage) => `weaver-${stage.stage}` === id);
}
export const weaverPosition = (stage: WeaverStage): number => weaverStages.indexOf(stage) + 1;

/** The game's levels in the catalog. */
export const weaverLevels: readonly Level[] = weaverStages.map((stage) => ({
  id: `weaver-${stage.stage}`,
  title: `weaver${stage.stage}` as MessageKey,
  description: `weaver${stage.stage}Help` as MessageKey,
  skills: ['patterns'],
  format: 'pattern-weaver',
  group: stage.group,
  example: stage.example,
}));

// ---- A round ------------------------------------------------------------------------------------------

/** Makes a task whose key is not in `used`, as far as the recipe has that many. */
function fresh(recipe: Recipe, used: readonly Task[], random: Random): Task {
  const keys = new Set(used.map(taskKey));
  let task = makeTask(recipe, random);
  for (let tries = 0; tries < 60 && keys.has(taskKey(task)); tries++)
    task = makeTask(recipe, random);
  return task;
}

export function createRound(stage: WeaverStage, random: Random = Math.random): readonly Task[] {
  const tasks: Task[] = [];
  for (const recipe of stage.turns) tasks.push(fresh(recipe, tasks, random));
  return tasks;
}

/** The turns of a round, and for each: null, or the turn it is the second chance for. */
export interface RoundPlan {
  readonly tasks: readonly Task[];
  readonly comebackOf: readonly (number | null)[];
}
export const MAX_COMEBACKS = 2;

/**
 * Brings the kind of turn at `index` back once, with other beads or numbers, just before the
 * festival ribbon. A second chance does not come back again, and neither does the festival ribbon.
 */
export function withComeback(
  stage: WeaverStage,
  plan: RoundPlan,
  index: number,
  random: Random = Math.random,
): RoundPlan {
  const last = plan.tasks.length - 1;
  const comebacks = plan.comebackOf.filter((of) => of !== null).length;
  if (index >= ROUND_LENGTH - 1 || index >= last || comebacks >= MAX_COMEBACKS) return plan;
  if (plan.comebackOf.includes(index)) return plan;
  const task = fresh(stage.turns[index], plan.tasks, random);
  return {
    tasks: [...plan.tasks.slice(0, last), task, plan.tasks[last]],
    comebackOf: [...plan.comebackOf.slice(0, last), index, null],
  };
}

// ---- Wind, points and stars ------------------------------------------------------------------------

/** Seconds until the wind carries the bonus thread off, for a middling turn. */
export const WEAVER_PACES = [
  { id: 'off', label: 'paceOff', base: 0 },
  { id: 'relaxed', label: 'paceRelaxed', base: 50 },
  { id: 'normal', label: 'paceNormal', base: 30 },
  { id: 'fast', label: 'paceFast', base: 18 },
] as const;
export type WeaverPace = (typeof WEAVER_PACES)[number]['id'];

const PACE_SHARE: Readonly<Record<TaskKind, number>> = {
  next: 0.7,
  mend: 0.9,
  piece: 0.9,
  mirror: 0.9,
  build: 0.9,
  tall: 1.4,
  rule: 1.1,
  place: 1.1,
};

export function windSeconds(pace: WeaverPace, kind: TaskKind): number {
  const base = WEAVER_PACES.find((item) => item.id === pace)?.base ?? 0;
  return Math.round(base * PACE_SHARE[kind]);
}
export function parseWeaverPace(value: unknown): WeaverPace {
  return WEAVER_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

/** First tries in a row that turn Tilda's shuttle to gold. */
export const GOLDEN_STREAK = 3;
export const POINTS = { ribbon: 10, firstTry: 10, thread: 15 } as const;

export interface Woven {
  readonly firstTry: boolean;
  /** Done before the wind came, with the wind on: the bonus thread is kept. */
  readonly inTime: boolean;
  readonly golden: boolean;
  readonly finale: boolean;
}
/** The golden shuttle and the festival ribbon double the ribbon, not the bonus thread. */
export function weavePoints(woven: Woven): number {
  const ribbon =
    (POINTS.ribbon + (woven.firstTry ? POINTS.firstTry : 0)) *
    (woven.finale ? 2 : 1) *
    (woven.golden ? 2 : 1);
  return ribbon + (woven.inTime ? POINTS.thread : 0);
}

/**
 * Three stars for six of seven right first time, two for four. A second chance won counts for
 * the turn it came back for, so there are never more than seven. The wind never takes a star.
 */
export function roundStars(firstTries: number): 1 | 2 | 3 {
  return firstTries >= ROUND_LENGTH - 1 ? 3 : firstTries >= 4 ? 2 : 1;
}
export const isMastered = (stage: WeaverStage, stars: number): boolean =>
  stars >= stage.masteryStars;
