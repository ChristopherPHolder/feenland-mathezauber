import { stagesFrom } from '../../core/level-cards';
import type { MessageKey } from '../../core/messages';
import { type Board, buildBoard, type Plan, type Theme } from './tub-boards';
import { tubLevels } from './tub-levels';

/** Which film shows how it is played. */
export type FilmKind = 'hop' | 'twins' | 'crab' | 'hollow' | 'salt' | 'rise' | 'more' | 'same' | 'wood' | 'load' | 'raft' | 'pick' | 'order' | 'move'; // prettier-ignore

export interface TubStage {
  /** The number of the level. It stays, wherever the level stands in the game. */
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
  readonly film: FilmKind;
  readonly plans: readonly Plan[];
}
const hop = (gaps: number, things: number, theme: Theme): Plan => ({ kind: 'hop', wants: 'float', gaps, things, theme }); // prettier-ignore
const crab = (gaps: number, things: number, theme: Theme): Plan => ({ kind: 'hop', wants: 'sink', gaps, things, theme }); // prettier-ignore
const rise = (take: number, pieces: number, more: Partial<Extract<Plan, { kind: 'rise' }>> = {}): Plan => ({ kind: 'rise', take, pieces, ...more }); // prettier-ignore
const raft = (seats: 2 | 3, aboard: number, crew: number, same = false): Plan => ({ kind: 'raft', seats, aboard, crew, same }); // prettier-ignore
const pick = (aboard: number, take: 1 | 2): Plan => ({ kind: 'pick', aboard, take });
const move = (crew: number): Plan => ({ kind: 'move', crew });
const load = (take: number, cargo: number, most: number, start = false): Plan => ({ kind: 'load', take, cargo, most, start }); // prettier-ignore

/** By the number of the level; `tub-levels.ts` says in which order they are played. */
const STAGES: readonly Omit<TubStage, 'stage' | 'group' | 'example'>[] = [
  { film: 'hop', plans: [hop(2, 3, 'plain'), hop(2, 4, 'plain'), hop(3, 5, 'plain'), hop(3, 5, 'plain'), hop(3, 6, 'plain')] }, // prettier-ignore
  { film: 'twins', plans: [hop(2, 4, 'twins'), hop(2, 4, 'twins'), hop(3, 6, 'twins'), hop(3, 6, 'twins'), hop(3, 6, 'twins')] }, // prettier-ignore
  { film: 'crab', plans: [crab(2, 4, 'plain'), crab(2, 4, 'twins'), crab(3, 5, 'plain'), crab(3, 6, 'twins'), crab(3, 6, 'all')] }, // prettier-ignore
  { film: 'hop', plans: [hop(2, 4, 'size'), hop(2, 5, 'size'), hop(3, 6, 'size'), hop(3, 6, 'size'), hop(3, 6, 'size')] }, // prettier-ignore
  { film: 'crab', plans: [crab(3, 6, 'size'), hop(3, 6, 'all'), crab(3, 6, 'all'), hop(4, 6, 'all'), crab(4, 6, 'all')] }, // prettier-ignore
  { film: 'rise', plans: [rise(1, 3), rise(1, 3), rise(1, 4), rise(1, 4), rise(1, 4)] },
  { film: 'more', plans: [rise(2, 3), rise(2, 3), rise(2, 4), rise(2, 4), rise(2, 4)] },
  { film: 'same', plans: [rise(1, 3, { kilos: true }), rise(1, 4, { kilos: true }), rise(2, 4, { kilos: true }), rise(2, 4, { kilos: true }), rise(2, 4, { kilos: true })] }, // prettier-ignore
  { film: 'more', plans: [rise(2, 4, { start: 1 }), rise(2, 4, { start: 2 }), rise(3, 4), rise(3, 4, { start: 1 }), rise(3, 4, { kilos: true })] }, // prettier-ignore
  { film: 'raft', plans: [raft(2, 1, 1, true), raft(2, 1, 1, true), raft(2, 1, 1), raft(3, 1, 1), raft(3, 1, 1)] }, // prettier-ignore
  { film: 'raft', plans: [raft(3, 1, 1), raft(3, 2, 1), raft(3, 2, 1), raft(3, 3, 1), raft(3, 3, 1)] }, // prettier-ignore
  { film: 'order', plans: [raft(2, 0, 2), raft(3, 0, 2), raft(3, 1, 2), raft(3, 1, 2), raft(3, 2, 2)] }, // prettier-ignore
  { film: 'order', plans: [raft(3, 0, 3), raft(3, 0, 3), raft(3, 1, 3), raft(3, 1, 3), raft(3, 0, 4)] }, // prettier-ignore
  { film: 'order', plans: [crab(4, 6, 'all'), rise(2, 4, { wood: true }), move(4), load(3, 5, 10), raft(3, 0, 4)] }, // prettier-ignore
  { film: 'hollow', plans: [hop(2, 4, 'hollow'), hop(2, 4, 'hollow'), crab(2, 4, 'hollow'), hop(3, 6, 'hollow'), hop(4, 8, 'hollow')] }, // prettier-ignore
  { film: 'salt', plans: [hop(2, 3, 'salt'), hop(2, 4, 'salt'), hop(3, 5, 'salt'), crab(2, 4, 'salt'), hop(4, 6, 'salt')] }, // prettier-ignore
  { film: 'wood', plans: [rise(1, 3, { wood: true }), rise(2, 3, { wood: true }), rise(2, 4, { wood: true }), rise(2, 4, { wood: true, start: 1 }), rise(3, 4, { wood: true })] }, // prettier-ignore
  { film: 'load', plans: [load(2, 3, 7), load(2, 4, 8), load(2, 4, 10), load(2, 4, 10, true), load(3, 5, 10)] }, // prettier-ignore
  { film: 'pick', plans: [pick(1, 1), pick(1, 1), pick(2, 1), pick(3, 1), pick(2, 2)] },
  { film: 'move', plans: [move(2), move(3), move(3), move(4), move(4)] },
];

/** The levels in the order they are played. */
export const tubStages = stagesFrom<TubStage>(
  tubLevels,
  STAGES.map((stage, n) => ({ ...stage, stage: n + 1 })),
);
export const tubStage = (id: string | null | undefined): TubStage | undefined =>
  tubStages.find(({ stage }) => id === `tub-${stage}`);
export const boardsOf = ({ plans }: TubStage, random: () => number): readonly Board[] =>
  plans.map((plan) => buildBoard(plan, random));
