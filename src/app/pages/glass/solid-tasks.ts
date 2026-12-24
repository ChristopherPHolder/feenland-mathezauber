import { pick, type Random, randomInt, shuffle } from '../../core/random';
import {
  edgesAlike,
  facesShaped,
  fitsPrint,
  FLAT_IDS,
  type FlatId,
  isSolid,
  PART_KINDS,
  partCount,
  type PartKind,
  type Print,
  printsOf,
  SOLID_IDS,
  type SolidId,
  SOLIDS,
  type ThingId,
  type ThingName,
} from './solid-shapes';

/** What a crate takes: flat shapes, solids, or only the solids that roll or do not. */
export type Crate = 'flat' | 'solid' | 'rolls' | 'stays';
export type SortRule = 'flat' | 'roll' | 'three';
export const CRATES: Readonly<Record<SortRule, readonly Crate[]>> = {
  flat: ['flat', 'solid'],
  roll: ['rolls', 'stays'],
  three: ['flat', 'rolls', 'stays'],
};

/** One sentence of a "Who am I?" riddle. Only what is undisputed for every solid it is held against. */
export type Clue =
  | { readonly kind: 'count'; readonly part: PartKind; readonly n: number }
  /** All edges are equally long, or not all of them; always told after a count of its parts. */
  | { readonly kind: 'alike' | 'unlike' }
  | { readonly kind: 'rolls' | 'stays' }
  /** Exactly so many flat faces are circles, squares or triangles. */
  | { readonly kind: 'shape'; readonly shape: Exclude<FlatId, 'rectangle'>; readonly n: number }
  | { readonly kind: 'noFlat' }
  /** It runs to a tip: the pyramid and the cone. Whether that tip is a corner is never asked. */
  | { readonly kind: 'tip' };

export type SolidTask =
  /** Things come one by one: which crate does each belong in? */
  | { readonly kind: 'sort'; readonly rule: SortRule; readonly things: readonly ThingId[] }
  /**
   * Light up every corner, edge or face of a solid the child can turn, one kind after the other.
   * With `choices` the child says how many there are instead, and may light them to count.
   */
  | {
      readonly kind: 'light';
      readonly solid: SolidId;
      readonly parts: readonly PartKind[];
      /** Little rings show where the parts in view are: only while a kind is new. */
      readonly marks: boolean;
      readonly choices: readonly (readonly number[])[] | null;
    }
  /** Which solid has a face like this print? One that fits, or (`all`) every one on the shelf. */
  | {
      readonly kind: 'print';
      readonly print: Print;
      readonly solids: readonly SolidId[];
      readonly all: boolean;
    }
  /** "Who am I?": the one solid on the shelf that all clues are true of. */
  | {
      readonly kind: 'riddle';
      readonly clues: readonly Clue[];
      readonly solids: readonly SolidId[];
    };

export type SolidTaskOf<K extends SolidTask['kind']> = Extract<SolidTask, { kind: K }>;
export const SOLID_KINDS = ['sort', 'light', 'print', 'riddle'] as const;
export const isSolidTask = (task: { readonly kind: string }): task is SolidTask =>
  (SOLID_KINDS as readonly string[]).includes(task.kind);

// ---- Sorting ------------------------------------------------------------------------------------

export function crateOf(rule: SortRule, thing: ThingId): Crate {
  if (!isSolid(thing)) return rule === 'roll' ? 'stays' : 'flat';
  if (rule === 'flat') return 'solid';
  return SOLIDS[thing].rolls ? 'rolls' : 'stays';
}

const ROLLING = SOLID_IDS.filter((id) => SOLIDS[id].rolls);
const STAYING = SOLID_IDS.filter((id) => !SOLIDS[id].rolls);

/** `count` different things, every crate getting its share. */
export function sortTask(rule: SortRule, count: number, random: Random): SolidTask {
  const pools: Readonly<Record<SortRule, readonly (readonly ThingId[])[]>> = {
    flat: [FLAT_IDS, SOLID_IDS],
    roll: [ROLLING, STAYING],
    three: [FLAT_IDS, ROLLING, STAYING],
  };
  const heaps = shuffle(
    random,
    pools[rule].map((pool) => shuffle(random, pool)),
  );
  const things: ThingId[] = [];
  for (let i = 0; things.length < count; i++) {
    const next = heaps[i % heaps.length]!.pop();
    if (next) things.push(next);
  }
  return { kind: 'sort', rule, things: shuffle(random, things) };
}

