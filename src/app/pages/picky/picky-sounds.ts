import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type PickySound =
  | 'start'
  /** The one that is given next. */
  | 'take'
  /** Through the air into a mouth. */
  | 'fly'
  /** That was good (`level` = the how-manieth). */
  | 'yum'
  /** Out it comes again. */
  | 'bah'
  /** What nobody wants goes away. */
  | 'clear'
  /** An answer: right (`level` = the first or the second monster), or not. */
  | 'right'
  | 'miss'
  | 'help'
  /** A very empty tummy, and the table shakes. */
  | 'rumble'
  | 'tick'
  | 'party'
  /** An animal of the book is tapped (`level` = which). */
  | 'hello'
  /** After the fanfare: a new best, and a new animal. */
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
/** Munch, munch. */
const chews = (s: SoundOut, at: number, times: number) => {
  for (let n = 0; n < times; n++)
    s.synth.drum('woodblock', s.out, at + n * 0.15, 0.1 + (n % 2) * 0.05);
};
/** Plates on a table. */
const plates = (s: SoundOut, at: number, times: number, loud = 0.2) => {
  for (let n = 0; n < times; n++) s.synth.drum('tock', s.out, at + n * 0.09, loud - n * 0.02);
};

const VOICES: Record<PickySound, Voice> = {
  start: (s, at, key) => {
    [0, 2, 3, 5].forEach((n, i) =>
      s.synth.note('pizz', s.out, at + i * 0.14, key - 12 + degree(s, n), 0.3, 0.7),
    );
    s.synth.note('tuba', s.out, at + 0.62, key - 24, 0.35, 0.6);
  },
  take: (s, at, key) => s.synth.note('pizz', s.out, at, key - 5, 0.2, 0.55),
  fly: (s, at) => s.synth.whoosh(s.out, at, 0.34, 300, 760, 0.09),
  yum: (s, at, key, level) => {
    const n = level % 5;
    s.synth.note('tuba', s.out, at, key - 24 + degree(s, 2), 0.14, 0.5);
    s.synth.note('tuba', s.out, at + 0.16, key - 24 + degree(s, 4), 0.24, 0.55);
    s.synth.note('marimba', s.out, at + 0.05, key - 12 + degree(s, n), 0.3, 0.6);
    s.synth.note('marimba', s.out, at + 0.18, key - 12 + degree(s, n + 2), 0.3, 0.6);
    chews(s, at + 0.3, 4);
  },
  bah: (s, at, key) => {
    s.synth.note('tuba', s.out, at, key - 18, 0.12, 0.45);
    s.synth.note('tuba', s.out, at + 0.13, key - 25, 0.34, 0.5);
    s.synth.whoosh(s.out, at + 0.12, 0.4, 700, 260, 0.1);
  },
  clear: (s, at) => {
    s.synth.whoosh(s.out, at, 0.45, 600, 240, 0.1);
    plates(s, at + 0.2, 4, 0.16);
  },
  right: (s, at, key, level) => {
    const up = level ? 1 : 0;
    [0, 2, 3, 5].forEach((n, i) =>
      s.synth.note('harp', s.out, at + i * 0.09, key - 12 + degree(s, n + up), 0.5, 0.75),
    );
    s.synth.note('tuba', s.out, at, key - 24, 0.18, 0.5);
    s.synth.note('tuba', s.out, at + 0.36, key - 12, 0.4, 0.5);
    sparkle(bus(s), at + 0.4, key, 6);
  },
  miss: (s, at, key) => {
    s.synth.note('clarinet', s.out, at, key - 10, 0.18, 0.32);
    s.synth.note('clarinet', s.out, at + 0.2, key - 13 + (s.minor ? 1 : 0), 0.28, 0.28);
  },
  help: (s, at, key) => {
    s.synth.note('kalimba', s.out, at, key - 5, 0.25, 0.5);
    s.synth.note('kalimba', s.out, at + 0.14, key, 0.35, 0.5);
  },
  rumble: (s, at, key) => {
    [0, 1, 0, 3, 1, 0].forEach((n, i) =>
      s.synth.note('tuba', s.out, at + i * 0.1, key - 31 + n, 0.13, 0.6),
    );
    s.synth.drum('timpani', s.out, at, 0.35);
    s.synth.drum('timpani', s.out, at + 0.3, 0.25);
    plates(s, at + 0.15, 7, 0.2);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  party: (s, at, key) => {
    for (let n = 0; n < 4; n++) {
      s.synth.note('tuba', s.out, at + n * 0.5, key - 24 + degree(s, [0, 2, 3, 0][n]!), 0.2, 0.6);
      s.synth.note('pizz', s.out, at + n * 0.5 + 0.25, key - 12, 0.16, 0.45);
      s.synth.note('pizz', s.out, at + n * 0.5 + 0.25, key - 5, 0.16, 0.45);
    }
    [0, 2, 3, 5, 3, 2, 3, 5].forEach((n, i) =>
      s.synth.note('marimba', s.out, at + i * 0.25, key - 12 + degree(s, n), 0.3, 0.6, i / 5 - 0.7),
    );
    sparkle(bus(s), at + 2.1, key, 8);
  },
  hello: (s, at, key, level) => {
    chews(s, at, 2);
    s.synth.note('marimba', s.out, at + 0.12, key - 12 + degree(s, level % 7), 0.4, 0.7);
    s.synth.note('marimba', s.out, at + 0.26, key - 12 + degree(s, (level % 7) + 2), 0.4, 0.6);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('glock', s.out, at + i * 0.07, key + step, 0.25, 0.6, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  album: (s, at, key) => {
    chews(s, at, 3);
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('harp', s.out, at + 0.1 + i * 0.09, key - 12 + degree(s, n), 0.5, 0.75),
    );
    sparkle(bus(s), at + 0.5, key, 7);
  },
};

/** The sounds of The Picky Monsters, in the key of their dinner music. Follows the effects switch. */
@Injectable()
export class PickySounds extends SoundEffects {
  play(kind: PickySound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
