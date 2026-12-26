import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type MuseumSound =
  | 'start'
  /** Nothing is there. */
  | 'nothing'
  /** Something is picked up; two things swap their places. */
  | 'lift'
  | 'swap'
  /** Something in the hall is tapped and tells what it is (`level` = which). */
  | 'look'
  /** The guard is at the doors. */
  | 'doors'
  | 'miss'
  /** It is right (`level` = the how-manieth). */
  | 'right'
  /** Before the sun was up. */
  | 'bright'
  | 'next'
  | 'help'
  | 'tick'
  /** The sun rises. */
  | 'sun'
  | 'party'
  /** A bone of the skeleton is tapped (`level` = which). */
  | 'hello'
  | 'best'
  | 'bone';

const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5]! + 12 * Math.floor(n / 5);
const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;
/** Two bones knock against each other. */
const knock = (s: SoundOut, at: number, loud = 0.28) => {
  s.synth.drum('woodblock', s.out, at, loud);
  s.synth.drum('tock', s.out, at + 0.07, loud * 0.8);
};
/** Something is put down on its plinth. */
const stands = (s: SoundOut, at: number, loud = 0.3) => s.synth.drum('tock', s.out, at, loud);

const VOICES: Record<MuseumSound, Voice> = {
  start: (s, at, key) => {
    stands(s, at);
    [0, 2, 4].forEach((n, i) =>
      s.synth.note('harp', s.out, at + 0.1 + i * 0.1, key - 12 + degree(s, n), 0.6, 0.6),
    );
  },
  nothing: (s, at) => stands(s, at, 0.12),
  lift: (s, at, key) => {
    s.synth.note('pizz', s.out, at, key - 12, 0.2, 0.5);
    s.synth.note('pizz', s.out, at + 0.08, key - 7, 0.2, 0.45);
  },
  swap: (s, at, key) => {
    s.synth.note('pizz', s.out, at, key - 5, 0.2, 0.5);
    s.synth.note('pizz', s.out, at + 0.1, key - 12, 0.2, 0.5);
    stands(s, at + 0.22, 0.26);
    stands(s, at + 0.3, 0.2);
  },
  look: (s, at, key, level) => {
    s.synth.note('harp', s.out, at, key - 12 + degree(s, level % 6), 0.5, 0.6);
    s.synth.note('harp', s.out, at + 0.12, key - 12 + degree(s, (level % 6) + 2), 0.6, 0.5);
  },
  doors: (s, at, key) => {
    knock(s, at, 0.34);
    s.synth.note('clarinet', s.out, at + 0.12, key - 24, 0.5, 0.2);
  },
  miss: (s, at, key) => {
    s.synth.note('clarinet', s.out, at, key - 7, 0.18, 0.32);
    s.synth.note('clarinet', s.out, at + 0.2, key - (s.minor ? 9 : 8), 0.28, 0.28);
  },
  right: (s, at, key, level) => {
    const up = level % 4;
    stands(s, at);
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('harp', s.out, at + 0.05 + i * 0.09, key - 12 + degree(s, n + up), 0.7, 0.7),
    );
    s.synth.note('celesta', s.out, at + 0.45, key - 12 + degree(s, up + 5), 0.7, 0.45);
    sparkle(bus(s), at + 0.45, key, 4);
  },
  bright: (s, at, key) => {
    [4, 5, 7].forEach((n, i) =>
      s.synth.note('celesta', s.out, at + i * 0.09, key - 12 + degree(s, n), 0.6, 0.5),
    );
  },
  next: (s, at, key) => {
    // The trolley rolls in.
    s.synth.whoosh(s.out, at, 0.4, 200, 420, 0.08);
    s.synth.note('pizz', s.out, at + 0.35, key - 12, 0.3, 0.5);
  },
  help: (s, at, key) => {
    s.synth.note('harp', s.out, at, key - 5, 0.4, 0.5);
    s.synth.note('harp', s.out, at + 0.14, key, 0.5, 0.5);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  sun: (s, at, key) => {
    [0, 1, 2, 4].forEach((n, i) =>
      s.synth.note('clarinet', s.out, at + i * 0.16, key - 17 + degree(s, n), 0.3, 0.26),
    );
    knock(s, at + 0.85, 0.3);
  },
  party: (s, at, key) => {
    // The bones dance.
    [0, 2, 4, 2, 5, 4, 2, 5].forEach((n, i) => {
      s.synth.note('marimba', s.out, at + i * 0.22, key - 12 + degree(s, n), 0.3, 0.6, i / 5 - 0.7);
      if (i % 2) knock(s, at + i * 0.22, 0.2);
    });
    for (let n = 0; n < 4; n++)
      s.synth.note('pizz', s.out, at + n * 0.44, key - 24 + degree(s, [0, 3, 2, 0][n]!), 0.3, 0.6);
    sparkle(bus(s), at + 1.9, key, 8);
  },
  hello: (s, at, key, level) => {
    knock(s, at, 0.22);
    s.synth.note('marimba', s.out, at + 0.1, key - 12 + degree(s, level % 7), 0.4, 0.7);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('celesta', s.out, at + i * 0.07, key - 12 + step, 0.3, 0.6, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  bone: (s, at, key) => {
    knock(s, at);
    [0, 2, 4, 7].forEach((n, i) =>
      s.synth.note('marimba', s.out, at + 0.15 + i * 0.1, key - 12 + degree(s, n), 0.4, 0.65),
    );
    sparkle(bus(s), at + 0.6, key, 6);
  },
};

/** The sounds of The Time Museum: a harp, knocking bones and soft steps. Follows the effects switch. */
@Injectable()
export class MuseumSounds extends SoundEffects {
  play(kind: MuseumSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
