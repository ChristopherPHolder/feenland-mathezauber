import { DestroyRef, inject, Injectable } from '@angular/core';
import type { AudioBuses } from '../../core/audio/audio-engine';
import { AudioEngine } from '../../core/audio/audio-engine';
import { midiToHz } from '../../core/audio/notes';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';

export type MineSound =
  | 'start'
  | 'clink'
  | 'tick'
  | 'key'
  | 'pour'
  | 'fuse'
  | 'crack'
  | 'pay'
  | 'bell'
  | 'bump'
  | 'slip'
  | 'out'
  | 'light'
  | 'chime'
  | 'lode'
  | 'treasure'
  | 'best';

/** The minor pentatonic: the mine's tune is in D minor, and these notes all sit on it. */
const PENTATONIC = [0, 3, 5, 7, 10];
const degree = (n: number) => PENTATONIC[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
const pick = <T>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)];

/** A gem: a hard, bright ping with a sparkle of overtones. */
function gem(buses: AudioBuses, at: number, midi: number, volume = 1) {
  const { synth, effects: out } = buses;
  const f = midiToHz(midi);
  synth.partial(out, at, f, 0.07 * volume, 0.001, 0.3);
  synth.partial(out, at, f * 2.76, 0.025 * volume, 0.001, 0.12);
  synth.partial(out, at, f * 5.4, 0.012 * volume, 0.001, 0.05);
  synth.hiss(out, at, 0.01, 6500, 0.03 * volume, 'highpass');
}

/** A gold bar or a pickaxe: metal ringing with clangy, inharmonic partials. */
function metal(buses: AudioBuses, at: number, midi: number, volume = 1, ring = 1) {
  const { synth, effects: out } = buses;
  const f = midiToHz(midi);
  [1, 2.41, 3.87, 5.3].forEach((ratio, n) =>
    synth.partial(out, at, f * ratio, (0.07 * volume) / (n + 1), 0.001, (0.5 * ring) / (n + 1)),
  );
  synth.hiss(out, at, 0.02, 3800, 0.08 * volume, 'bandpass', 2);
}

/** Rock giving way: a dull thud and a crumble of grit. */
function rock(buses: AudioBuses, at: number, volume = 1) {
  const { synth, effects: out } = buses;
  synth.drum('lowtom', out, at, 0.5 * volume);
  synth.hiss(out, at, 0.12, 700, 0.14 * volume, 'lowpass', 0.8);
  for (let n = 0; n < 5; n++)
    synth.hiss(
      out,
      at + 0.03 + Math.random() * 0.2,
      0.015,
      900 + Math.random() * 1600,
      0.05 * volume,
      'bandpass',
      2,
    );
}

/** The cart trundling along the rails: a low rumble and the clack of the joints. */
function cart(buses: AudioBuses, at: number, seconds: number) {
  const { synth, effects: out } = buses;
  synth.hiss(out, at, seconds, 260, 0.1, 'lowpass', 0.7, 0.1);
  for (let t = 0.08; t < seconds; t += 0.26) {
    synth.drum('tock', out, at + t, 0.25);
    synth.drum('tock', out, at + t + 0.07, 0.18);
  }
}

type Voice = (buses: AudioBuses, at: number, key: number, level: number) => void;

