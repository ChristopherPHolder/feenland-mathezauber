import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type AwakeSound =
  | 'start'
  /** The house answers. */
  | 'yes'
  | 'no'
  /** A light goes out (`level` = how many are left). */
  | 'out'
  /** Half of the house goes dark. */
  | 'wave'
  /** Somebody wants to keep the light on. */
  | 'slip'
  /** A finger on a window, or on "I know who!". */
  | 'knock'
  | 'lamp'
  /** The magpie strikes somebody off her list, and has found her own. */
  | 'magpie'
  | 'beaten'
  /** The last light (`level` = which house). */
  | 'found'
  /** The last seconds before the sunrise, and the cock. */
  | 'tick'
  | 'sun'
  | 'party'
  /** After the fanfare: a new best, and a new story. */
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

const VOICES: Record<AwakeSound, Voice> = {
  // A clock strikes softly.
  start: (s, at, key) =>
    [0, 3, 2, 0].forEach((n, i) =>
      s.synth.note('harp', s.out, at + i * 0.16, key - 12 + degree(s, n), 0.6, 0.7),
    ),
  yes: (s, at, key) => {
    s.synth.note('marimba', s.out, at, key + degree(s, 1), 0.2, 0.7);
    s.synth.note('marimba', s.out, at + 0.12, key + degree(s, 3), 0.35, 0.8);
  },
  no: (s, at, key) => {
    s.synth.note('marimba', s.out, at, key + degree(s, 2), 0.2, 0.7);
    s.synth.note('marimba', s.out, at + 0.12, key + degree(s, 0), 0.35, 0.75);
  },
  // The click of a lamp, and a note that sinks as the house gets darker.
  out: (s, at, key, level) => {
    s.synth.drum('tock', s.out, at, 0.14);
    s.synth.note('pizz', s.out, at + 0.02, key - 5 + degree(s, Math.min(8, level) - 2), 0.18, 0.55);
  },
  wave: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.8, 900, 260, 0.07);
    for (let n = 0; n < 6; n++)
      s.synth.note('pizz', s.out, at + n * 0.09, key + degree(s, 5 - n), 0.16, 0.55 - n * 0.05);
  },
  slip: (s, at, key) => {
    s.synth.note('clarinet', s.out, at, key - 5, 0.12, 0.4);
    s.synth.note('clarinet', s.out, at + 0.13, key - 6, 0.2, 0.32);
  },
  knock: (s, at) => {
    s.synth.drum('woodblock', s.out, at, 0.12);
    s.synth.drum('woodblock', s.out, at + 0.11, 0.09);
  },
  lamp: (s, at, key) => {
    s.synth.note('harp', s.out, at, key + 7, 0.4, 0.5);
    s.synth.note('harp', s.out, at + 0.1, key + 12, 0.5, 0.55);
  },
  magpie: (s, at) => {
    for (let n = 0; n < 3; n++) s.synth.drum('tock', s.out, at + 0.45 + n * 0.07, 0.13);
  },
  beaten: (s, at, key) => {
    for (let n = 0; n < 4; n++) s.synth.drum('tock', s.out, at + n * 0.07, 0.16);
    s.synth.note('clarinet', s.out, at + 0.3, key, 0.14, 0.4);
    s.synth.note('clarinet', s.out, at + 0.46, key - 5, 0.3, 0.38);
  },
  found: (s, at, key, level) => {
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
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  // A sleepy cock-a-doodle-doo on the horn.
  sun: (s, at, key) => {
    for (const [n, from, long] of [
      [0, 0, 0.14],
      [2, 0.18, 0.14],
      [4, 0.36, 0.3],
      [3, 0.7, 0.5],
    ] as const)
      s.synth.note('horn', s.out, at + from, key - 12 + degree(s, n), long, 0.5);
  },
  party: (s, at, key) => {
    // Everybody breathes out, and a lullaby of five notes.
    s.synth.whoosh(s.out, at, 1.6, 300, 700, 0.05);
    [4, 3, 4, 2, 0].forEach((n, i) =>
      s.synth.note('harp', s.out, at + 0.4 + i * 0.32, key + degree(s, n), 0.8, 0.65),
    );
    sparkle(bus(s), at + 2, key, 6);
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

/** The sounds of Who Is Still Awake?, in the key of its tune. Follows the effects switch. */
@Injectable()
export class AwakeSounds extends SoundEffects {
  play(kind: AwakeSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