/** The first tray: the flat shapes beside the solids they are most easily taken for. */
const firstSort = (random: Random): SolidTask => ({
  kind: 'sort',
  rule: 'flat',
  things: shuffle(random, ['square', 'cube', 'circle', 'sphere'] as const),
});

// ---- Corners, edges and faces -------------------------------------------------------------------

/** The solids whose parts are counted. */
export const COUNTED = ['cube', 'bar', 'brick', 'pyramid'] as const satisfies readonly SolidId[];
const BOXES = ['cube', 'bar', 'brick'] as const satisfies readonly SolidId[];

/** The right number among the ones it is most easily taken for: the solid's other two counts. */
export function numberChoices(solid: SolidId, part: PartKind, random: Random): readonly number[] {
  const right = partCount(solid, part)!;
  const others = PART_KINDS.map((kind) => partCount(solid, kind)!);
  const near = shuffle(random, [right - 1, right + 1, right - 2, right + 2]);
  const wrong = [...new Set([...others, ...near])].filter((n) => n !== right && n > 2);
  return [right, ...wrong.slice(0, 3)].sort((a, b) => a - b);
}

export function lightTask(
  solid: SolidId,
  parts: readonly PartKind[],
  { marks = false, ask = false }: { marks?: boolean; ask?: boolean },
  random: Random,
): SolidTask {
  const choices = ask ? parts.map((part) => numberChoices(solid, part, random)) : null;
  return { kind: 'light', solid, parts, marks, choices };
}

// ---- Prints -------------------------------------------------------------------------------------

/** The prints of the level by shape; a cuboid has rectangles of its own. */
const PRINT_OWNERS: Readonly<Record<FlatId, readonly SolidId[]>> = {
  circle: ['cylinder'],
  square: ['cube'],
  triangle: ['pyramid'],
  rectangle: ['bar', 'brick'],
};

/**
 * Whether a solid may stand on the shelf for this print. What would start an argument stays
 * away: a second cuboid whose rectangle is nearly the print, and a cylinder, which rolls out a
 * rectangle although it has no such face.
 */
export function fairFor(print: Print, id: SolidId): boolean {
  if (fitsPrint(id, print)) return true;
  if (print.shape !== 'rectangle') return true;
  return id !== 'cylinder' && SOLIDS[id].name !== 'cuboid';
}

/** Solids that look as if they fit: the ball for a circle, the cone for a triangle. */
const LOOKS_LIKE: Readonly<Record<FlatId, SolidId>> = {
  circle: 'sphere',
  triangle: 'cone',
  square: 'brick',
  rectangle: 'cube',
};

export function printTask(shape: FlatId, count: number, all: boolean, random: Random): SolidTask {
  const owner = pick(random, PRINT_OWNERS[shape]);
  const print = pick(
    random,
    printsOf(owner).filter((face) => face.shape === shape),
  );
  const others = shuffle(
    random,
    SOLID_IDS.filter((id) => id !== owner && fairFor(print, id)),
  );
  const fitting = others.filter((id) => fitsPrint(id, print));
  const solids: SolidId[] = [owner];
  const add = (id: SolidId | undefined) => {
    if (id && !solids.includes(id) && solids.length < count) solids.push(id);
  };
  // "Every one that fits" needs at least two that do, and one that does not.
  if (all) fitting.slice(0, count - 2).forEach(add);
  if (count > 3 || !all) add(LOOKS_LIKE[shape]);
  others.forEach((id) => {
    if (!all || !fitsPrint(id, print)) add(id);
  });
  return { kind: 'print', print, solids: shuffle(random, solids), all };
}

export const printFits = (task: SolidTaskOf<'print'>): readonly SolidId[] =>
  task.solids.filter((id) => fitsPrint(id, task.print));

// ---- Who am I? ----------------------------------------------------------------------------------

/** Whether a clue is true of a solid. A count is never true of a round solid. */
export function clueHolds(clue: Clue, id: SolidId): boolean {
  switch (clue.kind) {
    case 'count':
      return partCount(id, clue.part) === clue.n;
    case 'alike':
      return edgesAlike(id) === true;
    case 'unlike':
      return edgesAlike(id) === false;
    case 'rolls':
      return SOLIDS[id].rolls;
    case 'stays':
      return !SOLIDS[id].rolls;
    case 'shape':
      return facesShaped(id, clue.shape) === clue.n;
    case 'noFlat':
      return SOLIDS[id].flatFaces.length === 0;
    case 'tip':
      return id === 'pyramid' || id === 'cone';
  }
}

