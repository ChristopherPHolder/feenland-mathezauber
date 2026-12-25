import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type LakeSound =
  /** Onto the lake: a match, or the next lake of it. */
  | 'start'
  /** A pad before the firefly has flown. */
  | 'tap'
  /** A firefly lands on a number (`level` = which one along the jetty). */
  | 'hop'
  /** A lantern goes down on its pad (`level` = how many are out). */
  | 'sun'
  | 'moon'
  /** Not that pad: the lantern will not stay. */
  | 'slip'
  /** The wind blows a firefly on. */
  | 'wind'
  /** A row (`level` = how long): the child's, and the other side's. */
  | 'row'
  | 'lost'
  | 'tie'
  /** The candle's last seconds, and when it goes out. */
  | 'tick'
  | 'out'
  /** After the fanfare: a new light in the child's sky. */
  | 'light';

const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});
/** A drop on still water. */
function plop(s: SoundOut, at: number, volume = 1) {
  s.synth.slide(s.out, at, 0.09, 260, 620, 0.12 * volume, 'sine');
  s.synth.slide(s.out, at + 0.09, 0.07, 480, 760, 0.05 * volume, 'sine');
}

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;

const VOICES: Record<LakeSound, Voice> = {
  // Water, and the harp runs out over it.
  start: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.6, 240, 800, 0.05);
    [0, 2, 4, 5, 7, 9].forEach((n, i) =>
      s.synth.note('harp', s.out, at + 0.1 + i * 0.07, key + degree(s, n), 0.5, 0.7, i / 4 - 0.6),
    );
  },
  tap: (s, at) => plop(s, at, 0.5),
  // The numbers along the jetty are a scale.
  hop: (s, at, key, level) => {
    s.synth.slide(s.out, at, 0.1, 900, 1300, 0.03, 'sine');
    s.synth.note('celesta', s.out, at + 0.06, key + 12 + degree(s, level), 0.25, 0.6);
  },
  sun: (s, at, key, level) => {
    plop(s, at + 0.5);
    [0, 2, 4].forEach((step, i) =>
      s.synth.note(
        'harp',
        s.out,
        at + 0.52 + i * 0.06,
        key + 12 + degree(s, (level % 3) + step),
        0.4,
        0.8,
      ),
    );
  },
  moon: (s, at, key, level) => {
    plop(s, at + 0.5, 0.8);
    [2, 0].forEach((step, i) =>
      s.synth.note(
        'celesta',
        s.out,
        at + 0.52 + i * 0.09,
        key + degree(s, (level % 3) + step),
        0.35,
        0.5,
      ),
    );
  },
  // The lantern bobs and comes back. Never a buzzer.
  slip: (s, at, key) => {
    plop(s, at, 0.7);
    s.synth.note('clarinet', s.out, at + 0.12, key + 7, 0.14, 0.36);
    s.synth.note('clarinet', s.out, at + 0.28, key + (s.minor ? 3 : 4), 0.3, 0.32);
  },
  wind: (s, at, key) => {
    s.synth.whoosh(s.out, at, 1.1, 300, 1300, 0.1);
    [5, 4, 2, 0].forEach((n, i) =>
      s.synth.note('celesta', s.out, at + 0.25 + i * 0.12, key + 12 + degree(s, n), 0.3, 0.4),
    );
  },
  // One lantern after the other lets go of the water, and the last one takes the harp along.
  row: (s, at, key, level) => {
    for (let n = 0; n < level; n++) {
      s.synth.note('harp', s.out, at + n * 0.24, key + 12 + degree(s, n * 2), 0.6, 0.9);
      s.synth.note('celesta', s.out, at + n * 0.24, key + 24 + degree(s, n * 2), 0.4, 0.5);
    }
    sparkle(bus(s), at + level * 0.24, key, 7);
  },
  lost: (s, at, key) => {
    [4, 2, 0].forEach((n, i) =>
      s.synth.note('clarinet', s.out, at + i * 0.22, key + degree(s, n), 0.3, 0.34),
    );
  },
  tie: (s, at, key) => {
    [2, 2, 1].forEach((n, i) =>
      s.synth.note('harp', s.out, at + i * 0.2, key + degree(s, n), 0.4, 0.6),
    );
  },
  tick: (s, at, _key, level) => {
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1);
  },
  // A gust over the water, the candle is out, and the rival giggles.
  out: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.9, 300, 1500, 0.12);
    s.synth.hiss(s.out, at + 0.2, 0.7, 900, 0.07, 'lowpass', 1, 0.15);
    s.synth.note('flute', s.out, at + 0.45, key, 0.5, 0.25);
    [0, 0.12, 0.24].forEach((t, n) =>
      s.synth.note('clarinet', s.out, at + 0.95 + t, key + 12 + (n % 2) * 3, 0.07, 0.25),
    );
  },
  light: (s, at, key) => {
    [0, 2, 4, 5, 7].forEach((n, i) =>
      s.synth.note(
        'celesta',
        s.out,
        at + i * 0.08,
        key + 12 + degree(s, n),
        0.35,
        0.7,
        i / 3 - 0.6,
      ),
    );
    sparkle(bus(s), at + 0.45, key, 8);
  },
};

/** The sounds of the lake, in the key of its tune. Follows the effects switch. */
@Injectable()
export class LakeSounds extends SoundEffects {
  play(kind: LakeSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
