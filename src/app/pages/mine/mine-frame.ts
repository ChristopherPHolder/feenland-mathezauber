import type { OrderKind, Piles, Place } from './mine-math';
import type { TreasureKind } from './mine-levels';

export type MinePhase = 'work' | 'answer' | 'sent' | 'complete';

/** Help on screen: a pile's bin wobbles (built wrong) or a pile shimmers (fuse it, crack it). */
export interface MineHelp {
  readonly kind: 'none' | 'wobble' | 'shimmer';
  readonly place: Place;
}

export const NO_HELP: MineHelp = { kind: 'none', place: 0 };

/**
 * What the mine scenes draw: plain state from the game, never decisions. The 3D cave and the
 * flat fallback both read it. Piles are ones first (gems, bars, blocks).
 */
export interface MineFrame {
  /** Which order of the round this is, so a scene starts each order fresh. */
  readonly order: number;
  readonly kind: OrderKind;
  /** How many piles the level's cart uses: bars and gems, blocks too, or a giant crystal too. */
  readonly places: 2 | 3 | 4;
  /** The cart in front, as the child has filled, fused, cracked and paid it. */
  readonly cart: Piles;
  /** Adding: what the second cart still holds, before it is poured. */
  readonly other: Piles | null;
  /** The pile being poured or paid right now. */
  readonly column: Place | null;
  /** The gems fade to digits: each pile shows as a number. */
  readonly digits: boolean;
  /** On paper: a cloth lies over the carts. */
  readonly covered: boolean;
  /** The pile the child has lifted the cloth from for a moment, or null. */
  readonly peek: Place | null;
  /** Rounding: the shelves in a row (or the numbers to put in line), and the one the cart rolled to once sent. */
  readonly shelves: readonly number[] | null;
  readonly shelf: number | null;
  /** Numbers in a line: those already taken from their shelves, in order. */
  readonly lined: readonly number[];
  readonly phase: MinePhase;
  readonly treasure: TreasureKind;
  readonly royal: boolean;
  /** The mother lode: the crystal walls sparkle while points are doubled. */
  readonly lode: boolean;
  /** The lantern's oil left, 1 full to 0 out; null when the child plays without a lantern. */
  readonly time: number | null;
  readonly help: MineHelp;
  /** Treasures in Moss's treasure room, over every visit: the cave's shelf fills up. */
  readonly room: number;
  /** Counters that go up once per event, so a scene can play it once. */
  readonly taps: number;
  readonly fuses: number;
  readonly cracks: number;
  readonly pours: number;
  readonly pays: number;
  readonly sends: number;
  readonly bumps: number;
  readonly slips: number;
  readonly outs: number;
  /** The pile of the latest tap, fuse, crack, pour or pay. */
  readonly lastPlace: Place;
}

/** Where an item sits in the flat scene's cart, in SVG units. */
export interface PileItem {
  readonly kind: 'gem' | 'bar' | 'block' | 'crystal';
  readonly place: Place;
  readonly x: number;
  readonly y: number;
  /** Which item of its pile this is, counting from 0. */
  readonly index: number;
}

/** Item size in each pile's own grid: gems in rows of five, bars side by side, blocks stacked. */
export const PILE_GRID = {
  gem: { across: 5, dx: 13, dy: 13 },
  bar: { across: 10, dx: 8, dy: 46 },
  block: { across: 5, dx: 15, dy: 15 },
  crystal: { across: 1, dx: 0, dy: 40 },
} as const;

const KINDS = ['gem', 'bar', 'block', 'crystal'] as const;

/**
 * Lays out a cart's piles inside compartments of the given width: blocks left, bars middle,
 * gems right, like the digits of a number. A gap after every fifth gem keeps the rows of five
 * easy to see (never colour alone).
 */
export function pileItems(piles: Piles, places: 2 | 3 | 4, width: number): PileItem[] {
  const room = width / places;
  const items: PileItem[] = [];
  for (let place = 0 as Place; place < places; place++) {
    const kind = KINDS[place];
    const grid = PILE_GRID[kind];
    const column = places - 1 - place;
    const across = Math.min(grid.across, Math.max(1, piles[place]));
    const span = (across - 1) * grid.dx + (kind === 'bar' && across > 5 ? 3 : 0);
    const left = column * room + (room - span) / 2;
    for (let index = 0; index < piles[place]; index++) {
      const row = Math.floor(index / grid.across);
      const at = index % grid.across;
      items.push({
        kind,
        place,
        index,
        x: left + at * grid.dx + (kind === 'bar' && at >= 5 ? 3 : 0),
        y: -row * grid.dy,
      });
    }
  }
  return items;
}

export const PILE_COLORS = {
  gem: '#e2467c',
  bar: '#3d8fe0',
  block: '#8a5cc7',
  crystal: '#e0a21c',
} as const;
