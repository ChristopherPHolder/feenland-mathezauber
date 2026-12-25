import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type PastureSound =
  /** Up the hill. */
  | 'start'
  | 'tap'
  /** A tile comes down (`level` = how many lie there now), or goes up again. */
  | 'lay'
  | 'lift'
  /** A row of grass rolls out. */
  | 'roll'
  /** A piece of fence is knocked in (`level` = how many stand now), or pulled out. */
  | 'knock'
  | 'pull'
  /** The cart is empty; not finished yet. */
  | 'empty'
  /** Not that one. */
  | 'miss'
  /** The dragon has its meadow (`level` = first tries so far). */
  | 'home'
  | 'finale'
  /** The evening sun's last seconds, and when it is down. */
  | 'tick'
  | 'dusk'
  /** After the fanfare: a new best, and a new meadow on the hill. */
  | 'best'
  | 'meadow'
  /** The hillside: a dragon says hello, all go to sleep, all wake up. */
  | 'hello'
  | 'night'
  | 'morning';

const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});
/** Soft earth under a tile of turf. */
function thud(s: SoundOut, at: number, volume = 1) {
  s.synth.slide(s.out, at, 0.11, 170, 70, 0.22 * volume, 'sine');
  s.synth.hiss(s.out, at, 0.09, 900, 0.05 * volume, 'lowpass', 1, 0.002);
}
/** The small high "prr?" of a dragon. */
function chirp(s: SoundOut, at: number, key: number, volume = 1) {
  s.synth.slide(s.out, at, 0.09, 520 + key * 3, 800 + key * 4, 0.07 * volume, 'triangle');
  s.synth.slide(s.out, at + 0.11, 0.13, 740 + key * 3, 1080 + key * 4, 0.07 * volume, 'triangle');
}

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;

const VOICES: Record<PastureSound, Voice> = {
  // A breeze over the hill, a run on the kalimba, and somebody chirps.
  start: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.5, 300, 1100, 0.06);
    [0, 1, 2, 4, 5, 7].forEach((n) =>
      s.synth.note('kalimba', s.out, at + 0.15 + n * 0.07, key + 12 + degree(s, n), 0.3, 0.9),
    );
    chirp(s, at + 0.8, key);
  },
  tap: (s, at) => s.synth.drum('tock', s.out, at, 0.3),
  // Every tile more sounds one step higher: laying a meadow is a small tune.
  lay: (s, at, key, level) => {
    thud(s, at + 0.05);
    s.synth.note('kalimba', s.out, at + 0.05, key + degree(s, level % 10), 0.2, 0.75);
  },
  lift: (s, at, key, level) => {
    s.synth.whoosh(s.out, at, 0.14, 500, 1500, 0.05);
    s.synth.note('kalimba', s.out, at + 0.03, key + degree(s, level % 10), 0.12, 0.4);
  },
  roll: (s, at, key, level) => {
    s.synth.whoosh(s.out, at, 0.32, 260, 900, 0.09);
    thud(s, at + 0.28, 0.8);
    [0, 1, 2].forEach((n) =>
      s.synth.note('kalimba', s.out, at + 0.06 + n * 0.08, key + degree(s, level + n), 0.18, 0.7),
    );
  },
  knock: (s, at, key, level) => {
    s.synth.drum('woodblock', s.out, at, 0.34);
    s.synth.drum('tock', s.out, at + 0.07, 0.4);
    s.synth.note('marimba', s.out, at + 0.05, key + degree(s, level % 10), 0.16, 0.6);
  },
  pull: (s, at) => {
    s.synth.whoosh(s.out, at, 0.12, 700, 300, 0.05);
    s.synth.drum('woodblock', s.out, at + 0.04, 0.2);
  },
  empty: (s, at, key) => {
    s.synth.drum('tock', s.out, at, 0.35);
    s.synth.drum('tock', s.out, at + 0.12, 0.25);
    s.synth.note('marimba', s.out, at + 0.14, key + 7, 0.14, 0.4);
  },
  // Not quite: the dragon tilts its head. Never a buzzer.
  miss: (s, at, key) => {
    s.synth.slide(s.out, at, 0.16, 520, 400, 0.07, 'triangle');
    s.synth.note('clarinet', s.out, at + 0.12, key + 7, 0.14, 0.4);
    s.synth.note('clarinet', s.out, at + 0.28, key + (s.minor ? 3 : 4), 0.3, 0.36);
  },
  // The fence goes up, knock after knock, a leap, and the dragon is home.
  home: (s, at, key, level) => {
    for (let n = 0; n < 6; n++)
      s.synth.drum('woodblock', s.out, at + 0.3 + n * 0.08, 0.14 + n * 0.02);
    chirp(s, at + 0.95, key);
    thud(s, at + 1.5, 0.9);
    const n = Math.min(5, Math.max(0, level));
    [0, 2, 4].forEach((step, i) =>
      s.synth.note('kalimba', s.out, at + 1.52 + i * 0.08, key + 12 + degree(s, n + step), 0.5, 1),
    );
    sparkle(bus(s), at + 1.76, key, 4 + Math.min(4, n));
  },
  finale: (s, at, key) => {
    for (let n = 0; n < 6; n++) s.synth.drum('conga', s.out, at + n * 0.1, 0.2 + n * 0.05);
    s.synth.drum('timpani', s.out, at + 0.64, 0.6);
    [0, 7, 12].forEach((step) => s.synth.note('horn', s.out, at + 0.64, key + step, 0.6, 0.5));
    sparkle(bus(s), at + 0.74, key, 6);
  },
  tick: (s, at, _key, level) => {
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1);
  },
  // The sun is down: the owl's hoo, hoo-hooo on a low flute, and a cricket.
  dusk: (s, at, key) => {
    s.synth.note('flute', s.out, at, key + 7, 0.4, 0.3);
    s.synth.note('flute', s.out, at + 0.55, key + 7, 0.16, 0.26);
    s.synth.note('flute', s.out, at + 0.75, key, 0.7, 0.3);
    for (let n = 0; n < 6; n++)
      s.synth.partial(s.out, at + 1.3 + n * 0.05, 2050, 0.012, 0.002, 0.03, 'sine', 1);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('glock', s.out, at + i * 0.07, key + 12 + step, 0.25, 0.8, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  meadow: (s, at, key) => {
    for (let n = 0; n < 5; n++) {
      thud(s, at + n * 0.1, 0.5);
      s.synth.note('kalimba', s.out, at + n * 0.1, key + 12 + degree(s, n), 0.3, 0.8, n / 3 - 0.6);
    }
    chirp(s, at + 0.62, key);
    sparkle(bus(s), at + 0.8, key, 7);
  },
  hello: (s, at, key, level) => {
    chirp(s, at, key + (level % 5) * 9);
    s.synth.note('kalimba', s.out, at + 0.2, key + 12 + degree(s, level), 0.3, 0.7);
  },
  night: (s, at, key) => {
    [4, 2, 1, 0].forEach((n, i) =>
      s.synth.note('musicbox', s.out, at + i * 0.28, key + 12 + degree(s, n), 0.5, 0.6),
    );
  },
  morning: (s, at, key) => {
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('flute', s.out, at + i * 0.12, key + 12 + degree(s, n), 0.25, 0.4),
    );
    chirp(s, at + 0.6, key);
  },
};

/** The sounds of the hillside, in the key of its tune. Follows the effects switch. */
@Injectable()
export class PastureSounds extends SoundEffects {
  play(kind: PastureSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
