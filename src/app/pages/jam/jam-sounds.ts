import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type JamSound =
  | 'start'
  /** A finger takes hold of a caterpillar. */
  | 'grab'
  /** It crawls over a cell (`level` = which cell of its lane). */
  | 'crawl'
  /** It cannot get any further. */
  | 'bump'
  | 'undo'
  | 'lamp'
  /** Rosa munches her strawberry. */
  | 'eat'
  /** The way is free, and off she crawls. */
  | 'free'
  /** The cocoon is spun (`level` = how many hang there now). */
  | 'cocoon'
  /** Done within the goal. */
  | 'clean'
  /** The snail's last seconds, and its bite. */
  | 'tick'
  | 'snail'
  | 'hatch'
  /** After the fanfare: a new best, and a new butterfly. */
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

const VOICES: Record<JamSound, Voice> = {
  start: (s, at, key) =>
    [0, 2, 1, 4, 5].forEach((n, i) =>
      s.synth.note('pizz', s.out, at + i * 0.1, key + degree(s, n), 0.3, 0.8),
    ),
  grab: (s, at, key) => s.synth.note('pizz', s.out, at, key + 7, 0.16, 0.5),
  // Little feet on a leaf: a soft pluck per cell, higher to the right.
  crawl: (s, at, key, level) => {
    s.synth.drum('tock', s.out, at, 0.09);
    s.synth.note('pizz', s.out, at, key + degree(s, Math.min(6, Math.max(0, level))), 0.14, 0.55);
  },
  // Soft bodies: a low hum, never a buzzer.
  bump: (s, at, key) => {
    s.synth.note('clarinet', s.out, at, key - 12, 0.12, 0.4);
    s.synth.note('clarinet', s.out, at + 0.12, key - 13, 0.16, 0.32);
  },
  undo: (s, at, key) =>
    [4, 2, 0].forEach((n, i) =>
      s.synth.note('pizz', s.out, at + i * 0.07, key + degree(s, n), 0.14, 0.5),
    ),
  lamp: (s, at, key) => {
    s.synth.note('glock', s.out, at, key + 7, 0.4, 0.4);
    s.synth.note('glock', s.out, at + 0.1, key + 12, 0.5, 0.45);
  },
  eat: (s, at, key) => {
    for (let n = 0; n < 3; n++) {
      s.synth.drum('tock', s.out, at + n * 0.13, 0.2);
      s.synth.note('pizz', s.out, at + n * 0.13, key + degree(s, n * 2), 0.16, 0.6);
    }
  },
  free: (s, at, key) => {
    for (let n = 0; n < 8; n++) {
      s.synth.drum('tock', s.out, at + n * 0.14, 0.1);
      s.synth.note('clarinet', s.out, at + n * 0.14, key - 12 + degree(s, n), 0.12, 0.42);
    }
  },
  cocoon: (s, at, key, level) => {
    s.synth.whoosh(s.out, at, 0.35, 500, 900, 0.05);
    [0, 2, 4].forEach((n, i) =>
      s.synth.note(
        'glock',
        s.out,
        at + 0.12 + i * 0.08,
        key + degree(s, n + Math.min(4, Math.max(0, level))),
        0.4,
        0.5,
      ),
    );
  },
  clean: (s, at, key) => {
    [0, 4, 7, 12].forEach((step, i) =>
      s.synth.note(
        'pizz',
        s.out,
        at + i * 0.08,
        key + (step === 4 && s.minor ? 3 : step),
        0.3,
        0.8,
      ),
    );
    sparkle(bus(s), at + 0.3, key, 5);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  // Munch, munch, munch.
  snail: (s, at, key) => {
    for (let n = 0; n < 3; n++) {
      s.synth.drum('lowtom', s.out, at + 0.7 + n * 0.26, 0.26);
      s.synth.whoosh(s.out, at + 0.7 + n * 0.26, 0.12, 700, 300, 0.07);
      s.synth.note('clarinet', s.out, at + 0.7 + n * 0.26, key - 12 - n, 0.14, 0.42);
    }
  },
  hatch: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.9, 380, 1100, 0.07);
    for (let n = 0; n < 9; n++)
      s.synth.note('harp', s.out, at + 0.3 + n * 0.11, key + degree(s, n), 0.6, 0.55, n / 9 - 0.5);
    sparkle(bus(s), at + 1.3, key, 8);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('glock', s.out, at + i * 0.07, key + 12 + step, 0.25, 0.8, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  album: (s, at, key) => {
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('harp', s.out, at + i * 0.09, key + 12 + degree(s, n), 0.4, 0.7),
    );
    sparkle(bus(s), at + 0.4, key, 7);
  },
};

/** The sounds of Caterpillar Jam, in the key of its tune. Follows the effects switch. */
@Injectable()
export class JamSounds extends SoundEffects {
  play(kind: JamSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
