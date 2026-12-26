import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type PaintSound =
  | 'start'
  /** Nobody can drive there. */
  | 'nothing'
  /** A corner has been chosen to start from. */
  | 'stand'
  /** A street is being painted (`level` = the how-manieth). */
  | 'roll'
  /** The other truck is next. */
  | 'turn'
  /** A street is built or closed. */
  | 'build'
  /** One street back, and everything washed off. */
  | 'back'
  | 'wash'
  /** The tank is full again. */
  | 'fill'
  | 'stuck'
  /** The town is done (`level` = the how-manieth). */
  | 'right'
  /** Before the rain. */
  | 'bright'
  | 'next'
  | 'help'
  | 'tick'
  | 'rain'
  | 'party'
  /** A pot in the collection is tapped (`level` = which). */
  | 'pot'
  | 'best'
  | 'signs';

const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5]! + 12 * Math.floor(n / 5);
const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;
/** A brush over the wall: air that goes up a little. */
const brush = (s: SoundOut, at: number, long: number, loud = 0.1) =>
  s.synth.whoosh(s.out, at, long, 260, 620, loud);
const pluck = (s: SoundOut, at: number, key: number, loud = 0.5) =>
  s.synth.note('pizz', s.out, at, key, 0.25, loud);
const wood = (s: SoundOut, at: number, key: number, loud = 0.5) =>
  s.synth.note('marimba', s.out, at, key, 0.35, loud);

const VOICES: Record<PaintSound, Voice> = {
  start: (s, at, key) => {
    // The lid of the pot comes off.
    s.synth.drum('tock', s.out, at, 0.3);
    brush(s, at + 0.1, 0.4);
    [0, 2, 4].forEach((n, i) => wood(s, at + 0.25 + i * 0.1, key - 12 + degree(s, n), 0.55));
  },
  nothing: (s, at) => s.synth.drum('tock', s.out, at, 0.14),
  stand: (s, at, key) => {
    s.synth.drum('tock', s.out, at, 0.26);
    pluck(s, at + 0.04, key - 12);
    pluck(s, at + 0.12, key - 5, 0.45);
  },
  roll: (s, at, key, level) => {
    // Every street is one step higher; the big towns go round and round.
    brush(s, at, 0.34);
    wood(s, at + 0.04, key - 17 + degree(s, level % 9), 0.55);
  },
  turn: (s, at, key) => {
    pluck(s, at, key - 12);
    pluck(s, at + 0.09, key - 8);
  },
  build: (s, at, key) => {
    [0, 0.12, 0.24].forEach((d) => s.synth.drum('tock', s.out, at + d, 0.28));
    wood(s, at + 0.34, key - 12);
    wood(s, at + 0.42, key - 5);
  },
  back: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.3, 560, 240, 0.09);
    pluck(s, at + 0.05, key - 10, 0.4);
  },
  wash: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.7, 700, 200, 0.12);
    [4, 3, 2, 1, 0].forEach((n, i) => s.synth.note('harp', s.out, at + i * 0.07, key - 12 + degree(s, n), 0.4, 0.4)); // prettier-ignore
  },
  fill: (s, at, key) => {
    // Glug, glug, glug
    [0, 3, 7, 12].forEach((step, i) => s.synth.note('clarinet', s.out, at + 0.3 + i * 0.09, key - 17 + step, 0.08, 0.26)); // prettier-ignore
  },
  stuck: (s, at, key) => {
    // A small horn, twice, and a sigh
    for (const d of [0, 0.2]) s.synth.note('clarinet', s.out, at + 0.35 + d, key - 14, 0.12, 0.34);
    s.synth.note('clarinet', s.out, at + 0.8, key - 16, 0.4, 0.22);
  },
  right: (s, at, key, level) => {
    const up = level % 4;
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('harp', s.out, at + 0.35 + i * 0.09, key - 12 + degree(s, n + up), 0.7, 0.7),
    );
    sparkle(bus(s), at + 0.75, key, 6);
  },
  bright: (s, at, key) => {
    [4, 5, 7].forEach((n, i) =>
      s.synth.note('celesta', s.out, at + i * 0.09, key - 12 + degree(s, n), 0.6, 0.5),
    );
  },
  next: (s, at, key) => {
    // A page is turned.
    s.synth.whoosh(s.out, at, 0.4, 200, 460, 0.1);
    pluck(s, at + 0.4, key - 12);
  },
  help: (s, at, key) => {
    s.synth.note('harp', s.out, at, key - 5, 0.4, 0.5);
    s.synth.note('harp', s.out, at + 0.14, key, 0.5, 0.5);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  rain: (s, at, key) => {
    // Far thunder, and then the first drops
    s.synth.note('marimba', s.out, at, key - 29, 0.9, 0.5);
    s.synth.whoosh(s.out, at, 1.2, 180, 90, 0.16);
    [0.5, 0.66, 0.74, 0.95, 1.06, 1.2].forEach((d, i) =>
      s.synth.note('pizz', s.out, at + d, key - 12 + degree(s, (i * 3) % 5), 0.12, 0.32),
    );
  },
  party: (s, at, key) => {
    [0, 2, 4, 5, 4, 2, 4, 5].forEach((n, i) => {
      s.synth.note('marimba', s.out, at + i * 0.22, key - 12 + degree(s, n), 0.3, 0.55, i / 5 - 0.7); // prettier-ignore
      s.synth.drum(i % 2 ? 'woodblock' : 'tock', s.out, at + i * 0.22, 0.18);
    });
    sparkle(bus(s), at + 1.8, key, 8);
  },
  pot: (s, at, key, level) => {
    s.synth.drum('tock', s.out, at, 0.24);
    wood(s, at + 0.05, key - 12 + degree(s, level % 5));
    wood(s, at + 0.15, key - 12 + degree(s, (level % 5) + 2), 0.45);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('celesta', s.out, at + i * 0.07, key - 12 + step, 0.3, 0.6, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  signs: (s, at, key) => {
    // The lid pops off a new pot.
    s.synth.drum('tock', s.out, at, 0.34);
    brush(s, at + 0.1, 0.5);
    [0, 4, 5].forEach((n, i) => wood(s, at + 0.3 + i * 0.12, key - 12 + degree(s, n)));
    sparkle(bus(s), at + 0.8, key, 6);
  },
};

/** The sounds of Wet Paint!: brushes, a marimba and a small horn. Follows the effects switch. */
@Injectable()
export class PaintSounds extends SoundEffects {
  play(kind: PaintSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
