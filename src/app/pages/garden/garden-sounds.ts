import { Injectable } from '@angular/core';
import { midiToHz } from '../../core/audio/notes';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type GardenSound =
  | 'start'
  | 'select'
  | 'key'
  | 'hop'
  | 'slip'
  | 'solve'
  | 'firefly'
  | 'away'
  | 'golden'
  | 'finale'
  | 'best';

/** The pentatonic of the tune's key (the garden's tune is in G major): every note sits on it. */
const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);

/** A paw on a stepping stone: a soft, round knock with a hint of stone under it. */
function paw(s: SoundOut, at: number, volume = 1) {
  const { synth, out } = s;
  synth.partial(out, at, 210, 0.16 * volume, 0.002, 0.09, 'sine', 1.5);
  synth.hiss(out, at, 0.035, 1400, 0.07 * volume, 'bandpass', 1.4);
}

/** A firefly's light: one glassy ping with a shimmer an octave and a fifth above it. */
function glow(s: SoundOut, at: number, midi: number, volume = 1) {
  const { synth, out } = s;
  const f = midiToHz(midi);
  synth.partial(out, at, f, 0.06 * volume, 0.003, 0.5);
  synth.partial(out, at, f * 3.01, 0.018 * volume, 0.002, 0.22);
  synth.partial(out, at + 0.03, f * 2, 0.02 * volume, 0.01, 0.35);
}

/** Momo leaves the ground: a quick springy "boing" up to the note she lands on. */
function spring(s: SoundOut, at: number, midi: number, volume = 1) {
  const to = midiToHz(midi);
  s.synth.slide(s.out, at, 0.11, to * 0.62, to, 0.05 * volume, 'triangle');
}

type Voice = (s: SoundOut, at: number, key: number, step: number) => void;

