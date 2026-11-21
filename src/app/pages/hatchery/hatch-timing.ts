import { anticipate, clamp01, easeOut, impactSquash, smooth } from '../../shared/three/motion';

/**
 * The timing of the hatchery's big moments as plain functions of time, so the beats can be
 * tested and tuned without a renderer. Times are in seconds since the event.
 */

/** The egg crouches and shudders before it bursts. */
export const HATCH_CROUCH = 0.38;
/** When the baby lands back in the bottom shell. */
export const HATCH_LAND = 0.95;
/** The baby looks down at its shell, then has its first big stretch. */
export const HATCH_LOOK_DOWN = 1.15;
export const HATCH_STRETCH = 1.7;
export const STRETCH_LENGTH = 1.05;
/** Two sleepy blinks after the stretch, then it looks up at the child and wiggles. */
export const HATCH_BLINK = HATCH_STRETCH + STRETCH_LENGTH + 0.05;
export const HATCH_HELLO = HATCH_BLINK + 0.55;
/** The bottom shell sinks into the straw once the baby has said hello. */
export const SHELL_SINK = HATCH_HELLO + 1.2;
export const HATCH_DONE = SHELL_SINK + 0.8;

/** Calm motion keeps the burst and the baby, but skips the crouch and the build-up. */
export const hatchStart = (calm: boolean) => (calm ? 0 : HATCH_CROUCH);

/**
 * How the egg squashes while it gathers itself to burst: a stretch along y below 1 is a
 * crouch. Deepens to 0.82 and shudders faster and faster.
 */
export function crouch(t: number): number {
  const x = clamp01(t / HATCH_CROUCH);
  return 1 - 0.18 * smooth(x);
}

/** A shudder that speeds up as the crouch deepens, in radians of roll. */
export function shudder(t: number): number {
  const x = clamp01(t / HATCH_CROUCH);
  return Math.sin(t * (30 + x * 50)) * 0.05 * x;
}

/** Height of the baby's leap out of the egg, from `pop` (the burst) to the landing. */
export function leap(since: number): number {
  const span = HATCH_LAND - 0;
  const x = since / span;
  if (x <= 0 || x >= 1) return 0;
  // A quick launch and a floatier fall: up fast, hang, drop.
  return Math.sin(Math.pow(x, 0.8) * Math.PI) * 0.55;
}

/** The baby's size coming out of the egg: tiny at the burst, overshooting a little, then 1. */
export function popScale(since: number): number {
  if (since <= 0) return 0.05;
  const x = clamp01(since / 0.55);
  // An elastic pop: past full size, back a bit, settle.
  return Math.max(0.05, 1 - Math.cos(x * Math.PI * 2.2) * (1 - x) ** 2.2);
}

/** Stretch along y for the baby's leap: tall going up, squashed on landing. */
export function leapStretch(since: number): number {
  if (since < 0) return 1;
  if (since < HATCH_LAND) {
    const x = since / HATCH_LAND;
    // Stretched on the way up, round at the top, a little stretched falling.
    return 1 + 0.22 * Math.cos(x * Math.PI) * (x < 0.5 ? 1 : 0.4);
  }
  return impactSquash(since, HATCH_LAND, 0.24, 0.5);
}

/** The lid's flight: up, spinning, and off to the side. Returns 0..1 along its arc. */
export const lidFlight = (since: number) => clamp01(since / 0.85);

/**
 * How much the ready egg wobbles right now (0..1). It builds in a cycle: two little rocks,
 * then a bigger one with a hop, then a rest, so it looks like something inside is pushing.
 * Every crack makes it keener.
 */
export function readyWobble(t: number, cracks: number): number {
  const cycle = 3.2 - Math.min(2, cracks) * 0.5;
  const u = (((t % cycle) + cycle) % cycle) / cycle;
  const bump = (start: number, length: number, height: number) => {
    const x = (u - start) / length;
    return x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI) * height;
  };
  return Math.min(1, bump(0, 0.14, 0.35) + bump(0.2, 0.16, 0.55) + bump(0.42, 0.24, 1));
}

/** A warming egg (not ready yet) twitches now and then, more often the warmer it gets. */
export function warmTwitch(t: number, warmth: number): number {
  if (warmth < 0.25) return 0;
  const cycle = 6 - warmth * 3.5;
  const u = ((t % cycle) + cycle) % cycle;
  return u < 0.45 ? Math.sin((u / 0.45) * Math.PI) * warmth : 0;
}

/** A crack lands with a jolt: a quick hard shake that dies away in half a second. */
export function crackJolt(since: number): number {
  if (since < 0 || since > 0.5) return 0;
  const fade = 1 - since / 0.5;
  return Math.sin(since * 42) * 0.2 * fade * fade;
}

/** The crack runs along the shell over a third of a second after a tap. */
export const crackSpread = (since: number) => easeOut(since / 0.32);

/**
 * A fire's flicker: a few unrelated waves added, so it never visibly repeats. Around 1, from
 * about 0.75 to 1.2.
 */
export function flicker(t: number, seed = 0): number {
  return (
    1 +
    Math.sin(t * 7.3 + seed) * 0.08 +
    Math.sin(t * 13.1 + seed * 2.1) * 0.06 +
    Math.sin(t * 2.3 + seed * 0.7) * 0.06
  );
}

/** The flash of light at the burst: blinding at once, gone in under a second. */
export function flash(since: number): number {
  if (since < 0 || since > 0.9) return 0;
  return (1 - since / 0.9) ** 2;
}

/**
 * The evolution: the old form crouches, then spins up faster and faster, glowing white; the
 * new form bursts out at `EVOLVE_POP` and wobbles into shape.
 */
export const EVOLVE_SPIN = 1.2;
export const EVOLVE_POP = EVOLVE_SPIN;

/** How far the old form has turned at `since` seconds: a wind-up the other way, then faster. */
export function evolveTurn(since: number): number {
  const x = clamp01(since / EVOLVE_SPIN);
  return anticipate(x, 0.2, 0.06) * 16;
}

/** The new form's size after it bursts out, overshooting into shape. */
export function evolveScale(since: number): number {
  const x = clamp01(since / 0.7);
  return 1 - Math.cos(x * Math.PI * 2.5) * (1 - x) ** 2 * 0.4;
}
