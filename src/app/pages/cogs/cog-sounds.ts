import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type CogSound =
  | 'start'
  | 'nothing'
  /** A cog from the tray in the hand (`level` = its size). */
  | 'hold'
  /** It drops on its peg (`level` = the how-manieth), or comes off. */
  | 'put'
  | 'take'
  /** The hamster runs off. */
  | 'go'
  /** Cogs against each other. */
  | 'stuck'
  /** It runs, but somebody does not dance; or this is not the one. */
  | 'wrong'
  /** The box plays (`level` = the how-manieth). */
  | 'right'
  /** By candlelight. */
  | 'bright'
  | 'next'
  | 'help'
  | 'tick'
  /** The candles go out. */
  | 'dark'
  | 'party'
  /** Something in the collection is tapped (`level` = which). */
  | 'thing'
  | 'best'
  | 'found';

const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5]! + 12 * Math.floor(n / 5);
const bus = (s: SoundOut): Buses => ({ context: s.context, synth: s.synth, music: s.out, effects: s.out }); // prettier-ignore

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;
/** Tooth after tooth. */
const ratchet = (s: SoundOut, at: number, count: number, gap: number, loud = 0.16) => {
  for (let n = 0; n < count; n++) s.synth.drum(n % 2 ? 'woodblock' : 'tock', s.out, at + n * gap, loud); // prettier-ignore
};
/** A tooth of the comb. */
const comb = (s: SoundOut, at: number, key: number, loud = 0.5, long = 0.6) =>
  s.synth.note('celesta', s.out, at, key, long, loud);
const wood = (s: SoundOut, at: number, key: number, loud = 0.5) =>
  s.synth.note('marimba', s.out, at, key, 0.35, loud);

const VOICES: Record<CogSound, Voice> = {
  start: (s, at, key) => {
    // Somebody winds it up.
    ratchet(s, at, 6, 0.07);
    [0, 2, 4].forEach((n, i) => comb(s, at + 0.5 + i * 0.13, key - 12 + degree(s, n)));
  },
  nothing: (s, at) => s.synth.drum('tock', s.out, at, 0.14),
  hold: (s, at, key, level) => wood(s, at, key - 7 - (level % 4) * 3, 0.42),
  put: (s, at, key, level) => {
    s.synth.drum('tock', s.out, at, 0.32);
    wood(s, at + 0.04, key - 12 + degree(s, level % 4), 0.55);
    ratchet(s, at + 0.12, 2, 0.06, 0.1);
  },
  take: (s, at, key) => {
    wood(s, at, key - 5, 0.4);
    wood(s, at + 0.1, key - 12, 0.4);
  },
  go: (s, at, key) => {
    // Little feet, faster and faster
    [0, 0.13, 0.25, 0.35, 0.44, 0.52, 0.59].forEach((d, n) => s.synth.drum(n % 2 ? 'woodblock' : 'tock', s.out, at + d, 0.14)); // prettier-ignore
    wood(s, at + 0.1, key - 12, 0.4);
    wood(s, at + 0.35, key - 5, 0.4);
  },
  stuck: (s, at, key) => {
    ratchet(s, at, 5, 0.05, 0.2);
    s.synth.whoosh(s.out, at, 0.25, 150, 240, 0.1);
    s.synth.note('horn', s.out, at + 0.2, key - 24, 0.3, 0.4);
    s.synth.note('horn', s.out, at + 0.24, key - 23, 0.26, 0.3);
  },
  wrong: (s, at, key) => {
    s.synth.drum('tock', s.out, at, 0.24);
    s.synth.note('horn', s.out, at + 0.05, key - 14, 0.16, 0.36);
    s.synth.note('horn', s.out, at + 0.24, key - 17, 0.28, 0.36);
  },
  right: (s, at, key, level) => {
    const up = level % 4;
    [0, 2, 4, 2, 5].forEach((n, i) => comb(s, at + i * 0.1, key - 12 + degree(s, n + up), 0.62, 0.7)); // prettier-ignore
    sparkle(bus(s), at + 0.5, key, 6);
  },
  bright: (s, at, key) => {
    [4, 5, 7].forEach((n, i) => s.synth.note('harp', s.out, at + i * 0.09, key - 12 + degree(s, n), 0.6, 0.5)); // prettier-ignore
  },
  next: (s, at, key) => {
    ratchet(s, at, 4, 0.08, 0.12);
    comb(s, at + 0.4, key - 12);
  },
  help: (s, at, key) => {
    comb(s, at, key - 5);
    comb(s, at + 0.14, key);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  dark: (s, at, key) => {
    // One breath, and it is dark.
    s.synth.whoosh(s.out, at, 0.4, 500, 200, 0.12);
    [7, 5, 2, 0].forEach((n, i) => comb(s, at + 0.3 + i * 0.2, key - 12 + degree(s, n - 2), 0.4, 0.9)); // prettier-ignore
  },
  party: (s, at, key) => {
    [0, 4, 2, 4, 0, 5, 2, 5, 7].forEach((n, i) => {
      comb(s, at + i * 0.2, key - 12 + degree(s, n), 0.55, 0.5);
      s.synth.drum(i % 3 ? 'woodblock' : 'tock', s.out, at + i * 0.2, 0.16);
    });
    sparkle(bus(s), at + 1.8, key, 8);
  },
  thing: (s, at, key, level) => {
    ratchet(s, at, 2, 0.06, 0.12);
    wood(s, at + 0.1, key - 12 + degree(s, level % 5));
    wood(s, at + 0.2, key - 12 + degree(s, (level % 5) + 2), 0.45);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((up, i) => s.synth.note('celesta', s.out, at + i * 0.07, key - 12 + up, 0.3, 0.6, i / 5 - 0.4)); // prettier-ignore
    sparkle(bus(s), at + 0.4, key, 8);
  },
  found: (s, at, key) => {
    ratchet(s, at, 5, 0.06);
    [0, 4, 5].forEach((n, i) => wood(s, at + 0.4 + i * 0.12, key - 12 + degree(s, n)));
    sparkle(bus(s), at + 0.9, key, 6);
  },
};

/** The sounds of The Music Box: wood on wood, a ratchet and a comb of metal. Follows the effects switch. */
@Injectable()
export class CogSounds extends SoundEffects {
  play(kind: CogSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
