import type { CutDir, TrayLook } from './bakery-levels';
import type { OrderPhase } from './bakery-order';

/**
 * Who comes to the counter. A dragon is one the child hatched, as a cameo, written
 * `dragon:<id>:<form>` so it comes in the form it has evolved into.
 */
export type Customer = 'fox' | 'rabbit' | 'hedgehog' | 'squirrel' | `dragon:${string}`;

/** The dragon id and form of a dragon customer, or null for an animal. */
export function dragonCustomer(customer: Customer): { id: string; stage: number } | null {
  if (!customer.startsWith('dragon:')) return null;
  const [id, stage] = customer.slice(7).split(':');
  return { id, stage: Number(stage) || 0 };
}

export const ANIMALS: readonly Customer[] = ['fox', 'rabbit', 'hedgehog', 'squirrel'];

/** What the bakery scene draws: plain state from the game, never decisions. */
export interface BakeryFrame {
  /** Which order of the round this is, so the scene starts each tray fresh. */
  readonly order: number;
  /** The tray as it lies now: rows and columns swap when it is turned. */
  readonly rows: number;
  readonly cols: number;
  readonly dir: CutDir | null;
  readonly cuts: readonly number[];
  /** The cut in the other direction, on a tray cut both ways. */
  readonly cross: number | null;
  readonly ghost: CutDir | null;
  /** How many ghost rows (or columns) there are. */
  readonly ghosts: number;
  /** How far a tray being built is filled; null when it is full. */
  readonly filled: { readonly rows: number; readonly cols: number } | null;
  /** What the mouse ate out of the corner. */
  readonly bite: { readonly rows: number; readonly cols: number } | null;
  readonly look: TrayLook;
  /** The area model's "Show the cookies" switch. */
  readonly cookies: boolean;
  /** Each piece's number once the child named it; null while it is still a question. */
  readonly values: readonly (number | null)[];
  readonly ghostValue: number | null;
  /** The piece the choices are about. */
  readonly active: number | null;
  readonly phase: OrderPhase;
  /** Where the knife rests, and the gaps that glow for the level's trick. */
  readonly knife: { readonly dir: CutDir; readonly at: number } | null;
  readonly guide: { readonly dir: CutDir; readonly gaps: readonly number[] } | null;
  /** How brown the raw cookies are from the oven timer, 0 to 1. */
  readonly browning: number;
  /** The timer ran out: the cookies came out a bit crispy. */
  readonly crispy: boolean;
  /** They bake against the oven timer, all round long: the time track lies across the top. */
  readonly timed: boolean;
  /** Share of the oven timer left (0 the tray is burnt), or null while no timer runs. */
  readonly timer: number | null;
  readonly golden: boolean;
  readonly cake: boolean;
  readonly customer: Customer;
  /** Menu board squares, 100 of them for 1 × 1 … 10 × 10: 0 empty, 1 cookie, 2 cookie and star. */
  readonly board: readonly number[];
  /** Treats in the shop window, one per bakery level finished. */
  readonly treats: number;
  readonly finished: boolean;
  /** Counters that go up once per event, so the scene can play a burst. */
  readonly chops: number;
  readonly turns: number;
  readonly rights: number;
  readonly wrongs: number;
  readonly twins: number;
  readonly bakes: number;
  readonly nibbles: number;
  readonly pulses: number;
  /** The row (or column) under the child's finger or pointer, lit so it reads as one row. */
  readonly lit: { readonly dir: CutDir; readonly index: number } | null;
  /** What the last pulse was about: one piece's rows, every piece, one row, or the ghost row. */
  readonly pulse: { readonly kind: 'rows' | 'pieces' | 'row' | 'ghost'; readonly piece: number };
}

/** The menu board square for a fact, counting from the top left. */
export const boardIndex = (rows: number, cols: number) => (rows - 1) * 10 + (cols - 1);

/** Raw dough, golden, baked and crispy cookie colours. */
export const DOUGH = ['#f7deaf', '#e9b56a', '#d08f45', '#a9692c'] as const;

/** Blends two #rrggbb colours. */
export function mixColor(from: string, to: string, share: number): string {
  const a = parseInt(from.slice(1), 16);
  const b = parseInt(to.slice(1), 16);
  const channel = (shift: number) =>
    Math.round(((a >> shift) & 255) * (1 - share) + ((b >> shift) & 255) * share);
  return `#${((channel(16) << 16) | (channel(8) << 8) | channel(0)).toString(16).padStart(6, '0')}`;
}

/** The cookie colour for a frame: it browns with the timer, and bakes golden. */
export function cookieColor(frame: Pick<BakeryFrame, 'phase' | 'browning' | 'crispy'>): string {
  if (frame.crispy) return DOUGH[3];
  if (frame.phase === 'baked') return DOUGH[2];
  return mixColor(DOUGH[0], DOUGH[1], Math.min(1, frame.browning));
}

/** Whether a place on the tray has a cookie: not where it is still empty, or bitten away. */
export function hasCookie(
  frame: Pick<BakeryFrame, 'rows' | 'cols' | 'filled' | 'bite'>,
  row: number,
  col: number,
): boolean {
  const { rows, cols, filled, bite } = frame;
  if (row >= rows || col >= cols) return false;
  if (filled) return row < filled.rows && col < filled.cols;
  return !bite || row < rows - bite.rows || col < cols - bite.cols;
}

/**
 * Where a treat stands in the shop window: its share of the shelf from the left, its shelf from
 * the bottom, and its size. Up to twelve stand four to a shelf; more of them stand closer.
 */
export function treatSpot(index: number, count: number) {
  const row = count > 12 ? 7 : 4;
  return {
    across: (index % row) / (row - 1),
    up: Math.floor(index / row),
    size: count > 12 ? 0.62 : 1,
  };
}
