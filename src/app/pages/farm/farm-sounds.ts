import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type FarmSound =
  | 'start'
  /** That does not go. */
  | 'no'
  /** Somebody new comes through the gate (`level` = the how-manieth today). */
  | 'hen'
  | 'goose'
  | 'cow'
  | 'sheep'
  | 'chick'
  | 'pullet'
  /** A new piece of fence: two blows with the hammer. */
  | 'fence'
  /** It gets dark. */
  | 'night'
  /** The animals give what they can (`level` = which night). */
  | 'gives'
  /** The rooster. */
  | 'morning'
  /** A truck is loaded and drives off (`level` = the how-manieth). */
  | 'truck'
  /** …and within the goal. */
  | 'clean'
  /** The fox has filled one. */
  | 'fox'
  | 'next'
  | 'back'
  | 'lamp'
  | 'tick'
  | 'sunset'
  | 'party'
  | 'lost'
  | 'best'
  | 'album';

const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5]! + 12 * Math.floor(n / 5);
const bus = (s: SoundOut): Buses => ({ context: s.context, synth: s.synth, music: s.out, effects: s.out }); // prettier-ignore

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;
const pluck = (s: SoundOut, at: number, key: number, loud = 0.5, long = 0.4) =>
  s.synth.note('harp', s.out, at, key, long, loud);
const wood = (s: SoundOut, at: number, key: number, loud = 0.5) =>
  s.synth.note('marimba', s.out, at, key, 0.35, loud);
/** An old engine, slowly getting under way. */
const engine = (s: SoundOut, at: number, long: number, loud = 0.13) => {
  for (let n = 0; n * 0.11 < long; n++) s.synth.drum('tock', s.out, at + n * 0.11, 0.1);
  s.synth.whoosh(s.out, at, long, 110, 240, loud);
};

