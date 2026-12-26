import { TOTAL_STAGES } from './cog-levels';
import { buildBoard, type Plan } from './cog-boards';
import type { Board } from './cog-gears';

/** Which film shows how it is played. */
export type FilmKind = 'live' | 'way' | 'turn' | 'two' | 'speed' | 'pace' | 'belt' | 'stuck' | 'count'; // prettier-ignore

export interface CogStage {
  /** Counted from 1. */
  readonly stage: number;
  readonly film: FilmKind;
  readonly plans: readonly Plan[];
}
const set = (gaps: readonly number[], more: Partial<Extract<Plan, { kind: 'set' }>> = {}): Plan => ({ kind: 'set', gaps, ...more }); // prettier-ignore
const who = (ask: Extract<Plan, { kind: 'pick' }>['ask'], cogs: number, dancers: number, more: Partial<Extract<Plan, { kind: 'pick' }>> = {}): Plan => ({ kind: 'pick', ask, cogs, dancers, ...more }); // prettier-ignore
const take = (ring: 3 | 5, more = 0, dancers: 1 | 2 = 1): Plan => ({ kind: 'take', ring, more, dancers }); // prettier-ignore
const count = (from: 1 | 2 | 3, to: 1 | 2 | 3, rounds: number, between = 0): Plan => ({ kind: 'count', from, to, rounds, between }); // prettier-ignore

const STAGES: readonly Omit<CogStage, 'stage'>[] = [
  {
    film: 'live',
    plans: [
      set([2], { live: true }),
      set([4], { live: true }),
      set([4], { live: true, lead: 1 }),
      set([6], { live: true }),
      set([6], { live: true, lead: 1 }),
    ],
  },
  {
    film: 'way',
    plans: [who('way', 3, 2), who('way', 4, 3), who('way', 4, 3), who('way', 5, 3), who('way', 5, 3)], // prettier-ignore
  },
  {
    film: 'way',
    plans: [who('way', 6, 3), who('way', 6, 3), who('way', 6, 4), who('way', 7, 4), who('way', 7, 4)], // prettier-ignore
  },
  {
    film: 'turn',
    plans: [
      set([4], { way: true }),
      set([4], { way: true, lead: 1 }),
      set([6], { way: true }),
      set([6], { way: true, lead: 1 }),
      set([6], { way: true, lead: 2 }),
    ],
  },
  {
    film: 'two',
    plans: [
      set([4, 4], { way: true }),
      set([4, 4], { way: true }),
      set([4, 4], { way: true, lead: 1 }),
      set([4, 6], { way: true }),
    ],
  },
  {
    film: 'speed',
    plans: [who('fast', 4, 3), who('slow', 4, 3), who('fast', 5, 3), who('slow', 5, 3), who('fast', 6, 4)], // prettier-ignore
  },
  {
    film: 'speed',
    plans: [who('same', 4, 2), who('fast', 6, 3), who('same', 6, 3), who('slow', 7, 3), who('same', 7, 4)], // prettier-ignore
  },
  {
    film: 'pace',
    plans: [
      set([4], { pace: true }),
      set([4], { pace: true }),
      set([4], { pace: true, lead: 1 }),
      set([6], { pace: true }),
      set([6], { pace: true, lead: 1 }),
    ],
  },
  {
    film: 'belt',
    plans: [
      who('way', 3, 2, { belts: 1 }),
      who('way', 4, 3, { belts: 1 }),
      who('way', 4, 3, { crossed: 1 }),
      who('way', 5, 3, { belts: 1, crossed: 1 }),
      who('way', 6, 4, { belts: 1, crossed: 1 }),
    ],
  },
  {
    film: 'belt',
    plans: [
      set([4], { way: true, belt: 'straight' }),
      set([4], { way: true, belt: 'crossed' }),
      set([4], { way: true, belt: 'straight', lead: 1 }),
      set([6], { way: true, belt: 'crossed' }),
      set([6], { way: true, belt: 'straight' }),
    ],
  },
  { film: 'stuck', plans: [take(3), take(3, 1), take(5), take(5, 0, 2), take(5, 1)] },
  {
    film: 'count',
    plans: [count(2, 1, 1), count(3, 1, 1), count(2, 1, 3, 1), count(1, 2, 4), count(3, 1, 2, 1), count(1, 3, 6, 1)], // prettier-ignore
  },
  {
    film: 'pace',
    plans: [
      set([4], { way: true, pace: true }),
      set([4], { way: true, pace: true, lead: 1 }),
      set([6], { way: true, pace: true }),
      set([4], { way: true, pace: true, belt: 'crossed' }),
      set([6], { way: true, pace: true, lead: 1 }),
    ],
  },
  {
    film: 'turn',
    plans: [
      who('way', 6, 4, { belts: 1, crossed: 1 }),
      take(5, 1),
      count(3, 2, 4, 1),
      set([4, 6], { way: true }),
      set([6], { way: true, pace: true, belt: 'crossed' }),
    ],
  },
];

export const cogStages: readonly CogStage[] = STAGES.map((stage, n) => ({
  ...stage,
  stage: n + 1,
}));
export const cogStage = (id: string | null | undefined): CogStage | undefined =>
  cogStages.find(({ stage }) => id === `cog-${stage}`);
export const boardsOf = ({ plans }: CogStage, random: () => number): readonly Board[] =>
  plans.map((plan) => buildBoard(plan, random));
if (cogStages.length !== TOTAL_STAGES) throw new Error('A level without machines');
