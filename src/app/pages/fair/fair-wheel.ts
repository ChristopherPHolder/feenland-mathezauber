import type { Stall } from './fair-layout';

/**
 * The big wheel that rises behind Rosa's stall while the lantern burns: its spokes of lamps go out
 * one after another, now here, now there. So it gets darker everywhere, whatever stands before it.
 */
export const SPOKES = 13;
/** Lamps along a spoke, and on the rim from one cabin to the next. */
const ALONG = 6;
const RIM = 2;
/** The first and the last spoke lie a little under the horizon. */
const FROM = Math.PI + 0.06;
const TO = -0.06;

export interface WheelPlace {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}
/** The hub is just over the counter; the wheel is as big as the night under the awning allows. */
export function placeBigWheel({ inner, counter, top, shown }: Stall): WheelPlace {
  const y = counter + 0.3;
  return { x: 0, y, r: Math.min(top - y - 0.5, inner * 0.62, shown.width * 0.5) };
}
export const spokeAngle = (n: number): number => FROM + ((TO - FROM) * n) / (SPOKES - 1);

export interface Lamp {
  /** From the hub, in radii of the wheel; y goes up. */
  readonly x: number;
  readonly y: number;
  readonly size: number;
  /** The spoke it belongs to. */
  readonly spoke: number;
  /** On the outer end: the lamp of a cabin. */
  readonly cabin: boolean;
}
export const LAMPS: readonly Lamp[] = Array.from({ length: SPOKES }, (_, spoke) => {
  const at = (turn: number, r: number) => ({ x: Math.cos(turn) * r, y: Math.sin(turn) * r });
  const turn = spokeAngle(spoke);
  const step = (TO - FROM) / (SPOKES - 1);
  return [
    ...Array.from({ length: ALONG }, (_, n) => ({
      ...at(turn, 0.24 + (n / ALONG) * 0.74),
      size: 0.016 + n * 0.001,
      spoke,
      cabin: false,
    })),
    { ...at(turn, 1), size: 0.034, spoke, cabin: true },
    // The last cabin has no rim behind it.
    ...Array.from({ length: spoke < SPOKES - 1 ? RIM : 0 }, (_, n) => ({
      ...at(turn + (step * (n + 1)) / (RIM + 1), 1),
      size: 0.018,
      spoke,
      cabin: false,
    })),
  ];
}).flat();

/** When it is the turn of each spoke: 0 goes out first. */
export const TURNS: readonly number[] = Array.from({ length: SPOKES }, (_, spoke) => (spoke * 8 + 3) % SPOKES); // prettier-ignore
/** Whether a spoke still shines when this share of the time has gone. */
export const spokeLit = (spoke: number, gone: number): boolean =>
  gone < (TURNS[spoke]! + 1) / SPOKES;
/** The rides the child has lit go dark in turn as well, and all of them come back. */
export const ridesLit = <T>(lit: readonly T[], gone: number): readonly T[] =>
  lit.filter((_, n) => gone < (n + 1) / lit.length);
