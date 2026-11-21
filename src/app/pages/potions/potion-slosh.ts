import { Spring } from '../../shared/three/motion';

/** How many ripples can spread at once; the oldest is reused beyond it. */
const RIPPLES = 6;
/** How fast a ripple ring spreads, in units per second. */
const WAVE_SPEED = 1.5;
/** Wave number of a ripple: higher packs the rings closer. */
const WAVE_NUMBER = 11;
/** How fast a ripple dies down, per second. */
const RIPPLE_FADE = 1.6;
/** Width of the band of rings around the spreading front. */
const RIPPLE_BAND = 0.16;
/** Tilt beyond which the surface would climb out of the pot. */
const MAX_TILT = 0.09;

/** The rise of the potion where it meets the pot wall, from 0 in the middle to `lift` at `radius`. */
export function meniscus(r: number, radius: number, lift = 0.05): number {
  const start = radius * 0.8;
  if (r <= start) return 0;
  const x = Math.min(1, (r - start) / (radius - start));
  return lift * x * x;
}

/**
 * The height of one ripple at distance `d` from where it started, `age` seconds ago: a band
 * of rings around a front that spreads outwards while the whole ripple dies down.
 */
export function rippleHeight(d: number, age: number, strength: number): number {
  if (age < 0 || strength === 0) return 0;
  const behind = d - WAVE_SPEED * age;
  const band = Math.exp(-(behind * behind) / RIPPLE_BAND);
  const fade = Math.exp(-RIPPLE_FADE * age);
  return strength * fade * band * Math.cos(WAVE_NUMBER * behind) * (1 / (1 + 2.5 * d));
}

/**
 * The surface of the potion in the cauldron: it tips and swings back like water in a bowl
 * (two springs, one per axis, for the first slosh mode), rings spread where something lands,
 * and it simmers gently while the fire burns. Plain numbers only, so it tests without WebGL.
 */
export class Slosh {
  /** The slope of the surface along x and along z. */
  readonly tiltX = new Spring(0, { frequency: 1.2, damping: 0.14 });
  readonly tiltZ = new Spring(0, { frequency: 1.25, damping: 0.14 });
  /** Each ripple: x, z, start time, strength. */
  private readonly ripples = new Float32Array(RIPPLES * 4);
  private next = 0;
  /** How strongly it simmers; 0 holds it flat. */
  simmer = 1;

  /** A push that sets the surface sloshing: the potion lags behind a jolt, so it tips against it. */
  kick(x: number, z: number) {
    this.tiltX.kick(x);
    this.tiltZ.kick(z);
  }

  /** Something lands on the surface at (x, z) at time `t`. */
  drop(x: number, z: number, t: number, strength = 0.06) {
    const i = this.next * 4;
    this.next = (this.next + 1) % RIPPLES;
    this.ripples[i] = x;
    this.ripples[i + 1] = z;
    this.ripples[i + 2] = t;
    this.ripples[i + 3] = strength;
  }

  step(dt: number) {
    this.tiltX.step(dt);
    this.tiltZ.step(dt);
    this.tiltX.value = Math.max(-MAX_TILT, Math.min(MAX_TILT, this.tiltX.value));
    this.tiltZ.value = Math.max(-MAX_TILT, Math.min(MAX_TILT, this.tiltZ.value));
  }

  /** True while ripples are spreading or the surface still swings, so it must be redrawn. */
  moving(t: number): boolean {
    if (!this.tiltX.settled || !this.tiltZ.settled || this.simmer > 0) return true;
    for (let i = 0; i < RIPPLES; i++) {
      const age = t - this.ripples[i * 4 + 2]!;
      if (this.ripples[i * 4 + 3]! !== 0 && age >= 0 && age < 3) return true;
    }
    return false;
  }

  /** Height above the resting surface at (x, z), `r` from the middle of a pot `radius` wide. */
  height(x: number, z: number, t: number, radius: number): number {
    const r = Math.sqrt(x * x + z * z);
    let y = this.tiltX.value * x + this.tiltZ.value * z + meniscus(r, radius);
    if (this.simmer > 0) {
      y +=
        this.simmer *
        0.012 *
        (Math.sin(x * 4.1 + t * 2.3) * Math.cos(z * 3.7 - t * 1.9) + Math.sin(r * 6 - t * 3) * 0.5);
    }
    for (let i = 0; i < RIPPLES; i++) {
      const strength = this.ripples[i * 4 + 3]!;
      if (strength === 0) continue;
      const age = t - this.ripples[i * 4 + 2]!;
      if (age < 0 || age > 3) continue;
      const dx = x - this.ripples[i * 4]!;
      const dz = z - this.ripples[i * 4 + 1]!;
      y += rippleHeight(Math.sqrt(dx * dx + dz * dz), age, strength);
    }
    return y;
  }

  /** Flattens the surface at once: a new potion. */
  reset() {
    this.tiltX.snap(0);
    this.tiltZ.snap(0);
    this.ripples.fill(0);
  }
}
