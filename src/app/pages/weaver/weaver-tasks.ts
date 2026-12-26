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
import { ROUND_LENGTH, type BunchForm, type Recipe, type WeaverStage } from './weaver-stages';

/** A staircase of tiles: step 2 has `step` tiles more than step 1, and so on. */
export interface Staircase {
  readonly start: number;
  readonly step: number;
  /** What each step gets on top is this much more than the step before it got; 0 when left out. */
  readonly grow?: number;
}

// ---- Tasks -----------------------------------------------------------------------------------------

/** Go on with a ribbon: `blanks` empty pegs after the beads that show. */
export interface NextTask {
  readonly kind: 'next';
  readonly unit: readonly BeadId[];
  readonly shown: number;
  readonly blanks: number;
  readonly tray: readonly BeadId[];
}
/** Moths have eaten `blanks` out of the ribbon, anywhere; they are filled from left to right. */
export interface HolesTask {
  readonly kind: 'holes';
  readonly unit: readonly BeadId[];
  readonly length: number;
  readonly blanks: readonly number[];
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
/** The lower ribbon follows the upper one: wherever the same bead lies above, the same lies below. */
export interface TwinTask {
  readonly kind: 'twin';
  readonly above: readonly BeadId[];
  readonly below: readonly BeadId[];
  /** Beads of the lower ribbon that show. */
  readonly shown: number;
  readonly tray: readonly BeadId[];
}
/** A border whose two sides face each other. `blanks` are pegs, in the order they are threaded. */
export interface MirrorTask {
  readonly kind: 'mirror';
  readonly half: readonly BeadId[];
  readonly blanks: readonly number[];
  readonly tray: readonly BeadId[];
  /** A magic mirror shows each of these two beads as the other one. */
  readonly swap?: readonly [BeadId, BeadId];
}
/** A ribbon that does not repeat: its bunches of beads grow or shrink. */
export interface BunchTask {
  readonly kind: 'bunch';
  readonly form: BunchForm;
  readonly beads: readonly BeadId[];
  readonly shown: number;
  readonly tray: readonly BeadId[];
}
/** Build the next step of a staircase of tiles; see `tilesAt`. */
export interface BuildTask extends Staircase {
  readonly kind: 'build';
  readonly shown: number;
}
/** How many tiles does a step further on have? */
export interface TallTask extends Staircase {
  readonly kind: 'tall';
  readonly shown: number;
  readonly target: number;
  readonly options: readonly number[];
}
/** A ribbon of numbers with one rule. `options[n]` is the tray for blank n. */
export interface RuleTask {
  readonly kind: 'rule';
  /** `turns`: two jumps take turns. `grow`: every jump is bigger than the last, by the same. */
  readonly op: 'add' | 'double' | 'halve' | 'turns' | 'grow';
  /** The first jump, below 0 when the number gets smaller; 0 for doubling and halving. */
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
/** How many beads of the kind `bead` are there up to a place? */
export interface CountTask {
  readonly kind: 'count';
  readonly unit: readonly BeadId[];
  readonly bead: BeadId;
  readonly shown: number;
  readonly target: number;
  readonly options: readonly number[];
}
/** Two ribbons with a star every `top` and every `bottom` beads: where do two stars meet first? */
export interface MeetTask {
  readonly kind: 'meet';
  readonly top: number;
  readonly bottom: number;
  /** The beads between the stars, above and below. */
  readonly fill: readonly [BeadId, BeadId];
  readonly shown: number;
  readonly options: readonly number[];
}
export type Task =
  | NextTask
  | HolesTask
  | MendTask
  | PieceTask
  | TwinTask
  | MirrorTask
  | BunchTask
  | BuildTask
  | TallTask
  | RuleTask
  | PlaceTask
  | CountTask
  | MeetTask;
export type TaskKind = Task['kind'];
export type Answer = BeadId | number;

/** Beads on a ribbon that is stamped, and the most the longest ribbon holds. */
export const RIBBON = 12;
/** The biggest piece the stamp frame can take in. */
export const MAX_PIECE = 6;

/** The bead at `index` (from 0) of a ribbon made of `unit`. */
export const beadAt = (unit: readonly BeadId[], index: number): BeadId => unit[index % unit.length];
/** How many tiles step `n` (from 1) of a staircase has. */
export const tilesAt = ({ start, step, grow = 0 }: Staircase, n: number): number =>
  start + (n - 1) * step + (grow * (n - 1) * (n - 2)) / 2;
/** The bead on the other side of a plain mirror. */
export const mirrorBead = (half: readonly BeadId[], slot: number): BeadId =>
  slot < half.length ? half[slot] : half[2 * half.length - 1 - slot];
/** What a magic mirror makes of a bead. */
const swapped = (bead: BeadId, swap?: readonly [BeadId, BeadId]): BeadId =>
  bead === swap?.[0] ? swap[1] : bead === swap?.[1] ? swap[0] : bead;
/** The bead at `slot` of a border: the far side goes through the mirror. */
export const borderBead = ({ half, swap }: Pick<MirrorTask, 'half' | 'swap'>, slot: number) =>
  slot < half.length ? half[slot] : swapped(mirrorBead(half, slot), swap);
/** The bead at `index` (from 0) of a ribbon with a star every so many beads. */
export const starRibbon = (every: number, fill: BeadId, index: number): BeadId =>
  (index + 1) % every === 0 ? 'star' : fill;
/** The first place where both ribbons have a star. */
export function meetingPlace({ top, bottom }: Pick<MeetTask, 'top' | 'bottom'>): number {
  let place = top;
  while (place % bottom) place += top;
  return place;
}
/** How many beads of a kind lie up to place `last`. */
export const countUpTo = (unit: readonly BeadId[], bead: BeadId, last: number): number =>
  Array.from({ length: last }, (_, n) => beadAt(unit, n)).filter((other) => other === bead).length;

/** What has to be threaded, in order. Turns made with the stamp or the tile buttons have none. */
export function answersOf(task: Task): readonly Answer[] {
  switch (task.kind) {
    case 'next':
      return Array.from({ length: task.blanks }, (_, n) => beadAt(task.unit, task.shown + n));
    case 'mend':
      return [beadAt(task.unit, task.at)];
    case 'holes':
      return task.blanks.map((slot) => beadAt(task.unit, slot));
    case 'twin':
      return task.below.slice(task.shown);
    case 'mirror':
      return task.blanks.map((slot) => borderBead(task, slot));
    case 'bunch':
      return task.beads.slice(task.shown);
    case 'rule':
      return task.terms.slice(task.shown);
    case 'tall':
      return [tilesAt(task, task.target)];
    case 'place':
      return [beadAt(task.unit, task.target - 1)];
    case 'count':
      return [countUpTo(task.unit, task.bead, task.target)];
    case 'meet':
      return [meetingPlace(task)];
    case 'piece':
    case 'build':
      return [];
  }
}

/** What lies in the basket for answer number `index`. */
export function trayOf(task: Task, index: number): readonly Answer[] {
  switch (task.kind) {
    case 'next':
    case 'holes':
    case 'mend':
    case 'twin':
    case 'mirror':
    case 'bunch':
    case 'place':
      return task.tray;
    case 'rule':
      return task.options[Math.min(index, task.options.length - 1)];
    case 'tall':
    case 'count':
    case 'meet':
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
  | 'addAgain'
  | 'sameJump'
  | 'echo'
  | 'plain'
  | 'seen'
  | 'oneRibbon';

/** Which classic slip a wrong answer from the basket is, or null. */
export function slipOf(task: Task, index: number, answer: Answer): Slip | null {
  switch (task.kind) {
    case 'next': {
      const slot = task.shown + index;
      if (answer === beadAt(task.unit, slot - 1)) return 'again';
      return answer === task.unit[0] ? 'restart' : null;
    }
    case 'twin':
      return answer === task.above[task.shown + index] ? 'echo' : null;
    case 'mirror': {
      const slot = task.blanks[index];
      const size = task.half.length;
      if (task.swap && swapped(answer as BeadId, task.swap) === borderBead(task, slot))
        return 'plain';
      const copied = slot < size ? borderBead(task, slot + size) : task.half[slot - size];
      return answer === copied ? 'copy' : null;
    }
    case 'place':
      return answer === beadAt(task.unit, task.shown) ? 'neighbour' : null;
    case 'count':
      return answer === countUpTo(task.unit, task.bead, task.shown) ? 'seen' : null;
    case 'meet':
      return Number(answer) % task.top === 0 || Number(answer) % task.bottom === 0
        ? 'oneRibbon'
        : null;
    case 'tall': {
      const right = tilesAt(task, task.target);
      if (task.grow) return null;
      if (task.target % 2 === 0 && answer === 2 * tilesAt(task, task.target / 2))
        return 'proportion';
      return answer === right + task.step || answer === right - task.step ? 'oneJump' : null;
    }
    case 'rule': {
      const [before, last] = task.terms.slice(task.shown + index - 2);
      if (task.op === 'add' || answer !== last + (last - before)) return null;
      return task.op === 'turns' || task.op === 'grow' ? 'sameJump' : 'addAgain';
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

type NumberRecipe = Extract<Recipe, { kind: 'rule' }>;

/** Two jumps in turn, or jumps that grow: five numbers show, two are asked. */
function makeJumps(
  random: Random,
  { op, jumps }: Extract<NumberRecipe, { op: 'turns' | 'grow' }>,
): RuleTask {
  const [first, other] = pick(random, jumps);
  const jump = (n: number) => (op === 'grow' ? first + n * other : n % 2 === 0 ? first : other);
  // From 0 on: how far the ribbon goes down and up, so that it stays between 1 and 100.
  const path = [0];
  for (let n = 0; n < 6; n++) path.push(path[n] + jump(n));
  const low = 1 - Math.min(...path);
  const start = randomInt(random, low, Math.min(low + 8, 100 - Math.max(...path)));
  const terms = path.map((n) => n + start);
  const shown = 5;
  const options = terms.slice(shown).map((right, n) => {
    const last = terms[shown + n - 1];
    // The jump just made once more is the likeliest slip of all.
    const again = last + jump(shown + n - 2);
    const near = shuffle(random, [right + 1, right - 1, right + 10, right + 2]);
    return choices(
      random,
      right,
      [again, ...near].filter((slip) => slip !== last),
    );
  });
  return { kind: 'rule', op, by: first, terms, shown, options };
}

function makeRule(random: Random, recipe: NumberRecipe): RuleTask {
  if (recipe.op === 'turns' || recipe.op === 'grow') return makeJumps(random, recipe);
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

/** What moths leave of a ribbon: the beads that still show can only be filled in one way. */
function makeHoles(
  random: Random,
  { shape, blanks: count, start }: Extract<Recipe, { kind: 'holes' }>,
  beads: readonly BeadId[],
): HolesTask {
  const unit = unitOf(shape, beads);
  const size = unit.length;
  const tray = basket(random, unit, beads.slice(kinds(unit).length));
  for (;;) {
    const length = randomInt(random, Math.max(8, 2 * size + 2), RIBBON);
    const places = Array.from({ length: length - 1 }, (_, n) => n + 1);
    const blanks = shuffle(random, places)
      .slice(0, start ? count - 1 : count)
      .concat(start ? [0] : [])
      .sort((a, b) => a - b);
    // Holes, not one long gap; and somewhere a whole piece is left to read.
    if (blanks[blanks.length - 1] - blanks[0] < count) continue;
    const seen = Array.from({ length }, (_, n) => (blanks.includes(n) ? null : beadAt(unit, n)));
    const whole = seen.some(
      (_, n) => n + size <= length && !seen.slice(n, n + size).includes(null),
    );
    if (whole && fillings(seen, blanks) === 1) return { kind: 'holes', unit, length, blanks, tray };
  }
}

/**
 * In how many ways the holes can be filled by a piece that comes at least twice. A piece that
 * leaves a hole open counts as many: then nobody could know.
 */
function fillings(seen: readonly (BeadId | null)[], blanks: readonly number[]): number {
  const ways = new Set<string>();
  for (let size = 1; size * 2 <= seen.length; size++) {
    const piece: (BeadId | null)[] = Array.from({ length: size }, () => null);
    const holds = seen.every((bead, n) => {
      if (bead === null) return true;
      piece[n % size] ??= bead;
      return piece[n % size] === bead;
    });
    if (!holds) continue;
    const filled = blanks.map((slot) => piece[slot % size]);
    if (filled.includes(null)) return Infinity;
    ways.add(filled.join());
  }
  return ways.size;
}

/** How big the bunches are, one after the other; the two kinds of bead take turns. */
const BUNCHES: Readonly<Record<BunchForm, readonly number[]>> = {
  one: [1, 1, 1, 2, 1, 3, 1, 4, 1],
  both: [1, 2, 3, 4, 5, 1],
  pair: [1, 1, 2, 2, 3, 3, 1],
  less: [1, 4, 1, 3, 1, 2, 1, 1],
};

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
    case 'holes':
      return makeHoles(random, recipe, beads);
    case 'twin': {
      const above = unitOf(recipe.shape, beads);
      const own = kinds(above);
      // Traded: the same beads below, each in the place of the one before it.
      const others = recipe.traded ? own.map((_, n) => own[(n + 1) % own.length]) : strangers;
      const below = above.map((bead) => others[own.indexOf(bead)]);
      const rest = beads.filter((bead) => !below.includes(bead));
      const { shown } = recipe;
      return { kind: 'twin', above, below, shown, tray: basket(random, below, rest, 4) };
    }
    case 'bunch': {
      const sizes = BUNCHES[recipe.form];
      const ribbon = sizes.flatMap((size, n) => Array.from({ length: size }, () => beads[n % 2]));
      return {
        kind: 'bunch',
        form: recipe.form,
        beads: ribbon,
        shown: ribbon.length - recipe.blanks,
        tray: basket(random, ribbon, beads.slice(2)),
      };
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
      const swap = recipe.swap ? ([beads[0], beads[1]] as const) : undefined;
      for (;;) {
        const half = Array.from({ length: size }, () => beads[randomInt(random, 0, 2)]);
        const blanks =
          recipe.sides === 'right'
            ? right
            : right
                .map((slot) => (random() < 0.5 ? slot : 2 * size - 1 - slot))
                .sort((a, b) => a - b);
        const left = blanks.filter((slot) => slot < size).length;
        if (recipe.sides === 'both' && (left === 0 || left === size)) continue;
        // Copying one side onto the other must go wrong on two pegs, or it would look right.
        const border = { half, swap };
        const wrong = blanks.filter((slot) => borderBead(border, slot) !== half[slot % size]);
        const copied = blanks.filter(
          (slot) => borderBead(border, slot) !== borderBead(border, (slot + size) % (2 * size)),
        );
        if (Math.min(wrong.length, copied.length) < 2 && size > 1) continue;
        if (!swap)
          return { kind: 'mirror', half, blanks, tray: basket(random, half, beads.slice(3)) };
        // Both beads of the swap are there to see, and in a longer border one the mirror leaves.
        const used = kinds(half);
        if (!swap.every((bead) => used.includes(bead)) || (size > 2 && used.length < 3)) continue;
        return { kind: 'mirror', half, blanks, swap, tray: basket(random, half, beads.slice(3)) };
      }
    }
    case 'build': {
      const step = pick(random, recipe.steps);
      const { grow } = recipe;
      if (grow) {
        // Four steps show, so there are three jumps to compare; a fifth fits the loom.
        const start = randomInt(random, 1, step === 1 ? 3 : 1);
        return { kind: 'build', start, step, grow, shown: 4 };
      }
      const start = randomInt(random, 1, Math.min(4, 11 - 3 * step));
      return { kind: 'build', start, step, shown: 3 };
    }
    case 'tall': {
      const step = pick(random, recipe.steps);
      const { target, grow } = recipe;
      if (grow) {
        const stairs = { start: randomInt(random, 1, step === 1 ? 3 : 1), step, grow };
        const right = tilesAt(stairs, target);
        const last = tilesAt(stairs, 4);
        const jump = last - tilesAt(stairs, 3);
        // The last jump over and over, one jump too few, one tile beside it.
        const slips = [last + (target - 4) * jump, tilesAt(stairs, target - 1), right + 1];
        return {
          kind: 'tall',
          ...stairs,
          shown: 4,
          target,
          options: choices(random, right, slips),
        };
      }
      const start = randomInt(random, 1, 3);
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
    case 'count': {
      const unit = unitOf(recipe.shape, beads);
      const [bead] = unit;
      const size = unit.length;
      const shown = 2 * size + (size < 4 ? randomInt(random, 0, 1) : 0);
      const target = pick(random, recipe.targets);
      const right = countUpTo(unit, bead, target);
      const seen = countUpTo(unit, bead, shown);
      // Only what can be seen, or one for each piece, however many are in it.
      const slips = [seen, right + 1, right - 1, Math.floor(target / size)];
      const options = choices(random, right, slips);
      return { kind: 'count', unit, bead, shown, target, options };
    }
    case 'meet': {
      const [top, bottom] = shuffle(random, recipe.every);
      const target = meetingPlace({ top, bottom });
      const [low, high] = [Math.min(top, bottom), Math.max(top, bottom)];
      const shown = Math.min(target - 2, Math.max(2 * low, high + 1) + randomInt(random, 0, 1));
      const [one, two] = beads.filter((bead) => bead !== 'star');
      // Places further on where only one of the two ribbons has its star.
      const single = Array.from({ length: 12 }, (_, n) => shown + 1 + n).filter(
        (n) => (n % top === 0) !== (n % bottom === 0),
      );
      const options = choices(random, target, shuffle(random, single.slice(0, 4)));
      return { kind: 'meet', top, bottom, fill: [one, two], shown, options };
    }
  }
}

/** Two turns with the same key would be the same question. */
export function taskKey(task: Task): string {
  switch (task.kind) {
    case 'next':
    case 'piece':
      return `${task.kind}:${task.unit.join()}:${task.shown}`;
    case 'holes':
      return `holes:${task.unit.join()}:${task.blanks.join()}`;
    case 'mend':
      return `mend:${task.unit.join()}:${task.at}`;
    case 'twin':
      return `twin:${task.above.join()}:${task.below.join()}`;
    case 'mirror':
      return `mirror:${task.half.join()}:${task.swap?.join() ?? ''}`;
    case 'bunch':
      return `bunch:${task.beads.join()}:${task.shown}`;
    case 'build':
      return `stairs:${task.start}:${task.step}:${task.grow ?? 0}:${task.shown + 1}`;
    case 'tall':
      return `stairs:${task.start}:${task.step}:${task.grow ?? 0}:${task.target}`;
    case 'rule':
      return `rule:${task.terms.join()}`;
    case 'place':
      return `place:${task.unit.join()}:${task.target}`;
    case 'count':
      return `count:${task.unit.join()}:${task.target}`;
    case 'meet':
      return `meet:${task.top}:${task.bottom}`;
  }
}

/** The bead that stands for jump number `n` (from 0) of a number ribbon on the blanket. */
const jumpBead = ({ op, terms }: RuleTask, n: number) => {
  if (op === 'double') return beadLook('star');
  if (op === 'halve') return beadLook('drop');
  const by = terms[n + 1] - terms[n];
  return beadLook(BEAD_IDS[(Math.abs(by) + (by < 0 ? 3 : 0)) % BEAD_IDS.length]);
};

/** The row a finished turn adds to the blanket: the child's own ribbon, laid along the loom. */
export function clothRow(task: Task): string {
  switch (task.kind) {
    case 'next':
    case 'holes':
    case 'mend':
    case 'piece':
    case 'place':
    case 'count':
      return rowOf(task.unit);
    case 'twin':
      return rowOf(task.below);
    case 'mirror':
      return rowOf(Array.from({ length: 2 * task.half.length }, (_, n) => borderBead(task, n)));
    case 'bunch':
      return rowOf(task.beads);
    case 'meet':
      return rowOf(
        Array.from({ length: ROW_BEADS }, (_, n) => starRibbon(task.bottom, task.fill[1], n)),
      );
    case 'build':
    case 'tall': {
      const steps = [1, 2, 3, 4].map((n) => TILE.code.repeat(tilesAt(task, n)));
      return steps.join(ROW_GAP).slice(0, ROW_BEADS).padEnd(ROW_BEADS, ROW_GAP);
    }
    case 'rule':
      // Number beads with the jump between them: the same jump is the same bead.
      return Array.from(
        { length: ROW_BEADS / 2 },
        (_, n) => `${DISC.code}${jumpBead(task, Math.min(n, task.terms.length - 2)).code}`,
      ).join('');
  }
}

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
  holes: 1,
  twin: 0.9,
  bunch: 1,
  count: 1.4,
  meet: 1.5,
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
