/**
 * Timing curves for the treasure lock's 3D world, as pure functions of time so they test fast
 * and the world stays a thin layer that reads them each frame.
 */
import { anticipate, clamp01, easeOut } from '../../shared/three/motion';

/** Pip crouches this long before leaving the tile, then flies for `HOP_FLIGHT`. */
export const HOP_CROUCH = 0.07;
export const HOP_FLIGHT = 0.36;
/** A whole hop, crouch and flight. It lands before the game bounces Pip off a thorn. */
export const HOP_TIME = HOP_CROUCH + HOP_FLIGHT;
/** After a thorn, Pip holds its "ouch" this long before flying back. */
export const OUCH_HOLD = 0.32;
/** The chest rattles this long before the lid pops. */
export const RATTLE_TIME = 0.42;

export interface HopPose {
  /** 0 at the start tile, 1 at the end tile. */
  along: number;
  /** Height above the hop line. */
  lift: number;
  /** Stretch along Pip's height (1 at rest): squashed in the crouch, long in the air. */
  stretch: number;
  flying: boolean;
}

function hopOut(out: HopPose, along: number, lift: number, stretch: number, flying: boolean) {
  out.along = along;
  out.lift = lift;
  out.stretch = stretch;
  out.flying = flying;
  return out;
}

/**
 * Where Pip is `age` seconds into a hop that covers `span` of the dial (0..1): a crouch, an
 * eased arc that flies higher for longer hops, and a squash on landing.
 */
export function hopPose(
  age: number,
  span: number,
  out: HopPose = { along: 0, lift: 0, stretch: 1, flying: false },
): HopPose {
  if (age < HOP_CROUCH) {
    const crouch = Math.sin((clamp01(age / HOP_CROUCH) * Math.PI) / 2);
    return hopOut(out, 0, 0, 1 - 0.28 * crouch, false);
  }
  const x = clamp01((age - HOP_CROUCH) / HOP_FLIGHT);
  if (x >= 1) return hopOut(out, 1, 0, landing(age - HOP_TIME), false);
  // Leaves fast and floats in: the arc peaks a little after halfway.
  const along = easeOut(x * 0.85 + x * x * 0.15);
  const lift = Math.sin(x * Math.PI) * (0.55 + Math.min(1, span) * 2.6);
  return hopOut(out, along, lift, 1.22 - 0.22 * x, true);
}

/** The squash after landing, `age` seconds after touch-down: flat, past rest, settled. */
export function landing(age: number): number {
  if (age < 0 || age > 0.36) return 1;
  const x = age / 0.36;
  return 1 - 0.3 * Math.cos(x * Math.PI * 2.5) * (1 - x) ** 2;
}

/** How far a tile sinks `age` seconds after Pip lands on it: a clunk down and a spring back. */
export function tilePress(age: number): number {
  if (age < 0 || age > 0.45) return 0;
  const x = age / 0.45;
  return 0.09 * Math.cos(x * Math.PI * 2.5 - Math.PI * 0.1) * (1 - x) ** 2;
}

export interface ChestPose {
  /** Side-to-side rock in radians. */
  rock: number;
  /** Stretch for `squashStretch` (1 at rest). */
  stretch: number;
  /** Hop off the floor. */
  lift: number;
  /** True once the lid has been flung open. */
  popped: boolean;
}

function chestOut(out: ChestPose, rock: number, stretch: number, lift: number, popped: boolean) {
  out.rock = rock;
  out.stretch = stretch;
  out.lift = lift;
  out.popped = popped;
  return out;
}

/**
 * The chest opening, `age` seconds after the winning hop lands: it rattles harder and harder
 * while crouching (anticipation), jumps as the lid pops, and lands with a squash.
 */
export function chestOpening(
  age: number,
  calm: boolean,
  out: ChestPose = { rock: 0, stretch: 1, lift: 0, popped: false },
): ChestPose {
  if (age < 0) return chestOut(out, 0, 1, 0, false);
  if (calm) return chestOut(out, 0, 1, 0, age >= RATTLE_TIME * 0.5);
  if (age < RATTLE_TIME) {
    const x = age / RATTLE_TIME;
    return chestOut(out, Math.sin(age * 62) * 0.075 * x, 1 - 0.16 * x * x, 0, false);
  }
  const after = age - RATTLE_TIME;
  const jump = after < 0.42 ? Math.sin((after / 0.42) * Math.PI) * 0.45 : 0;
  const stretch =
    after < 0.12
      ? 0.84 + 0.42 * easeOut(after / 0.12)
      : after < 0.42
        ? 1.26 - 0.26 * ((after - 0.12) / 0.3)
        : landing(after - 0.42);
  return chestOut(out, 0, stretch, jump, true);
}

/**
 * A locked chest's kind "not yet": it jiggles side to side twice and settles, `age` seconds
 * after Pip lands on a thorn. The same shake whatever the numbers, so it never hints.
 */
export function chestJiggle(age: number): number {
  if (age < 0 || age > 0.6) return 0;
  const x = age / 0.6;
  return Math.sin(x * Math.PI * 4) * 0.06 * (1 - x);
}

/** Pip's cheer as the chest opens: a crouch, a leap with a twirl, back down. 0..1 → height. */
export function cheerLeap(x: number): number {
  if (x <= 0 || x >= 1) return 0;
  const rise = anticipate(Math.min(1, x / 0.5), 0.3, 0.15);
  return x < 0.5 ? rise * 0.9 : Math.max(0, 0.9 * (1 - ((x - 0.5) / 0.5) ** 2));
}

/**
 * A torch flame's flicker, 0.7..1.15 around 1: a few sines at unrelated rates so it never
 * repeats visibly. `seed` keeps two torches out of step.
 */
export function flicker(t: number, seed: number): number {
  return (
    1 +
    0.08 * Math.sin(t * 7.3 + seed) +
    0.05 * Math.sin(t * 13.1 + seed * 2.1) +
    0.04 * Math.sin(t * 23.7 + seed * 0.7)
  );
}

/** The shortest signed turn from angle `from` to angle `to`, in radians. */
export function turnTo(from: number, to: number): number {
  const full = Math.PI * 2;
  return ((((to - from + Math.PI) % full) + full) % full) - Math.PI;
}
