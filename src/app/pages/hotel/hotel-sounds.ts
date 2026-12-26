import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type HotelSound =
  | 'start'
  /** Nothing is there. */
  | 'nothing'
  | 'lift'
  /** Put down in the room, or back on the trolley. */
  | 'put'
  | 'back'
  /** There is no more room. */
  | 'full'
  /** The bell on the desk. */
  | 'bell'
  /** One line has been looked at (`level` = which). */
  | 'line'
  | 'question'
  /** The guest is puzzled. */
  | 'miss'
  /** Everything is as it was wished (`level` = the how-manieth). */
  | 'right'
  /** Before midnight. */
  | 'bright'
  | 'next'
  | 'help'
  | 'tick'
  /** The clock strikes midnight. */
  | 'midnight'
  | 'party'
  /** A guest in the book is tapped (`level` = which). */
  | 'hello'
  | 'best'
  | 'signs';

const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5]! + 12 * Math.floor(n / 5);
const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;
/** A ghost says something: two soft notes that slide into each other. */
const boo = (s: SoundOut, at: number, key: number, up: number, loud = 0.26) => {
  s.synth.note('clarinet', s.out, at, key - 12, 0.16, loud);
  s.synth.note('clarinet', s.out, at + 0.14, key - 12 + up, 0.3, loud);
};
const desk = (s: SoundOut, at: number, key: number, loud = 0.7) => {
  s.synth.drum('tock', s.out, at, 0.16);
  s.synth.note('celesta', s.out, at, key, 0.9, loud);
};

const VOICES: Record<HotelSound, Voice> = {
  start: (s, at, key) => {
    desk(s, at, key);
    [0, 2, 4].forEach((n, i) =>
      s.synth.note('harp', s.out, at + 0.2 + i * 0.1, key - 12 + degree(s, n), 0.6, 0.55),
    );
  },
  nothing: (s, at) => s.synth.drum('tock', s.out, at, 0.12),
  lift: (s, at, key) => {
    s.synth.note('pizz', s.out, at, key - 12, 0.2, 0.5);
    s.synth.note('pizz', s.out, at + 0.08, key - 8, 0.2, 0.45);
  },
  put: (s, at, key) => {
    s.synth.drum('tock', s.out, at, 0.3);
    s.synth.note('marimba', s.out, at + 0.03, key - 5, 0.3, 0.5);
  },
  back: (s, at, key) => {
    s.synth.note('pizz', s.out, at, key - 8, 0.2, 0.45);
    s.synth.drum('woodblock', s.out, at + 0.1, 0.16);
  },
  full: (s, at, key) => {
    s.synth.drum('tock', s.out, at, 0.26);
    s.synth.drum('tock', s.out, at + 0.12, 0.2);
    s.synth.note('pizz', s.out, at, key - 17, 0.2, 0.4);
  },
  bell: (s, at, key) => {
    desk(s, at, key + 4);
    desk(s, at + 0.18, key + 4, 0.45);
  },
  line: (s, at, key, level) =>
    s.synth.note('harp', s.out, at, key - 12 + degree(s, 1 + level), 0.5, 0.6),
  question: (s, at, key) => {
    s.synth.note('clarinet', s.out, at, key - 9, 0.14, 0.26);
    s.synth.note('clarinet', s.out, at + 0.14, key - 5, 0.2, 0.24);
  },
  miss: (s, at, key) => {
    boo(s, at, key, -2);
    s.synth.note('clarinet', s.out, at + 0.5, key - 17, 0.4, 0.2);
  },
  right: (s, at, key, level) => {
    const up = level % 4;
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('harp', s.out, at + i * 0.09, key - 12 + degree(s, n + up), 0.7, 0.7),
    );
    boo(s, at + 0.4, key, 7, 0.2);
    sparkle(bus(s), at + 0.45, key, 5);
  },
  bright: (s, at, key) => {
    [4, 5, 7].forEach((n, i) =>
      s.synth.note('celesta', s.out, at + i * 0.09, key - 12 + degree(s, n), 0.6, 0.5),
    );
  },
  next: (s, at, key) => {
    // The trolley rolls in, and somebody opens an envelope.
    s.synth.whoosh(s.out, at, 0.4, 200, 420, 0.08);
    s.synth.note('pizz', s.out, at + 0.35, key - 12, 0.3, 0.5);
  },
  help: (s, at, key) => {
    s.synth.note('harp', s.out, at, key - 5, 0.4, 0.5);
    s.synth.note('harp', s.out, at + 0.14, key, 0.5, 0.5);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  midnight: (s, at, key) => {
    // A big old clock, far away.
    [0, 1, 2, 3].forEach((n) => {
      s.synth.note('marimba', s.out, at + n * 0.45, key - 24, 0.9, 0.6);
      s.synth.note('harp', s.out, at + n * 0.45, key - 12, 0.9, 0.35);
    });
  },
  party: (s, at, key) => {
    [0, 2, 4, 5, 4, 2, 4, 5].forEach((n, i) => {
      s.synth.note(
        'marimba',
        s.out,
        at + i * 0.24,
        key - 12 + degree(s, n),
        0.3,
        0.55,
        i / 5 - 0.7,
      );
      s.synth.drum(i % 2 ? 'woodblock' : 'tock', s.out, at + i * 0.24, 0.18);
    });
    boo(s, at + 0.5, key, 4, 0.18);
    boo(s, at + 1.45, key + 5, 2, 0.18);
    sparkle(bus(s), at + 1.9, key, 8);
  },
  hello: (s, at, key, level) =>
    boo(s, at, key + degree(s, level % 5) - 5, [4, 7, 2, 5][level % 4]!),
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('celesta', s.out, at + i * 0.07, key - 12 + step, 0.3, 0.6, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  signs: (s, at, key) => {
    // A feather scratches over the page.
    [0, 0.11, 0.2, 0.34].forEach((d) => s.synth.hiss(s.out, at + d, 0.07, 1800, 0.1));
    boo(s, at + 0.55, key, 7);
    sparkle(bus(s), at + 0.8, key, 6);
  },
};

/** The sounds of The Ghost Hotel: a bell on a desk, a harp and friendly boos. Follows the effects switch. */
@Injectable()
export class HotelSounds extends SoundEffects {
  play(kind: HotelSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
