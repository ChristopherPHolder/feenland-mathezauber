import { stagesFrom } from '../../core/level-cards';
import type { MessageKey } from '../../core/messages';
import { rayLevels } from './ray-cards';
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
  | 'suns'
  | 'shade'
  | 'twins'
  | 'rails'
  | 'gate'
  | 'prism';

export interface RayStage {
  /** The number in the level's id, which never changes; what a child reads is its place in the row. */
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
  readonly film: FilmKind;
  readonly plans: readonly Plan[];
}
const SMALL = { cols: 4, rows: 3 } as const;
const ROOM = { cols: 5, rows: 4 } as const;
const HALL = { cols: 6, rows: 4 } as const;
/** The biggest one, for the very end. */
const THRONE = { cols: 7, rows: 5 } as const;

const turn = (mirrors: number, more: Partial<Plan> = {}): Plan => ({ kind: 'turn', ...ROOM, mirrors, ...more }); // prettier-ignore
const guess = (mirrors: number, others: number, more: Partial<Plan> = {}): Plan => ({ kind: 'guess', ...ROOM, mirrors, others, ...more }); // prettier-ignore
const set = (mirrors: number, spare: number, more: Partial<Plan> = {}): Plan => ({ kind: 'set', ...ROOM, mirrors, spare, ...more }); // prettier-ignore
const shade = (stones: number, bats: number, suns: number, more: Partial<Plan> = {}): Plan => ({ kind: 'shade', ...ROOM, stones, bats, suns, mirrors: 0, ...more }); // prettier-ignore
const gate = (mirrors: number, gates: number, more: Partial<Plan> = {}): Plan => ({ kind: 'gate', ...ROOM, mirrors, gates, ...more }); // prettier-ignore

/** What the halls of each level are like, by its number. */
const RULES: readonly Omit<RayStage, 'group' | 'example'>[] = [
  {
    stage: 1,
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
    stage: 2,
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
    stage: 3,
    film: 'guess',
    plans: [guess(1, 2, SMALL), guess(1, 2), guess(2, 3), guess(2, 3), guess(3, 3), guess(3, 3)],
  },
  {
    stage: 4,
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
    stage: 5,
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
    stage: 6,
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
    stage: 7,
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
    stage: 8,
    film: 'guess',
    plans: [guess(3, 3), guess(4, 3), guess(4, 4, HALL), guess(5, 4, HALL), guess(5, 4, HALL)],
  },
  {
    stage: 9,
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
    stage: 10,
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
    stage: 11,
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
    stage: 12,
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
    stage: 13,
    film: 'half',
    plans: [
      turn(3, { ...HALL, halves: 1, glasses: 1, luck: 0.2 }),
      turn(3, { ...HALL, halves: 1, glasses: 2, luck: 0.2 }),
      turn(4, { ...HALL, halves: 1, glasses: 2, crystals: 1, luck: 0.2 }),
      turn(5, { ...HALL, halves: 1, glasses: 2, bats: 1, luck: 0.2 }),
    ],
  },
  {
    stage: 14,
    film: 'set',
    plans: [
      guess(6, 4, HALL),
      set(3, 3, { ...HALL, halves: 1, luck: 0.1 }),
      turn(5, { ...HALL, suns: 2, glasses: 2, bats: 1, luck: 0.2 }),
      set(4, 2, { ...HALL, halves: 1, glasses: 1, bats: 1 }),
      set(4, 2, { ...HALL, suns: 2, crystals: 1 }),
    ],
  },
  {
    stage: 15,
    film: 'shade',
    plans: [
      shade(1, 1, 2, { ...SMALL, spare: 1, luck: 0.5 }),
      shade(1, 1, 3, { spare: 2 }),
      shade(1, 2, 3, { spare: 2 }),
      shade(2, 2, 4, { spare: 2, mirrors: 1 }),
      shade(2, 3, 4, { ...HALL, spare: 2, mirrors: 1 }),
    ],
  },
  {
    stage: 16,
    film: 'twins',
    plans: [
      turn(2, { twins: 1, spare: 1, luck: 0.5 }),
      turn(3, { twins: 1 }),
      turn(4, { twins: 1, pillars: 1 }),
      turn(4, { ...HALL, twins: 2, spare: 1 }),
      turn(5, { ...HALL, twins: 2, bats: 1 }),
    ],
  },
  {
    stage: 17,
    film: 'rails',
    plans: [
      turn(1, { rails: 1, luck: 0.34 }),
      turn(2, { rails: 2 }),
      turn(2, { ...HALL, rails: 2, pillars: 1 }),
      turn(3, { ...HALL, rails: 2 }),
      turn(3, { ...HALL, rails: 3 }),
    ],
  },
  {
    stage: 18,
    film: 'gate',
    plans: [
      gate(1, 3, { ...SMALL, spare: 1 }),
      gate(2, 3, { spare: 1 }),
      gate(2, 4, { spare: 1, bats: 1 }),
      gate(3, 4, { spare: 1, crystals: 1 }),
      gate(3, 5, { ...HALL, spare: 2, bats: 1 }),
    ],
  },
  {
    stage: 19,
    film: 'prism',
    plans: [
      turn(2, { prisms: 1, fans: 2, luck: 0.5 }),
      turn(2, { ...HALL, prisms: 1, fans: 3 }),
      turn(3, { ...HALL, prisms: 1, fans: 3 }),
      turn(4, { ...HALL, prisms: 1, fans: 3 }),
      turn(4, { ...HALL, prisms: 1, fans: 2, bats: 1 }),
    ],
  },
  {
    stage: 20,
    film: 'prism',
    plans: [
      gate(4, 5, { ...HALL, spare: 1, crystals: 1, bats: 1 }),
      turn(4, { ...HALL, twins: 1, rails: 2 }),
      shade(3, 4, 5, { ...HALL, spare: 2, mirrors: 2, luck: 0.1 }),
      turn(4, { ...HALL, prisms: 1, fans: 3, rails: 1, twins: 1, luck: 0.2 }),
      turn(6, { ...THRONE, prisms: 1, fans: 3, twins: 2, rails: 1, crystals: 1, luck: 0.1 }),
    ],
  },
];

export const rayStages: readonly RayStage[] = stagesFrom<RayStage>(rayLevels, RULES);
export const rayStage = (id: string | null | undefined): RayStage | undefined =>
  rayStages.find(({ stage }) => id === `ray-${stage}`);
export const boardsOf = ({ plans }: RayStage, random: () => number): readonly Board[] =>
  plans.map((plan) => buildBoard(plan, random));
