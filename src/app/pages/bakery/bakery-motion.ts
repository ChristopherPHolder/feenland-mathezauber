import { clamp01, easeOut, easeOutBack, smooth } from '../../shared/three/motion';

/**
 * Timing curves for the 3D bakery: the knife's chop, the squash and hop of the pieces, the
 * quarter turn, the oven flicker and the characters' jumps. Pure functions of an age in
 * seconds, so the world stays a thin layer of drawing and the feel can be tested.
 */

/** How long the knife's chop takes, wind-up to rest. */
export const CHOP_TIME = 0.5;
/** When, after the chop starts, the blade meets the tray. */
export const CHOP_IMPACT = 0.2;
/** How long the quarter turn of "Turn!" takes. */
export const TURN_TIME = 0.75;

/**
 * Where the knife is in its chop: `lift` is its height over the tray (0 resting, positive up,
 * negative pressed into the dough) and `tilt` leans the blade back on the wind-up.
 */
export function knifeChop(age: number): { lift: number; tilt: number } {
  if (age < 0 || age >= CHOP_TIME) return { lift: 0, tilt: 0 };
  if (age < CHOP_IMPACT * 0.7) {
    // Anticipation: up and back.
    const up = smooth(age / (CHOP_IMPACT * 0.7));
    return { lift: up * 0.55, tilt: up * 0.35 };
  }
  if (age < CHOP_IMPACT) {
    // The strike: fast, straight down into the dough.
    const down = (age - CHOP_IMPACT * 0.7) / (CHOP_IMPACT * 0.3);
    return { lift: 0.55 - down * 0.8, tilt: 0.35 * (1 - down) };
  }
  // Follow-through: it rests in the cut a moment, then springs back up and settles.
  const back = (age - CHOP_IMPACT) / (CHOP_TIME - CHOP_IMPACT);
  return { lift: -0.25 * (1 - easeOutBack(back)), tilt: 0 };
}

/**
 * How squashed the cookies by the cut are at `age` after the chop started: 0 before the blade
 * lands, a quick squash at impact, and a little wobble back to round.
 */
export function chopSquash(age: number): number {
  const after = age - CHOP_IMPACT;
  if (after < 0 || after > 0.45) return 0;
  const p = after / 0.45;
  return Math.cos(p * Math.PI * 2.5) * (1 - p) ** 2;
}

/**
 * The hop a piece makes as it slides apart after a cut: up off the tray with an eased start,
 * down again with a small bounce. `lift` is 0–1, `squash` is the landing flatten (0–1).
 */
export function pieceHop(age: number): { lift: number; squash: number } {
  if (age < 0 || age > 0.7) return { lift: 0, squash: 0 };
  if (age < 0.28) return { lift: Math.sin((age / 0.28) * Math.PI * 0.5) ** 0.8, squash: 0 };
  if (age < 0.46) {
    const fall = (age - 0.28) / 0.18;
    return { lift: 1 - fall * fall, squash: 0 };
  }
  const settle = (age - 0.46) / 0.24;
  return {
    lift: Math.max(0, Math.sin(settle * Math.PI) * 0.18),
    squash: Math.sin(settle * Math.PI) * (1 - settle),
  };
}

/** How much of the quarter turn is still to go: 1 just after "Turn!", 0 when it has landed. */
export function turnLeft(age: number): number {
  if (age < 0) return 0;
  return 1 - easeOutBack(age / TURN_TIME);
}

/** The oven fire's brightness: a living flicker around 1, never dark. */
export function ovenFlicker(t: number): number {
  return (
    1 +
    Math.sin(t * 7.3) * 0.08 +
    Math.sin(t * 13.1 + 1.3) * 0.06 +
    Math.sin(t * 2.9 + 0.4) * 0.05 +
    Math.sin(t * 23.7 + 2.1) * 0.03
  );
}

/**
 * A happy jump: a crouch (anticipation), a stretched leap, a squashed landing and a settle.
 * `lift` is the height 0–1 and `stretch` is positive while stretched, negative while squashed.
 */
export function cheerJump(age: number): { lift: number; stretch: number } {
  if (age < 0 || age > 1) return { lift: 0, stretch: 0 };
  if (age < 0.14) return { lift: 0, stretch: -smooth(age / 0.14) * 0.14 };
  if (age < 0.56) {
    const p = (age - 0.14) / 0.42;
    return { lift: Math.sin(p * Math.PI), stretch: 0.1 * (1 - p) - 0.04 * p };
  }
  if (age < 0.7) return { lift: 0, stretch: -Math.sin(((age - 0.56) / 0.14) * Math.PI) * 0.12 };
  const settle = (age - 0.7) / 0.3;
  return { lift: 0, stretch: Math.sin(settle * Math.PI) * 0.03 * (1 - settle) };
}

/**
 * The puzzled look after a slip, 0–1: it comes in quickly, holds while the child reads the
 * help, and eases away. Kind, never cross: it only tilts the head and raises a brow.
 */
export function puzzled(age: number): number {
  if (age < 0 || age > 1.8) return 0;
  if (age < 0.25) return easeOut(age / 0.25);
  if (age < 1.3) return 1;
  return 1 - smooth((age - 1.3) / 0.5);
}

/**
 * A glance toward the tray every few seconds while idle, 0 (looking at the child) to 1
 * (looking at the tray). `seed` keeps two characters from glancing in step.
 */
export function glance(t: number, seed = 0): number {
  const period = 5.2 + seed * 0.9;
  const at = (t + seed * 2.3) % period;
  if (at < 0.35) return smooth(at / 0.35);
  if (at < 1.6) return 1;
  if (at < 2) return 1 - smooth((at - 1.6) / 0.4);
  return 0;
}

/** A pop that overshoots, as a scale from 0: for the box, the cake and new treats. */
export function popIn(age: number, duration = 0.45): number {
  return age < 0 ? 0 : Math.max(0, easeOutBack(clamp01(age / duration)));
}
