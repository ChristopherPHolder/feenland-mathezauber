/**
 * Motion curves for the grooving forest, as pure functions of the beat phase or of the time
 * since an event. The world reads the phase from the game clock (`DrumFrame.now()`), so every
 * bounce, nod and wobble stays on the music; nothing here knows about wall-clock time.
 *
 * Phases run from 0 (on the beat) to 1 (just before the next one).
 */

/** How far into the current beat `now` is, 0 on the beat and rising toward 1. */
export function beatPhase(now: number, origin: number, period: number): number {
  if (period <= 0) return 0;
  const beats = (now - origin) / period;
  return beats - Math.floor(beats);
}

/** Which beat `now` falls in, counting from the grid's origin (negative before it). */
export function beatCount(now: number, origin: number, period: number): number {
  if (period <= 0) return 0;
  return Math.floor((now - origin) / period + 1e-6);
}

const smoothstep = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

/**
 * A mushroom's bounce on the beat, as a change in height (−0.1 = 10 % shorter). It rises a little
 * before the beat (anticipation), squashes on it, rebounds into a stretch and settles. Multiply by
 * the strength you want; continuous across the beat line.
 */
export function bounceSquash(phase: number): number {
  const p = phase - Math.floor(phase);
  // Anticipation: a small lift over the last fifth of the beat, let go in the first moments.
  const lift = p > 0.8 ? smoothstep((p - 0.8) / 0.2) : p < 0.06 ? 1 - smoothstep(p / 0.06) : 0;
  // The squash and rebound: a damped wave that starts going down on the beat.
  const wave = -Math.exp(-4.5 * p) * Math.sin(p * 19.6);
  return wave + 0.22 * lift;
}

/**
 * The cap's follow-through: it tips a moment after the body squashes and swings back, the way a
 * soft cap lags its stem. Returns an angle factor in about −1…1; `side` flips it every beat so the
 * caps sway left and right.
 */
export function capWobble(phase: number, side: number): number {
  const p = phase - Math.floor(phase) - 0.07;
  if (p <= 0) return 0;
  return side * Math.exp(-4 * p) * Math.sin(p * 13);
}

/** A head nod on the beat: 1 at the bottom of the nod just after the beat, eased back up. */
export function nod(phase: number): number {
  const p = phase - Math.floor(phase);
  if (p < 0.1) return smoothstep(p / 0.1);
  return 1 - smoothstep((p - 0.1) / 0.55);
}

/**
 * A drumstick's lift: it rises through the second half of the beat (anticipation), snaps down
 * on the beat and bounces off the skin. 0 is resting on the drum, 1 fully raised.
 */
export function stickLift(phase: number): number {
  const p = phase - Math.floor(phase);
  if (p < 0.12) return 0.25 * Math.sin((p / 0.12) * Math.PI);
  return smoothstep((p - 0.45) / 0.5);
}

/**
 * A drum hit: the mushroom squashes hard, overshoots into a stretch and settles. `age` is seconds
 * since the hit; returns a change in height to multiply by the hit's strength.
 */
export function hitSquash(age: number): number {
  if (age < 0 || age > 0.9) return 0;
  return -Math.exp(-6 * age) * Math.sin(age * 22);
}

/** A wrong tap: one soft, slow give and a small settle, kinder than a hit. */
export function missSquash(age: number): number {
  if (age < 0 || age > 1.1) return 0;
  return -Math.exp(-4 * age) * Math.sin(age * 9.5);
}

/**
 * How far the drum skin moves at `radius` (0 centre, 1 rim) `age` seconds after a hit: a ring
 * wave running out from the centre and dying away, held still at the rim by the hoop.
 */
export function skinRipple(radius: number, age: number): number {
  if (age < 0 || age > 0.8) return 0;
  const fade = Math.exp(-5 * age);
  const edge = 1 - radius * radius;
  return fade * edge * Math.sin(radius * 14 - age * 38);
}
