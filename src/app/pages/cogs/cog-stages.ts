import type { MessageKey } from '../../core/messages';
import { stagesFrom } from '../../core/level-cards';
import { cogLevels } from './cog-levels';
import { buildBoard, type Plan } from './cog-boards';
import type { Board } from './cog-gears';

/** Which film shows how it is played. */
export type FilmKind = 'live' | 'way' | 'turn' | 'two' | 'speed' | 'pace' | 'belt' | 'stuck' | 'count' | 'still' | 'seat' | 'twist' | 'times' | 'tower' | 'stairs'; // prettier-ignore

export interface CogStage {
  /** The number of the level. It stays, wherever the level stands in the game. */
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
  readonly film: FilmKind;
  readonly plans: readonly Plan[];
}
const set = (gaps: readonly number[], more: Partial<Extract<Plan, { kind: 'set' }>> = {}): Plan => ({ kind: 'set', gaps, ...more }); // prettier-ignore
const who = (ask: Extract<Plan, { kind: 'pick' }>['ask'], cogs: number, dancers: number, more: Partial<Extract<Plan, { kind: 'pick' }>> = {}): Plan => ({ kind: 'pick', ask, cogs, dancers, ...more }); // prettier-ignore
const take = (ring: 3 | 5, more = 0, dancers: 1 | 2 = 1): Plan => ({ kind: 'take', ring, more, dancers }); // prettier-ignore
const count = (from: 1 | 2 | 3, to: 1 | 2 | 3, rounds: number, between = 0): Plan => ({ kind: 'count', from, to, rounds, between }); // prettier-ignore
const seat = (cogs: number, dancers: number, wants: Extract<Plan, { kind: 'seat' }>['wants'], belts = 0): Plan => ({ kind: 'seat', cogs, dancers, wants, belts }); // prettier-ignore
const twist = (cogs: number, belts: number): Plan => ({ kind: 'twist', cogs, belts });
const times = (from: 1 | 2 | 3, rounds: number, often: number, lead = 0): Plan => ({ kind: 'times', from, rounds, times: often, lead }); // prettier-ignore
const tower = (ask: 'fast' | 'slow', leaves: number): Plan => ({ kind: 'tower', ask, leaves });
type Stairs = Omit<Extract<Plan, { kind: 'stairs' }>, 'kind' | 'up'>;
const down = (more: Stairs): Plan => ({ kind: 'stairs', up: false, ...more });
const up = (more: Stairs): Plan => ({ kind: 'stairs', up: true, ...more });

/** The levels by their numbers. The catalog says in which order they are played. */
const STAGES: readonly Omit<CogStage, 'stage' | 'group' | 'example'>[] = [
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
      seat(6, 1, 'both', 1),
      count(3, 2, 4, 1),
      set([4, 6], { way: true }),
      set([6], { way: true, pace: true, belt: 'crossed' }),
    ],
  },
  // 15: who is not reached?
  {
    film: 'still',
    plans: [
      who('still', 4, 2, { breaks: 1 }),
      who('still', 5, 3, { breaks: 1 }),
      who('moves', 5, 3, { breaks: 2 }),
      who('still', 6, 4, { breaks: 1 }),
      who('moves', 7, 4, { breaks: 2 }),
    ],
  },
  // 16: the hamster looks for its cog
  {
    film: 'seat',
    plans: [seat(3, 1, 'way'), seat(4, 1, 'way'), seat(5, 1, 'way'), seat(5, 2, 'way'), seat(7, 2, 'way')], // prettier-ignore
  },
  // 17: belts to cross
  { film: 'twist', plans: [twist(4, 1), twist(4, 2), twist(5, 2), twist(5, 3), twist(6, 3)] },
  // 18: exactly so often
  {
    film: 'times',
    plans: [times(2, 1, 2), times(1, 2, 1), times(2, 3, 2), times(3, 2, 3, 1), times(3, 1, 3, 1)],
  },
  // 19: a small cog on a big one
  { film: 'tower', plans: [tower('fast', 1), tower('slow', 1), tower('fast', 2), tower('slow', 2), tower('fast', 3)] }, // prettier-ignore
  // 20: fast, and once more faster
  {
    film: 'stairs',
    plans: [
      down({ from: 2, top: 1, low: 2, to: 1, rounds: 1 }),
      down({ from: 3, top: 1, low: 2, to: 1, rounds: 1 }),
      up({ from: 1, low: 2, top: 1, to: 2, rounds: 4 }),
      down({ from: 3, top: 1, low: 3, to: 3, rounds: 1 }),
      up({ from: 3, low: 3, top: 1, to: 3, rounds: 6 }),
      down({ from: 3, top: 1, low: 3, to: 1, rounds: 1 }),
    ],
  },
];

export const cogStages = stagesFrom<CogStage>(
  cogLevels,
  STAGES.map((stage, n) => ({ ...stage, stage: n + 1 })),
);
export const cogStage = (id: string | null | undefined): CogStage | undefined =>
  cogStages.find(({ stage }) => id === `cog-${stage}`);
export const boardsOf = ({ plans }: CogStage, random: () => number): readonly Board[] =>
  plans.map((plan) => buildBoard(plan, random));
