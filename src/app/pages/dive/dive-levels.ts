import type { MessageKey } from '../../core/messages';
import { stagesFrom } from '../../core/level-cards';
import { diveLevels } from './dive-cards';
export { diveLevels, TOTAL_STAGES } from './dive-cards';

// The level list is in the start bundle, for the catalog. What makes and judges the dives is in
// `dive-tasks.ts`, which loads with the game.

/** Both ends included. */
export type Span = readonly [number, number];
export type Unit = 1000 | 100 | 10 | 1;

/** How one dive of a level is made. All depths are in metres. */
export type Recipe =
  /** The boat hangs beside the rope: how deep is it? Every `tick` metres there is a mark. Four or
      five steps instead of ten: how much is one here? */
  | {
      readonly kind: 'read';
      readonly within: Span;
      readonly span: number;
      readonly tick: number;
    }
  /** Bring the boat to a depth on such a rope. */
  | {
      readonly kind: 'steer';
      readonly within: Span;
      readonly span: number;
      readonly tick: number;
    }
  /** A depth in pieces, "5 ones, 3 thousands": which number is it? `gaps`: places with nothing.
      `many`: a piece of more than nine, on top of a bigger one ("3 hundreds, 14 tens") or in place
      of it ("34 tens, 5 ones"). */
  | {
      readonly kind: 'map';
      readonly digits: 3 | 4;
      readonly gaps: 0 | 1 | 2;
      readonly many?: 'over' | 'whole';
    }
  /** Pump the boat down or up in thousands, hundreds, tens and ones. `tight`: only the clever way
      has air enough. */
  | {
      readonly kind: 'pumps';
      readonly start: Span;
      readonly goal: Span;
      readonly units: readonly Unit[];
      readonly tight?: boolean;
    }
  /** How far is it from the boat to the station? The rope begins somewhere in `from`; boat and
      station hang at whole `steps` of metres. */
  | {
      readonly kind: 'way';
      readonly from: Span;
      readonly span: 1000 | 2000;
      readonly steps: readonly [boat: 100 | 10, station: 100 | 10];
      readonly up?: boolean;
    }
  /** Which station is nearest? `seen`: the rope shows the way between the two stations. */
  | {
      readonly kind: 'near';
      readonly unit: 10 | 100 | 1000;
      readonly within: Span;
      readonly seen?: boolean;
    }
  /** One station and four animals: which of them live nearest to it? `seen`: the rope has a mark in
      the middle between two stations. */
  | {
      readonly kind: 'visit';
      readonly unit: 100 | 1000;
      readonly within: Span;
      readonly seen?: boolean;
    }
  /** From the surface down: who lives where? `close`: the same digits in other places. */
  | {
      readonly kind: 'order';
      readonly count: 3 | 4;
      readonly within: Span;
      readonly close?: boolean;
    }
  /** A rope without marks: about where is it? `exact`: any number, not only whole ones. */
  | { readonly kind: 'guess'; readonly to: 1000 | 10000; readonly exact?: boolean };
export type TaskKind = Recipe['kind'];

export interface DiveStage {
  readonly stage: number;
  readonly group: MessageKey;
  /** The dives of a round; the last one finds the animal of the level and pays double. */
  readonly turns: readonly Recipe[];
  /** The turns before the last come in any order. */
  readonly mixed?: boolean;
  readonly example: string;
  readonly masteryStars: 2 | 3;
}

const TO_1000: Span = [0, 1000];
const TO_10000: Span = [0, 10000];
const HTO: readonly Unit[] = [100, 10, 1];
const ALL: readonly Unit[] = [1000, 100, 10, 1];