const VOICES: Record<MineSound, Voice> = {
  // Two swings of the pickaxe into the rock, and the dig begins.
  start: (buses, at, key) => {
    const { synth, effects: out } = buses;
    for (const offset of [0, 0.28]) {
      metal(buses, at + offset, key + 19, 0.7, 0.6);
      rock(buses, at + offset + 0.01, 0.8);
    }
    [0, 3, 7, 12].forEach((step, n) =>
      synth.note('marimba', out, at + 0.6 + n * 0.08, key + step, 0.25, 0.8),
    );
    synth.drum('timpani', out, at + 0.84, 0.4);
  },
  // Into the cart: a gem pings, a gold bar clanks, a block thumps.
  clink: (buses, at, key, place) => {
    const { synth, effects: out } = buses;
    if (place === 0) {
      gem(buses, at, key + 24 + pick(PENTATONIC));
      synth.drum('tock', out, at, 0.15);
    } else if (place === 1) {
      metal(buses, at, key + 12 + pick([0, 7]), 0.8, 0.5);
      synth.drum('tock', out, at, 0.3);
    } else {
      synth.drum('lowtom', out, at, 0.55);
      synth.drum('tock', out, at, 0.4);
      gem(buses, at + 0.02, key + 19, 0.4);
    }
  },
  // Taking one back out: a pebble's tock.
  tick: (buses, at) => {
    buses.synth.drum('tock', buses.effects, at, 0.4);
    buses.synth.slide(buses.effects, at, 0.08, 700, 480, 0.03, 'triangle');
  },
  // A digit on the number pad: a light tap of a pebble.
  key: (buses, at) => buses.synth.drum('woodblock', buses.effects, at, 0.25),
  // A pile poured in: a cascade of gems rattling into the cart.
  pour: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.whoosh(out, at, 0.5, 2600, 1200, 0.05);
    for (let n = 0; n < 10; n++)
      gem(buses, at + n * 0.045 + Math.random() * 0.02, key + 24 + degree(9 - n), 0.55);
    synth.drum('shaker', out, at + 0.05, 0.6);
    synth.drum('lowtom', out, at + 0.45, 0.3);
  },
  // Ten fuse into one: a magic rush and the clang of a new gold bar.
  fuse: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.whoosh(out, at, 0.35, 400, 3200, 0.09);
    metal(buses, at + 0.3, key + 12, 1, 1.4);
    synth.drum('anvil', out, at + 0.3, 0.35);
    for (const step of [0, 3, 7]) gem(buses, at + 0.34 + step * 0.012, key + 24 + step, 0.5);
  },
  // One cracks into ten: a pickaxe strike, a crack, and bits tumbling out.
  crack: (buses, at, key) => {
    const { synth, effects: out } = buses;
    metal(buses, at, key + 19, 0.6, 0.4);
    synth.hiss(out, at + 0.02, 0.06, 1800, 0.25, 'bandpass', 0.9);
    synth.drum('kick', out, at + 0.02, 0.4);
    for (let n = 0; n < 7; n++)
      gem(buses, at + 0.1 + n * 0.05 + Math.random() * 0.03, key + 24 + pick(PENTATONIC), 0.45);
  },
  // Paying the customer: ka-ching.
  pay: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.drum('shaker', out, at, 0.5);
    gem(buses, at, key + 31, 0.8);
    gem(buses, at + 0.08, key + 36, 0.9);
    synth.drum('triangle', out, at + 0.08, 0.35);
  },
  // The shop bell: time to count. Ding-dong.
  bell: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.note('bell', out, at, key + 19, 0.3, 0.55);
    synth.note('bell', out, at + 0.28, key + 12, 0.5, 0.5);
  },
  // The cart bumps to a stop: a wooden knock and a soft "hmm", never a buzzer.
  bump: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.drum('lowtom', out, at, 0.45);
    synth.drum('tock', out, at + 0.02, 0.35);
    synth.slide(out, at, 0.18, 260, 180, 0.04, 'triangle');
    synth.note('marimba', out, at + 0.12, key + 7, 0.15, 0.55);
    synth.note('marimba', out, at + 0.3, key + 3, 0.3, 0.5);
  },
  // Not quite: a soft two-note "hmm" on the marimba.
  slip: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.drum('tock', out, at, 0.3);
    synth.note('marimba', out, at + 0.02, key + 7, 0.15, 0.6);
    synth.note('marimba', out, at + 0.2, key + 5, 0.3, 0.55);
  },
  // The lantern goes out: a little puff, the flame gone. Moss lights another.
  out: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.whoosh(out, at, 0.4, 1400, 300, 0.08);
    synth.note('flute', out, at + 0.15, key + 3, 0.2, 0.5);
    synth.note('flute', out, at + 0.4, key, 0.4, 0.45);
  },
  // Moss strikes a match and the lantern glows again.
  light: (buses, at, key) => {
    const { synth, effects: out } = buses;
    synth.hiss(out, at, 0.05, 3200, 0.12, 'bandpass', 1.5);
    synth.whoosh(out, at + 0.04, 0.35, 700, 2200, 0.05);
    synth.note('celesta', out, at + 0.12, key + 19, 0.3, 0.45);
  },
  // The order is right: ka-ching, gems sing up the scale with the streak, the cart rolls off.
  chime: (buses, at, key, streak) => {
    const { synth, effects: out } = buses;
    const root = Math.min(streak, 8);
    metal(buses, at, key + 24, 0.5, 0.8);
    [0, 1, 2, 3].forEach((step, n) => {
      const midi = key + 12 + degree(root + step);
      synth.note('glock', out, at + 0.05 + n * 0.07, midi, 0.2, 0.75, n * 0.2 - 0.3);
    });
    synth.note('marimba', out, at + 0.05, key + degree(root), 0.4, 0.6);
    if (streak >= 2) synth.drum('tambourine', out, at + 0.26, 0.5);
    cart(buses, at + 0.4, 1.4);
  },
  // The mother lode: a glittering landslide of gems, drums and a brass call.
  lode: (buses, at, key) => {
    const { synth, effects: out } = buses;
    const t = at + 0.45;
    synth.drum('timpani', out, t, 0.7);
    synth.drum('crash', out, t, 0.35);
    for (let n = 0; n < 14; n++)
      gem(buses, t + n * 0.04 + Math.random() * 0.02, key + 24 + degree(n), 0.5);
    synth.note('brass', out, t, key + 7, 0.14, 0.7);
    synth.note('brass', out, t + 0.16, key + 10, 0.14, 0.7);
    synth.note('brass', out, t + 0.32, key + 12, 0.6, 0.8);
  },
  // A new treasure for the collection: a harp sweep and twinkles.
  treasure: (buses, at, key) => {
    const { synth, effects: out } = buses;
    for (let n = 0; n < 9; n++)
      synth.note('harp', out, at + n * 0.045, key + 12 + degree(n), 0.3, 0.45, n / 9 - 0.5);
    for (let n = 0; n < 5; n++) gem(buses, at + 0.4 + n * 0.08, key + 31 + pick(PENTATONIC), 0.5);
    synth.drum('triangle', out, at + 0.4, 0.7);
  },
  // A new best: the gems climb all the way up and the triangle rings.
  best: (buses, at, key) => {
    const { synth, effects: out } = buses;
    for (let n = 0; n < 8; n++)
      synth.note('glock', out, at + n * 0.06, key + 12 + degree(n), 0.2, 0.7, n / 8 - 0.4);
    synth.drum('tambourine', out, at, 0.6);
    synth.drum('triangle', out, at + 0.48, 0.9);
    metal(buses, at + 0.48, key + 24, 0.6, 1.5);
  },
};

/**
 * The mine's sounds on the app's shared audio engine: gems pinging, bars clanking and blocks
 * thumping into the cart, a cascade for a pour, a magic clang when ten fuse, a pickaxe crack, a
 * ka-ching for paying, the shop bell, a soft bump or "hmm" for a slip, the lantern puffing out and
 * being lit again, a right-answer chime that climbs the streak while the cart rolls off, the
 * mother lode, new treasures and a new best. Everything is in the mine tune's key.
 * Component-scoped next to `GameMusic`.
 */
@Injectable()
export class MineSounds {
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

  /**
   * `level` is the pile for `clink` (0 gems, 1 bars, 2 blocks) and the streak for `chime`;
   * `delay` waits that many seconds first.
   */
  play(kind: MineSound, level = 0, delay = 0) {
    if (this.destroyed || !this.settings.audio().effects) return;
    void this.schedule(kind, level, delay).catch(() => undefined);
  }

  private async schedule(kind: MineSound, level: number, delay: number) {
    const buses = await this.engine.ready();
    if (!buses || this.destroyed || !this.settings.audio().effects) return;
    VOICES[kind](buses, buses.context.currentTime + 0.02 + delay, this.music.tonic, level);
  }
}
