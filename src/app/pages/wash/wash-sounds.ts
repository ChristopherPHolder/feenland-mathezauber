import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type WashSound =
  | 'start'
  /** A sock is taken into the hand. */
  | 'take'
  /** It hangs, with a click of the peg (`level` = its number). */
  | 'hang'
  /** A line is right now (`level` = how many hang on it). */
  | 'line'
  /** Back into the basket. */
  | 'down'
  /** It cannot go there. */
  | 'bump'
  | 'undo'
  | 'lamp'
  /** Everything hangs, and the socks dance (`level` = which wash). */
  | 'dry'
  /** The cloud's last seconds, and the rain. */
  | 'tick'
  | 'rain'
  | 'party'
  /** After the fanfare: a new best, and new socks. */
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

const VOICES: Record<WashSound, Voice> = {
  start: (s, at, key) =>
    [0, 2, 4, 2, 5].forEach((n, i) =>
      s.synth.note('pizz', s.out, at + i * 0.1, key + degree(s, n), 0.3, 0.8),
    ),
  // A breath of cloth.
  take: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.14, 500, 900, 0.05);
    s.synth.note('pizz', s.out, at + 0.04, key + 7, 0.14, 0.45);
  },
  hang: (s, at, key, level) => {
    s.synth.drum('woodblock', s.out, at, 0.16);
    s.synth.note('pizz', s.out, at + 0.03, key + degree(s, ((level - 1) % 7) + 1), 0.2, 0.6);
  },
  line: (s, at, key, level) =>
    Array.from({ length: Math.min(5, Math.max(3, level)) }, (_, n) =>
      s.synth.note('glock', s.out, at + n * 0.08, key + degree(s, n + 1), 0.4, 0.5),
    ),
  down: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.2, 800, 350, 0.06);
    s.synth.note('pizz', s.out, at + 0.12, key - 5, 0.18, 0.5);
  },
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
  dry: (s, at, key, level) => {
    s.synth.whoosh(s.out, at, 0.7, 350, 1000, 0.07);
    for (let n = 0; n < 8; n++) {
      s.synth.drum(n % 2 ? 'tock' : 'woodblock', s.out, at + 0.2 + n * 0.14, 0.12);
      s.synth.note(
        'pizz',
        s.out,
        at + 0.2 + n * 0.14,
        key + degree(s, [0, 2, 4, 5, 4, 5, 7, 7][n]! + Math.min(2, level)),
        0.2,
        0.65,
      );
    }
    sparkle(bus(s), at + 1.2, key, 6);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  // A far rumble, and drops on the tin roof.
  rain: (s, at, key) => {
    s.synth.drum('lowtom', s.out, at, 0.35);
    s.synth.drum('lowtom', s.out, at + 0.16, 0.22);
    s.synth.whoosh(s.out, at + 0.2, 1.4, 900, 500, 0.06);
    for (let n = 0; n < 10; n++)
      s.synth.note('pizz', s.out, at + 0.35 + n * 0.1, key + degree(s, (n * 3) % 6), 0.1, 0.3);
  },
  party: (s, at, key) => {
    for (let n = 0; n < 8; n++) {
      // Eight feet, one after the other.
      s.synth.drum('tock', s.out, at + n * 0.18, 0.16);
      s.synth.note('harp', s.out, at + n * 0.18, key + degree(s, n), 0.5, 0.6, n / 8 - 0.5);
    }
    sparkle(bus(s), at + 1.5, key, 8);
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

/** The sounds of Washing Day, in the key of its tune. Follows the effects switch. */
@Injectable()
export class WashSounds extends SoundEffects {
  play(kind: WashSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