const read = (within: Span, span: number, tick: number): Recipe => ({
  kind: 'read',
  within,
  span,
  tick,
});
const steer = (within: Span, span: number, tick: number): Recipe => ({
  kind: 'steer',
  within,
  span,
  tick,
});
const map = (digits: 3 | 4, gaps: 0 | 1 | 2): Recipe => ({ kind: 'map', digits, gaps });
const many = (many: 'over' | 'whole', digits: 3 | 4, gaps: 0 | 1 | 2): Recipe => ({
  kind: 'map',
  digits,
  gaps,
  many,
});
const way = (
  from: Span,
  span: 1000 | 2000,
  boat: 100 | 10,
  station: 100 | 10,
  up = false,
): Recipe => ({ kind: 'way', from, span, steps: [boat, station], up });
const visit = (unit: 100 | 1000, within: Span, seen = false): Recipe => ({
  kind: 'visit',
  unit,
  within,
  seen,
});
const pumps = (start: Span, goal: Span, units: readonly Unit[], tight = false): Recipe => ({
  kind: 'pumps',
  start,
  goal,
  units,
  tight,
});
const near = (unit: 10 | 100 | 1000, within: Span, seen = false): Recipe => ({
  kind: 'near',
  unit,
  within,
  seen,
});
const order = (count: 3 | 4, within: Span, close = false): Recipe => ({
  kind: 'order',
  count,
  within,
  close,
});
const guess = (to: 1000 | 10000, exact = false): Recipe => ({ kind: 'guess', to, exact });

