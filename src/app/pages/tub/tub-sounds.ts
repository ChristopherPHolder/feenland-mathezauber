import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type TubSound =
  | 'start'
  | 'nothing'
  /** An animal is chosen (`level` = which). */
  | 'hold'
  /** Something leaves its shelf, or comes back out of the water. */
  | 'go'
  | 'take'
  /** Into the water (`level` = how big, 1 to 3). */
  | 'splash'
  /** Down it goes, with bubbles (`level` = how big). */
  | 'sinks'
  /** Somebody sits down on the raft (`level` = the how-manieth). */
  | 'sits'
  /** The raft goes over. */
  | 'tips'
  | 'wrong'
  /** It worked (`level` = the how-manieth). */
  | 'right'
  /** Before the shark. */
  | 'bright'
  | 'next'
  | 'help'
  | 'tick'
  /** The shark is here. */
  | 'shark'
  | 'party'
  /** A picture of the collection is tapped (`level` = which). */
  | 'thing'
  | 'best'
  | 'found';

const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5]! + 12 * Math.floor(n / 5);
const bus = (s: SoundOut): Buses => ({ context: s.context, synth: s.synth, music: s.out, effects: s.out }); // prettier-ignore

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;
const wood = (s: SoundOut, at: number, key: number, loud = 0.5) =>
  s.synth.note('marimba', s.out, at, key, 0.35, loud);
/** Bubbles: little round notes that go up. */
const bubbles = (s: SoundOut, at: number, key: number, count: number, loud = 0.26) => {
  for (let n = 0; n < count; n++)
    s.synth.note('marimba', s.out, at + n * 0.085 + (n % 2) * 0.02, key - 12 + n * 2 + (n % 3) * 3, 0.1, loud); // prettier-ignore
};
/** Water: a dull thump, and then a hiss of drops. */
const splash = (s: SoundOut, at: number, big: number) => {
  s.synth.drum('lowtom', s.out, at, 0.14 + big * 0.09);
  s.synth.whoosh(s.out, at + 0.01, 0.2 + big * 0.09, 900 - big * 90, 260, 0.08 + big * 0.045);
  s.synth.whoosh(s.out, at + 0.16, 0.2 + big * 0.08, 500, 1100, 0.035 + big * 0.015);
};

const VOICES: Record<TubSound, Voice> = {
  start: (s, at, key) => {
    splash(s, at, 2);
    [0, 2, 4].forEach((n, i) => wood(s, at + 0.35 + i * 0.13, key - 12 + degree(s, n)));
  },
  nothing: (s, at) => s.synth.drum('tock', s.out, at, 0.14),
  hold: (s, at, key, level) => wood(s, at, key - level * 3, 0.45),
  go: (s, at) => s.synth.whoosh(s.out, at, 0.3, 300, 600, 0.05),
  take: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.25, 350, 800, 0.08);
    bubbles(s, at + 0.05, key - 5, 3, 0.2);
  },
  splash: (s, at, _key, level) => splash(s, at, level),
  sinks: (s, at, key, level) => {
    bubbles(s, at + 0.1, key - level * 3, 4 + level);
    s.synth.drum('lowtom', s.out, at + 0.95, 0.1 + level * 0.07);
  },
  sits: (s, at, key, level) => {
    s.synth.drum('tock', s.out, at, 0.3);
    wood(s, at + 0.03, key - 12 + degree(s, level), 0.5);
  },
  tips: (s, at, key) => {
    // A creaking deck
    [0, 1, 2].forEach((n) => s.synth.note('horn', s.out, at + n * 0.14, key - 17 - n * 2, 0.16, 0.34)); // prettier-ignore
  },
  wrong: (s, at, key) => {
    s.synth.note('horn', s.out, at, key - 14, 0.16, 0.34);
    s.synth.note('horn', s.out, at + 0.19, key - 17, 0.28, 0.34);
  },
  right: (s, at, key, level) => {
    const up = level % 4;
    [0, 2, 4, 5].forEach((n, i) => wood(s, at + i * 0.11, key - 12 + degree(s, n + up), 0.6));
    sparkle(bus(s), at + 0.45, key, 6);
  },
  bright: (s, at, key) => {
    [4, 5, 7].forEach((n, i) => s.synth.note('harp', s.out, at + i * 0.09, key - 12 + degree(s, n), 0.6, 0.5)); // prettier-ignore
  },
  next: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.5, 250, 700, 0.09);
    bubbles(s, at + 0.25, key, 4, 0.2);
  },
  help: (s, at, key) => {
    wood(s, at, key - 5);
    wood(s, at + 0.14, key);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  shark: (s, at, key) => {
    // Two low notes, closer and closer, and then only a wind-up toy.
    [0, 0.34, 0.6, 0.8].forEach((d, n) => s.synth.note('horn', s.out, at + d, key - 24 + (n % 2), 0.2, 0.42)); // prettier-ignore
    splash(s, at + 1, 2);
    for (let n = 0; n < 6; n++) s.synth.drum('tock', s.out, at + 1.25 + n * 0.07, 0.14);
  },
  party: (s, at, key) => {
    [0, 4, 2, 4, 0, 5, 2, 5, 7].forEach((n, i) => {
      wood(s, at + i * 0.2, key - 12 + degree(s, n), 0.55);
      if (i % 2) s.synth.drum('woodblock', s.out, at + i * 0.2, 0.14);
    });
    splash(s, at + 0.9, 2);
    sparkle(bus(s), at + 1.8, key, 8);
  },
  thing: (s, at, key, level) => {
    bubbles(s, at, key - 5, 2, 0.24);
    wood(s, at + 0.2, key - 12 + degree(s, level % 5));
    wood(s, at + 0.32, key - 12 + degree(s, (level % 5) + 2), 0.45);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((up, i) => s.synth.note('celesta', s.out, at + i * 0.07, key - 12 + up, 0.3, 0.6, i / 5 - 0.4)); // prettier-ignore
    sparkle(bus(s), at + 0.4, key, 8);
  },
  found: (s, at, key) => {
    splash(s, at, 1);
    [0, 4, 5].forEach((n, i) => wood(s, at + 0.4 + i * 0.12, key - 12 + degree(s, n)));
    sparkle(bus(s), at + 0.9, key, 6);
  },
};

/** The sounds of The Bathtub Harbour: drops, bubbles and a wooden deck. Follows the effects switch. */
@Injectable()
export class TubSounds extends SoundEffects {
  play(kind: TubSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
