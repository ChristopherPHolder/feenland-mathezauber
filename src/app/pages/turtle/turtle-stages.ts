import type { Random } from '../../core/random';
import {
  type Field,
  type Land,
  LANDS,
  type Sea,
  type Shell,
  type Spot,
  type Tile,
  tilesFrom,
  type Wish,
} from './turtle-land';
import type { Mind } from './turtle-mind';
import { MINDS } from './turtle-mind';

/** How the animals of a landscape are asked for when the shell is full. */
export type Harvest =
  /** They hopped out while the land grew; at the end they are added up. */
  | 'add'
  /** "5 fields × 2 houses" is written out. */
  | 'shown'
  /** The child finds fields and houses in the land itself. */
  | 'find';

export interface TurtleStage {
  readonly stage: number;
  /**
   * The shell, row by row: "." is free, "o" a stone, and a letter a field that is there from the
   * start with its house (m f l s h: meadow, forest, lake, sand, mountain).
   */
  readonly shell: readonly string[];
  readonly sea: Sea;
  readonly harvest: Harvest;
  readonly wishes: readonly Wish[];
  /** Who builds beside the child from the same tiles. */
  readonly rival: Mind | null;
}

const LETTERS: Readonly<Record<string, Land>> = {
  m: 'meadow',
  f: 'forest',
  l: 'lake',
  s: 'sand',
  h: 'mountain',
};
const THREE = LANDS.slice(0, 3);
const FOUR = LANDS.slice(0, 4);

/** No houses from the sea; they all stand on the shell already. */
const BARE = [1];
const FEW = [0.5, 0.5];
const SOME = [0.42, 0.4, 0.18];
const MANY = [0.36, 0.3, 0.22, 0.12];

export const OFFER = 3;

export const turtleStages: readonly TurtleStage[] = [
  {
    stage: 1,
    shell: ['....', 'f..l', '....'],
    sea: { lands: ['forest', 'lake'], houses: BARE, twins: 0.35 },
    harvest: 'add',
    wishes: [],
    rival: null,
  },
  {
    stage: 2,
    shell: ['f...', '....', '..m.', 'l...'],
    sea: { lands: THREE, houses: BARE, twins: 0.25 },
    harvest: 'add',
    wishes: [],
    rival: null,
  },
  {
    stage: 3,
    shell: ['s...f', '..o..', '..o..', 'm...l'],
    sea: { lands: FOUR, houses: BARE, twins: 0.2 },
    harvest: 'add',
    wishes: [],
    rival: null,
  },
  {
    stage: 4,
    shell: ['....', '.f..', '..l.', '....'],
    sea: { lands: FOUR, houses: FEW, twins: 0.2 },
    harvest: 'shown',
    wishes: [],
    rival: null,
  },
  {
    stage: 5,
    shell: ['.....', '.....', '..m..', '.....'],
    sea: { lands: FOUR, houses: FEW, twins: 0.2 },
    harvest: 'shown',
    wishes: [],
    rival: null,
  },
  {
    stage: 6,
    shell: ['.....', '.....', '..f..', '.....', '.....'],
    sea: { lands: FOUR, houses: SOME, twins: 0.2 },
    harvest: 'shown',
    wishes: [],
    rival: null,
  },
  {
    stage: 7,
    shell: ['.....', '.....', '..l..', '.....', '.....'],
    sea: { lands: FOUR, houses: SOME, twins: 0.2 },
    harvest: 'find',
    wishes: [],
    rival: null,
  },
  {
    stage: 8,
    shell: ['..o..', '.....', 'o.h.o', '.....', '..o..'],
    sea: { lands: LANDS, houses: SOME, twins: 0.2 },
    harvest: 'find',
    wishes: [],
    rival: null,
  },
  {
    stage: 9,
    shell: ['.....', '.....', '..h..', '.....', '.....'],
    sea: { lands: LANDS, houses: MANY, twins: 0.2 },
    harvest: 'find',
    wishes: [],
    rival: null,
  },
  {
    stage: 10,
    // Two fields from the start: with one, an odd number of spots would be left over.
    shell: ['.....', '..l..', '..m..', '.....'],
    sea: { lands: FOUR, houses: SOME, twins: 0.2 },
    harvest: 'find',
    wishes: [{ kind: 'full' }],
    rival: null,
  },
  {
    stage: 11,
    shell: ['.....', '.....', '..f..', '.....', '.....'],
    sea: { lands: FOUR, houses: SOME, twins: 0.2 },
    harvest: 'find',
    wishes: [{ kind: 'big', land: 'lake', fields: 7 }, { kind: 'full' }],
    rival: null,
  },
  {
    stage: 12,
    shell: ['....', '.m..', '..l.', '....'],
    sea: { lands: THREE, houses: FEW, twins: 0.2 },
    harvest: 'shown',
    wishes: [],
    rival: MINDS.playful,
  },
  {
    stage: 13,
    shell: ['.....', '.....', '..s..', '.....'],
    sea: { lands: FOUR, houses: SOME, twins: 0.2 },
    harvest: 'find',
    wishes: [],
    rival: MINDS.careful,
  },
  {
    stage: 14,
    shell: ['.....', '.....', '..h..', '.....', '.....'],
    sea: { lands: LANDS, houses: MANY, twins: 0.2 },
    harvest: 'find',
    wishes: [{ kind: 'full' }],
    rival: MINDS.clever,
  },
];

export const turtleStage = (id: string | null | undefined): TurtleStage | undefined =>
  turtleStages.find(({ stage }) => id === `turtle-${stage}`);

/** The shell as it is before the first tile. */
export function openShell({ shell }: Pick<TurtleStage, 'shell'>): Shell {
  const spots = shell.flatMap((row) =>
    [...row].map((one): Spot => {
      if (one === '.') return null;
      return one === 'o' ? 'stone' : ({ land: LETTERS[one]!, houses: 1 } satisfies Field);
    }),
  );
  return { cols: shell[0]!.length, rows: shell.length, spots };
}
/** More tiles than anybody can lay. */
export const seaOf = (stage: TurtleStage, random: Random): readonly Tile[] =>
  tilesFrom(stage.sea, 60, random);
