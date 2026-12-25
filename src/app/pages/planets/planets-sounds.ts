import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type PlanetsSound =
  | 'start'
  /** The comet races through. */
  | 'zip'
  | 'take'
  /** Somebody says something about itself (`level` = which path: farther out sounds deeper). */
  | 'hello'
  /** It is not at home here. */
  | 'hot'
  | 'cold'
  | 'big'
  | 'small'
  /** It is (`level` = which place). */
  | 'fits'
  /** The rocket takes off (`level` = how many paths), and lands where nobody asked it to. */
  | 'launch'
  | 'landed'
  /** Not enough fuel, and the tanker. */
  | 'empty'
  | 'tanker'
  /** A tap that does nothing yet. */
  | 'knock'
  | 'map'
  /** The last seconds before the comet comes. */
  | 'tick'
  /** A whole sky is back in order (`level` = which task), and all of them. */
  | 'done'
  | 'party'
  /** After the fanfare: a new best, and a new card. */
  | 'best'
  | 'album';

const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5]! + 12 * Math.floor(n / 5);
const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});
/** The inner planets are quick and light, the outer ones slow and deep. */
const voiceOf = (s: SoundOut, place: number) => degree(s, 5 - Math.min(9, place));

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;

const VOICES: Record<PlanetsSound, Voice> = {
  start: (s, at, key) => {
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('harp', s.out, at + i * 0.11, key - 12 + degree(s, n), 0.6, 0.7),
    );
    s.synth.whoosh(s.out, at + 0.2, 0.9, 260, 900, 0.05);
  },
  zip: (s, at, key) => {
    s.synth.whoosh(s.out, at, 1.3, 500, 1700, 0.09);
    for (let n = 0; n < 8; n++)
      s.synth.note('harp', s.out, at + n * 0.07, key + degree(s, 7 - n), 0.3, 0.6 - n * 0.04);
  },
  take: (s, at, key) => {
    s.synth.note('pizz', s.out, at, key, 0.14, 0.6);
    s.synth.note('pizz', s.out, at + 0.07, key + 7, 0.16, 0.5);
  },
  hello: (s, at, key, level) => {
    const note = key + voiceOf(s, level);
    s.synth.note('marimba', s.out, at, note, 0.22, 0.7);
    s.synth.note('marimba', s.out, at + 0.13, note + 7, 0.3, 0.6);
  },
  // It sizzles, and the note bends away.
  hot: (s, at, key) => {
    s.synth.whoosh(s.out, at + 0.15, 0.7, 1500, 700, 0.05);
    s.synth.note('clarinet', s.out, at + 0.1, key + 2, 0.12, 0.42);
    s.synth.note('clarinet', s.out, at + 0.24, key - 1, 0.24, 0.36);
  },
  // Teeth that chatter.
  cold: (s, at, key) => {
    for (let n = 0; n < 7; n++) s.synth.drum('tock', s.out, at + 0.12 + n * 0.055, 0.1);
    s.synth.note('clarinet', s.out, at + 0.1, key - 5, 0.3, 0.34);
  },
  big: (s, at, key) => {
    s.synth.drum('woodblock', s.out, at + 0.24, 0.16);
    s.synth.note('horn', s.out, at + 0.12, key - 12, 0.2, 0.42);
    s.synth.note('horn', s.out, at + 0.32, key - 14, 0.24, 0.34);
  },
  small: (s, at, key) => {
    for (let n = 0; n < 4; n++) s.synth.drum('woodblock', s.out, at + 0.15 + n * 0.1, 0.09);
    s.synth.note('pizz', s.out, at + 0.12, key + 5, 0.14, 0.45);
    s.synth.note('pizz', s.out, at + 0.3, key + 2, 0.16, 0.4);
  },
  fits: (s, at, key, level) => {
    const note = key + voiceOf(s, level);
    [0, 4, 7].forEach((step, i) =>
      s.synth.note('harp', s.out, at + i * 0.08, note + (s.minor && i === 1 ? 3 : step), 0.5, 0.75),
    );
    sparkle(bus(s), at + 0.22, key, 4);
  },
  launch: (s, at, key, level) => {
    const far = Math.min(7, Math.max(1, level));
    s.synth.whoosh(s.out, at, 0.5 + far * 0.16, 220, 700 + far * 90, 0.11);
    // A soft tick for every path it crosses.
    for (let n = 0; n < far; n++)
      s.synth.note('pizz', s.out, at + 0.3 + n * 0.16, key - 5 + degree(s, n), 0.12, 0.42);
  },
  landed: (s, at, key) => {
    s.synth.note('marimba', s.out, at, key, 0.2, 0.6);
    s.synth.note('marimba', s.out, at + 0.14, key - 3, 0.3, 0.55);
  },
  empty: (s, at, key) => {
    for (let n = 0; n < 3; n++)
      s.synth.whoosh(s.out, at + n * 0.14, 0.12, 260 - n * 40, 200 - n * 40, 0.09 - n * 0.02);
    s.synth.note('clarinet', s.out, at + 0.4, key - 7, 0.24, 0.36);
  },
  tanker: (s, at, key) => {
    s.synth.note('horn', s.out, at, key - 12, 0.16, 0.45);
    s.synth.note('horn', s.out, at + 0.2, key - 12, 0.3, 0.5);
    for (let n = 0; n < 8; n++)
      s.synth.note('pizz', s.out, at + 0.7 + n * 0.11, key - 12 + degree(s, n), 0.12, 0.45);
  },
  knock: (s, at) => {
    s.synth.drum('woodblock', s.out, at, 0.12);
    s.synth.drum('woodblock', s.out, at + 0.11, 0.09);
  },
  map: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.3, 700, 1200, 0.04);
    s.synth.note('harp', s.out, at + 0.12, key + 7, 0.4, 0.5);
    s.synth.note('harp', s.out, at + 0.22, key + 12, 0.5, 0.55);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  done: (s, at, key, level) => {
    [0, 2, 4, 5, 7].forEach((n, i) =>
      s.synth.note(
        'harp',
        s.out,
        at + i * 0.1,
        key + degree(s, n + Math.min(2, level)),
        0.6,
        0.75,
        i / 5 - 0.4,
      ),
    );
    sparkle(bus(s), at + 0.55, key, 6);
  },
  // The eight of them, one after the other, from the Sun outwards.
  party: (s, at, key) => {
    for (let n = 0; n < 8; n++)
      s.synth.note('harp', s.out, at + n * 0.17, key + voiceOf(s, n), 0.8, 0.65, n / 5 - 0.7);
    s.synth.note('horn', s.out, at + 1.5, key - 12, 0.9, 0.42);
    sparkle(bus(s), at + 1.7, key, 7);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('glock', s.out, at + i * 0.07, key + step, 0.25, 0.7, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  album: (s, at, key) => {
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('harp', s.out, at + i * 0.09, key + degree(s, n), 0.4, 0.7),
    );
    sparkle(bus(s), at + 0.4, key, 7);
  },
};

/** The sounds of The Runaway Planets, in the key of its tune. Follows the effects switch. */
@Injectable()
export class PlanetsSounds extends SoundEffects {
  play(kind: PlanetsSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