const count = (part: PartKind, n: number): Clue => ({ kind: 'count', part, n });
const shaped = (shape: Exclude<FlatId, 'rectangle'>, n: number): Clue => ({
  kind: 'shape',
  shape,
  n,
});
const is = (kind: 'alike' | 'unlike' | 'rolls' | 'stays' | 'noFlat' | 'tip'): Clue => ({ kind });

type SolidName = Exclude<ThingName, FlatId>;
/** Iris's riddles. Each starts wide and ends with the clue that settles it. */
export const RIDDLES: Readonly<Record<SolidName, readonly (readonly Clue[])[]>> = {
  cube: [
    [count('face', 6), count('corner', 8), is('alike')],
    [is('stays'), count('edge', 12), is('alike')],
    [count('corner', 8), shaped('square', 6)],
  ],
  cuboid: [
    [count('face', 6), count('corner', 8), is('unlike')],
    [is('stays'), count('edge', 12), is('unlike')],
  ],
  pyramid: [
    [is('tip'), is('stays')],
    [count('corner', 5), shaped('square', 1)],
    [is('stays'), count('face', 5)],
    [is('tip'), count('edge', 8)],
    [shaped('triangle', 4), shaped('square', 1)],
  ],
  cylinder: [[is('rolls'), shaped('circle', 2)]],
  cone: [
    [is('rolls'), is('tip')],
    [is('tip'), shaped('circle', 1)],
  ],
  sphere: [[is('rolls'), is('noFlat')]],
};
const NAMES = Object.keys(RIDDLES) as readonly SolidName[];
/** One solid of a name; of the two cuboids either. */
const oneOf = (name: SolidName, random: Random): SolidId =>
  pick(
    random,
    SOLID_IDS.filter((id) => SOLIDS[id].name === name),
  );

export function riddleTask(name: SolidName, shelf: number, random: Random): SolidTask {
  const clues = pick(random, RIDDLES[name]);
  const answer = oneOf(name, random);
  // The others share as many clues as possible, so that one clue alone never settles it.
  const others = shuffle(
    random,
    NAMES.filter((other) => other !== name),
  )
    .map((other) => oneOf(other, random))
    .map((id) => ({ id, shared: clues.filter((clue) => clueHolds(clue, id)).length }))
    .sort((a, b) => b.shared - a.shared)
    .slice(0, shelf - 1)
    .map(({ id }) => id);
  return { kind: 'riddle', clues, solids: shuffle(random, [answer, ...others]) };
}

export const riddleAnswer = (task: SolidTaskOf<'riddle'>): SolidId =>
  task.solids.find((id) => task.clues.every((clue) => clueHolds(clue, id)))!;

/** The first clue that is not true of a solid, to say why it is not the one. */
export const brokenClue = (task: SolidTaskOf<'riddle'>, id: SolidId): Clue | undefined =>
  task.clues.find((clue) => !clueHolds(clue, id));

// ---- The five levels ----------------------------------------------------------------------------

export function sortPlan(random: Random): SolidTask[] {
  return [
    firstSort(random),
    sortTask('flat', 5, random),
    sortTask('roll', 4, random),
    sortTask('flat', 5, random),
    sortTask('roll', 5, random),
    sortTask('three', 6, random),
  ];
}

/** Cube and cuboids: each kind once with rings, once without, then a whole solid. */
export function lightPlan(random: Random): SolidTask[] {
  const [second, third] = shuffle(random, ['bar', 'brick'] as const);
  const [x, y] = shuffle(random, ['corner', 'edge', 'face'] as const);
  const part = (kind: PartKind, solid: SolidId, marks: boolean) =>
    lightTask(solid, [kind], { marks }, random);
  return [
    part('corner', 'cube', true),
    part('face', second!, true),
    part('edge', third!, true),
    part(x!, x === 'corner' ? second! : 'cube', false),
    part(y!, y === 'edge' ? second! : third!, false),
    lightTask(pick(random, BOXES), PART_KINDS, {}, random),
  ];
}

