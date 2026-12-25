import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type PopupSound =
  | 'start'
  /** A letter goes into its square (`level` = which square of the word). */
  | 'letter'
  | 'erase'
  /** Another word, or a square, is next. */
  | 'go'
  /** A paper strip is taken from the desk. */
  | 'take'
  /** A word is right, and its picture jumps up (`level` = the how-manieth). */
  | 'right'
  | 'miss'
  /** There is none left, or it cannot go there. */
  | 'no'
  | 'help'
  /** The page is turned. */
  | 'turn'
  /** The worm eats the bookmark; or it is saved. */
  | 'munch'
  | 'saved'
  | 'tick'
  | 'party'
  /** A page of the album is tapped (`level` = which). */
  | 'hello'
  /** After the fanfare: a new best, and a new page. */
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
/** Paper that unfolds. */
const unfolds = (s: SoundOut, at: number, up = true) =>
  s.synth.whoosh(s.out, at, 0.4, up ? 300 : 900, up ? 1100 : 320, 0.1);

const VOICES: Record<PopupSound, Voice> = {
  start: (s, at, key) => {
    unfolds(s, at);
    [0, 2, 3, 5].forEach((n, i) =>
      s.synth.note('harp', s.out, at + 0.1 + i * 0.12, key - 5 + degree(s, n) - 7, 0.5, 0.7),
    );
  },
  letter: (s, at, key, level) => {
    s.synth.drum('tock', s.out, at, 0.16);
    s.synth.note('marimba', s.out, at, key + degree(s, level % 8) - 12, 0.25, 0.55);
  },
  erase: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.18, 700, 340, 0.08);
    s.synth.note('marimba', s.out, at, key - 12, 0.2, 0.35);
  },
  go: (s, at, key) => s.synth.note('pizz', s.out, at, key - 5, 0.2, 0.45),
  take: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.16, 400, 800, 0.07);
    s.synth.note('pizz', s.out, at, key, 0.2, 0.5);
  },
  right: (s, at, key, level) => {
    const up = level % 4;
    unfolds(s, at + 0.1);
    [0, 2, 4].forEach((n, i) =>
      s.synth.note('harp', s.out, at + i * 0.08, key - 12 + degree(s, n + up), 0.5, 0.75),
    );
    s.synth.note('bell', s.out, at + 0.3, key + degree(s, up), 0.6, 0.4);
    sparkle(bus(s), at + 0.35, key, 5);
  },
  miss: (s, at, key) => {
    s.synth.note('clarinet', s.out, at, key - 7, 0.18, 0.32);
    s.synth.note('clarinet', s.out, at + 0.2, key - (s.minor ? 9 : 8), 0.28, 0.28);
  },
  no: (s, at) => {
    s.synth.drum('tock', s.out, at, 0.2);
    s.synth.drum('tock', s.out, at + 0.1, 0.14);
  },
  help: (s, at, key) => {
    s.synth.note('kalimba', s.out, at, key - 5, 0.25, 0.5);
    s.synth.note('kalimba', s.out, at + 0.14, key, 0.35, 0.5);
  },
  turn: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.75, 260, 900, 0.13);
    s.synth.drum('tock', s.out, at + 0.8, 0.22);
    s.synth.note('pizz', s.out, at + 0.8, key - 12, 0.25, 0.5);
  },
  munch: (s, at, key) => {
    for (let n = 0; n < 6; n++)
      s.synth.drum('woodblock', s.out, at + n * 0.14, 0.12 + (n % 2) * 0.06);
    s.synth.note('clarinet', s.out, at + 0.9, key - 12, 0.14, 0.35);
    s.synth.note('clarinet', s.out, at + 1.05, key - 17, 0.3, 0.35);
  },
  saved: (s, at, key) => {
    [0, 3, 5].forEach((n, i) =>
      s.synth.note('bell', s.out, at + i * 0.1, key - 12 + degree(s, n), 0.6, 0.5),
    );
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  party: (s, at, key) => {
    [0, 2, 3, 5, 3, 5, 6, 7].forEach((n, i) =>
      s.synth.note('harp', s.out, at + i * 0.22, key - 12 + degree(s, n), 0.5, 0.7, i / 5 - 0.7),
    );
    for (let n = 0; n < 4; n++) {
      unfolds(s, at + n * 0.45);
      s.synth.note('pizz', s.out, at + n * 0.45, key - 24 + degree(s, [0, 3, 2, 0][n]!), 0.3, 0.6);
    }
    sparkle(bus(s), at + 1.9, key, 8);
  },
  hello: (s, at, key, level) => {
    unfolds(s, at);
    s.synth.note('marimba', s.out, at + 0.12, key - 12 + degree(s, level % 7), 0.4, 0.7);
    s.synth.note('marimba', s.out, at + 0.26, key - 12 + degree(s, (level % 7) + 2), 0.4, 0.6);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('glock', s.out, at + i * 0.07, key + step, 0.25, 0.6, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  album: (s, at, key) => {
    unfolds(s, at);
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('harp', s.out, at + 0.1 + i * 0.09, key - 12 + degree(s, n), 0.5, 0.75),
    );
    sparkle(bus(s), at + 0.5, key, 7);
  },
};

/** The sounds of The Pop-up Book: paper, wood and strings. Follows the effects switch. */
@Injectable()
export class PopupSounds extends SoundEffects {
  play(kind: PopupSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
