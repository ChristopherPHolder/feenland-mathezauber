import { Injectable } from '@angular/core';
import { midiToHz } from '../../core/audio/notes';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type GondolaSound =
  | 'start'
  | 'seat'
  | 'key'
  | 'hop'
  | 'door'
  | 'bell'
  | 'bounce'
  | 'jam'
  | 'chime'
  | 'slip'
  | 'brrr'
  | 'whistle'
  | 'swap'
  | 'building'
  | 'best';

/** The major pentatonic: every note sits on the mountain tune. */
const PENTATONIC = [0, 2, 4, 7, 9];
const degree = (n: number) => PENTATONIC[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);

/** An alpine cowbell: two clangy, inharmonic partials and a dull knock. */
function cowbell(s: SoundOut, at: number, volume = 1, pan = 0) {
  const { synth, out } = s;
  const f = 560 * (1 + pan * 0.04);
  synth.partial(out, at, f, 0.045 * volume, 0.001, 0.35, 'square');
  synth.partial(out, at, f * 1.51, 0.03 * volume, 0.001, 0.25, 'square');
  synth.hiss(out, at, 0.02, 1800, 0.05 * volume, 'bandpass', 3);
}

/** The cable running over the wheels: a low motor hum and a whirr of wind. */
function cable(s: SoundOut, at: number, seconds: number, volume = 1) {
  const { synth, out } = s;
  synth.slide(out, at, seconds, 55, 82, 0.05 * volume, 'triangle');
  synth.whoosh(out, at, seconds, 350, 900, 0.05 * volume);
}

/** A cabin bell: a bright little ding. */
function ding(s: SoundOut, at: number, midi: number, volume = 1) {
  const { synth, out } = s;
  const f = midiToHz(midi);
  synth.partial(out, at, f, 0.09 * volume, 0.002, 0.9);
  synth.partial(out, at, f * 2.76, 0.03 * volume, 0.001, 0.3);
  synth.partial(out, at, f * 5.4, 0.012 * volume, 0.001, 0.1);
}

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;

