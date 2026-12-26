import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type MazeSound =
  | 'start'
  /** That does not go. */
  | 'no'
  /** The loose piece turns. */
  | 'turn'
  /** A line slides (`level` = the how-manieth push). */
  | 'push'
  /** One step on the floor boards (`level` = which foot). */
  | 'step'
  /** The book is found (`level` = the how-manieth). */
  | 'found'
  /** …and within the goal. */
  | 'clean'
  /** The hare has found its book. */
  | 'hare'
  | 'next'
  | 'back'
  | 'lamp'
  | 'tick'
  /** The candle has burned down. */
  | 'out'
  | 'party'
  | 'lost'
  | 'best'
  | 'album';

const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5]! + 12 * Math.floor(n / 5);
const bus = (s: SoundOut): Buses => ({ context: s.context, synth: s.synth, music: s.out, effects: s.out }); // prettier-ignore

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;
/** A heavy shelf on old boards: it rumbles along, and stops with a thud. */
const rumble = (s: SoundOut, at: number, long: number, loud = 0.14) => {
  s.synth.whoosh(s.out, at, long, 120, 210, loud);
  s.synth.drum('tock', s.out, at + long, 0.3);
};
const pluck = (s: SoundOut, at: number, key: number, loud = 0.5, long = 0.4) =>
  s.synth.note('harp', s.out, at, key, long, loud);
const wood = (s: SoundOut, at: number, key: number, loud = 0.5) =>
  s.synth.note('marimba', s.out, at, key, 0.35, loud);
/** Pages, quite quickly. */
const pages = (s: SoundOut, at: number, times = 3) =>
  Array.from({ length: times }, (_, n) => s.synth.whoosh(s.out, at + n * 0.09, 0.07, 700, 1100, 0.05)); // prettier-ignore

const VOICES: Record<MazeSound, Voice> = {
  start: (s, at, key) => {
    // A big old door
    rumble(s, at, 0.4);
    [0, 2, 4].forEach((n, i) => pluck(s, at + 0.45 + i * 0.12, key - 12 + degree(s, n)));
  },
  no: (s, at, key) => {
    s.synth.drum('tock', s.out, at, 0.22);
    wood(s, at + 0.07, key - 17, 0.35);
  },
  turn: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.1, 160, 260, 0.08);
    wood(s, at + 0.06, key - 12, 0.4);
  },
  push: (s, at, key, level) => {
    rumble(s, at, 0.6);
    wood(s, at + 0.62, key - 12 + degree(s, level % 4), 0.4);
  },
  step: (s, at, key, level) => {
    s.synth.drum('tock', s.out, at, 0.1);
    s.synth.note('pizz', s.out, at, key - 12 + degree(s, level % 5), 0.12, 0.35);
  },
  found: (s, at, key, level) => {
    const up = level % 3;
    pages(s, at);
    [0, 2, 4].forEach((n, i) => pluck(s, at + 0.12 + i * 0.09, key - 12 + degree(s, n + up), 0.65, 0.7)); // prettier-ignore
    sparkle(bus(s), at + 0.45, key, 6);
  },
  clean: (s, at, key) => {
    [4, 5, 7].forEach((n, i) => s.synth.note('celesta', s.out, at + i * 0.09, key - 12 + degree(s, n), 0.6, 0.45)); // prettier-ignore
  },
  hare: (s, at, key) => {
    // It hops, and it is quite pleased with itself.
    [0, 4, 2, 5].forEach((n, i) => s.synth.note('clarinet', s.out, at + i * 0.13, key - 12 + degree(s, n), 0.09, 0.3)); // prettier-ignore
    pages(s, at + 0.5);
  },
  next: (s, at, key) => {
    pages(s, at, 2);
    pluck(s, at + 0.2, key - 12);
    pluck(s, at + 0.32, key - 5);
  },
  back: (s, at, key) => {
    rumble(s, at, 0.3, 0.1);
    [4, 2, 0].forEach((n, i) => wood(s, at + i * 0.08, key - 12 + degree(s, n), 0.35));
  },
  lamp: (s, at, key) => {
    pluck(s, at, key - 5);
    pluck(s, at + 0.14, key);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  out: (s, at, key) => {
    // Pfff, and it is dark.
    s.synth.whoosh(s.out, at, 0.3, 500, 200, 0.12);
    [4, 2, 0].forEach((n, i) =>
      pluck(s, at + 0.2 + i * 0.2, key - 12 + degree(s, n - 1), 0.4, 0.8),
    );
  },
  party: (s, at, key) => {
    [0, 2, 4, 5, 4, 2, 4, 5].forEach((n, i) => {
      s.synth.note('marimba', s.out, at + i * 0.22, key - 12 + degree(s, n), 0.3, 0.55, i / 5 - 0.7); // prettier-ignore
      pages(s, at + i * 0.22, 2);
    });
    sparkle(bus(s), at + 1.8, key, 8);
  },
  lost: (s, at, key) => {
    [4, 3, 2, 0].forEach((n, i) => s.synth.note('clarinet', s.out, at + i * 0.22, key - 12 + degree(s, n), 0.2, 0.28)); // prettier-ignore
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) => s.synth.note('celesta', s.out, at + i * 0.07, key - 12 + step, 0.3, 0.6, i / 5 - 0.4)); // prettier-ignore
    sparkle(bus(s), at + 0.4, key, 8);
  },
  album: (s, at, key) => {
    // A book is put on the shelf.
    pages(s, at, 4);
    s.synth.drum('tock', s.out, at + 0.42, 0.3);
    [0, 4, 5].forEach((n, i) => wood(s, at + 0.5 + i * 0.12, key - 12 + degree(s, n)));
    sparkle(bus(s), at + 0.9, key, 6);
  },
};

/** The sounds of The Wandering Library: old boards, pages and plucked strings. Follows the effects switch. */
@Injectable()
export class MazeSounds extends SoundEffects {
  play(kind: MazeSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