const VOICES: Record<GardenSound, Voice> = {
  // The garden wakes: crickets, three hops up the scale and a firefly lighting.
  start: (s, at, key) => {
    const { synth, out } = s;
    for (let n = 0; n < 6; n++) synth.hiss(out, at + n * 0.055, 0.02, 4600, 0.035, 'bandpass', 9);
    [0, 2, 4].forEach((n, index) => {
      paw(s, at + 0.3 + index * 0.17, 0.8);
      synth.note('kalimba', out, at + 0.32 + index * 0.17, key + degree(s, n), 0.2, 0.7);
    });
    glow(s, at + 0.9, key + 24, 0.9);
  },
  // A stone is picked to write on: a pebble's tick.
  select: (s, at) => {
    const { synth, out } = s;
    synth.partial(out, at, 880, 0.05, 0.001, 0.06);
    synth.hiss(out, at, 0.015, 3000, 0.04, 'bandpass', 3);
  },
  // A digit on the number pad: a small wooden tap.
  key: (s, at) => {
    const { synth, out } = s;
    synth.partial(out, at, 620, 0.06, 0.001, 0.045, 'sine', 1.3);
    synth.hiss(out, at, 0.012, 2300, 0.035, 'bandpass', 4);
  },
  // A right number: Momo springs up and lands on the stone, one note higher with every hop.
  hop: (s, at, key, step) => {
    const { synth, out } = s;
    const midi = key + degree(s, Math.min(Math.max(step, 0), 9));
    spring(s, at, midi + 12);
    paw(s, at + 0.12);
    synth.note('kalimba', out, at + 0.12, midi + 12, 0.25, 0.85);
    synth.note('glock', out, at + 0.12, midi + 24, 0.2, 0.25);
  },
  // Not that number: the stone gives a hollow wobble and the kalimba asks "hm-hm?". Never harsh.
  slip: (s, at, key) => {
    const { synth, out } = s;
    synth.drum('woodblock', out, at, 0.3);
    synth.slide(out, at, 0.26, 300, 235, 0.035, 'triangle', 12);
    synth.note('kalimba', out, at + 0.07, key + 9, 0.2, 0.55);
    synth.note('kalimba', out, at + 0.25, key + 4, 0.3, 0.5);
  },
  // The cut-out is done: a harp run up the scale, a flip (a little whoosh) and a landing.
  solve: (s, at, key, step) => {
    const { synth, out } = s;
    const lift = Math.min(Math.max(step, 0), 4);
    for (let n = 0; n < 6; n++)
      synth.note(
        'harp',
        out,
        at + n * 0.06,
        key + 12 + degree(s, lift + n),
        0.35,
        0.55,
        n / 6 - 0.4,
      );
    synth.whoosh(out, at + 0.3, 0.3, 500, 1700, 0.06);
    paw(s, at + 0.62, 1.1);
    for (const tone of [0, 4, 7])
      synth.note('glock', out, at + 0.64, key + 24 + (s.minor && tone === 4 ? 3 : tone), 0.5, 0.4);
  },
  // A firefly flies into the jar: a tiny glassy ping, higher with each one, and the jar's "tink".
  firefly: (s, at, key, step) => {
    const { synth, out } = s;
    glow(s, at, key + 24 + degree(s, Math.min(Math.max(step, 0), 5)));
    synth.partial(out, at + 0.09, 3300, 0.012, 0.001, 0.05);
  },
  // A firefly flies off: a soft whistle drifting down and away.
  away: (s, at, key) => {
    const { synth, out } = s;
    const from = midiToHz(key + 28);
    synth.slide(out, at, 0.5, from, from * 0.7, 0.022, 'sine', 22);
    synth.hiss(out, at + 0.05, 0.3, 5200, 0.008, 'highpass');
  },
  // Moonlight: a harp sweep over two octaves, a triangle and a ring of glass.
  golden: (s, at, key) => {
    const { synth, out } = s;
    for (let n = 0; n < 10; n++)
      synth.note('harp', out, at + n * 0.04, key + 12 + degree(s, n), 0.3, 0.45, n / 10 - 0.5);
    synth.drum('triangle', out, at + 0.4, 0.8);
    for (const tone of [12, 19, 24]) synth.note('glass', out, at + 0.42, key + tone, 0.6, 0.45);
  },
  // The moon piece: the moon comes out (a slow swell), a low gong of glass and three twinkles.
  finale: (s, at, key) => {
    const { synth, out } = s;
    synth.whoosh(out, at, 0.9, 300, 1400, 0.05);
    synth.note('pad', out, at, key, 1.2, 0.5);
    synth.note('glass', out, at + 0.5, key + 12, 0.9, 0.6);
    synth.note('glass', out, at + 0.5, key + 19, 0.9, 0.4);
    [4, 2, 5].forEach((n, index) =>
      glow(s, at + 0.85 + index * 0.14, key + 24 + degree(s, n), 0.8),
    );
  },
  // A new best: Momo thumps her foot three times and every firefly lights at once.
  best: (s, at, key) => {
    const { synth, out } = s;
    for (let n = 0; n < 3; n++) {
      paw(s, at + n * 0.16, 1.2);
      synth.drum('lowtom', out, at + n * 0.16, 0.35);
    }
    for (let n = 0; n < 7; n++) glow(s, at + 0.55 + n * 0.07, key + 24 + degree(s, n), 0.7);
    synth.drum('triangle', out, at + 1.1, 0.7);
  },
};

/**
 * The Hundred Garden's sounds on the app's shared audio engine: Momo's paws on the stepping
 * stones, a springy hop that climbs the scale across a cut-out, the kalimba's gentle "hm-hm?"
 * for a slip, a harp run and a flip for a finished cut-out, glassy pings for fireflies caught
 * in the jar and a falling whistle for one flying off, the moonlight sweep, the moon coming out
 * for the moon piece and a thumping foot for a new best. Everything is in the tune's key.
 * Component-scoped next to `GameMusic`; the lifecycle and the sound button live in `SoundEffects`.
 */
@Injectable()
export class GardenSounds extends SoundEffects {
  /**
   * `step` is how far along the child is (the hop within a cut-out, the firefly within a
   * catch, the streak for a finished cut-out), so those sounds climb; `delay` waits that many
   * seconds first.
   */
  play(kind: GardenSound, step = 0, delay = 0) {
    this.schedule((sound, at) => VOICES[kind](sound, at, sound.tonic, step), delay);
  }
}
