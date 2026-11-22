import { DestroyRef, inject, Injectable } from '@angular/core';
import type { AudioBuses } from '../../core/audio/audio-engine';
import { AudioEngine } from '../../core/audio/audio-engine';
import { midiToHz } from '../../core/audio/notes';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';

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
function cowbell(buses: AudioBuses, at: number, volume = 1, pan = 0) {
  const { synth, effects: out } = buses;
  const f = 560 * (1 + pan * 0.04);
  synth.partial(out, at, f, 0.045 * volume, 0.001, 0.35, 'square');
  synth.partial(out, at, f * 1.51, 0.03 * volume, 0.001, 0.25, 'square');
  synth.hiss(out, at, 0.02, 1800, 0.05 * volume, 'bandpass', 3);
}

/** The cable running over the wheels: a low motor hum and a whirr of wind. */
function cable(buses: AudioBuses, at: number, seconds: number, volume = 1) {
  const { synth, effects: out } = buses;
  synth.slide(out, at, seconds, 55, 82, 0.05 * volume, 'triangle');
  synth.whoosh(out, at, seconds, 350, 900, 0.05 * volume);
}

/** A cabin bell: a bright little ding. */
function ding(buses: AudioBuses, at: number, midi: number, volume = 1) {
  const { synth, effects: out } = buses;
  const f = midiToHz(midi);
  synth.partial(out, at, f, 0.09 * volume, 0.002, 0.9);
  synth.partial(out, at, f * 2.76, 0.03 * volume, 0.001, 0.3);
  synth.partial(out, at, f * 5.4, 0.012 * volume, 0.001, 0.1);
}

type Voice = (buses: AudioBuses, at: number, key: number, level: number) => void;

