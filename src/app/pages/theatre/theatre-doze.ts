import { smooth } from '../../shared/three/motion';
import { turnOf } from '../../shared/three/time-gone';

/**
 * Who of the row falls asleep when: the seat's turn, from the left. The outer seats, which a
 * narrow picture cuts off, come in between, so that everywhere somebody nods off all the time.
 */
export const TURNS = [2, 0, 4, 6, 1, 3, 5] as const;
/** Each one shares this part of its time with the next. */
const SHARED = 0.6;
/** In this first part of its turn a guest puts the nightcap on; then the head sinks. */
const CAP_ON = 0.3;

export interface Doze {
  /** How far the nightcap is on. */
  readonly cap: number;
  /** How far the head has sunk: 0 awake, 1 fast asleep. */
  readonly sunk: number;
  /** How much the head still nods and starts up again. */
  readonly nods: number;
}

/** How deep the guest whose turn is `turn` of `count` sleeps when this much time has gone. */
export function dozeOf(gone: number, turn: number, count: number): Doze {
  const k = turnOf(gone, turn, count, 1 + SHARED);
  const way = Math.max(0, (k - CAP_ON) / (1 - CAP_ON));
  return { cap: smooth(Math.min(1, k / CAP_ON)), sunk: smooth(way), nods: Math.sin(way * Math.PI) };
}

/** Seconds the sleeping row takes for one breath. */
const BREATH = 3.4;

/** How full of air they are when all of them snore together: in, then a longer out. */
export function snoreAt(t: number): number {
  const way = (t / BREATH) % 1;
  return smooth(way < 0.4 ? way / 0.4 : (1 - way) / 0.6);
}
