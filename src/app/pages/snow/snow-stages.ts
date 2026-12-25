import { type Random, shuffle } from '../../core/random';
import type { DogId } from './snow-breeds';
import {
  cellOf,
  cellsIn,
  type Grid,
  hide,
  pickGoals,
  SMALL_THINGS,
  type Thing,
  type ThingId,
} from './snow-field';

/**
 * What there is to do: run to a square that is called (`go`), call the square where a flag stands
 * (`call`), follow the dog's nose (`nose`), look for long things (`search`), the same against the
 * fox (`match`), or call the place of a missing fence post (`corner`).
 */
export type SnowKind = 'go' | 'call' | 'nose' | 'search' | 'match' | 'corner';
export interface SnowTask {
  readonly kind: SnowKind;
  readonly grid: Grid;
  readonly things: readonly Thing[];
  /** The one square it is about; null when there is more to find. */
  readonly goal: number | null;
  /** The fence posts that stand already. */
  readonly poles: readonly number[];
  /** What is in the tin. An empty tin costs the star. 0 when nothing is counted. */
  readonly biscuits: number;
  /** The field stays as it is after the task before. */
  readonly stays: boolean;
}
export type SnowFilm = 'go' | 'call' | 'nose' | 'search' | 'match' | 'points' | 'corner';
export interface SnowStage {
  readonly stage: number;
  /** The dog of this level: it runs in it, and joins the kennel afterwards. */
  readonly dog: DogId;
  readonly film: SnowFilm;
  readonly grid: Grid;
  /** What there is to do, one after the other. */
  readonly kinds: readonly SnowKind[];
  readonly biscuits: number;
  /** The long things under the snow, for every field. */
  readonly hidden: readonly (readonly ThingId[])[];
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
  dog: DogId,
  film: SnowFilm,
  grid: Grid,
  kinds: readonly SnowKind[],
  more: Partial<Pick<SnowStage, 'biscuits' | 'hidden' | 'fox'>> = {},
) => ({ dog, film, grid, kinds, biscuits: 0, hidden: [], fox: 0, ...more });

export const snowStages: readonly SnowStage[] = [
  // First along, then up.
  level('husky', 'go', field(4), times(6, 'go')),
  level('beagle', 'call', field(5), times(6, 'call')),
  level('collie', 'call', field(8), times(3, 'go', 'call')),
  // The dog points where to go on. Nobody needs more squares than there are biscuits.
  level('dachshund', 'nose', field(5), times(3, 'nose'), { biscuits: 4 }),
  level('labrador', 'nose', field(8), times(3, 'nose'), { biscuits: 5 }),
  // Long things, and only so many biscuits.
  level('samoyed', 'search', field(5), times(2, 'search'), {
    biscuits: 9,
    hidden: [['sledge'], ['skis', 'shovel']],
  }),
  level('bernese', 'search', field(6), times(2, 'search'), {
    biscuits: 13,
    hidden: [
      ['sledge', 'shovel'],
      ['skis', 'sledge', 'scarf'],
    ],
  }),
  level('dalmatian', 'search', field(7), times(2, 'search'), {
    biscuits: 17,
    hidden: [
      ['ladder', 'skis'],
      ['ladder', 'sledge', 'shovel'],
    ],
  }),
  level('newfoundland', 'search', field(8), times(2, 'search'), {
    biscuits: 23,
    hidden: [
      ['ladder', 'sledge', 'skis', 'scarf'],
      ['ladder', 'sledge', 'skis', 'shovel', 'scarf'],
    ],
  }),
  // Turn by turn with the fox: an odd number of squares, so there is always a winner.
  level('poodle', 'match', field(6), times(2, 'match'), {
    fox: 0.25,
    hidden: times(2, ['sledge', 'shovel', 'scarf']),
  }),
  level('shepherd', 'match', field(8), times(2, 'match'), {
    fox: 0.6,
    hidden: times(2, ['ladder', 'sledge', 'shovel', 'scarf']),
  }),
  // Numbers only, on the lines, from 0.
  level('malamute', 'points', field(6, 6, true), times(3, 'go', 'call')),
  level('akita', 'nose', field(8, 8, true), times(3, 'nose'), { biscuits: 5 }),
  level('bernard', 'corner', field(8, 8, true), times(6, 'corner')),
].map((one, index) => ({ stage: index + 1, ...one }));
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

/** What there is to do in a round. */
export function openRound(stage: SnowStage, random: Random): readonly SnowTask[] {
  const { grid, kinds, biscuits, hidden } = stage;
  const goals = pickGoals(grid, kinds.length, random);
  const small = shuffle(random, SMALL_THINGS);
  let last = -1;
  return kinds.map((kind, n) => {
    const base = { kind, grid, biscuits, poles: [] };
    if (kind === 'search' || kind === 'match')
      return { ...base, things: hide(grid, hidden[n]!, random), goal: null, stays: false };
    const one = (at: number): readonly Thing[] => [
      { id: small[n % small.length]!, at, long: 1, up: false },
    ];
    if (kind === 'nose') {
      // Never the same place twice in a row, and not the middle, where everybody begins.
      const free = cellsIn(grid).filter(
        (at) =>
          at !== last &&
          at !== cellOf(grid, Math.floor(grid.columns / 2), Math.floor(grid.rows / 2)),
      );
      last = free[Math.floor(random() * free.length)]!;
      return { ...base, things: one(last), goal: last, stays: false };
    }
    if (kind === 'corner') return { ...base, ...openFence(grid, random), things: [], stays: false };
    const goal = goals[n]!;
    return { ...base, things: one(goal), goal, stays: n > 0 };
  });
}
