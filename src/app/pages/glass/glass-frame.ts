import type { Customer } from './glass-levels';
import {
  type GlassGrid,
  type MirrorLine,
  type Placement,
  placedQuarters,
  quarterPoints,
  type Tower,
} from './glass-shapes';
import type { SolidPicture } from './solid-picture';
import type { SolidId } from './solid-shapes';

/** Glass colours 1 to 5: ruby, amber, sky, leaf and violet. Index 0 is clear glass. */
export const GLASS = ['#f4f1ea', '#e0445f', '#f2a227', '#3d9be0', '#47b25a', '#9160d8'] as const;
/** Light tints of the same colours, for clear glass and edges. */
export const GLASS_LIGHT = [
  '#fbf8f1',
  '#f7b3c0',
  '#fbd79a',
  '#a9d4f5',
  '#a7e0b0',
  '#cdb4f1',
] as const;
/** Colours glass pieces take, one per piece in the order they lie in the tray. */
export const PIECE_GLASS = [1, 3, 2, 4, 5, 1, 3] as const;
/** The rainbow a streak turns the glass into. */
export const RAINBOW = ['#e0445f', '#f2a227', '#f5d33b', '#47b25a', '#3d9be0', '#9160d8'] as const;

/** A finished window or tower, as the gallery keeps it and the scenes draw it. */
export type GlassArt =
  | { readonly kind: 'grid'; readonly grid: GlassGrid; readonly line?: MirrorLine }
  | {
      readonly kind: 'pieces';
      readonly rows: readonly string[];
      readonly pieces: readonly Placement[];
    }
  | { readonly kind: 'tower'; readonly tower: Tower }
  | { readonly kind: 'solid'; readonly solid: SolidId };

export type GlassMode = 'window' | 'tower' | 'solid';

/** What the workshop scene draws: plain state from the game, never decisions. */
export interface GlassFrame {
  /** A window on the wall, a crystal tower on the turntable, or a glass solid on the bench. */
  readonly mode: GlassMode;
  /** Which task of the commission this is, so the scene starts each one fresh. */
  readonly task: number;
  /** The window as it stands now: what the child glazed or laid so far. */
  readonly art: GlassArt | null;
  /** The game's own board draws the window frame, so the scene leaves the wall empty there. */
  readonly framed: boolean;
  /** Sunlight shines through the finished window. */
  readonly fired: boolean;
  readonly rainbow: boolean;
  /** The mirror line glows after a slip. */
  readonly lineGlow: boolean;
  /** The tower on the turntable (for building: what stands so far). */
  readonly tower: Tower | null;
  /** The tallest the tower on the turntable will get, so the camera frames it once. */
  readonly reach: number;
  /**
   * Squares of a right tower that stand differently from the pictures' own tower, shown in gold.
   * Empty until the tower is right.
   */
  readonly own: readonly number[];
  /** The tower stands in a glass box that wants filling: what was there before. Else null. */
  readonly boxed: Tower | null;
  /** Quarter turns of the turntable. */
  readonly turn: number;
  /** The child plays with a timer: the time track is over the top of the picture. */
  readonly timed: boolean;
  /** Share of the kiln's fire left, 0 once it is out; null with no timer and once fired. */
  readonly kiln: number | null;
  readonly customer: Customer;
  /** Windows hanging in the gallery, newest last. */
  readonly gallery: readonly GlassArt[];
  readonly finished: boolean;
  /** Counters that go up once per event, so the scene can play a burst. */
  readonly fires: number;
  readonly hums: number;
  readonly clinks: number;
  /**
   * The solids as they stand and move right now, read once per frame drawn, so sixty steps a
   * second never go through the game itself.
   */
  readonly solids: () => SolidPicture | null;
}

/** What the time track takes off the top of a picture this high, in pixels. */
export const trackInset = (height: number): number => (height < 340 ? 44 : 52);

/** Paints a window or tower picture onto a 2D canvas, for textures and thumbnails. */
export function paintArt(
  context: CanvasRenderingContext2D,
  art: GlassArt,
  width: number,
  height: number,
  rainbow = false,
  /** For light on the floor: clear glass and the space around stay dark. */
  light = false,
) {
  context.clearRect(0, 0, width, height);
  const clear = light ? '#00000000' : GLASS[0];
  if (art.kind === 'tower' || art.kind === 'solid') return;
  const lead = '#3a3150';
  if (art.kind === 'grid') {
    const { w, h, cells } = art.grid;
    const size = Math.min(width / w, height / h);
    const x0 = (width - size * w) / 2;
    const y0 = (height - size * h) / 2;
    cells.forEach((cell, index) => {
      const x = x0 + (index % w) * size;
      const y = y0 + Math.floor(index / w) * size;
      context.fillStyle =
        rainbow && cell ? RAINBOW[(index + cell) % RAINBOW.length] : cell ? GLASS[cell] : clear;
      context.fillRect(x, y, size, size);
    });
    context.strokeStyle = lead;
    context.lineWidth = Math.max(2, size * 0.08);
    for (let col = 0; col <= w; col++)
      line(context, x0 + col * size, y0, x0 + col * size, y0 + h * size);
    for (let row = 0; row <= h; row++)
      line(context, x0, y0 + row * size, x0 + w * size, y0 + row * size);
    return;
  }
  const w = Math.max(...art.rows.map((row) => row.length));
  const h = art.rows.length;
  const size = Math.min(width / w, height / h);
  const x0 = (width - size * w) / 2;
  const y0 = (height - size * h) / 2;
  context.fillStyle = clear;
  context.fillRect(0, 0, width, height);
  context.lineJoin = 'round';
  context.lineWidth = Math.max(2, size * 0.06);
  context.strokeStyle = lead;
  art.pieces.forEach((piece, index) => {
    const quarters = pieceQuarters(piece);
    context.beginPath();
    for (const points of quarters) {
      points.forEach(([px, py], i) =>
        i
          ? context.lineTo(x0 + px * size, y0 + py * size)
          : context.moveTo(x0 + px * size, y0 + py * size),
      );
      context.closePath();
    }
    context.fillStyle = rainbow
      ? RAINBOW[index % RAINBOW.length]
      : GLASS[PIECE_GLASS[index % PIECE_GLASS.length]];
    context.fill();
  });
}

function line(context: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();
}

/** Triangles of a placed piece, as corner points in cell units. */
function pieceQuarters(piece: Placement): [number, number][][] {
  return placedQuarters(piece).map(quarterPoints);
}
