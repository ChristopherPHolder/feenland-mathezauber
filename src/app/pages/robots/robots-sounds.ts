import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type RobotsSound =
  | 'start'
  | 'take'
  /** A quarter turn (`level` = how it lies now), and over to the other side. */
  | 'turn'
  | 'flip'
  /** A part is in (`level` = the how-manieth), or it does not go in like that. */
  | 'click'
  | 'nofit'
  | 'out'
  /** A tap that does nothing yet. */
  | 'knock'
  | 'lamp'
  /** The clock rings, and the robot hiccups. */
  | 'hiccup'
  | 'tick'
  /** One robot is awake (`level` = which of the round), and all of them. */
  | 'done'
  | 'party'
  /** Somebody in the album says something (`level` = who). */
  | 'hello'
  /** After the fanfare: a new best, and a new robot. */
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

const VOICES: Record<RobotsSound, Voice> = {
  start: (s, at, key) => {
    [0, 1, 2, 4].forEach((n, i) =>
      s.synth.note('marimba', s.out, at + i * 0.1, key - 12 + degree(s, n), 0.25, 0.7),
    );
    s.synth.drum('woodblock', s.out, at + 0.45, 0.14);
  },
  take: (s, at, key) => {
    s.synth.note('pizz', s.out, at, key, 0.14, 0.6);
    s.synth.drum('tock', s.out, at, 0.1);
  },
  // A ratchet: three small teeth and a note.
  turn: (s, at, key, level) => {
    for (let n = 0; n < 3; n++) s.synth.drum('tock', s.out, at + n * 0.035, 0.12);
    s.synth.note('pizz', s.out, at + 0.09, key + degree(s, Math.min(4, level)), 0.12, 0.5);
  },
  flip: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.18, 320, 760, 0.05);
    s.synth.note('pizz', s.out, at + 0.12, key + 7, 0.12, 0.5);
  },
  click: (s, at, key, level) => {
    const step = Math.min(7, level);
    s.synth.drum('woodblock', s.out, at, 0.2);
    s.synth.note('marimba', s.out, at + 0.03, key - 12 + degree(s, step), 0.3, 0.8);
    s.synth.note('marimba', s.out, at + 0.12, key - 12 + degree(s, step + 2), 0.3, 0.6);
  },
  nofit: (s, at, key) => {
    s.synth.drum('woodblock', s.out, at, 0.12);
    s.synth.note('clarinet', s.out, at + 0.05, key - 10, 0.12, 0.36);
    s.synth.note('clarinet', s.out, at + 0.19, key - 12, 0.18, 0.32);
  },
  out: (s, at, key) => {
    s.synth.note('pizz', s.out, at, key + 4, 0.1, 0.5);
    s.synth.note('pizz', s.out, at + 0.07, key, 0.14, 0.5);
  },
  knock: (s, at) => {
    s.synth.drum('woodblock', s.out, at, 0.12);
    s.synth.drum('woodblock', s.out, at + 0.11, 0.09);
  },
  lamp: (s, at, key) => {
    s.synth.drum('tock', s.out, at, 0.14);
    s.synth.note('glock', s.out, at + 0.05, key + 7, 0.3, 0.35);
    s.synth.note('glock', s.out, at + 0.15, key + 12, 0.4, 0.4);
  },
  hiccup: (s, at, key) => {
    for (let n = 0; n < 7; n++)
      s.synth.note('glock', s.out, at + n * 0.065, key + (n % 2 ? 4 : 0), 0.08, 0.32);
    s.synth.note('clarinet', s.out, at + 0.55, key - 5, 0.07, 0.5);
    s.synth.note('clarinet', s.out, at + 0.63, key + 4, 0.09, 0.5);
    s.synth.whoosh(s.out, at + 0.7, 0.4, 300, 900, 0.06);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  // The lid shuts, and somebody stretches.
  done: (s, at, key, level) => {
    s.synth.drum('woodblock', s.out, at + 0.4, 0.22);
    [0, 2, 4, 5, 7].forEach((n, i) =>
      s.synth.note(
        'marimba',
        s.out,
        at + 0.6 + i * 0.1,
        key - 12 + degree(s, n + Math.min(2, level)),
        0.4,
        0.75,
        i / 5 - 0.4,
      ),
    );
    sparkle(bus(s), at + 1.1, key, 6);
  },
  party: (s, at, key) => {
    for (let n = 0; n < 12; n++) {
      s.synth.drum(n % 3 ? 'tock' : 'woodblock', s.out, at + n * 0.13, 0.12);
      s.synth.note(
        'marimba',
        s.out,
        at + n * 0.13,
        key - 12 + degree(s, [0, 2, 4, 2, 5, 4][n % 6]! + (n > 5 ? 2 : 0)),
        0.2,
        0.6,
        n / 8 - 0.7,
      );
    }
    sparkle(bus(s), at + 1.7, key, 7);
  },
  hello: (s, at, key, level) => {
    const note = key - 12 + degree(s, level % 6);
    s.synth.note('marimba', s.out, at, note, 0.2, 0.7);
    s.synth.note('clarinet', s.out, at + 0.12, note + 7, 0.14, 0.4);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('glock', s.out, at + i * 0.07, key + step, 0.25, 0.7, i / 5 - 0.4),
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

/** The sounds of The Sleepy Robots, in the key of its tune. Follows the effects switch. */
@Injectable()
export class RobotsSounds extends SoundEffects {
  play(kind: RobotsSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
