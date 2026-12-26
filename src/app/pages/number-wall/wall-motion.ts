import { clamp01, easeOutBack, smooth } from '../../shared/three/motion';

/**
 * Timing curves for the Magic Wall's bricks, as pure functions of the seconds since an event, so
 * the 3D world only applies them and the tests can check their shape without WebGL.
 */

/** Seconds a placed brick hangs in the air, gathering itself before it falls. */
export const DROP_HOLD = 0.16;
/** Seconds from the tap to the brick hitting its gap. */
export const DROP_LAND = 0.46;
/** Seconds until the landing squash has died away. */
export const DROP_END = 1.05;
/** Height and distance in front of the wall the brick starts from, in world units. */
export const DROP_HEIGHT = 2.7;
export const DROP_FRONT = 1.7;

/** Where a dropping brick is and how it is squashed: offsets from its resting place. */
export interface DropPose {
  y: number;
  z: number;
  /** Vertical scale; below 1 is squashed. */
  scaleY: number;
  /** Width and depth scale, which bulge when it squashes so it keeps its volume. */
  scaleXZ: number;
  /** Small forward tilt while it falls. */
  tilt: number;
}

/** A damped wobble that starts at 1 and dies away: the ring of a squash after an impact. */
export function ring(age: number, decay: number, frequency: number): number {
  if (age < 0) return 0;
  return Math.exp(-age * decay) * Math.cos(age * frequency);
}

/**
 * A placed brick: it pops into the air in front of the wall, sinks a little as it gathers
 * itself (anticipation), stretches as it falls with gravity, lands with a squash that bulges
 * it sideways, and rings back to its shape. Its depth eases in more slowly than its height, so
 * it slides into its gap from the front and never falls through a brick above.
 */
export function dropPose(age: number, out: DropPose, calm = false): DropPose {
  out.y = 0;
  out.z = 0;
  out.scaleY = 1;
  out.scaleXZ = 1;
  out.tilt = 0;
  if (age < 0 || age >= DROP_END) return out;
  if (calm) {
    // Calm motion keeps the meaning (a brick goes in) without the stretch and squash.
    const k = smooth(age / 0.3);
    out.y = (1 - k) * 0.5;
    out.z = (1 - k) * 0.4;
    return out;
  }
  if (age < DROP_HOLD) {
    const k = age / DROP_HOLD;
    // Appears with a pop, then dips and squats a touch before letting go.
    const appear = smooth(k * 2.2);
    out.y = DROP_HEIGHT + 0.12 * Math.sin(Math.PI * k) - 0.08 * k;
    out.z = DROP_FRONT;
    out.scaleY = (0.55 + 0.45 * appear) * (1 - 0.08 * smooth(k));
    out.scaleXZ = (0.55 + 0.45 * appear) * (1 + 0.05 * smooth(k));
    return out;
  }
  if (age < DROP_LAND) {
    const fall = (age - DROP_HOLD) / (DROP_LAND - DROP_HOLD);
    const drop = fall * fall;
    out.y = (DROP_HEIGHT - 0.08) * (1 - drop);
    out.z = DROP_FRONT * (1 - drop) ** 0.35;
    out.scaleY = 0.92 + 0.22 * drop;
    out.scaleXZ = 1.05 - 0.1 * drop;
    out.tilt = -0.18 * Math.sin(Math.PI * fall);
    return out;
  }
  const after = age - DROP_LAND;
  const squash = ring(after, 7.5, 21);
  out.scaleY = 1 - 0.24 * squash;
  out.scaleXZ = 1 + 0.13 * squash;
  // Squashing from the bottom keeps the brick on the ground rather than shrinking to its centre.
  out.y = (out.scaleY - 1) * 0.475;
  return out;
}

/** How far a neighbouring brick dips when a brick lands on or beside it (0..1 of the dip). */
export function settleDip(age: number): number {
  if (age < 0 || age > 0.7) return 0;
  return -Math.sin(age * 18) * Math.exp(-age * 7);
}

/** How strongly the number on a placed brick glows: flares as it lands, then fades. */
export function numberGlow(age: number): number {
  if (age < 0) return 0;
  const after = age - DROP_LAND;
  if (after < 0) return 0;
  return clamp01(after / 0.06) * Math.exp(-after * 2.4);
}

/** How big the number is: pops in with a little overshoot when the brick lands. */
export function numberScale(age: number, calm = false): number {
  if (calm) return 1;
  const after = age - DROP_LAND;
  if (after < 0) return 0;
  return easeOutBack(after / 0.28);
}

/** Seconds a wrong brick plays for. */
export const WOBBLE = 1.1;

export interface WobblePose {
  /** Slide out of the gap toward us. */
  z: number;
  /** A small lift as it comes out, so it clears the bricks it rests on. */
  y: number;
  /** A small side-to-side shake, like a head saying no. */
  x: number;
  roll: number;
}

/**
 * A wrong answer: the brick slides gently out of its gap, wobbles side to side as if it does
 * not fit, and slides back in. It moves the same way whatever was typed, so it never hints.
 */
export function wobblePose(age: number, out: WobblePose, calm = false): WobblePose {
  out.x = 0;
  out.y = 0;
  out.z = 0;
  out.roll = 0;
  if (calm || age < 0 || age >= WOBBLE) return out;
  const k = age / WOBBLE;
  const outward = smooth(k / 0.2) * (1 - smooth((k - 0.62) / 0.38));
  out.z = 0.55 * outward;
  out.y = 0.1 * outward;
  const shake = Math.sin(age * 19) * Math.exp(-age * 2.4) * smooth(k / 0.12);
  out.x = 0.11 * shake;
  out.roll = 0.2 * shake;
  return out;
}

/** How red a wrong brick is: a soft flush that fades, never a blink. */
export function wobbleTint(age: number): number {
  if (age < 0 || age >= WOBBLE) return 0;
  return 0.55 * smooth(age / 0.12) * (1 - smooth((age - 0.35) / (WOBBLE - 0.35)));
}

/** Seconds between one row lighting up and the next. */
export const RIPPLE_ROW = 0.2;
/** Seconds between one brick and the next along a row. */
export const RIPPLE_COL = 0.06;

/**
 * The light that runs through bricks: each brick flares in turn (`delay` after the start) and
 * keeps a share of the glow (`hold`) once the flash has passed.
 */
export function rippleGlow(age: number, delay: number, hold: number): number {
  const local = age - delay;
  if (local < 0) return 0;
  const flash = Math.exp(-local * 4.5) * clamp01(local / 0.05);
  return Math.max(hold * smooth(local / 0.25), flash);
}

/** A little hop a brick makes as the light passes through it. */
export function rippleHop(age: number, delay: number): number {
  const local = age - delay;
  if (local < 0 || local > 0.34) return 0;
  return Math.sin((Math.PI * local) / 0.34) * 0.13;
}

/** Seconds two loose bricks take to change places. */
export const SWAP = 0.55;

/**
 * A loose brick on its way to its new place, as offsets from it: `from` is how far away it comes
 * from. One of the two flies high in front, the other passes low behind it, so they never touch.
 */
export function swapPose(age: number, from: number, calm = false) {
  if (calm || age < 0 || age >= SWAP) return { x: 0, y: 0, z: 0 };
  const k = smooth(age / SWAP);
  const arc = Math.sin(Math.PI * k);
  const high = from < 0;
  return { x: from * (1 - k), y: arc * (high ? 0.55 : 0.1), z: arc * (high ? 1.9 : 0.95) };
}
