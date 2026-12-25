import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type BallSound =
  | 'start'
  /** A butterfly flies to the floor (`level` = as the how-manieth). */
  | 'fly'
  /** And back to its flower. */
  | 'back'
  /** A tap that does nothing. */
  | 'knock'
  /** Three fit: they dance (`level` = the how-manieth trio). */
  | 'dance'
  /** Three do not fit. */
  | 'miss'
  /** Nobody fits, and that was right. */
  | 'nobody'
  | 'help'
  /** Nox looks round, has found a trio, has found none. */
  | 'hoot'
  | 'noxFinds'
  | 'yawn'
  | 'cloud'
  | 'tick'
  | 'party'
  /** A butterfly of the book is tapped (`level` = which). */
  | 'hello'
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
/** Three beats, and on each a chord: the first one low. */
const waltz = (s: SoundOut, at: number, key: number, bars: number, step: number) => {
  for (let n = 0; n < bars; n++) {
    const root = key - 12 + degree(s, [0, 3, 2, 0][n % 4]!);
    s.synth.note('pluck', s.out, at + n * step * 3, root - 12, 0.4, 0.8);
    for (const beat of [1, 2]) {
      s.synth.note('pizz', s.out, at + (n * 3 + beat) * step, root, 0.16, 0.5);
      s.synth.note('pizz', s.out, at + (n * 3 + beat) * step, root + 7, 0.16, 0.4);
    }
  }
};
/** Wings: short soft gusts. */
const wings = (s: SoundOut, at: number, times: number, loud = 0.05) => {
  for (let n = 0; n < times; n++) s.synth.whoosh(s.out, at + n * 0.075, 0.07, 420, 700, loud);
};

const VOICES: Record<BallSound, Voice> = {
  start: (s, at, key) => {
    waltz(s, at, key, 1, 0.24);
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('harp', s.out, at + 0.72 + i * 0.09, key - 12 + degree(s, n), 0.5, 0.6),
    );
  },
  fly: (s, at, key, level) => {
    wings(s, at, 5);
    s.synth.note('harp', s.out, at + 0.3, key - 12 + degree(s, [0, 2, 4][level % 3]!), 0.5, 0.7);
  },
  back: (s, at, key) => {
    wings(s, at, 4, 0.04);
    s.synth.note('harp', s.out, at + 0.26, key - 17, 0.4, 0.5);
  },
  knock: (s, at) => s.synth.drum('woodblock', s.out, at, 0.08),
  dance: (s, at, key, level) => {
    waltz(s, at, key, 2, 0.22);
    [0, 1, 2, 4, 3, 5].forEach((n, i) =>
      s.synth.note(
        'harp',
        s.out,
        at + i * 0.22,
        key - 12 + degree(s, n + Math.min(3, level)),
        0.5,
        0.75,
        i / 6 - 0.4,
      ),
    );
    sparkle(bus(s), at + 1.35, key, 6);
  },
  miss: (s, at, key) => {
    s.synth.note('clarinet', s.out, at, key - 10, 0.18, 0.32);
    s.synth.note('clarinet', s.out, at + 0.2, key - 13 + (s.minor ? 1 : 0), 0.28, 0.28);
  },
  nobody: (s, at, key) => {
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('harp', s.out, at + i * 0.1, key - 12 + degree(s, n), 0.5, 0.7),
    );
    sparkle(bus(s), at + 0.45, key, 6);
  },
  help: (s, at, key) => {
    s.synth.note('kalimba', s.out, at, key - 5, 0.25, 0.5);
    s.synth.note('kalimba', s.out, at + 0.14, key, 0.35, 0.5);
  },
  // Hoo, hoo-hoo.
  hoot: (s, at, key) => {
    s.synth.note('clarinet', s.out, at, key - 17, 0.3, 0.34);
    s.synth.note('clarinet', s.out, at + 0.45, key - 17, 0.14, 0.3);
    s.synth.note('clarinet', s.out, at + 0.63, key - 19, 0.36, 0.32);
  },
  noxFinds: (s, at, key) => {
    waltz(s, at, key - 5, 2, 0.22);
    s.synth.note('clarinet', s.out, at + 0.1, key - 12, 0.3, 0.3);
    s.synth.note('clarinet', s.out, at + 0.5, key - 8, 0.5, 0.3);
  },
  yawn: (s, at, key) => {
    s.synth.note('clarinet', s.out, at, key - 10, 0.3, 0.26);
    s.synth.note('clarinet', s.out, at + 0.28, key - 15, 0.5, 0.24);
  },
  cloud: (s, at) => {
    s.synth.whoosh(s.out, at, 0.8, 240, 760, 0.12);
    s.synth.whoosh(s.out, at + 0.5, 0.9, 800, 240, 0.1);
    wings(s, at + 0.3, 12, 0.04);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  party: (s, at, key) => {
    waltz(s, at, key, 4, 0.22);
    [0, 2, 4, 5, 4, 2, 3, 5, 7, 5, 4, 5].forEach((n, i) =>
      s.synth.note('harp', s.out, at + i * 0.22, key - 12 + degree(s, n), 0.5, 0.7, i / 8 - 0.7),
    );
    sparkle(bus(s), at + 2.7, key, 8);
  },
  hello: (s, at, key, level) => {
    wings(s, at, 4);
    s.synth.note('harp', s.out, at + 0.2, key - 12 + degree(s, level % 7), 0.6, 0.75);
    s.synth.note('harp', s.out, at + 0.34, key - 12 + degree(s, (level % 7) + 2), 0.6, 0.6);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('glock', s.out, at + i * 0.07, key + step, 0.25, 0.6, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  album: (s, at, key) => {
    wings(s, at, 4);
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('harp', s.out, at + 0.1 + i * 0.09, key - 12 + degree(s, n), 0.5, 0.75),
    );
    sparkle(bus(s), at + 0.5, key, 7);
  },
};

/** The sounds of The Butterfly Ball, in the key of its waltz. Follows the effects switch. */
@Injectable()
export class BallSounds extends SoundEffects {
  play(kind: BallSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
