import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type GlobeSound =
  | 'start'
  /** The burner roars and the balloon is off; `level` = how far, from 0 to 3. */
  | 'fly'
  /** The camera clicks. */
  | 'click'
  /** The photo shows what was asked for, or somebody else. */
  | 'fits'
  | 'other'
  /** A tap that leads nowhere, and a stop that is too far. */
  | 'knock'
  | 'empty'
  | 'guide'
  | 'fill'
  /** Night has come. */
  | 'night'
  | 'tick'
  /** An order is done (`level` = which one), and all of them. */
  | 'done'
  | 'party'
  | 'hello'
  /** After the fanfare: a new best, and a new photo. */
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

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;

const VOICES: Record<GlobeSound, Voice> = {
  start: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.8, 240, 620, 0.08);
    [0, 2, 3, 5].forEach((n, i) =>
      s.synth.note('marimba', s.out, at + 0.15 + i * 0.12, key - 12 + degree(s, n), 0.3, 0.65),
    );
  },
  fly: (s, at, key, level) => {
    // Two breaths of fire, and wind for as long as the flight takes.
    s.synth.whoosh(s.out, at, 0.35, 300, 520, 0.12);
    s.synth.whoosh(s.out, at + 0.4, 0.5 + level * 0.25, 260, 700, 0.07);
    [0, 1, 2].forEach((n) =>
      s.synth.note('harp', s.out, at + 0.1 + n * 0.16, key - 12 + degree(s, n * 2), 0.5, 0.5),
    );
  },
  click: (s, at) => {
    s.synth.drum('tock', s.out, at, 0.26);
    s.synth.drum('woodblock', s.out, at + 0.07, 0.12);
  },
  fits: (s, at, key) => {
    [0, s.minor ? 3 : 4, 7, 12].forEach((step, i) =>
      s.synth.note('marimba', s.out, at + 0.14 + i * 0.09, key + step, 0.4, 0.72),
    );
    sparkle(bus(s), at + 0.45, key, 5);
  },
  // "Well, hello": friendly, but not the tune of having found it.
  other: (s, at, key) => {
    s.synth.note('marimba', s.out, at + 0.16, key + 4 - (s.minor ? 1 : 0), 0.2, 0.55);
    s.synth.note('marimba', s.out, at + 0.32, key, 0.2, 0.55);
    s.synth.note('clarinet', s.out, at + 0.5, key - 5, 0.3, 0.32);
  },
  knock: (s, at) => {
    s.synth.drum('woodblock', s.out, at, 0.12);
    s.synth.drum('woodblock', s.out, at + 0.11, 0.09);
  },
  empty: (s, at, key) => {
    for (let n = 0; n < 3; n++)
      s.synth.whoosh(s.out, at + n * 0.15, 0.12, 280 - n * 40, 210 - n * 40, 0.09 - n * 0.02);
    s.synth.note('clarinet', s.out, at + 0.42, key - 7, 0.24, 0.36);
  },
  guide: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.25, 700, 1100, 0.04);
    [0, 2, 4].forEach((n, i) =>
      s.synth.note('harp', s.out, at + 0.1 + i * 0.12, key + degree(s, n), 0.45, 0.5),
    );
  },
  fill: (s, at, key) => {
    for (let n = 0; n < 7; n++)
      s.synth.note('pizz', s.out, at + n * 0.11, key - 12 + degree(s, n), 0.12, 0.45);
  },
  // An owl, far away.
  night: (s, at, key) => {
    s.synth.note('clarinet', s.out, at, key - 5, 0.22, 0.36);
    s.synth.note('clarinet', s.out, at + 0.36, key - 5, 0.12, 0.3);
    s.synth.note('clarinet', s.out, at + 0.52, key - 7, 0.6, 0.36);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  done: (s, at, key, level) => {
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note(
        'harp',
        s.out,
        at + i * 0.1,
        key + degree(s, n + Math.min(3, level)),
        0.6,
        0.7,
        i / 4 - 0.4,
      ),
    );
  },
  party: (s, at, key) => {
    s.synth.whoosh(s.out, at, 1.6, 260, 760, 0.07);
    for (let n = 0; n < 8; n++)
      s.synth.note(
        'harp',
        s.out,
        at + n * 0.15,
        key - 5 + degree(s, n < 5 ? n : 9 - n),
        0.7,
        0.65,
        n / 5 - 0.7,
      );
    sparkle(bus(s), at + 1.4, key, 7);
  },
  hello: (s, at, key, level) => {
    const note = key + degree(s, level % 5) - 5;
    s.synth.note('marimba', s.out, at, note, 0.22, 0.7);
    s.synth.note('marimba', s.out, at + 0.13, note + 7, 0.3, 0.6);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12].forEach((step, i) =>
      s.synth.note('harp', s.out, at + i * 0.08, key + step, 0.4, 0.75, i / 4 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  album: (s, at, key) => {
    s.synth.drum('tock', s.out, at, 0.22);
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('marimba', s.out, at + 0.12 + i * 0.09, key + degree(s, n), 0.3, 0.7),
    );
    sparkle(bus(s), at + 0.5, key, 7);
  },
};

/** The sounds of Around the World, in the key of its tune. Follows the effects switch. */
@Injectable()
export class GlobeSounds extends SoundEffects {
  play(kind: GlobeSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
