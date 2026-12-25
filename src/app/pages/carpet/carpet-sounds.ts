import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type CarpetSound =
  /** To the carpets. */
  | 'start'
  /** The fold moves on to the next place (`level` = where it is). */
  | 'slide'
  /** The carpet is folded, or strips are hung up. */
  | 'fold'
  /** The number of a piece is right (`level` = how many answers of this turn). */
  | 'piece'
  /** Not that one. */
  | 'miss'
  /** The carpet lifts off and flies over (`level` = first tries so far). */
  | 'fly'
  /** The tower lights up (`level` = how many are lit). */
  | 'tower'
  | 'finale'
  /** The candle's last seconds, and when it is out. */
  | 'tick'
  | 'out'
  /** After the fanfare: a new best, and a new carpet in the collection. */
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
/** Heavy wool that swings. */
const flap = (s: SoundOut, at: number, volume = 1) =>
  s.synth.whoosh(s.out, at, 0.22, 420, 180, 0.09 * volume);

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;

const VOICES: Record<CarpetSound, Voice> = {
  start: (s, at, key) => {
    flap(s, at);
    flap(s, at + 0.22, 0.8);
    [0, 2, 4, 5, 7].forEach((n, i) =>
      s.synth.note('harp', s.out, at + 0.35 + i * 0.07, key + degree(s, n), 0.5, 0.8),
    );
    sparkle(bus(s), at + 0.8, key, 5);
  },
  slide: (s, at, _key, level) =>
    s.synth.drum(level % 10 === 0 ? 'woodblock' : 'tock', s.out, at, 0.2),
  fold: (s, at, key) => {
    flap(s, at);
    s.synth.note('harp', s.out, at + 0.05, key, 0.4, 0.8);
    s.synth.note('harp', s.out, at + 0.13, key + 7, 0.4, 0.7);
  },
  // Every right number of a turn sounds one step higher.
  piece: (s, at, key, level) => {
    const n = Math.min(6, Math.max(0, level));
    s.synth.note('harp', s.out, at, key + degree(s, n), 0.4, 0.9);
    s.synth.note('glock', s.out, at + 0.07, key + 12 + degree(s, n + 1), 0.3, 0.5);
  },
  // The carpet sags with a sigh. Never a buzzer.
  miss: (s, at, key) => {
    flap(s, at, 0.8);
    s.synth.note('clarinet', s.out, at + 0.04, key - 5, 0.16, 0.36);
    s.synth.note('clarinet', s.out, at + 0.22, key - (s.minor ? 9 : 8), 0.34, 0.32);
  },
  fly: (s, at, key, level) => {
    const n = Math.min(5, Math.max(0, level));
    flap(s, at);
    s.synth.whoosh(s.out, at + 0.5, 1.5, 220, 1100, 0.1);
    for (let i = 0; i < 8; i++)
      s.synth.note('harp', s.out, at + 0.55 + i * 0.075, key + degree(s, n + i), 0.5, 0.65);
  },
  tower: (s, at, key, level) => {
    const n = Math.min(8, Math.max(0, level));
    s.synth.note('glock', s.out, at, key + 12 + degree(s, n), 0.6, 0.8);
    s.synth.note('glock', s.out, at + 0.1, key + 12 + degree(s, n + 2), 0.6, 0.7);
    sparkle(bus(s), at + 0.15, key, 5);
  },
  finale: (s, at, key) => {
    for (let n = 0; n < 6; n++) s.synth.drum('conga', s.out, at + n * 0.1, 0.18 + n * 0.05);
    [0, 7, 12].forEach((step) => s.synth.note('horn', s.out, at + 0.64, key + step, 0.6, 0.42));
    sparkle(bus(s), at + 0.74, key, 6);
  },
  tick: (s, at, _key, level) => {
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1);
  },
  // The flame goes out with a small puff.
  out: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.4, 900, 200, 0.08);
    s.synth.note('flute', s.out, at + 0.2, key + 7, 0.35, 0.26);
    s.synth.note('flute', s.out, at + 0.5, key, 0.5, 0.24);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('glock', s.out, at + i * 0.07, key + 12 + step, 0.25, 0.8, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  album: (s, at, key) => {
    flap(s, at);
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('harp', s.out, at + 0.2 + i * 0.09, key + 12 + degree(s, n), 0.4, 0.8),
    );
    sparkle(bus(s), at + 0.6, key, 7);
  },
};

/** The sounds of the carpets, in the key of their tune. Follows the effects switch. */
@Injectable()
export class CarpetSounds extends SoundEffects {
  play(kind: CarpetSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
