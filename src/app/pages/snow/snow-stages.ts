import { stagesFrom } from '../../core/level-cards';
import type { MessageKey } from '../../core/messages';
import { type Random, shuffle } from '../../core/random';
import type { DogId } from './snow-breeds';
import { snowLevels } from './snow-cards';
import {
  cellOf,
  cellsIn,
  type Grid,
  hide,
  pickGoals,
  SMALL_THINGS,
  stepsTo,
  type Thing,
  type ThingId,
  waysToLie,
  longOf,
  xOf,
  yOf,
} from './snow-field';

/**
 * What there is to do: run to a square that is called (`go`), call the square where a flag stands
 * (`call`) or the one so many steps from it (`steps`), follow the dog's nose (`nose`) or its barking
 * (`bark`), look for long things (`search`), the same against the fox (`match`), or call the place
 * of a missing fence post (`corner`) or of a post without its twin (`mirror`).
 */
export type SnowKind =
  | 'go'
  | 'call'
  | 'steps'
  | 'nose'
  | 'bark'
  | 'search'
  | 'match'
  | 'corner'
  | 'mirror';
/** The frozen stream: a line of the field, where everything has its twin on the other side. */
export interface Axis {
  /** It runs up the field along a column, or across it along a row. */
  readonly way: 'column' | 'row';
  readonly at: number;
}
export interface SnowTask {
  readonly kind: SnowKind;
  readonly grid: Grid;
  readonly things: readonly Thing[];
  /** The one square it is about; null when there is more to find. */
  readonly goal: number | null;
  /** The fence posts that stand already. */
  readonly poles: readonly number[];
  /** The flag the steps are counted from. */
  readonly from: number | null;
  /** Nothing lies where a tree stands. */
  readonly trees: readonly number[];
  /** Numbers at the edge tell how many squares of every column and row are taken. */
  readonly counts: boolean;
  readonly axis: Axis | null;
  /** What is in the tin. An empty tin costs the star. 0 when nothing is counted. */
  readonly biscuits: number;
  /** The field stays as it is after the task before. */
  readonly stays: boolean;
}
export type SnowFilm =
  | 'go'
  | 'call'
  | 'steps'
  | 'nose'
  | 'bark'
  | 'search'
  | 'woods'
  | 'counts'
  | 'match'
  | 'race'
  | 'points'
  | 'corner'
  | 'mirror';
export interface SnowStage {
  /** The number in the level's id, which it keeps wherever it stands in the row. */
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
  /** The dog of this level: it runs in it, and joins the kennel afterwards. */
  readonly dog: DogId;
  readonly film: SnowFilm;
  readonly grid: Grid;
  /** What there is to do, one after the other. */
  readonly kinds: readonly SnowKind[];
  readonly biscuits: number;
  /** The long things under the snow, for every field. */
  readonly hidden: readonly (readonly ThingId[])[];
  /** So many trees stand on the field. */
  readonly trees: number;
  readonly counts: boolean;
  /** How often the fox thinks before it runs. */
  readonly fox: number;
}

const field = (columns: number, rows = columns, points = false): Grid => ({
  columns,
  rows,
  points,
});
const times = <T>(count: number, ...what: readonly T[]): readonly T[] =>
  Array.from({ length: count }, () => what).flat();
const level = (
  stage: number,
  dog: DogId,
  film: SnowFilm,
  grid: Grid,
  kinds: readonly SnowKind[],
  more: Partial<Pick<SnowStage, 'biscuits' | 'hidden' | 'trees' | 'counts' | 'fox'>> = {},
): Omit<SnowStage, 'group' | 'example'> => ({
  stage,
  dog,
  film,
  grid,
  kinds,
  biscuits: 0,
  hidden: [],
  trees: 0,
  counts: false,
  fox: 0,
  ...more,
});

