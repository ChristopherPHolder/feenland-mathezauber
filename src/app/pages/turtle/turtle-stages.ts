import type { MessageKey } from '../../core/messages';
import { stagesFrom } from '../../core/level-cards';
import type { Random } from '../../core/random';
import { turtleLevels } from './turtle-cards';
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
  /** The number of its id, not its place in the list. */
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
  /**
   * The shell, row by row: "." is free, "o" a stone, "r" a rainbow, and a letter a field that is
   * there from the start with its house (m f l s h: meadow, forest, lake, sand, mountain). On a
   * free spot with a big letter an animal waits for that landscape.
   */
  readonly shell: readonly string[];
  readonly sea: Sea;
  readonly harvest: Harvest;
  readonly wishes: readonly Wish[];
  /** Who builds beside the child from the same tiles. */
  readonly rival: Mind | null;
  /** The film that shows what is new here, where the harvest or the neighbour does not say it. */
  readonly film?: 'join' | 'guest' | 'rainbow' | 'river';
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

const RULES: readonly Omit<TurtleStage, 'group' | 'example'>[] = [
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
  {
    // Every landscape is there twice: whoever joins the two gets two animals on every field.
    stage: 15,
    film: 'join',
    shell: ['f...f', '.....', '.....', 'l...l'],
    sea: { lands: THREE, houses: BARE, twins: 0.3 },
    harvest: 'add',
    wishes: [],
    rival: null,
  },
  {
    stage: 16,
    film: 'guest',
    shell: ['.F...', '...m.', '.....', '.L.S.'],
    sea: { lands: FOUR, houses: FEW, twins: 0.2 },
    harvest: 'shown',
    wishes: [],
    rival: null,
  },
  {
    stage: 17,
    film: 'rainbow',
    shell: ['.....', '.f...', '..r..', '...l.', '.....'],
    sea: { lands: FOUR, houses: SOME, twins: 0.2 },
    harvest: 'find',
    wishes: [],
    rival: null,
  },
  {
    stage: 18,
    film: 'river',
    shell: ['.....', 'l....', '....m', '.....'],
    // Lake drifts by twice as often as anything else, so the river is a matter of planning.
    sea: { lands: [...FOUR, 'lake'], houses: SOME, twins: 0.2 },
    harvest: 'find',
    wishes: [{ kind: 'river', land: 'lake' }],
    rival: null,
  },
  {
    stage: 19,
    shell: ['.....', '.F.M.', '..r..', '.....'],
    sea: { lands: FOUR, houses: SOME, twins: 0.2 },
    harvest: 'find',
    wishes: [],
    rival: MINDS.watchful,
  },
  {
    stage: 20,
    film: 'river',
    shell: ['......', 'l..F..', '..r...', '...H..', '......'],
    sea: { lands: [...LANDS, 'lake'], houses: SOME, twins: 0.2 },
    harvest: 'find',
    wishes: [{ kind: 'river', land: 'lake' }, { kind: 'full' }],
    rival: null,
  },
];

/** The levels in the order they are played; what they are called is in `turtle-cards.ts`. */
export const turtleStages = stagesFrom<TurtleStage>(turtleLevels, RULES);

export const turtleStage = (id: string | null | undefined): TurtleStage | undefined =>
  turtleStages.find(({ stage }) => id === `turtle-${stage}`);

/** The shell as it is before the first tile. */
export function openShell({ shell }: Pick<TurtleStage, 'shell'>): Shell {
  const spots = shell.flatMap((row) =>
    [...row].map((one): Spot => {
      if (one === 'o') return 'stone';
      if (one === 'r') return 'rainbow';
      const land = LETTERS[one];
      return land ? ({ land, houses: 1 } satisfies Field) : null;
    }),
  );
  const guests = Object.fromEntries(
    [...shell.join('')].flatMap((one, at) =>
      one >= 'A' && one <= 'Z' ? [[at, LETTERS[one.toLowerCase()]!]] : [],
    ),
  );
  const open = { cols: shell[0]!.length, rows: shell.length, spots };
  return Object.keys(guests).length ? { ...open, guests } : open;
}
/** More tiles than anybody can lay. */
export const seaOf = (stage: TurtleStage, random: Random): readonly Tile[] =>
  tilesFrom(stage.sea, 60, random);
