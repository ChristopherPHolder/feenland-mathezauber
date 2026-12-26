import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type AgentSound =
  | 'start'
  /** That letter does not fit. */
  | 'no'
  /** A letter falls into its place (`level` = the how-manieth). */
  | 'letter'
  /** Another place of the message was chosen. */
  | 'choose'
  /** The wheel moves on by one letter (`level` = where it stands). */
  | 'click'
  /** The machine starts to read. */
  | 'read'
  /** The hatch opens, and the thing jumps out. */
  | 'open'
  /** The tongue gets it. */
  | 'snap'
  /** A new colour. */
  | 'colour'
  /** …without a slip */
  | 'clean'
  | 'next'
  | 'lamp'
  | 'tick'
  | 'dark'
  | 'party'
  | 'best'
  | 'album';

const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5]! + 12 * Math.floor(n / 5);
const bus = (s: SoundOut): Buses => ({ context: s.context, synth: s.synth, music: s.out, effects: s.out }); // prettier-ignore

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;
const pizz = (s: SoundOut, at: number, key: number, loud = 0.5) =>
  s.synth.note('pizz', s.out, at, key, 0.12, loud);
const wood = (s: SoundOut, at: number, key: number, loud = 0.5) =>
  s.synth.note('marimba', s.out, at, key, 0.35, loud);
/** The cogwheels of the machine. */
const cogs = (s: SoundOut, at: number, count: number, loud = 0.14) => {
  for (let n = 0; n < count; n++) s.synth.drum('tock', s.out, at + n * 0.07, loud);
};

const VOICES: Record<AgentSound, Voice> = {
  start: (s, at, key) => {
    // On tiptoe up the stairs
    [0, 1, 2, 3, 5].forEach((n, i) => pizz(s, at + i * 0.15, key - 12 + degree(s, n), 0.6));
  },
  no: (s, at, key) => {
    s.synth.drum('tock', s.out, at, 0.24);
    wood(s, at + 0.08, key - 17, 0.38);
    wood(s, at + 0.2, key - 19, 0.3);
  },
  letter: (s, at, key, level) => {
    s.synth.drum('tock', s.out, at, 0.2);
    wood(s, at + 0.03, key - 12 + degree(s, level % 9), 0.55);
  },
  choose: (s, at, key) => pizz(s, at, key - 12, 0.35),
  click: (s, at, key, level) => {
    s.synth.drum('tock', s.out, at, 0.16);
    pizz(s, at + 0.01, key - 12 + degree(s, ((level % 7) + 7) % 7), 0.3);
  },
  read: (s, at) => cogs(s, at, 7),
  open: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.35, 180, 700, 0.12);
    [0, 2, 4, 5].forEach((n, i) => wood(s, at + 0.12 + i * 0.07, key - 12 + degree(s, n), 0.55));
  },
  snap: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.12, 300, 900, 0.14);
    s.synth.drum('tock', s.out, at + 0.14, 0.34);
    // Gulp
    s.synth.note('brass', s.out, at + 0.42, key - 24, 0.12, 0.25);
    s.synth.note('brass', s.out, at + 0.54, key - 29, 0.16, 0.22);
  },
  colour: (s, at, key, level) => {
    const up = level % 3;
    [0, 2, 4, 5, 7].forEach((n, i) => s.synth.note('harp', s.out, at + i * 0.06, key - 12 + degree(s, n + up), 0.6, 0.5)); // prettier-ignore
    sparkle(bus(s), at + 0.2, key, 6);
  },
  clean: (s, at, key) => {
    [4, 5, 7].forEach((n, i) => s.synth.note('celesta', s.out, at + i * 0.09, key - 12 + degree(s, n), 0.6, 0.42)); // prettier-ignore
  },
  next: (s, at, key) => {
    // A new strip of paper comes in.
    cogs(s, at, 4, 0.1);
    pizz(s, at + 0.3, key - 12, 0.4);
    pizz(s, at + 0.42, key - 12 + degree(s, 2), 0.4);
  },
  lamp: (s, at, key) => {
    pizz(s, at, key - 5);
    pizz(s, at + 0.14, key);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  dark: (s, at, key) => {
    [5, 3, 1, 0].forEach((n, i) => s.synth.note('harp', s.out, at + i * 0.18, key - 12 + degree(s, n), 0.8, 0.4)); // prettier-ignore
  },
  party: (s, at, key) => {
    [0, 2, 4, 5, 4, 2, 4, 5].forEach((n, i) => {
      s.synth.note('marimba', s.out, at + i * 0.2, key - 12 + degree(s, n), 0.3, 0.55, i / 5 - 0.7); // prettier-ignore
      if (i % 2) pizz(s, at + i * 0.2, key - 12 + degree(s, n + 2), 0.45);
    });
    sparkle(bus(s), at + 1.7, key, 8);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) => s.synth.note('celesta', s.out, at + i * 0.07, key - 12 + step, 0.3, 0.6, i / 5 - 0.4)); // prettier-ignore
    sparkle(bus(s), at + 0.4, key, 8);
  },
  album: (s, at, key) => {
    // Two clasps of the case click open.
    s.synth.drum('tock', s.out, at + 0.2, 0.3);
    s.synth.drum('tock', s.out, at + 0.36, 0.3);
    [0, 4, 5].forEach((n, i) => wood(s, at + 0.5 + i * 0.12, key - 12 + degree(s, n)));
    sparkle(bus(s), at + 0.9, key, 6);
  },
};

/** The sounds of Agent Chameleon: cogwheels, plucked strings and wood. Follows the effects switch. */
@Injectable()
export class AgentSounds extends SoundEffects {
  play(kind: AgentSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