const VOICES: Record<FarmSound, Voice> = {
  start: (s, at, key) => {
    [0, 2, 4, 2, 5].forEach((n, i) => pluck(s, at + i * 0.13, key - 12 + degree(s, n)));
  },
  no: (s, at, key) => {
    s.synth.drum('tock', s.out, at, 0.22);
    wood(s, at + 0.07, key - 17, 0.35);
  },
  hen: (s, at, key, level) => {
    // Bok, bok, bok-aak
    const up = level % 4;
    [0, 0.12, 0.24].forEach((t) => s.synth.note('pizz', s.out, at + t, key - 12 + degree(s, up), 0.08, 0.5)); // prettier-ignore
    s.synth.note('clarinet', s.out, at + 0.36, key - 12 + degree(s, up + 2), 0.16, 0.3);
  },
  goose: (s, at, key) => {
    [0, 0.2].forEach((t, i) => s.synth.note('brass', s.out, at + t, key - 12 + i * 2, 0.13, 0.22));
  },
  cow: (s, at, key) => {
    // Moo, from far below
    s.synth.note('brass', s.out, at, key - 24, 0.5, 0.3);
    s.synth.note('brass', s.out, at + 0.35, key - 26, 0.5, 0.25);
  },
  sheep: (s, at, key) => {
    for (let n = 0; n < 5; n++) s.synth.note('clarinet', s.out, at + n * 0.08, key - 10 - (n % 2), 0.07, 0.26); // prettier-ignore
  },
  chick: (s, at, key, level) => {
    // Cheep, cheep: soft, and not high.
    [0, 0.14].forEach((t, i) => s.synth.note('marimba', s.out, at + t, key + degree(s, (level % 3) + i), 0.1, 0.4)); // prettier-ignore
  },
  pullet: (s, at, key) => {
    [0, 0.14].forEach((t, i) => s.synth.note('marimba', s.out, at + t, key - 5 + i * 2, 0.1, 0.4));
  },
  fence: (s, at, key) => {
    [0, 0.2, 0.34].forEach((t) => s.synth.drum('tock', s.out, at + t, 0.3));
    [0, 2, 4].forEach((n, i) => wood(s, at + 0.5 + i * 0.09, key - 12 + degree(s, n), 0.45));
  },
  night: (s, at, key) => {
    // Down goes the sun, and the crickets begin.
    [4, 2, 0].forEach((n, i) => pluck(s, at + i * 0.17, key - 12 + degree(s, n), 0.45, 0.8));
    [0.55, 0.7, 0.85].forEach((t) => s.synth.drum('tock', s.out, at + t, 0.08));
  },
  gives: (s, at, key, level) => {
    [0, 1, 2].forEach((n) => wood(s, at + n * 0.09, key - 12 + degree(s, n + (level % 4)), 0.4));
  },
  morning: (s, at, key) => {
    // Cock-a-doodle-doo, on a clarinet
    [
      [0, 0, 0.1],
      [0.13, 2, 0.1],
      [0.26, 4, 0.16],
      [0.45, 5, 0.34],
      [0.82, 4, 0.2],
    ].forEach(([t, n, long]) => s.synth.note('clarinet', s.out, at + t!, key - 12 + degree(s, n!), long!, 0.3)); // prettier-ignore
  },
  truck: (s, at, key, level) => {
    const up = level % 3;
    [0, 2, 4, 5].forEach((n, i) => pluck(s, at + i * 0.09, key - 12 + degree(s, n + up), 0.6, 0.6));
    // Two boxes on the bed, and off it goes.
    [0.5, 0.68].forEach((t) => s.synth.drum('tock', s.out, at + t, 0.28));
    engine(s, at + 0.95, 1.1);
    sparkle(bus(s), at + 0.4, key, 6);
  },
  clean: (s, at, key) => {
    [4, 5, 7].forEach((n, i) => s.synth.note('celesta', s.out, at + i * 0.09, key - 12 + degree(s, n), 0.6, 0.45)); // prettier-ignore
  },
  fox: (s, at, key) => {
    // Quick feet, and quite pleased.
    [0, 4, 2, 5].forEach((n, i) => s.synth.note('clarinet', s.out, at + i * 0.13, key - 12 + degree(s, n), 0.09, 0.3)); // prettier-ignore
    engine(s, at + 0.95, 1.1);
  },
  next: (s, at, key) => {
    engine(s, at, 0.8, 0.1);
    s.synth.note('brass', s.out, at + 0.85, key - 12, 0.12, 0.2);
    s.synth.note('brass', s.out, at + 1.02, key - 12, 0.12, 0.2);
  },
  back: (s, at, key) => {
    [4, 2, 0].forEach((n, i) => wood(s, at + i * 0.08, key - 12 + degree(s, n), 0.35));
  },
  lamp: (s, at, key) => {
    pluck(s, at, key - 5);
    pluck(s, at + 0.14, key);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  sunset: (s, at, key) => {
    [5, 4, 2, 0].forEach((n, i) => pluck(s, at + i * 0.2, key - 12 + degree(s, n), 0.4, 0.9));
  },
  party: (s, at, key) => {
    [0, 2, 4, 5, 4, 2, 4, 5].forEach((n, i) => {
      s.synth.note('marimba', s.out, at + i * 0.22, key - 12 + degree(s, n), 0.3, 0.55, i / 5 - 0.7); // prettier-ignore
      if (i % 2) s.synth.note('pizz', s.out, at + i * 0.22, key - 12 + degree(s, n + 2), 0.1, 0.45);
    });
    sparkle(bus(s), at + 1.8, key, 8);
  },
  lost: (s, at, key) => {
    [4, 3, 2, 0].forEach((n, i) => s.synth.note('clarinet', s.out, at + i * 0.22, key - 12 + degree(s, n), 0.2, 0.28)); // prettier-ignore
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) => s.synth.note('celesta', s.out, at + i * 0.07, key - 12 + step, 0.3, 0.6, i / 5 - 0.4)); // prettier-ignore
    sparkle(bus(s), at + 0.4, key, 8);
  },
  album: (s, at, key) => {
    // The rosette is pinned to the barn door.
    s.synth.drum('tock', s.out, at + 0.2, 0.3);
    s.synth.drum('tock', s.out, at + 0.36, 0.3);
    [0, 4, 5].forEach((n, i) => wood(s, at + 0.5 + i * 0.12, key - 12 + degree(s, n)));
    sparkle(bus(s), at + 0.9, key, 6);
  },
};

/** The sounds of The Growing Farm: animals on wind instruments, wood and plucked strings. Follows the effects switch. */
@Injectable()
export class FarmSounds extends SoundEffects {
  play(kind: FarmSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
