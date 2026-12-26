import { TOTAL_STAGES } from './ray-levels';
import { buildBoard, type Plan } from './ray-boards';
import type { Board } from './ray-optics';

/** Which film shows how it is played. */
export type FilmKind =
  | 'live'
  | 'turn'
  | 'guess'
  | 'crystal'
  | 'bat'
  | 'set'
  | 'half'
  | 'glass'
  | 'suns';

export interface RayStage {
  /** Counted from 1. */
  readonly stage: number;
  readonly film: FilmKind;
  readonly plans: readonly Plan[];
}
const SMALL = { cols: 4, rows: 3 } as const;
const ROOM = { cols: 5, rows: 4 } as const;
const HALL = { cols: 6, rows: 4 } as const;

const turn = (mirrors: number, more: Partial<Plan> = {}): Plan => ({ kind: 'turn', ...ROOM, mirrors, ...more }); // prettier-ignore
const guess = (mirrors: number, others: number, more: Partial<Plan> = {}): Plan => ({ kind: 'guess', ...ROOM, mirrors, others, ...more }); // prettier-ignore
const set = (mirrors: number, spare: number, more: Partial<Plan> = {}): Plan => ({ kind: 'set', ...ROOM, mirrors, spare, ...more }); // prettier-ignore

const STAGES: readonly Omit<RayStage, 'stage'>[] = [
  {
    film: 'live',
    plans: [
      turn(1, { ...SMALL, open: true, spare: 1, luck: 0.5 }),
      turn(2, { ...SMALL, open: true }),
      turn(2, { ...SMALL, open: true }),
      turn(3, { open: true }),
      turn(3, { open: true, pillars: 1 }),
    ],
  },
  {
    film: 'turn',
    plans: [
      turn(2, SMALL),
      turn(2, { pillars: 1 }),
      turn(3, { pillars: 1 }),
      turn(3, { pillars: 2 }),
      turn(3, { pillars: 2, spare: 1 }),
    ],
  },
  {
    film: 'guess',
    plans: [guess(1, 2, SMALL), guess(1, 2), guess(2, 3), guess(2, 3), guess(3, 3), guess(3, 3)],
  },
  {
    film: 'turn',
    plans: [
      turn(3, { spare: 1 }),
      turn(4, { spare: 1 }),
      turn(4, { spare: 2, pillars: 1 }),
      turn(4, { ...HALL, spare: 2, pillars: 2 }),
      turn(5, { ...HALL, spare: 1, pillars: 2 }),
    ],
  },
  {
    film: 'crystal',
    plans: [
      turn(2, { crystals: 1 }),
      turn(3, { crystals: 1, pillars: 1 }),
      turn(3, { crystals: 2, pillars: 1 }),
      turn(4, { ...HALL, crystals: 2, spare: 1 }),
      turn(4, { ...HALL, crystals: 3, spare: 1 }),
    ],
  },
  {
    film: 'bat',
    plans: [
      turn(2, { bats: 1 }),
      turn(3, { bats: 1, pillars: 1 }),
      turn(3, { bats: 2, spare: 1 }),
      turn(4, { ...HALL, bats: 2, spare: 1 }),
      turn(4, { ...HALL, bats: 2, crystals: 1, spare: 1 }),
    ],
  },
  {
    film: 'set',
    plans: [
      set(1, 2, { ...SMALL, luck: 0.2 }),
      set(1, 3, { luck: 0.2 }),
      set(2, 2),
      set(2, 3, { pillars: 1 }),
      set(2, 3, { pillars: 2 }),
    ],
  },
  {
    film: 'guess',
    plans: [guess(3, 3), guess(4, 3), guess(4, 4, HALL), guess(5, 4, HALL), guess(5, 4, HALL)],
  },
  {
    film: 'half',
    plans: [
      turn(1, { halves: 1, spare: 1, luck: 0.5 }),
      turn(2, { halves: 1 }),
      turn(3, { halves: 1, pillars: 1 }),
      turn(4, { ...HALL, halves: 1, pillars: 1 }),
      turn(4, { ...HALL, halves: 2 }),
    ],
  },
  {
    film: 'glass',
    plans: [
      turn(2, { glasses: 1, wrongGlasses: 1 }),
      turn(3, { glasses: 1, wrongGlasses: 1 }),
      turn(3, { ...HALL, glasses: 1, wrongGlasses: 2 }),
      turn(4, { ...HALL, glasses: 1, wrongGlasses: 2, pillars: 1 }),
      turn(4, { ...HALL, glasses: 1, wrongGlasses: 1, crystals: 1, spare: 1 }),
    ],
  },
  {
    film: 'suns',
    plans: [
      turn(2, { suns: 2 }),
      turn(3, { suns: 2, pillars: 1 }),
      turn(4, { ...HALL, suns: 2, pillars: 1 }),
      turn(4, { ...HALL, suns: 2, bats: 1 }),
      turn(5, { ...HALL, suns: 2, crystals: 1 }),
    ],
  },
  {
    film: 'set',
    plans: [
      set(2, 3, { crystals: 1 }),
      set(3, 2, { pillars: 1 }),
      set(3, 2, { bats: 1 }),
      set(3, 3, { ...HALL, crystals: 1, bats: 1 }),
      set(3, 3, { ...HALL, pillars: 2, bats: 1 }),
    ],
  },
  {
    film: 'half',
    plans: [
      turn(3, { ...HALL, halves: 1, glasses: 1, luck: 0.2 }),
      turn(3, { ...HALL, halves: 1, glasses: 2, luck: 0.2 }),
      turn(4, { ...HALL, halves: 1, glasses: 2, crystals: 1, luck: 0.2 }),
      turn(5, { ...HALL, halves: 1, glasses: 2, bats: 1, luck: 0.2 }),
    ],
  },
  {
    film: 'set',
    plans: [
      guess(6, 4, HALL),
      set(3, 3, { ...HALL, halves: 1, luck: 0.1 }),
      turn(5, { ...HALL, suns: 2, glasses: 2, bats: 1, luck: 0.2 }),
      set(4, 2, { ...HALL, halves: 1, glasses: 1, bats: 1 }),
      set(4, 2, { ...HALL, suns: 2, crystals: 1 }),
    ],
  },
];

export const rayStages: readonly RayStage[] = STAGES.map((stage, n) => ({
  ...stage,
  stage: n + 1,
}));
export const rayStage = (id: string | null | undefined): RayStage | undefined =>
  rayStages.find(({ stage }) => id === `ray-${stage}`);
export const boardsOf = ({ plans }: RayStage, random: () => number): readonly Board[] =>
  plans.map((plan) => buildBoard(plan, random));
if (rayStages.length !== TOTAL_STAGES) throw new Error('A level without halls');
