import { shuffle } from '../../core/random';
import { TOTAL_STAGES } from './paint-levels';
import type { Town } from './paint-net';
import { buildTown, FIGURES, type TownPlan } from './paint-towns';

/** Which film shows how it is played. */
export type FilmKind = 'all' | 'start' | 'arrows' | 'tank' | 'trucks' | 'build' | 'close' | 'lake';

export interface PaintStage {
  /** Counted from 1. */
  readonly stage: number;
  readonly film: FilmKind;
  readonly townsOf: (random: () => number) => readonly Town[];
}
const plans =
  (...all: readonly TownPlan[]) =>
  (random: () => number): readonly Town[] =>
    all.map((plan) => buildTown(plan, random));

const SMALL = { cols: 3, rows: 2 } as const;
const WIDE = { cols: 4, rows: 2 } as const;
const SQUARE = { cols: 3, rows: 3 } as const;
const BIG = { cols: 4, rows: 3 } as const;

const first = (streets: number, more: Partial<TownPlan> = {}): TownPlan => ({ ...SMALL, streets, traps: [0.2, 0.6], ...more }); // prettier-ignore
const end = (streets: number, more: Partial<TownPlan> = {}): TownPlan => ({ ...WIDE, streets, deadEnd: true, slanted: true, traps: [0.35, 0.85], ...more }); // prettier-ignore
const round = (streets: number, more: Partial<TownPlan> = {}): TownPlan => ({ ...SQUARE, streets, round: true, slanted: true, traps: [0.2, 0.8], ...more }); // prettier-ignore
const free = (streets: number, more: Partial<TownPlan> = {}): TownPlan => ({ ...SQUARE, streets, free: true, slanted: true, deadEnd: false, traps: [0.5, 0.97], ...more }); // prettier-ignore
const arrows = (streets: number, more: Partial<TownPlan> = {}): TownPlan => ({ ...SQUARE, streets, slanted: true, oneWays: 2, traps: [0.4, 0.95], ...more }); // prettier-ignore
const tank = (streets: number, more: Partial<TownPlan> = {}): TownPlan => ({ ...SQUARE, streets, slanted: true, tank: 4, traps: [0.45, 0.95], ...more }); // prettier-ignore
const two = (streets: number, more: Partial<TownPlan> = {}): TownPlan => ({ ...BIG, streets, trucks: 2, slanted: true, traps: [0.4, 0.97], ...more }); // prettier-ignore
const build = (streets: number, more: Partial<TownPlan> = {}): TownPlan => ({ ...SQUARE, streets, slanted: true, choice: 'build', traps: [0.6, 1], ...more }); // prettier-ignore
const close = (streets: number, more: Partial<TownPlan> = {}): TownPlan => ({ ...build(streets, more), choice: 'close' }); // prettier-ignore
const lake = (streets: number, more: Partial<TownPlan> = {}): TownPlan => ({ ...SMALL, streets, free: true, lake: true, traps: [0.5, 0.97], ...more }); // prettier-ignore

const STAGES: readonly Omit<PaintStage, 'stage'>[] = [
  {
    film: 'all',
    townsOf: plans(
      first(4, { ...SQUARE, slanted: true }),
      first(5),
      first(6, { slanted: true }),
      first(7, { slanted: true }),
    ),
  },
  { film: 'all', townsOf: plans(end(6, SMALL), end(7), end(8), end(9)) },
  {
    film: 'all',
    townsOf: plans(round(6, { traps: [0.1, 0.8] }), round(7), round(8), round(10, BIG)),
  },
  { film: 'start', townsOf: plans(free(5, SMALL), free(6), free(7), free(8)) },
  {
    film: 'start',
    townsOf: (random) => [FIGURES[0]!, ...shuffle(random, FIGURES.slice(1)).slice(0, 3)],
  },
  { film: 'start', townsOf: plans(free(10, BIG), free(12, BIG), free(13, BIG)) },
  { film: 'arrows', townsOf: plans(arrows(6), arrows(7), arrows(8), arrows(9, { oneWays: 3 })) },
  { film: 'tank', townsOf: plans(tank(6), tank(7), tank(8), tank(9)) },
  { film: 'trucks', townsOf: plans(two(6, SQUARE), two(8), two(9), two(11)) },
  { film: 'build', townsOf: plans(build(6), build(7), build(8), build(9)) },
  { film: 'close', townsOf: plans(close(6), close(7), close(8), close(9)) },
  { film: 'lake', townsOf: plans(lake(6), lake(7), lake(8), lake(9)) },
  {
    film: 'tank',
    townsOf: plans(
      tank(8, { oneWays: 2 }),
      tank(10, { ...BIG, oneWays: 2, tank: 5 }),
      tank(11, { ...BIG, oneWays: 3, tank: 5 }),
    ),
  },
  {
    film: 'start',
    townsOf: plans(
      free(12, BIG),
      two(12, { oneWays: 2 }),
      build(10, BIG),
      lake(11, { ...SQUARE, traps: [0.6, 0.99] }),
    ),
  },
];

export const paintStages: readonly PaintStage[] = STAGES.map((stage, n) => ({
  ...stage,
  stage: n + 1,
}));
export const paintStage = (id: string | null | undefined): PaintStage | undefined =>
  paintStages.find(({ stage }) => id === `paint-${stage}`);
if (paintStages.length !== TOTAL_STAGES) throw new Error('A level without towns');
