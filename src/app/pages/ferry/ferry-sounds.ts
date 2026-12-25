import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type FerrySound =
  /** To the harbour. */
  | 'start'
  | 'tap'
  /** A ferry casts off (`level` = how many are out). */
  | 'send'
  /** A ferry comes back. */
  | 'back'
  /** The first question is answered: the ferries line up (`level` = how many). */
  | 'lineup'
  /** Not that one. */
  | 'miss'
  /** Everybody goes aboard (`level` = how many ferries). */
  | 'sail'
  /** The crowd is done (`level` = first tries so far). */
  | 'home'
  | 'finale'
  /** The tide's last seconds, and when the water is out. */
  | 'tick'
  | 'ebb'
  /** After the fanfare: a new best, and somebody new in the album. */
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
/** The ferry's horn: two low notes, like a friendly cow. */
function horn(s: SoundOut, at: number, key: number, volume = 1) {
  s.synth.note('horn', s.out, at, key - 12, 0.36, 0.5 * volume);
  s.synth.note('horn', s.out, at, key - 5, 0.36, 0.38 * volume);
}
/** Little feet that land on wood, one after the other. */
function patter(s: SoundOut, at: number, count: number, volume = 1) {
  for (let n = 0; n < count; n++)
    s.synth.drum(
      n % 2 ? 'tock' : 'woodblock',
      s.out,
      at + n * 0.055,
      (0.1 + (n % 3) * 0.03) * volume,
    );
}
/** A penguin's short "gak?". */
function squawk(s: SoundOut, at: number, key: number, volume = 1) {
  s.synth.slide(s.out, at, 0.08, 420 + key * 3, 620 + key * 3, 0.06 * volume, 'triangle');
  s.synth.slide(s.out, at + 0.09, 0.1, 600 + key * 3, 430 + key * 2, 0.06 * volume, 'triangle');
}
const wave = (s: SoundOut, at: number, volume = 1) =>
  s.synth.whoosh(s.out, at, 0.55, 260, 700, 0.07 * volume);

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;

const VOICES: Record<FerrySound, Voice> = {
  // A wave, the horn, and a run up the marimba.
  start: (s, at, key) => {
    wave(s, at);
    horn(s, at + 0.1, key);
    [0, 1, 2, 4, 5].forEach((n) =>
      s.synth.note('marimba', s.out, at + 0.5 + n * 0.07, key + 12 + degree(s, n), 0.25, 0.8),
    );
    squawk(s, at + 0.95, key);
  },
  tap: (s, at) => s.synth.drum('tock', s.out, at, 0.3),
  // Every ferry more sounds one step higher.
  send: (s, at, key, level) => {
    patter(s, at + 0.3, 5);
    s.synth.note('marimba', s.out, at, key + degree(s, level % 10), 0.25, 0.9);
    horn(s, at + 0.75, key, 0.7);
    wave(s, at + 0.8, 0.8);
  },
  back: (s, at, key, level) => {
    wave(s, at, 0.7);
    s.synth.note('marimba', s.out, at + 0.08, key + degree(s, level % 10), 0.2, 0.5);
  },
  lineup: (s, at, key, level) => {
    wave(s, at, 0.8);
    for (let n = 0; n < Math.min(8, Math.max(1, level)); n++)
      s.synth.note('marimba', s.out, at + 0.06 + n * 0.07, key + degree(s, n), 0.2, 0.75);
  },
  // Not quite: the horn only coughs. Never a buzzer.
  miss: (s, at, key) => {
    s.synth.note('clarinet', s.out, at, key - 5, 0.14, 0.4);
    s.synth.note('clarinet', s.out, at + 0.17, key - (s.minor ? 9 : 8), 0.3, 0.36);
    squawk(s, at + 0.42, key, 0.7);
  },
  sail: (s, at, _key, level) => {
    const ferries = Math.max(1, Math.min(10, level));
    for (let n = 0; n < ferries; n++) patter(s, at + 0.35 + n * (3 / ferries) * 0.9, 4, 0.8);
  },
  home: (s, at, key, level) => {
    horn(s, at, key);
    const n = Math.min(5, Math.max(0, level));
    [0, 2, 4].forEach((step, i) =>
      s.synth.note('marimba', s.out, at + 0.3 + i * 0.08, key + 12 + degree(s, n + step), 0.4, 1),
    );
    sparkle(bus(s), at + 0.55, key, 4 + Math.min(4, n));
  },
  finale: (s, at, key) => {
    for (let n = 0; n < 6; n++) s.synth.drum('conga', s.out, at + n * 0.1, 0.2 + n * 0.05);
    s.synth.drum('timpani', s.out, at + 0.64, 0.6);
    [0, 7, 12].forEach((step) => s.synth.note('horn', s.out, at + 0.64, key + step, 0.6, 0.5));
    sparkle(bus(s), at + 0.74, key, 6);
  },
  tick: (s, at, _key, level) => {
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1);
  },
  // The water runs out over the sand.
  ebb: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.9, 700, 220, 0.07);
    s.synth.note('flute', s.out, at + 0.2, key + 7, 0.4, 0.28);
    s.synth.note('flute', s.out, at + 0.55, key, 0.6, 0.26);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('glock', s.out, at + i * 0.07, key + 12 + step, 0.25, 0.8, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  album: (s, at, key) => {
    squawk(s, at, key);
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('marimba', s.out, at + 0.2 + i * 0.09, key + 12 + degree(s, n), 0.3, 0.8),
    );
    sparkle(bus(s), at + 0.6, key, 7);
  },
};

/** The sounds of the harbour, in the key of its tune. Follows the effects switch. */
@Injectable()
export class FerrySounds extends SoundEffects {
  play(kind: FerrySound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