const VOICES: Record<GondolaSound, Voice> = {
  // The station opens: cowbells, an alphorn call and the cable starting to run.
  start: (buses, at, key) => {
    const { synth, effects: out } = buses;
    cowbell(buses, at, 0.8, -0.5);
    cowbell(buses, at + 0.16, 0.6, 0.5);
    [0, 4, 7].forEach((step, n) =>
      synth.note('horn', out, at + 0.3 + n * 0.16, key + step, 0.14, 0.75),
    );
    synth.note('horn', out, at + 0.78, key + 12, 0.6, 0.85);
    cable(buses, at + 0.5, 1, 0.8);
  },
  // The handle moves a seat: a soft click of the turnstile.
  seat: (buses, at) => {
    buses.synth.drum('tock', buses.effects, at, 0.22);
    buses.synth.hiss(buses.effects, at, 0.015, 3500, 0.03, 'bandpass', 4);
  },
  // A digit on the number pad.
  key: (buses, at) => buses.synth.drum('woodblock', buses.effects, at, 0.25),
  // The group hops in: boing, boing, and the cabin rocks on its hanger.
  hop: (buses, at) => {
    const { synth, effects: out } = buses;
    synth.slide(out, at, 0.14, 320, 720, 0.06);
    synth.slide(out, at + 0.1, 0.14, 380, 860, 0.05);
    synth.drum('tock', out, at + 0.2, 0.4);
    synth.slide(out, at + 0.22, 0.3, 190, 170, 0.025, 'triangle', 4);
  },
  // The cabin doors slide shut and the latch clunks.
  door: (buses, at) => {
    const { synth, effects: out } = buses;
    synth.whoosh(out, at, 0.18, 1400, 500, 0.07);
    synth.drum('lowtom', out, at + 0.16, 0.45);
    synth.drum('anvil', out, at + 0.17, 0.12);
  },
  // Ding-ding-dong, and the cabin rides off along the cable.
  bell: (buses, at, key) => {
    ding(buses, at, key + 16);
    ding(buses, at + 0.16, key + 16);
    ding(buses, at + 0.32, key + 12);
    cable(buses, at + 0.3, 1.6);
  },
  // Too many: they bounce back out of the cabin. Boing! Playful, never harsh.
  bounce: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.slide(out, at, 0.28, 520, 260, 0.06, 'triangle', 10);
    synth.slide(out, at + 0.26, 0.2, 380, 230, 0.04, 'triangle', 8);
    synth.drum('tock', out, at + 0.24, 0.3);
    synth.note('marimba', out, at + 0.45, key + 7, 0.15, 0.45);
    synth.note('marimba', out, at + 0.6, key + 2, 0.3, 0.4);
  },
  // Too few: the doors will not close. A soft double clunk and a "hmm".
  jam: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.drum('lowtom', out, at, 0.35);
    synth.drum('tock', out, at, 0.3);
    synth.drum('lowtom', out, at + 0.16, 0.3);
    synth.drum('tock', out, at + 0.16, 0.25);
    synth.note('marimba', out, at + 0.3, key + 7, 0.15, 0.45);
    synth.note('marimba', out, at + 0.46, key + 2, 0.3, 0.4);
  },
  // The cabin reaches the top: an accordion chord, a run up the scale with the streak.
  chime: (buses, at, key, streak) => {
    const { synth, effects: out } = buses;
    const root = Math.min(streak, 7);
    for (const step of [0, 4, 7]) synth.note('accordion', out, at, key + step, 0.18, 0.55);
    [0, 1, 2, 3].forEach((step, n) =>
      synth.note('glock', out, at + 0.08 + n * 0.08, key + 12 + degree(root + step), 0.2, 0.75),
    );
    ding(buses, at + 0.4, key + 24 + degree(root), 0.6);
    if (streak >= 2) cowbell(buses, at + 0.4, 0.6);
  },
  // Not that number: a soft two-note "hmm".
  slip: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.drum('tock', out, at, 0.3);
    synth.note('marimba', out, at + 0.02, key + 7, 0.15, 0.55);
    synth.note('marimba', out, at + 0.2, key + 2, 0.3, 0.5);
  },
  // The snow cloud arrives and the cocoa goes cold: a gust, chattering teeth, a shivery "brr".
  brrr: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.whoosh(out, at, 0.8, 500, 1600, 0.08);
    for (let n = 0; n < 8; n++) synth.drum('snap', out, at + 0.25 + n * 0.045, 0.18);
    synth.slide(out, at + 0.3, 0.5, midiToHz(key + 4), midiToHz(key - 1), 0.04, 'triangle', 9);
  },
  // The golden express: a two-tone steam whistle and a rush of speed.
  whistle: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.hiss(out, at, 0.5, 3000, 0.04, 'highpass', 0.7, 0.05);
    for (const step of [16, 19]) {
      synth.note('whistle', out, at, key + step, 0.3, 0.6);
      synth.note('whistle', out, at + 0.42, key + step, 0.5, 0.6);
    }
    synth.whoosh(out, at + 0.4, 0.6, 400, 2400, 0.09);
  },
  // The numbers swap places: a swish there and back.
  swap: (buses, at) => {
    const { synth, effects: out } = buses;
    synth.whoosh(out, at, 0.16, 800, 2600, 0.07);
    synth.whoosh(out, at + 0.14, 0.16, 2600, 800, 0.06);
    synth.drum('snap', out, at + 0.3, 0.25);
  },
  // A new building in the village: hammer taps, a harp sweep and a bell.
  building: (buses, at, key) => {
    const { synth, effects: out } = buses;
    for (let n = 0; n < 3; n++) synth.drum('woodblock', out, at + n * 0.14, 0.5);
    for (let n = 0; n < 8; n++)
      synth.note('harp', out, at + 0.45 + n * 0.045, key + 12 + degree(n), 0.3, 0.45, n / 8 - 0.5);
    ding(buses, at + 0.82, key + 24);
    synth.drum('triangle', out, at + 0.82, 0.6);
  },
  // A new best: the cowbells ring all over the meadow and a run climbs to the summit.
  best: (buses, at, key) => {
    const { synth, effects: out } = buses;
    for (let n = 0; n < 8; n++)
      synth.note('glock', out, at + n * 0.06, key + 12 + degree(n), 0.2, 0.7, n / 8 - 0.4);
    for (let n = 0; n < 5; n++) cowbell(buses, at + 0.45 + n * 0.11, 0.5, n % 2 ? 0.6 : -0.6);
    synth.drum('triangle', out, at + 0.48, 0.9);
  },
};

/**
 * The gondola's sounds on the app's shared audio engine: cowbells and an alphorn call at the
 * station, turnstile clicks as the handle moves, hop boings, the doors and latch, the departure
 * bell with the cable humming, a gentle boing or clunk for too many or too few, an accordion
 * chord and a run that climbs the streak at the top, a gust and chattering teeth for cold
 * cocoa, the express whistle, new buildings and a new best. Everything is in the tune's key.
 * Component-scoped next to `GameMusic`.
 */
@Injectable()
export class GondolaSounds {
  private readonly settings = inject(PlaytestStore);
  private readonly engine = inject(AudioEngine);
  private readonly music = inject(GameMusic);
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.destroyed = true));
  }

  /** What the header's sound button shows: any sound on. */
  get enabled() {
    const { music, effects } = this.settings.audio();
    return music || effects;
  }

  toggle() {
    this.settings.toggleSound();
  }

  /** `level` is the streak, so the summit chime climbs with it; `delay` waits that many seconds. */
  play(kind: GondolaSound, level = 0, delay = 0) {
    if (this.destroyed || !this.settings.audio().effects) return;
    void this.schedule(kind, level, delay).catch(() => undefined);
  }

  private async schedule(kind: GondolaSound, level: number, delay: number) {
    const buses = await this.engine.ready();
    if (!buses || this.destroyed || !this.settings.audio().effects) return;
    VOICES[kind](buses, buses.context.currentTime + 0.02 + delay, this.music.tonic, level);
  }
}
