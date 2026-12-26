import type { Board } from './tub-boards';
import type { TubFrame } from './tub-frame';
import { GLASS, type TubLayout } from './tub-layout';

/**
 * The bubble bath: while the time runs out, foam grows along the back of the bath, behind
 * everything that can be tapped. Where its balls are, and how big; the 3D world and the flat scene
 * draw the same heap.
 */
export interface FoamBall {
  readonly x: number;
  /** The water's edge here, and how high over it the ball is in the end. */
  readonly foot: number;
  readonly high: number;
  /** Behind each other, 0 to 1, for the 3D world. */
  readonly back: number;
  readonly size: number;
  readonly tone: 0 | 1 | 2;
}
/** White, with a little blue and a little pink. */
export const FOAM = ['#ffffff', '#e3f3fd', '#fbe9f6'] as const;
/** The bath behind the glass: its water is this much lower. */
export const BEHIND = -0.75;
const MOST = 170;

/** A number between 0 and 1 for every whole number, always the same one. */
const scatter = (n: number): number => {
  const x = Math.sin(n * 91.7 + 3.1) * 43758.5453;
  return x - Math.floor(x);
};
const soft = (k: number) => {
  const t = Math.max(0, Math.min(1, k));
  return t * t * (3 - 2 * t);
};

/** How high the foam gets here in the end, over the water. */
export function foamTop(at: TubLayout, board: Board, x: number): number {
  const { half, shelves, top } = at;
  if (board.kind === 'rise') {
    const side = GLASS / 2;
    // Never behind the glass: its lines and the water in it stay clear. Up to the step at its right.
    const clear = soft((Math.abs(x - at.glass) - side - 0.15) / 0.5);
    const full = x > at.glass ? at.ledge - BEHIND - 0.45 : 3.1 + 1.3 * soft((-x - 4.2) / 2);
    return 0.35 + (full - 0.35) * clear;
  }
  // Up to the lowest shelf, and beside the shelves higher. Without a shelf up to everybody's ears.
  const low = Math.min(3.2, ...shelves.map(({ y }) => y));
  const wide = Math.max(0, ...shelves.map(({ to }) => to));
  const beside = Math.min(top - 1.4, low + 1.5);
  const over = soft((Math.abs(x) - wide - 0.1) / 0.9);
  const out = 1 - 0.75 * soft((Math.abs(x) - half - 0.2) / 0.8);
  return (low - 0.42 + (beside - low + 0.42) * over) * out;
}

/** The whole heap, for a picture this wide. */
export function foamHeap(at: TubLayout, board: Board): readonly FoamBall[] {
  const rises = board.kind === 'rise';
  const side = rises ? at.width / at.unit / 2 + 0.6 : Math.min(at.half + 0.75, at.width / at.unit / 2 + 0.6); // prettier-ignore
  const count = Math.min(MOST, Math.round(side * 22));
  const foot = rises ? BEHIND : 0;
  return Array.from({ length: count }, (_, n) => {
    // Spread evenly along the bath and up the heap, without rows that can be seen.
    const x = (((n * 0.618034) % 1) * 2 - 1) * side;
    const level = (n + 0.5) / count;
    const size = 0.36 + 0.3 * scatter(n) * (1.15 - level * 0.6);
    const high = Math.max(0, foamTop(at, board, x) - size * 0.8) * level ** 0.8;
    return { x, foot, high, back: scatter(n * 3 + 1), size, tone: (n % 3) as 0 | 1 | 2 };
  });
}

/** How big a ball is when so much of the time is gone, and how high it lies. */
export function foamAt({ foot, high, size }: FoamBall, gone: number) {
  const k = Math.max(0, Math.min(1, gone));
  return {
    y: foot - size * 0.35 + (high + size * 0.35) * k,
    size: size * soft(k / 0.1) * (0.6 + 0.4 * k),
  };
}

/** So much of the foam is there: it goes as soon as the round is done, and stays with the shark. */
export const foamGone = (
  frame: Pick<TubFrame, 'solved' | 'late' | 'mood'>,
  evening: number,
): number => (frame.solved || frame.mood !== 'play' ? 0 : frame.late ? 1 : evening);