export const diveStages = stagesFrom<DiveStage>(diveLevels, [
  {
    stage: 1,
    turns: [
      read(TO_1000, 1000, 100),
      read(TO_1000, 1000, 100),
      read(TO_1000, 1000, 50),
      read([100, 900], 100, 10),
      read([100, 900], 100, 10),
      read([100, 900], 100, 10),
    ],
    masteryStars: 2,
  },
  {
    stage: 2,
    turns: [
      steer(TO_1000, 1000, 100),
      steer(TO_1000, 1000, 50),
      steer([100, 900], 100, 10),
      steer([100, 900], 100, 10),
      steer([100, 900], 100, 5),
      steer([100, 900], 100, 5),
    ],
    masteryStars: 2,
  },
  {
    stage: 3,
    turns: [
      pumps([0, 0], [130, 240], [100, 10]),
      pumps([0, 0], [311, 432], HTO),
      pumps([0, 0], [203, 405], HTO),
      pumps([200, 300], [520, 640], [100, 10]),
      pumps([400, 500], [121, 243], HTO),
    ],
    masteryStars: 2,
  },
  {
    stage: 4,
    turns: [
      read(TO_10000, 10000, 1000),
      read(TO_10000, 10000, 500),
      read([1000, 9000], 1000, 100),
      read([1000, 9000], 1000, 100),
      read([1000, 9000], 1000, 50),
      read([1000, 9000], 100, 10),
    ],
    masteryStars: 2,
  },
  {
    stage: 5,
    turns: [
      steer(TO_10000, 10000, 500),
      steer([1000, 9000], 1000, 100),
      steer([1000, 9000], 1000, 100),
      steer([1000, 9000], 1000, 50),
      steer([1000, 9000], 100, 10),
      steer([1000, 9000], 100, 10),
    ],
    masteryStars: 2,
  },
  {
    stage: 17,
    turns: [
      read(TO_1000, 1000, 250),
      read([1000, 9000], 1000, 200),
      steer([1000, 9000], 1000, 250),
      read([1000, 9000], 100, 20),
      steer([1000, 9000], 100, 25),
      read([2000, 10000], 2000, 400),
    ],
    masteryStars: 2,
  },
  {
    stage: 6,
    turns: [map(3, 0), map(4, 0), map(3, 1), map(4, 1), map(4, 1), map(4, 2)],
    masteryStars: 2,
  },
  {
    stage: 7,
    turns: [
      pumps([0, 0], [2100, 3300], [1000, 100]),
      pumps([0, 0], [1210, 3240], ALL),
      pumps([0, 0], [2003, 4030], ALL),
      pumps([1200, 2300], [4300, 5500], [1000, 100, 10]),
      pumps([4000, 6000], [1210, 2340], ALL),
    ],
    masteryStars: 2,
  },
  {
    stage: 18,
    turns: [
      many('whole', 3, 1),
      many('over', 3, 1),
      many('whole', 4, 1),
      many('over', 4, 2),
      many('over', 4, 1),
      many('over', 4, 0),
    ],
    masteryStars: 2,
  },
  {
    stage: 8,
    turns: [
      pumps([0, 0], [80, 90], [100, 10], true),
      pumps([0, 0], [180, 190], [100, 10], true),
      pumps([0, 0], [800, 900], [1000, 100], true),
      pumps([0, 0], [1900, 2900], [1000, 100, 10], true),
      pumps([900, 990], [1100, 1210], ALL, true),
      pumps([0, 0], [2980, 3990], ALL, true),
    ],
    masteryStars: 2,
  },
  {
    stage: 19,
    turns: [
      way([0, 0], 1000, 100, 100),
      way([1500, 8500], 1000, 100, 100),
      way([1500, 8500], 1000, 100, 100, true),
      way([1000, 8000], 2000, 100, 100),
      way([1500, 8500], 1000, 10, 100),
      way([1500, 8500], 1000, 10, 10),
    ],
    masteryStars: 2,
  },
  {
    stage: 9,
    turns: [
      near(100, [100, 900], true),
      near(100, [100, 900], true),
      near(1000, [1000, 9000], true),
      near(1000, [1000, 9000], true),
      near(1000, [1000, 9000]),
      near(1000, [1000, 9900]),
      near(1000, [1000, 9900]),
    ],
    masteryStars: 2,
  },
  {
    stage: 10,
    turns: [
      near(100, [1000, 9000], true),
      near(100, [1000, 9000], true),
      near(100, [1000, 9000]),
      near(100, [1000, 9000]),
      near(10, [1000, 9000], true),
      near(100, [1950, 9990]),
      near(100, [1950, 9990]),
    ],
    masteryStars: 2,
  },
  {
    stage: 11,
    mixed: true,
    turns: [
      near(10, [1000, 9900]),
      near(100, [1000, 9900]),
      near(1000, [1000, 9900]),
      near(10, [1000, 9900]),
      near(100, [1000, 9900]),
      near(1000, [1000, 9900]),
      near(100, [1950, 9990]),
    ],
    masteryStars: 2,
  },
  {
    stage: 20,
    turns: [
      visit(1000, [2000, 9000], true),
      visit(1000, [2000, 9000], true),
      visit(100, [1200, 9800], true),
      visit(1000, [2000, 9000]),
      visit(100, [1200, 9800]),
      visit(100, [1200, 9800]),
    ],
    masteryStars: 2,
  },
  {
    stage: 12,
    turns: [
      order(3, [100, 990]),
      order(3, [100, 990], true),
      order(3, [600, 4000]),
      order(4, [1000, 9900]),
      order(4, [1000, 9900]),
    ],
    masteryStars: 2,
  },
  {
    stage: 13,
    turns: [
      order(3, [200, 990], true),
      order(3, [1000, 9900], true),
      order(4, [1000, 9900], true),
      order(4, [1000, 9900], true),
      order(4, [1000, 9900], true),
    ],
    masteryStars: 2,
  },
  {
    stage: 14,
    turns: [
      guess(1000),
      guess(1000),
      guess(1000),
      guess(1000, true),
      guess(1000, true),
      guess(1000, true),
    ],
    masteryStars: 2,
  },
  {
    stage: 15,
    turns: [
      guess(10000),
      guess(10000),
      guess(10000),
      guess(10000, true),
      guess(10000, true),
      guess(10000, true),
    ],
    masteryStars: 2,
  },
  {
    stage: 16,
    mixed: true,
    turns: [
      read([1000, 9000], 1000, 50),
      many('over', 4, 1),
      way([1500, 8500], 1000, 10, 100),
      near(100, [1950, 9900]),
      order(4, [1000, 9900], true),
      guess(10000, true),
      pumps([0, 0], [1980, 3990], ALL, true),
    ],
    masteryStars: 3,
  },
]);

export function diveStage(id: string | null | undefined): DiveStage | undefined {
  return diveStages.find((stage) => `dive-${stage.stage}` === id);
}
export const divePosition = (stage: DiveStage): number => diveStages.indexOf(stage) + 1;
