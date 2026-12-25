import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type DigSound =
  | 'start'
  /** The sand is off, and there is a stone (`level` = the how-manieth). */
  | 'stone'
  /** All the stones of a line: the rest of its sand trickles down. */
  | 'line'
  /** Nothing there but a beetle. */
  | 'slip'
  | 'flag'
  | 'unflag'
  /** Another tool in the hand (`level` 1 = the flags). */
  | 'tool'
  /** A tap that does nothing. */
  | 'knock'
  | 'map'
  | 'storm'
  | 'tick'
  /** One mosaic is found (`level` = which of the round), and all of them. */
  | 'done'
  | 'party'
  /** A mosaic of the museum tells something (`level` = which). */
  | 'hello'
  /** After the fanfare: a new best, and a new mosaic. */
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
/** Sand that runs down: soft, and lower and lower. */
const trickle: (s: SoundOut, at: number, long: number, loud: number) => void = (
  s,
  at,
  long,
  loud,
) => s.synth.whoosh(s.out, at, long, 1500, 500, loud);

const VOICES: Record<DigSound, Voice> = {
  start: (s, at, key) => {
    [0, 2, 3, 5].forEach((n, i) =>
      s.synth.note('pluck', s.out, at + i * 0.1, key - 12 + degree(s, n), 0.3, 0.7),
    );
    trickle(s, at + 0.3, 0.4, 0.05);
  },
  stone: (s, at, key, level) => {
    trickle(s, at, 0.2, 0.07);
    s.synth.note('marimba', s.out, at + 0.05, key - 12 + degree(s, level % 8), 0.3, 0.8);
  },
  line: (s, at, key, level) => {
    trickle(s, at + 0.05, 0.5, 0.07);
    [0, 2, 4].forEach((n, i) =>
      s.synth.note(
        'kalimba',
        s.out,
        at + 0.12 + i * 0.08,
        key + degree(s, n + (level % 3)),
        0.3,
        0.55,
      ),
    );
  },
  // Many small feet that run away.
  slip: (s, at, key) => {
    trickle(s, at, 0.16, 0.05);
    s.synth.note('clarinet', s.out, at + 0.08, key - 11, 0.13, 0.32);
    s.synth.note('clarinet', s.out, at + 0.23, key - 12, 0.16, 0.28);
    for (let n = 0; n < 9; n++) s.synth.drum('tock', s.out, at + 0.55 + n * 0.05, 0.09 - n * 0.006);
  },
  flag: (s, at, key) => {
    s.synth.drum('woodblock', s.out, at, 0.13);
    s.synth.note('pizz', s.out, at + 0.04, key + 7, 0.12, 0.45);
  },
  unflag: (s, at, key) => s.synth.note('pizz', s.out, at, key, 0.12, 0.45),
  tool: (s, at, key, level) => {
    s.synth.drum('tock', s.out, at, 0.1);
    s.synth.note('pizz', s.out, at + 0.03, key + (level ? 7 : 0), 0.12, 0.45);
  },
  knock: (s, at) => s.synth.drum('woodblock', s.out, at, 0.1),
  map: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.22, 500, 900, 0.05);
    s.synth.note('kalimba', s.out, at + 0.12, key + 7, 0.3, 0.45);
    s.synth.note('kalimba', s.out, at + 0.22, key + 12, 0.4, 0.45);
  },
  storm: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.8, 250, 900, 0.14);
    s.synth.whoosh(s.out, at + 0.45, 1, 1000, 200, 0.14);
    s.synth.note('clarinet', s.out, at + 0.9, key - 9, 0.18, 0.32);
    s.synth.note('clarinet', s.out, at + 1.1, key - 12, 0.24, 0.3);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  done: (s, at, key, level) => {
    trickle(s, at, 0.9, 0.09);
    [0, 2, 4, 5, 7].forEach((n, i) =>
      s.synth.note(
        'marimba',
        s.out,
        at + 0.45 + i * 0.1,
        key - 12 + degree(s, n + Math.min(2, level)),
        0.4,
        0.75,
        i / 5 - 0.4,
      ),
    );
    sparkle(bus(s), at + 1, key, 6);
  },
  party: (s, at, key) => {
    for (let n = 0; n < 12; n++) {
      s.synth.drum(n % 7 === 4 ? 'woodblock' : 'tock', s.out, at + n * 0.13, 0.12);
      s.synth.note(
        'pluck',
        s.out,
        at + n * 0.13,
        key - 12 + degree(s, [0, 2, 4, 5, 4, 2][n % 6]! + (n > 5 ? 2 : 0)),
        0.24,
        0.6,
        n / 8 - 0.7,
      );
    }
    sparkle(bus(s), at + 1.7, key, 7);
  },
  hello: (s, at, key, level) => {
    const note = key - 12 + degree(s, level % 6);
    s.synth.note('marimba', s.out, at, note, 0.2, 0.7);
    s.synth.note('kalimba', s.out, at + 0.12, note + 12, 0.24, 0.45);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('glock', s.out, at + i * 0.07, key + step, 0.25, 0.6, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  album: (s, at, key) => {
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('marimba', s.out, at + i * 0.09, key + degree(s, n), 0.3, 0.7),
    );
    sparkle(bus(s), at + 0.4, key, 7);
  },
};

/** The sounds of The Meerkat Dig, in the key of its tune. Follows the effects switch. */
@Injectable()
export class DigSounds extends SoundEffects {
  play(kind: DigSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
