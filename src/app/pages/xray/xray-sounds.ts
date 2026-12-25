import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type XraySound =
  | 'start'
  /** The light is tapped where nothing is. */
  | 'nothing'
  /** One of several is found (`level` = the how-manieth). */
  | 'found'
  | 'miss'
  /** A patient is well (`level` = the how-manieth). */
  | 'right'
  /** A crack is found and gets its plaster cast. */
  | 'plaster'
  /** In time: the light is still bright. */
  | 'bright'
  /** One goes, the next one comes. */
  | 'next'
  | 'help'
  | 'tick'
  /** The doctor has to rest. */
  | 'yawn'
  | 'party'
  /** A photo of the collection is tapped (`level` = which). */
  | 'hello'
  /** After the fanfare: a new best, and a new photo. */
  | 'best'
  | 'photo';

const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5]! + 12 * Math.floor(n / 5);
const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;
/** The light hums up. */
const glows = (s: SoundOut, at: number, key: number, level = 0.4) =>
  [0, 7, 12].forEach((step, i) =>
    s.synth.note('celesta', s.out, at + i * 0.07, key - 12 + step, 0.6, level),
  );
/** Small paws. */
const steps = (s: SoundOut, at: number, many = 4) => {
  for (let n = 0; n < many; n++) s.synth.drum('tock', s.out, at + n * 0.12, 0.13 + (n % 2) * 0.05);
};

const VOICES: Record<XraySound, Voice> = {
  start: (s, at, key) => {
    glows(s, at, key);
    s.synth.note('bell', s.out, at + 0.36, key, 0.7, 0.4);
  },
  nothing: (s, at) => s.synth.drum('tock', s.out, at, 0.12),
  found: (s, at, key, level) => {
    s.synth.note('kalimba', s.out, at, key - 12 + degree(s, level % 6), 0.3, 0.6);
    s.synth.note('kalimba', s.out, at + 0.12, key - 12 + degree(s, (level % 6) + 2), 0.4, 0.6);
  },
  miss: (s, at, key) => {
    s.synth.note('clarinet', s.out, at, key - 7, 0.18, 0.32);
    s.synth.note('clarinet', s.out, at + 0.2, key - (s.minor ? 9 : 8), 0.28, 0.28);
  },
  right: (s, at, key, level) => {
    const up = level % 4;
    [0, 2, 4].forEach((n, i) =>
      s.synth.note('celesta', s.out, at + i * 0.09, key - 12 + degree(s, n + up), 0.5, 0.7),
    );
    s.synth.note('bell', s.out, at + 0.3, key + degree(s, up), 0.6, 0.4);
    sparkle(bus(s), at + 0.35, key, 5);
  },
  plaster: (s, at, key, level) => {
    s.synth.whoosh(s.out, at, 0.35, 320, 700, 0.09);
    s.synth.drum('tock', s.out, at + 0.34, 0.24);
    s.synth.drum('tock', s.out, at + 0.48, 0.2);
    VOICES.right(s, at + 0.5, key, level);
  },
  bright: (s, at, key) => {
    [4, 5, 7].forEach((n, i) =>
      s.synth.note('bell', s.out, at + i * 0.09, key - 12 + degree(s, n), 0.6, 0.45),
    );
  },
  next: (s, at) => {
    steps(s, at);
    steps(s, at + 0.62, 5);
  },
  help: (s, at, key) => {
    s.synth.note('kalimba', s.out, at, key - 5, 0.25, 0.5);
    s.synth.note('kalimba', s.out, at + 0.14, key, 0.35, 0.5);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  yawn: (s, at, key) => {
    s.synth.note('clarinet', s.out, at, key - 5, 0.22, 0.32);
    s.synth.note('clarinet', s.out, at + 0.24, key - 10, 0.3, 0.32);
    s.synth.note('clarinet', s.out, at + 0.58, key - 17, 0.6, 0.3);
    glows(s, at + 0.2, key - 12, 0.18);
  },
  party: (s, at, key) => {
    [0, 2, 3, 5, 3, 5, 6, 7].forEach((n, i) =>
      s.synth.note(
        'celesta',
        s.out,
        at + i * 0.22,
        key - 12 + degree(s, n),
        0.5,
        0.65,
        i / 5 - 0.7,
      ),
    );
    for (let n = 0; n < 4; n++) {
      steps(s, at + n * 0.45, 2);
      s.synth.note('pizz', s.out, at + n * 0.45, key - 24 + degree(s, [0, 3, 2, 0][n]!), 0.3, 0.6);
    }
    sparkle(bus(s), at + 1.9, key, 8);
  },
  hello: (s, at, key, level) => {
    s.synth.drum('tock', s.out, at, 0.2);
    s.synth.note('kalimba', s.out, at + 0.06, key - 12 + degree(s, level % 7), 0.4, 0.7);
    s.synth.note('kalimba', s.out, at + 0.2, key - 12 + degree(s, (level % 7) + 2), 0.4, 0.6);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('glock', s.out, at + i * 0.07, key + step, 0.25, 0.6, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  photo: (s, at, key) => {
    glows(s, at, key, 0.5);
    s.synth.drum('tock', s.out, at + 0.3, 0.3);
    sparkle(bus(s), at + 0.45, key, 7);
  },
};

/** The sounds of The X-ray Clinic: soft chimes, small paws and a yawn. Follows the effects switch. */
@Injectable()
export class XraySounds extends SoundEffects {
  play(kind: XraySound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
