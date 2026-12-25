import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type NutsSound =
  | 'start'
  /** The squirrel hops to a place (`level` = which). */
  | 'hop'
  /** A part out of the tray into the hand (`level` = which). */
  | 'pick'
  /** A part on its peg, tipped over, and back in the tray. */
  | 'put'
  | 'tip'
  | 'take'
  /** A tap that does nothing. */
  | 'knock'
  /** The flap opens. */
  | 'flap'
  /** A nut hits a part in row `level`. */
  | 'roll'
  /** It tips a switch over. */
  | 'switch'
  /** It lands in a basket (`level` = the how-manieth). */
  | 'land'
  /** It lands where it should not, or falls through. */
  | 'miss'
  | 'help'
  | 'wind'
  | 'tick'
  /** One machine is done (`level` = which of the round), and all of them. */
  | 'done'
  | 'party'
  /** A nut of the store is tapped (`level` = which). */
  | 'hello'
  /** After the fanfare: a new best, and a new nut. */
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
/** Wood on wood, with a note in it. */
const clack = (s: SoundOut, at: number, note: number, loud = 1) => {
  s.synth.drum('tock', s.out, at, 0.14 * loud);
  s.synth.note('marimba', s.out, at, note, 0.16, 0.6 * loud);
};
const run = (s: SoundOut, at: number, key: number, notes: readonly number[], each: number) =>
  notes.forEach((n, i) =>
    s.synth.note('marimba', s.out, at + i * each, key - 12 + degree(s, n), 0.35, 0.75, i / 6 - 0.4),
  );

const VOICES: Record<NutsSound, Voice> = {
  start: (s, at, key) => {
    // Something rolls down through the whole tree.
    [7, 5, 4, 2, 0].forEach((n, i) => clack(s, at + i * 0.12, key - 12 + degree(s, n), 0.9));
    s.synth.note('pluck', s.out, at + 0.66, key - 12, 0.4, 0.7);
  },
  hop: (s, at, key, level) => {
    s.synth.note('pizz', s.out, at, key - 12 + degree(s, level % 6), 0.14, 0.6);
    s.synth.drum('conga', s.out, at + 0.3, 0.1);
  },
  pick: (s, at, key, level) => {
    s.synth.drum('tock', s.out, at, 0.08);
    s.synth.note('pizz', s.out, at + 0.02, key - 5 + (level % 3) * 2, 0.12, 0.45);
  },
  put: (s, at, key) => {
    clack(s, at, key - 12);
    s.synth.drum('woodblock', s.out, at + 0.07, 0.06);
  },
  tip: (s, at, key) => {
    clack(s, at, key - 8, 0.8);
    clack(s, at + 0.09, key - 5, 0.6);
  },
  take: (s, at, key) => {
    s.synth.note('pizz', s.out, at, key - 5, 0.12, 0.5);
    s.synth.note('pizz', s.out, at + 0.09, key - 12, 0.16, 0.5);
  },
  knock: (s, at) => s.synth.drum('woodblock', s.out, at, 0.1),
  flap: (s, at) => {
    s.synth.drum('woodblock', s.out, at, 0.12);
    s.synth.whoosh(s.out, at, 0.12, 900, 400, 0.05);
  },
  // Lower with every row: one hears it going down.
  roll: (s, at, key, level) => clack(s, at, key + 4 - 12 + degree(s, 4 - (level % 6)), 0.75),
  switch: (s, at, key) => {
    s.synth.drum('woodblock', s.out, at, 0.12);
    s.synth.note('pizz', s.out, at + 0.05, key + 2, 0.1, 0.4);
  },
  land: (s, at, key, level) => {
    s.synth.drum('conga', s.out, at, 0.16);
    s.synth.note('kalimba', s.out, at + 0.02, key - 12 + degree(s, level % 8), 0.35, 0.7);
  },
  miss: (s, at, key) => {
    s.synth.drum('conga', s.out, at, 0.12);
    s.synth.note('clarinet', s.out, at + 0.15, key - 10, 0.16, 0.32);
    s.synth.note('clarinet', s.out, at + 0.33, key - 13 + (s.minor ? 1 : 0), 0.24, 0.28);
  },
  help: (s, at, key) => {
    s.synth.note('kalimba', s.out, at, key - 5, 0.25, 0.5);
    s.synth.note('kalimba', s.out, at + 0.14, key, 0.35, 0.5);
  },
  wind: (s, at) => {
    s.synth.whoosh(s.out, at, 0.8, 260, 1000, 0.14);
    s.synth.whoosh(s.out, at + 0.4, 0.9, 1100, 240, 0.13);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  done: (s, at, key, level) => {
    run(
      s,
      at,
      key,
      [0, 2, 4, 5, 7].map((n) => n + Math.min(2, level)),
      0.09,
    );
    s.synth.drum('conga', s.out, at + 0.5, 0.16);
    sparkle(bus(s), at + 0.55, key, 6);
  },
  party: (s, at, key) => {
    for (let n = 0; n < 12; n++) {
      const step = [0, 2, 4, 5, 4, 2][n % 6]! + (n > 5 ? 2 : 0);
      s.synth.drum('tambourine', s.out, at + n * 0.2, 0.07);
      s.synth.note('pluck', s.out, at + n * 0.2, key - 12 + degree(s, step), 0.3, 0.6, n / 8 - 0.7);
      clack(s, at + n * 0.2 + 0.1, key - 12 + degree(s, step + 2), 0.4);
    }
    sparkle(bus(s), at + 2.4, key, 7);
  },
  hello: (s, at, key, level) => {
    const note = key - 12 + degree(s, level % 7);
    clack(s, at, note);
    clack(s, at + 0.14, note, 0.6);
    clack(s, at + 0.24, note, 0.4);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('glock', s.out, at + i * 0.07, key + step, 0.25, 0.6, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  album: (s, at, key) => {
    run(s, at, key, [0, 2, 4, 5], 0.09);
    s.synth.drum('conga', s.out, at + 0.4, 0.16);
    sparkle(bus(s), at + 0.5, key, 7);
  },
};

/** The sounds of The Nut Machine, in the key of its tune. Follows the effects switch. */
@Injectable()
export class NutsSounds extends SoundEffects {
  play(kind: NutsSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
