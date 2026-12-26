import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type VoltSound =
  | 'start'
  /** Nothing is there. */
  | 'nothing'
  /** A cable begins, and it is fixed (`level` = the how-manieth). */
  | 'pick'
  | 'clip'
  | 'unclip'
  /** A switch moves; a room is marked. */
  | 'click'
  | 'mark'
  /** The current is turned on. */
  | 'power'
  /** One of several things is found. */
  | 'found'
  | 'miss'
  /** The battery gets hot; somebody wakes up. */
  | 'hiss'
  | 'wakes'
  /** The house is right (`level` = the how-manieth). */
  | 'right'
  /** Before the candle was down. */
  | 'bright'
  | 'next'
  | 'help'
  | 'tick'
  /** The candle goes out. */
  | 'puff'
  | 'party'
  /** A lamp of the collection is tapped (`level` = which). */
  | 'hello'
  | 'best'
  | 'lamp';

const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5]! + 12 * Math.floor(n / 5);
const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;
const click = (s: SoundOut, at: number, loud = 0.26) => {
  s.synth.drum('tock', s.out, at, loud);
  s.synth.drum('woodblock', s.out, at + 0.045, loud * 0.7);
};
/** A lamp hums up. */
const glows = (s: SoundOut, at: number, key: number, level = 0.4) =>
  [0, 7, 12].forEach((step, i) =>
    s.synth.note('celesta', s.out, at + i * 0.06, key - 12 + step, 0.6, level),
  );

const VOICES: Record<VoltSound, Voice> = {
  start: (s, at, key) => {
    click(s, at);
    glows(s, at + 0.12, key);
  },
  nothing: (s, at) => s.synth.drum('tock', s.out, at, 0.12),
  pick: (s, at, key) => s.synth.note('kalimba', s.out, at, key - 12, 0.2, 0.45),
  clip: (s, at, key, level) => {
    s.synth.drum('tock', s.out, at, 0.24);
    s.synth.note('kalimba', s.out, at + 0.03, key - 12 + degree(s, 1 + (level % 6)), 0.3, 0.55);
  },
  unclip: (s, at, key) => {
    s.synth.note('kalimba', s.out, at, key - 10, 0.18, 0.4);
    s.synth.note('kalimba', s.out, at + 0.09, key - 15, 0.22, 0.4);
  },
  click: (s, at) => click(s, at),
  mark: (s, at, key) => s.synth.note('pizz', s.out, at, key - 5, 0.25, 0.6),
  power: (s, at, key) => {
    click(s, at, 0.32);
    s.synth.whoosh(s.out, at + 0.06, 0.4, 180, 620, 0.09);
    s.synth.note('clarinet', s.out, at + 0.08, key - 24, 0.5, 0.2);
  },
  found: (s, at, key, level) => {
    s.synth.note('kalimba', s.out, at, key - 12 + degree(s, level % 6), 0.3, 0.6);
    s.synth.note('kalimba', s.out, at + 0.12, key - 12 + degree(s, (level % 6) + 2), 0.4, 0.6);
  },
  miss: (s, at, key) => {
    s.synth.note('clarinet', s.out, at, key - 7, 0.18, 0.32);
    s.synth.note('clarinet', s.out, at + 0.2, key - (s.minor ? 9 : 8), 0.28, 0.28);
  },
  hiss: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.9, 900, 420, 0.12);
    s.synth.note('clarinet', s.out, at + 0.1, key - 19, 0.5, 0.3);
  },
  wakes: (s, at, key) => {
    s.synth.note('clarinet', s.out, at, key - 5, 0.16, 0.36);
    s.synth.note('clarinet', s.out, at + 0.18, key - 3, 0.16, 0.36);
    s.synth.note('clarinet', s.out, at + 0.36, key - 8, 0.4, 0.34);
  },
  right: (s, at, key, level) => {
    const up = level % 4;
    [0, 2, 4].forEach((n, i) =>
      s.synth.note('celesta', s.out, at + i * 0.09, key - 12 + degree(s, n + up), 0.5, 0.7),
    );
    s.synth.note('bell', s.out, at + 0.3, key + degree(s, up), 0.6, 0.4);
    sparkle(bus(s), at + 0.35, key, 5);
  },
  bright: (s, at, key) => {
    [4, 5, 7].forEach((n, i) =>
      s.synth.note('bell', s.out, at + i * 0.09, key - 12 + degree(s, n), 0.6, 0.45),
    );
  },
  next: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.45, 240, 520, 0.08);
    s.synth.note('pizz', s.out, at + 0.4, key - 12, 0.3, 0.5);
  },
  help: (s, at, key) => {
    s.synth.note('kalimba', s.out, at, key - 5, 0.25, 0.5);
    s.synth.note('kalimba', s.out, at + 0.14, key, 0.35, 0.5);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  puff: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.35, 700, 260, 0.16);
    s.synth.note('clarinet', s.out, at + 0.2, key - 10, 0.25, 0.28);
    s.synth.note('clarinet', s.out, at + 0.45, key - 17, 0.45, 0.26);
  },
  party: (s, at, key) => {
    [0, 2, 3, 5, 3, 5, 6, 7].forEach(
      (n, i) =>
      s.synth.note('celesta', s.out, at + i * 0.22, key - 12 + degree(s, n), 0.5, 0.65, i / 5 - 0.7), // prettier-ignore
    );
    for (let n = 0; n < 4; n++) {
      click(s, at + n * 0.45, 0.18);
      s.synth.note('pizz', s.out, at + n * 0.45, key - 24 + degree(s, [0, 3, 2, 0][n]!), 0.3, 0.6);
    }
    sparkle(bus(s), at + 1.9, key, 8);
  },
  hello: (s, at, key, level) => {
    click(s, at, 0.2);
    s.synth.note('kalimba', s.out, at + 0.06, key - 12 + degree(s, level % 7), 0.4, 0.7);
    s.synth.note('kalimba', s.out, at + 0.2, key - 12 + degree(s, (level % 7) + 2), 0.4, 0.6);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('glock', s.out, at + i * 0.07, key - 12 + step, 0.25, 0.6, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  lamp: (s, at, key) => {
    click(s, at);
    glows(s, at + 0.15, key, 0.5);
    sparkle(bus(s), at + 0.45, key, 7);
  },
};

/** The sounds of The Dark Doll's House: clips, clicks and soft chimes. Follows the effects switch. */
@Injectable()
export class VoltSounds extends SoundEffects {
  play(kind: VoltSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