const RULES = [
  // First along, then up.
  level(1, 'husky', 'go', field(4), times(6, 'go')),
  level(2, 'beagle', 'call', field(5), times(6, 'call')),
  level(3, 'collie', 'call', field(8), times(3, 'go', 'call')),
  // From the flag so many squares along, and so many up or down.
  level(15, 'corgi', 'steps', field(7), times(6, 'steps')),
  // The dog points where to go on. Nobody needs more squares than there are biscuits.
  level(4, 'dachshund', 'nose', field(5), times(3, 'nose'), { biscuits: 4 }),
  level(5, 'labrador', 'nose', field(8), times(3, 'nose'), { biscuits: 5 }),
  // It barks once for every step that is left.
  level(16, 'spitz', 'bark', field(6), times(3, 'bark'), { biscuits: 4 }),
  // Long things, and only so many biscuits.
  level(6, 'samoyed', 'search', field(5), times(2, 'search'), {
    biscuits: 9,
    hidden: [['sledge'], ['skis', 'shovel']],
  }),
  level(7, 'bernese', 'search', field(6), times(2, 'search'), {
    biscuits: 13,
    hidden: [
      ['sledge', 'shovel'],
      ['skis', 'sledge', 'scarf'],
    ],
  }),
  // Between the trees there are not many places left where a ladder fits.
  level(17, 'lagotto', 'woods', field(7), times(2, 'search'), {
    biscuits: 13,
    trees: 14,
    hidden: [
      ['ladder', 'shovel'],
      ['ladder', 'sledge', 'scarf'],
    ],
  }),
  level(8, 'dalmatian', 'search', field(7), times(2, 'search'), {
    biscuits: 17,
    hidden: [
      ['ladder', 'skis'],
      ['ladder', 'sledge', 'shovel'],
    ],
  }),
  level(9, 'newfoundland', 'search', field(8), times(2, 'search'), {
    biscuits: 23,
    hidden: [
      ['ladder', 'sledge', 'skis', 'scarf'],
      ['ladder', 'sledge', 'skis', 'shovel', 'scarf'],
    ],
  }),
  // The numbers at the edge tell how many squares of a row are taken.
  level(18, 'dane', 'counts', field(6), times(2, 'search'), {
    biscuits: 4,
    counts: true,
    hidden: [
      ['sledge', 'shovel', 'scarf'],
      ['ladder', 'sledge', 'shovel'],
    ],
  }),
  // Turn by turn with the fox: an odd number of squares, so there is always a winner.
  level(10, 'poodle', 'match', field(6), times(2, 'match'), {
    fox: 0.25,
    hidden: times(2, ['sledge', 'shovel', 'scarf']),
  }),
  level(11, 'shepherd', 'match', field(8), times(2, 'match'), {
    fox: 0.6,
    hidden: times(2, ['ladder', 'sledge', 'shovel', 'scarf']),
  }),
  level(20, 'greyhound', 'race', field(7), times(2, 'match'), {
    fox: 0.65,
    counts: true,
    hidden: times(2, ['ladder', 'sledge', 'shovel', 'scarf']),
  }),
  // Numbers only, on the lines, from 0.
  level(12, 'malamute', 'points', field(6, 6, true), times(3, 'go', 'call')),
  level(13, 'akita', 'nose', field(8, 8, true), times(3, 'nose'), { biscuits: 5 }),
  level(14, 'bernard', 'corner', field(8, 8, true), times(6, 'corner')),
  // On the other side of the stream, as far away as its twin.
  level(19, 'greenland', 'mirror', field(8, 8, true), times(6, 'mirror')),
];
export const snowStages = stagesFrom<SnowStage>(snowLevels, RULES);
/** A task in which there is nothing yet. */
export const NOTHING = {
  things: [],
  goal: null,
  poles: [],
  from: null,
  trees: [],
  counts: false,
  axis: null,
  biscuits: 0,
  stays: false,
} as const satisfies Partial<SnowTask>;
export const snowStage = (id: string | null | undefined): SnowStage | undefined =>
  snowStages.find(({ stage }) => id === `snow-${stage}`);

/** Three corners of a fence, and where the fourth one belongs. At least two steps each way. */
export function openFence(grid: Grid, random: Random): Pick<SnowTask, 'goal' | 'poles'> {
  const side = (long: number): readonly [number, number] => {
    const from = Math.floor(random() * (long - 2));
    return [from, from + 2 + Math.floor(random() * (long - from - 2))];
  };
  const [xs, ys] = [side(grid.columns), side(grid.rows)];
  const [goal, ...poles] = shuffle(
    random,
    xs.flatMap((x) => ys.map((y) => cellOf(grid, x, y))),
  );
  return { goal: goal!, poles };
}

/**
 * From a flag to the square: the first two only right and up, then in every direction. Never only
 * one step in all, and never along a single line.
 */
