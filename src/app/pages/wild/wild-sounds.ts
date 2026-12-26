import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type WildSound =
  | 'start'
  /** Somebody moves in (`level` = how many of them there are now). */
  | 'more'
  | 'less'
  | 'nothing'
  /** The day begins. */
  | 'morning'
  /** A bite (`level` = the how-manieth of the day). */
  | 'munch'
  /** Somebody finds nothing to eat. */
  | 'hungry'
  /** A kind is gone. */
  | 'gone'
  /** A bee is at a flower (`level` = the how-manieth). */
  | 'buzz'
  /** Up and away to the south; and fast asleep. */
  | 'away'
  | 'snooze'
  /** One more hunter comes along. */
  | 'guest'
  /** A card is right, and the chain goes on (`level` = the how-manieth). */
  | 'found'
  | 'miss'
  /** A place lives (`level` = the how-manieth). */
  | 'right'
  /** Before the rain. */
  | 'dry'
  | 'rain'
  | 'next'
  | 'help'
  | 'tick'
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
/** Something soft lands in the grass. */
const lands = (s: SoundOut, at: number, level = 0.16) => s.synth.drum('tock', s.out, at, level);

const VOICES: Record<WildSound, Voice> = {
  start: (s, at, key) => {
    [0, 2, 4].forEach((n, i) =>
      s.synth.note('kalimba', s.out, at + i * 0.13, key + degree(s, n), 0.5, 0.6),
    );
    s.synth.note('flute', s.out, at + 0.42, key + 12, 0.3, 0.25);
  },
  more: (s, at, key, level) => {
    lands(s, at);
    s.synth.note('kalimba', s.out, at + 0.03, key + degree(s, level % 8), 0.3, 0.6);
  },
  less: (s, at, key, level) => {
    lands(s, at, 0.12);
    s.synth.note('kalimba', s.out, at + 0.03, key - 5 + degree(s, level % 8), 0.22, 0.4);
  },
  nothing: (s, at) => lands(s, at, 0.12),
  morning: (s, at, key) => {
    // Somebody crows, a long way off.
    [7, 9, 12, 9].forEach(
      (step, i) =>
      s.synth.note('clarinet', s.out, at + [0, 0.13, 0.26, 0.62][i]!, key + step, i === 2 ? 0.34 : 0.14, 0.3), // prettier-ignore
    );
  },
  munch: (s, at, key, level) => {
    s.synth.drum('tock', s.out, at, 0.22);
    s.synth.drum('tock', s.out, at + 0.09, 0.14);
    s.synth.note('pizz', s.out, at, key - 12 + degree(s, level % 7), 0.14, 0.5);
  },
  hungry: (s, at, key) => {
    // A stomach that rumbles.
    s.synth.slide(s.out, at, 0.34, 96, 62, 0.2);
    s.synth.slide(s.out, at + 0.36, 0.4, 84, 54, 0.2);
    s.synth.note('clarinet', s.out, at + 0.15, key - 2, 0.2, 0.28);
    s.synth.note('clarinet', s.out, at + 0.38, key - (s.minor ? 5 : 4), 0.4, 0.26);
  },
  gone: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.5, 620, 240, 0.1);
    s.synth.note('clarinet', s.out, at + 0.1, key + 3, 0.25, 0.26);
    s.synth.note('clarinet', s.out, at + 0.36, key - 2, 0.5, 0.24);
  },
  buzz: (s, at, key, level) => {
    s.synth.slide(s.out, at, 0.16, 172, 196, 0.07);
    s.synth.slide(s.out, at + 0.16, 0.14, 196, 176, 0.06);
    s.synth.note('kalimba', s.out, at + 0.3, key - 12 + degree(s, level % 7), 0.2, 0.4);
  },
  away: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.7, 280, 760, 0.09);
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('flute', s.out, at + 0.08 + i * 0.12, key - 12 + degree(s, n), 0.2, 0.26),
    );
  },
  snooze: (s, at, key) => {
    [4, 2, 0].forEach((n, i) =>
      s.synth.note('celesta', s.out, at + i * 0.22, key - 12 + degree(s, n), 0.5, 0.45),
    );
    s.synth.whoosh(s.out, at + 0.5, 0.7, 240, 150, 0.06);
  },
  guest: (s, at, key) => {
    [0, 1, 2].forEach((n) => lands(s, at + n * 0.16, 0.12 + n * 0.04));
    s.synth.note('clarinet', s.out, at + 0.5, key - 12 + degree(s, 2), 0.16, 0.28);
    s.synth.note('clarinet', s.out, at + 0.68, key - 12 + degree(s, 4), 0.3, 0.28);
  },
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
  dry: (s, at, key) => {
    [4, 5, 7].forEach((n, i) =>
      s.synth.note('bell', s.out, at + i * 0.09, key - 12 + degree(s, n), 0.6, 0.45),
    );
  },
  next: (s, at) => {
    s.synth.whoosh(s.out, at, 0.4, 260, 560, 0.08);
    lands(s, at + 0.36);
  },
  help: (s, at, key) => {
    s.synth.note('kalimba', s.out, at, key - 5, 0.25, 0.5);
    s.synth.note('kalimba', s.out, at + 0.14, key, 0.35, 0.5);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  rain: (s, at, key) => {
    s.synth.hiss(s.out, at, 1.6, 900, 0.09);
    for (let n = 0; n < 9; n++)
      s.synth.note('kalimba', s.out, at + n * 0.15, key - 12 + degree(s, (n * 3) % 6), 0.12, 0.3, (n % 3) / 2 - 0.5); // prettier-ignore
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
      lands(s, at + n * 0.45, 0.2);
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
    s.synth.note('bell', s.out, at, key, 0.6, 0.4);
    s.synth.drum('tock', s.out, at + 0.3, 0.3);
    sparkle(bus(s), at + 0.45, key, 7);
  },
};

/** The sounds of The Little Wilderness: small hands, small bites, a crow far away and rain. Follows the effects switch. */
@Injectable()
export class WildSounds extends SoundEffects {
  play(kind: WildSound, level = 0, delay = 0) {
    // The tune's key is a low one; the effects sit an octave above it.
    this.schedule(
      (s, at) => VOICES[kind](s, at, s.tonic < 60 ? s.tonic + 12 : s.tonic, level),
      delay,
    );
  }
}