export function printPlan(random: Random): SolidTask[] {
  const [third, fourth] = shuffle(random, ['triangle', 'rectangle'] as const);
  const [fifth, last] = shuffle(random, ['circle', 'square'] as const);
  return [
    printTask('circle', 3, false, random),
    printTask('square', 4, false, random),
    printTask(third!, 4, false, random),
    printTask(fourth!, 4, false, random),
    printTask(fifth!, 4, true, random),
    printTask(last!, 5, true, random),
  ];
}

/** Saying how many. The pyramid is new here, so it comes at least twice. */
export function countPlan(random: Random): SolidTask[] {
  const all = shuffle(
    random,
    COUNTED.flatMap((solid) => PART_KINDS.map((part) => ({ solid, part }))),
  );
  const pyramids = all.filter(({ solid }) => solid === 'pyramid').slice(0, 2);
  const boxes: { solid: SolidId; part: PartKind }[] = [];
  // Every kind once, then the pyramid's two in between.
  for (const part of shuffle(random, PART_KINDS))
    boxes.push(all.find((item) => item.solid !== 'pyramid' && item.part === part)!);
  const order = [boxes[0]!, pyramids[0]!, boxes[1]!, pyramids[1]!, boxes[2]!];
  return [
    ...order.map(({ solid, part }) => lightTask(solid, [part], { ask: true }, random)),
    lightTask(
      pick(random, ['pyramid', 'bar', 'brick'] as const),
      PART_KINDS,
      { ask: true },
      random,
    ),
  ];
}

const SHELVES = [3, 4, 4, 5, 5, 6] as const;
export function riddlePlan(random: Random): SolidTask[] {
  const names = shuffle(random, NAMES).slice(0, 5);
  // The last riddle may be anybody but the one just solved, or it could be told by counting off.
  names.push(
    pick(
      random,
      NAMES.filter((name) => name !== names[4]),
    ),
  );
  return names.map((name, index) => riddleTask(name, SHELVES[index]!, random));
}

/** One solids task for the master's mixed commission. */
export function masterSolid(random: Random): SolidTask {
  const kind = randomInt(random, 0, 2);
  if (kind === 0) return printTask('square', 4, true, random);
  if (kind === 1) return riddleTask(pick(random, NAMES), 5, random);
  return lightTask(pick(random, COUNTED), [pick(random, PART_KINDS)], { ask: true }, random);
}

// ---- Second chances -----------------------------------------------------------------------------

/**
 * A task like the one missed, but never the same: other things to sort, the same kind of part on
 * another solid, another print, another riddle. `part` is the kind that went wrong on a solid
 * that was lit up as a whole.
 */
export function anotherLike(task: SolidTask, part: PartKind | null, random: Random): SolidTask {
  switch (task.kind) {
    case 'sort':
      for (let tries = 0; tries < 20; tries++) {
        const other = sortTask(task.rule, Math.min(5, task.things.length), random);
        const same = (other as SolidTaskOf<'sort'>).things.join() === task.things.join();
        if (!same) return other;
      }
      return { ...task, things: [...task.things].reverse() };
    case 'light': {
      const pool: readonly SolidId[] = task.choices ? COUNTED : BOXES;
      const solid = pick(
        random,
        pool.filter((id) => id !== task.solid),
      );
      const { marks } = task;
      return lightTask(solid, [part ?? task.parts[0]!], { marks, ask: !!task.choices }, random);
    }
    case 'print': {
      const shapes: readonly FlatId[] = task.all ? ['circle', 'square'] : FLAT_IDS;
      const shape = pick(
        random,
        shapes.filter((other) => other !== task.print.shape),
      );
      return printTask(shape, 4, task.all, random);
    }
    case 'riddle': {
      const last = SOLIDS[riddleAnswer(task)].name;
      const name = pick(
        random,
        NAMES.filter((other) => other !== last),
      );
      return riddleTask(name, Math.min(5, task.solids.length), random);
    }
  }
}

// ---- Wrong taps and time ------------------------------------------------------------------------

/** How much work a task is, roughly 1 for a typical window, to size the kiln timer. */
export function solidTaskSize(task: SolidTask): number {
  switch (task.kind) {
    case 'sort':
      return 0.3 + task.things.length * 0.1;
    case 'light': {
      const taps = task.parts.reduce((sum, part) => sum + partCount(task.solid, part)!, 0);
      return task.choices ? 0.35 + task.parts.length * 0.4 : 0.5 + taps / 14;
    }
    case 'print':
      return task.all ? 0.8 : 0.6;
    case 'riddle':
      return 0.55 + task.clues.length * 0.1;
  }
}