export function openSteps(
  grid: Grid,
  free: boolean,
  random: Random,
): Pick<SnowTask, 'goal' | 'from'> {
  const all = cellsIn(grid);
  for (;;) {
    const [from, goal] = shuffle(random, all) as [number, number];
    const [dx, dy] = [xOf(grid, goal) - xOf(grid, from), yOf(grid, goal) - yOf(grid, from)];
    const long = stepsTo(grid, from, goal);
    if (!dx || !dy || long < 3 || long > 7) continue;
    if (free ? dx > 0 && dy > 0 : dx < 0 || dy < 0) continue;
    return { from, goal };
  }
}

/** Two pairs of posts, one on each side of the stream, and a post that is still alone. */
export function openMirror(
  grid: Grid,
  way: Axis['way'],
  random: Random,
): Pick<SnowTask, 'goal' | 'poles' | 'axis'> {
  const [across, along] = way === 'column' ? [grid.columns, grid.rows] : [grid.rows, grid.columns];
  const at = 3 + Math.floor(random() * (across - 6));
  const far = Math.min(at, across - 1 - at);
  // With a line between them, so the lonely post is plain to see.
  const lines: number[] = [];
  while (lines.length < 3) {
    lines.length = 0;
    for (const n of shuffle(
      random,
      Array.from({ length: along }, (_, k) => k),
    ))
      if (lines.every((one) => Math.abs(one - n) > 1)) lines.push(n);
  }
  const place = (off: number, line: number) =>
    way === 'column' ? cellOf(grid, at + off, line) : cellOf(grid, line, at + off);
  const distance = (from: number) => from + Math.floor(random() * (far - from + 1));
  const side = random() < 0.5 ? 1 : -1;
  const lone = distance(2);
  return {
    axis: { way, at },
    goal: place(-side * lone, lines[0]!),
    poles: [
      place(side * lone, lines[0]!),
      ...[1, 2].flatMap((n) => {
        const off = distance(1);
        return [place(off, lines[n]!), place(-off, lines[n]!)];
      }),
    ],
  };
}

/** Trees that leave only a few places for the longest thing, and all of them somewhere to lie. */
function openWoods(
  grid: Grid,
  ids: readonly ThingId[],
  many: number,
  random: Random,
): Pick<SnowTask, 'things' | 'trees'> {
  const longest = Math.max(...ids.map(longOf));
  for (;;) {
    const trees = shuffle(random, cellsIn(grid)).slice(0, many);
    const room = waysToLie(grid, longest).filter((way) => !way.some((n) => trees.includes(n)));
    if (room.length < 4 || room.length > 9) continue;
    try {
      return { trees, things: hide(grid, ids, random, trees) };
    } catch {
      // These trees leave no room for the others.
    }
  }
}

/** What there is to do in a round. */
export function openRound(stage: SnowStage, random: Random): readonly SnowTask[] {
  const { grid, kinds, biscuits, hidden, trees, counts } = stage;
  const goals = pickGoals(grid, kinds.length, random);
  const small = shuffle(random, SMALL_THINGS);
  let last = -1;
  const flags = new Set<number>();
  return kinds.map((kind, n) => {
    const base = { ...NOTHING, kind, grid, biscuits, counts };
    if (kind === 'search' || kind === 'match')
      return trees
        ? { ...base, ...openWoods(grid, hidden[n]!, trees, random) }
        : { ...base, things: hide(grid, hidden[n]!, random) };
    const one = (at: number): readonly Thing[] => [
      { id: small[n % small.length]!, at, long: 1, up: false },
    ];
    if (kind === 'nose' || kind === 'bark') {
      // Never the same place twice in a row, and not the middle, where everybody begins.
      const free = cellsIn(grid).filter(
        (at) =>
          at !== last &&
          at !== cellOf(grid, Math.floor(grid.columns / 2), Math.floor(grid.rows / 2)),
      );
      last = free[Math.floor(random() * free.length)]!;
      return { ...base, things: one(last), goal: last };
    }
    if (kind === 'corner') return { ...base, ...openFence(grid, random) };
    // The stream runs up the field first, and then across it.
    if (kind === 'mirror')
      return { ...base, ...openMirror(grid, n % 4 < 2 ? 'column' : 'row', random) };
    if (kind === 'steps') {
      let way = openSteps(grid, n > 1, random);
      while (flags.has(way.goal!)) way = openSteps(grid, n > 1, random);
      flags.add(way.goal!);
      return { ...base, ...way, things: one(way.goal!) };
    }
    const goal = goals[n]!;
    return { ...base, things: one(goal), goal, stays: n > 0 };
  });
}