const VOICES: Record<GondolaSound, Voice> = {
  // The station opens: cowbells, an alphorn call and the cable starting to run.
  start: (s, at, key) => {
    const { synth, out } = s;
    cowbell(s, at, 0.8, -0.5);
    cowbell(s, at + 0.16, 0.6, 0.5);
    [0, 4, 7].forEach((step, n) =>
      synth.note('horn', out, at + 0.3 + n * 0.16, key + step, 0.14, 0.75),
    );
    synth.note('horn', out, at + 0.78, key + 12, 0.6, 0.85);
    cable(s, at + 0.5, 1, 0.8);
  },
  // The handle moves a seat: a soft click of the turnstile.
  seat: (s, at) => {
    s.synth.drum('tock', s.out, at, 0.22);
    s.synth.hiss(s.out, at, 0.015, 3500, 0.03, 'bandpass', 4);
  },
  // A digit on the number pad.
  key: (s, at) => s.synth.drum('woodblock', s.out, at, 0.25),
  // The group hops in: boing, boing, and the cabin rocks on its hanger.
  hop: (s, at) => {
    const { synth, out } = s;
    synth.slide(out, at, 0.14, 320, 720, 0.06);
    synth.slide(out, at + 0.1, 0.14, 380, 860, 0.05);
    synth.drum('tock', out, at + 0.2, 0.4);
    synth.slide(out, at + 0.22, 0.3, 190, 170, 0.025, 'triangle', 4);
  },
  // The cabin doors slide shut and the latch clunks.
  door: (s, at) => {
    const { synth, out } = s;
    synth.whoosh(out, at, 0.18, 1400, 500, 0.07);
    synth.drum('lowtom', out, at + 0.16, 0.45);
    synth.drum('anvil', out, at + 0.17, 0.12);
  },
  // Ding-ding-dong, and the cabin rides off along the cable.
  bell: (s, at, key) => {
    ding(s, at, key + 16);
    ding(s, at + 0.16, key + 16);
    ding(s, at + 0.32, key + 12);
    cable(s, at + 0.3, 1.6);
  },
  // Too many: they bounce back out of the cabin. Boing! Playful, never harsh.
  bounce: (s, at, key) => {
    const { synth, out } = s;
    synth.slide(out, at, 0.28, 520, 260, 0.06, 'triangle', 10);
    synth.slide(out, at + 0.26, 0.2, 380, 230, 0.04, 'triangle', 8);
    synth.drum('tock', out, at + 0.24, 0.3);
    synth.note('marimba', out, at + 0.45, key + 7, 0.15, 0.45);
    synth.note('marimba', out, at + 0.6, key + 2, 0.3, 0.4);
  },
  // Too few: the doors will not close. A soft double clunk and a "hmm".
  jam: (s, at, key) => {
    const { synth, out } = s;
    synth.drum('lowtom', out, at, 0.35);
    synth.drum('tock', out, at, 0.3);
    synth.drum('lowtom', out, at + 0.16, 0.3);
    synth.drum('tock', out, at + 0.16, 0.25);
    synth.note('marimba', out, at + 0.3, key + 7, 0.15, 0.45);
    synth.note('marimba', out, at + 0.46, key + 2, 0.3, 0.4);
  },
  // The cabin reaches the top: an accordion chord, a run up the scale with the streak.
  chime: (s, at, key, streak) => {
    const { synth, out } = s;
    const root = Math.min(streak, 7);
    for (const step of [0, 4, 7]) synth.note('accordion', out, at, key + step, 0.18, 0.55);
    [0, 1, 2, 3].forEach((step, n) =>
      synth.note('glock', out, at + 0.08 + n * 0.08, key + 12 + degree(root + step), 0.2, 0.75),
    );
    ding(s, at + 0.4, key + 24 + degree(root), 0.6);
    if (streak >= 2) cowbell(s, at + 0.4, 0.6);
  },
  // Not that number: a soft two-note "hmm".
  slip: (s, at, key) => {
    const { synth, out } = s;
    synth.drum('tock', out, at, 0.3);
    synth.note('marimba', out, at + 0.02, key + 7, 0.15, 0.55);
    synth.note('marimba', out, at + 0.2, key + 2, 0.3, 0.5);
  },
  // The snow cloud arrives and the cocoa goes cold: a gust, chattering teeth, a shivery "brr".
  brrr: (s, at, key) => {
    const { synth, out } = s;
    synth.whoosh(out, at, 0.8, 500, 1600, 0.08);
    for (let n = 0; n < 8; n++) synth.drum('snap', out, at + 0.25 + n * 0.045, 0.18);
    synth.slide(out, at + 0.3, 0.5, midiToHz(key + 4), midiToHz(key - 1), 0.04, 'triangle', 9);
  },
  // The golden express: a two-tone steam whistle and a rush of speed.
  whistle: (s, at, key) => {
    const { synth, out } = s;
    synth.hiss(out, at, 0.5, 3000, 0.04, 'highpass', 0.7, 0.05);
    for (const step of [16, 19]) {
      synth.note('whistle', out, at, key + step, 0.3, 0.6);
      synth.note('whistle', out, at + 0.42, key + step, 0.5, 0.6);
    }
    synth.whoosh(out, at + 0.4, 0.6, 400, 2400, 0.09);
  },
  // The numbers swap places: a swish there and back.
  swap: (s, at) => {
    const { synth, out } = s;
    synth.whoosh(out, at, 0.16, 800, 2600, 0.07);
    synth.whoosh(out, at + 0.14, 0.16, 2600, 800, 0.06);
    synth.drum('snap', out, at + 0.3, 0.25);
  },
  // A new building in the village: hammer taps, a harp sweep and a bell.
  building: (s, at, key) => {
    const { synth, out } = s;
    for (let n = 0; n < 3; n++) synth.drum('woodblock', out, at + n * 0.14, 0.5);
    for (let n = 0; n < 8; n++)
      synth.note('harp', out, at + 0.45 + n * 0.045, key + 12 + degree(n), 0.3, 0.45, n / 8 - 0.5);
    ding(s, at + 0.82, key + 24);
    synth.drum('triangle', out, at + 0.82, 0.6);
  },
  // A new best: the cowbells ring all over the meadow and a run climbs to the summit.
  best: (s, at, key) => {
    const { synth, out } = s;
    for (let n = 0; n < 8; n++)
      synth.note('glock', out, at + n * 0.06, key + 12 + degree(n), 0.2, 0.7, n / 8 - 0.4);
    for (let n = 0; n < 5; n++) cowbell(s, at + 0.45 + n * 0.11, 0.5, n % 2 ? 0.6 : -0.6);
    synth.drum('triangle', out, at + 0.48, 0.9);
  },
};

/**
 * The gondola's sounds on the app's shared audio engine: cowbells and an alphorn call at the
 * station, turnstile clicks as the handle moves, hop boings, the doors and latch, the departure
 * bell with the cable humming, a gentle boing or clunk for too many or too few, an accordion
 * chord and a run that climbs the streak at the top, a gust and chattering teeth for cold
 * cocoa, the express whistle, new buildings and a new best. Everything is in the tune's key.
 * Component-scoped next to `GameMusic`; the lifecycle and the sound button live in `SoundEffects`.
 */
@Injectable()
export class GondolaSounds extends SoundEffects {
  /** `level` is the streak, so the summit chime climbs with it; `delay` waits that many seconds. */
  play(kind: GondolaSound, level = 0, delay = 0) {
    this.schedule((sound, at) => this.voice(kind, sound, at, level), delay);
  }

  private voice(kind: GondolaSound, sound: SoundOut, at: number, level: number) {
    VOICES[kind](sound, at, sound.tonic, level);
  }
}
