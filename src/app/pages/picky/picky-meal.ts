import { FLY, type Meal, TASTES } from './picky-frame';
import { flight, mouthOf, type PickyLayout, type Spot } from './picky-layout';
import type { Gaze, Mouth } from './picky-bits';

// What happens when something is served, by the time since then. The 3D world plays it; the flat
// scene shows the same moments with CSS.

/** Chewing, or pulling a face. */
export const CHEWS = 1.1;
/** Somebody who was left out gets it after all. */
const AGAIN = FLY + TASTES * 0.7;
const has = (who: number, n: number) => !!(who & (n + 1));

export interface Bite extends Spot {
  readonly size: number;
  readonly turn: number;
}
/** Where the thing is on its way to this monster, or on its way back; null when it is not to be seen. */
export function biteAt(meal: Meal, at: PickyLayout, guest: number, t: number): Bite | null {
  const { to, who, place } = meal;
  const from = at.places[place];
  if (!from || t < 0) return null;
  const mouth = mouthOf(at, guest);
  const [tastes, likes] = [has(to, guest), has(who, guest)];
  if (!tastes && !likes) return null;
  const start = tastes ? 0 : AGAIN;
  const share = (t - start) / FLY;
  if (share < 0) return null;
  if (share < 1)
    return { ...flight(from, mouth, share), size: 1 - Math.max(0, share - 0.6) * 1.4, turn: 0 };
  if (likes) return null;
  // Out it comes again, over the table and away.
  const out = (t - FLY - 0.16) / TASTES;
  if (out < 0 || out > 1) return null;
  const side = guest ? 1 : -1;
  const down = { x: mouth.x + side * 1.5, y: at.places.at(-1)!.y + 1.6 };
  return { ...flight(mouth, down, out, 1.1), size: 0.5 + out * 0.4, turn: side * out * 7 };
}
/** Nobody was to have it, and nobody wants it: off it goes. */
export function awayAt(from: Spot, n: number, t: number, seconds: number): Bite | null {
  const share = t / seconds;
  if (share >= 1) return null;
  const s = Math.max(0, share);
  return {
    x: from.x + (n % 2 ? 0.5 : -0.5) * s,
    y: from.y - Math.sin(s * Math.PI) * 0.35 + s * s * 4,
    size: 1 - s * 0.3,
    turn: (n % 2 ? 1 : -1) * s * 2.4,
  };
}
export interface Face {
  readonly gaze: Gaze;
  readonly mouth: Mouth;
  /** 0 to 1: how much it shakes its head, and how much it chews. */
  readonly shakes: number;
  readonly chews: number;
}
/** What the face of this monster does at that time. Null: nothing special. */
export function faceAt(meal: Meal, guest: number, t: number): Face | null {
  const { to, who } = meal;
  const [tastes, likes] = [has(to, guest), has(who, guest)];
  if (!tastes && !likes) return null;
  const since = t - (tastes ? 0 : AGAIN);
  if (since < 0 || since > FLY + CHEWS) return null;
  if (since < FLY) return { gaze: 'open', mouth: 'open', shakes: 0, chews: 0 };
  const s = (since - FLY) / CHEWS;
  const fades = Math.sin(Math.min(1, s) * Math.PI);
  return likes
    ? { gaze: 'glad', mouth: 'chew', shakes: 0, chews: fades }
    : { gaze: 'shut', mouth: 'bah', shakes: fades, chews: 0 };
}
/** From here on it can be seen whether it was good. */
export const KNOWN = FLY + 0.12;
