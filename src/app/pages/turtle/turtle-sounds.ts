import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type TurtleSound =
  | 'start'
  /** A tile comes out of the water. */
  | 'pick'
  /** It hovers somewhere else (`level` = how far to the right, 0 to 5). */
  | 'move'
  | 'turn'
  /** Down on the shell (`level` = how many fields now hang together). */
  | 'lay'
  /** Animals hop out (`level` = how many). */
  | 'hop'
  /** The neighbour lays a tile. */
  | 'rival'
  /** The shell is full, now we count. */
  | 'harvest'
  | 'miss'
  /** A right number (`level` = how many so far). */
  | 'right'
  /** The turtle gets up. */
  | 'walk'
  /** The gull's last seconds, and when it comes. */
  | 'tick'
  | 'gull'
  /** After the fanfare: a new best, and a new land in the album. */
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
const splash = (s: SoundOut, at: number, seconds: number, volume = 1) =>
  s.synth.whoosh(s.out, at, seconds, 640, 260, 0.07 * volume);

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;

const VOICES: Record<TurtleSound, Voice> = {
  start: (s, at, key) => {
    splash(s, at, 0.8);
    [0, 2, 4, 5, 7].forEach((n, i) =>
      s.synth.note('marimba', s.out, at + 0.12 + i * 0.09, key + degree(s, n), 0.3, 0.7),
    );
  },
  pick: (s, at, key) => {
    splash(s, at, 0.16, 0.7);
    s.synth.note('marimba', s.out, at, key + 7, 0.14, 0.55);
  },
  move: (s, at, key, level) => {
    s.synth.note('marimba', s.out, at, key + degree(s, Math.min(5, Math.max(0, level))), 0.1, 0.32);
  },
  turn: (s, at, key) => {
    s.synth.drum('tock', s.out, at, 0.2);
    s.synth.note('marimba', s.out, at + 0.04, key + 4, 0.1, 0.4);
  },
  // The more land hangs together, the higher it climbs.
  lay: (s, at, key, level) => {
    s.synth.drum('lowtom', s.out, at, 0.34);
    const steps = Math.min(6, Math.max(1, level));
    for (let n = 0; n < steps; n++)
      s.synth.note('marimba', s.out, at + 0.06 + n * 0.06, key + degree(s, n), 0.24, 0.62);
  },
  hop: (s, at, key, level) => {
    for (let n = 0; n < Math.min(6, Math.max(1, level)); n++) {
      s.synth.drum('tock', s.out, at + n * 0.08, 0.13);
      s.synth.note('marimba', s.out, at + n * 0.08, key + 12 + degree(s, n % 4), 0.1, 0.42);
    }
  },
  rival: (s, at, key) => {
    s.synth.drum('lowtom', s.out, at, 0.22);
    s.synth.note('clarinet', s.out, at + 0.05, key - 5, 0.18, 0.3);
    s.synth.note('clarinet', s.out, at + 0.22, key, 0.24, 0.3);
  },
  harvest: (s, at, key) => {
    [0, 4, 7].forEach((step, i) =>
      s.synth.note('horn', s.out, at + i * 0.14, key + step, i === 2 ? 0.6 : 0.2, 0.4),
    );
    sparkle(bus(s), at + 0.44, key, 5);
  },
  // The turtle shakes her head. Never a buzzer.
  miss: (s, at, key) => {
    s.synth.note('clarinet', s.out, at, key - 5, 0.16, 0.34);
    s.synth.note('clarinet', s.out, at + 0.18, key - (s.minor ? 9 : 8), 0.34, 0.3);
  },
  right: (s, at, key, level) => {
    const n = Math.min(5, Math.max(0, level));
    s.synth.note('glock', s.out, at, key + 12 + degree(s, n), 0.5, 0.6);
    s.synth.note('marimba', s.out, at + 0.08, key + degree(s, n + 2), 0.3, 0.7);
    sparkle(bus(s), at + 0.14, key, 5);
  },
  walk: (s, at, key) => {
    splash(s, at, 1.2, 1.4);
    for (let n = 0; n < 6; n++) {
      s.synth.drum('lowtom', s.out, at + 0.5 + n * 0.55, 0.4);
      s.synth.note('marimba', s.out, at + 0.5 + n * 0.55, key - 12 + (n % 2 ? 7 : 0), 0.3, 0.6);
    }
  },
  tick: (s, at, _key, level) => {
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1);
  },
  // Wings, and a low, cheeky call.
  gull: (s, at, key) => {
    for (let n = 0; n < 4; n++) s.synth.whoosh(s.out, at + n * 0.14, 0.12, 500, 800, 0.08);
    s.synth.note('clarinet', s.out, at + 0.1, key + 5, 0.14, 0.34);
    s.synth.note('clarinet', s.out, at + 0.26, key + 2, 0.2, 0.32);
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
      s.synth.note('marimba', s.out, at + i * 0.09, key + 12 + degree(s, n), 0.3, 0.8),
    );
    sparkle(bus(s), at + 0.4, key, 7);
  },
};

/** The sounds of Turtle Land, in the key of its tune. Follows the effects switch. */
@Injectable()
export class TurtleSounds extends SoundEffects {
  play(kind: TurtleSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
