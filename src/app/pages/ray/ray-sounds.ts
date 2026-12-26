import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type RaySound =
  | 'start'
  | 'nothing'
  /** A mirror turns; it is put up, or taken away. */
  | 'turn'
  | 'put'
  | 'take'
  /** A mirror slides on along its rail. */
  | 'slide'
  /** A stone is put into the light. */
  | 'stone'
  /** The shutter goes up and light comes in. */
  | 'open'
  /** Somebody wakes up (`level` = the how-manieth). */
  | 'wake'
  /** Light on the bat. */
  | 'bat'
  /** Somebody still sleeps. */
  | 'sleeps'
  /** This animal is not the one. */
  | 'wrong'
  /** The hall is awake (`level` = the how-manieth). */
  | 'right'
  /** Before sunset. */
  | 'bright'
  | 'next'
  | 'help'
  | 'tick'
  /** The sun has gone down. */
  | 'moon'
  | 'party'
  /** An animal in the collection is tapped (`level` = which). */
  | 'pet'
  | 'best'
  | 'signs';

const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5]! + 12 * Math.floor(n / 5);
const bus = (s: SoundOut): Buses => ({ context: s.context, synth: s.synth, music: s.out, effects: s.out }); // prettier-ignore

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;
/** Stone over stone: low air, and it stops with a knock. */
const grind = (s: SoundOut, at: number, long: number, loud = 0.12) => {
  s.synth.whoosh(s.out, at, long, 150, 240, loud);
  s.synth.drum('tock', s.out, at + long, 0.22);
};
const harp = (s: SoundOut, at: number, key: number, loud = 0.5, long = 0.5) =>
  s.synth.note('harp', s.out, at, key, long, loud);
const wood = (s: SoundOut, at: number, key: number, loud = 0.5) =>
  s.synth.note('marimba', s.out, at, key, 0.35, loud);

const VOICES: Record<RaySound, Voice> = {
  start: (s, at, key) => {
    grind(s, at, 0.35);
    [0, 2, 4].forEach((n, i) => harp(s, at + 0.4 + i * 0.12, key - 12 + degree(s, n), 0.55));
  },
  nothing: (s, at) => s.synth.drum('tock', s.out, at, 0.14),
  turn: (s, at, key) => {
    grind(s, at, 0.16, 0.08);
    wood(s, at + 0.12, key - 12, 0.4);
  },
  put: (s, at, key) => {
    s.synth.drum('tock', s.out, at, 0.3);
    wood(s, at + 0.05, key - 12);
    wood(s, at + 0.14, key - 5, 0.45);
  },
  take: (s, at, key) => {
    wood(s, at, key - 5, 0.4);
    wood(s, at + 0.1, key - 12, 0.4);
  },
  slide: (s, at, key) => {
    grind(s, at, 0.26, 0.09);
    wood(s, at + 0.22, key - 9, 0.4);
  },
  stone: (s, at, key) => {
    s.synth.drum('tock', s.out, at, 0.34);
    s.synth.drum('tock', s.out, at + 0.09, 0.2);
    wood(s, at + 0.04, key - 17, 0.5);
  },
  open: (s, at, key) => {
    grind(s, at, 0.3, 0.14);
    // The light runs through the hall.
    [0, 1, 2, 3, 4].forEach((n, i) => harp(s, at + 0.28 + i * 0.075, key - 12 + degree(s, n), 0.4));
  },
  wake: (s, at, key, level) => {
    const up = level % 4;
    wood(s, at, key - 12 + degree(s, up), 0.6);
    wood(s, at + 0.1, key - 12 + degree(s, up + 2), 0.6);
    harp(s, at + 0.2, key - 12 + degree(s, up + 4), 0.5);
  },
  bat: (s, at, key) => {
    // Quite cross
    [0, 0.09, 0.18, 0.3].forEach((d, i) => s.synth.note('clarinet', s.out, at + d, key - 14 + (i % 2) * 3, 0.07, 0.3)); // prettier-ignore
  },
  sleeps: (s, at, key) => {
    // A yawn
    s.synth.note('clarinet', s.out, at, key - 9, 0.25, 0.24);
    s.synth.note('clarinet', s.out, at + 0.24, key - 14, 0.5, 0.2);
  },
  wrong: (s, at, key) => {
    s.synth.drum('tock', s.out, at, 0.26);
    s.synth.note('clarinet', s.out, at + 0.06, key - 14, 0.22, 0.26);
  },
  right: (s, at, key, level) => {
    const up = level % 4;
    [0, 2, 4, 5].forEach((n, i) => harp(s, at + i * 0.09, key - 12 + degree(s, n + up), 0.7, 0.7));
    sparkle(bus(s), at + 0.4, key, 6);
  },
  bright: (s, at, key) => {
    [4, 5, 7].forEach((n, i) => s.synth.note('celesta', s.out, at + i * 0.09, key - 12 + degree(s, n), 0.6, 0.5)); // prettier-ignore
  },
  next: (s, at, key) => {
    grind(s, at, 0.4);
    harp(s, at + 0.42, key - 12);
  },
  help: (s, at, key) => {
    harp(s, at, key - 5);
    harp(s, at + 0.14, key);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  moon: (s, at, key) => {
    // The sun goes down; two crickets
    [7, 5, 2, 0].forEach((n, i) => harp(s, at + i * 0.2, key - 12 + degree(s, n - 2), 0.45, 0.9));
    [0.9, 1.0, 1.3, 1.4].forEach((d) => s.synth.drum('woodblock', s.out, at + d, 0.08));
  },
  party: (s, at, key) => {
    [0, 2, 4, 5, 4, 2, 4, 5].forEach((n, i) => {
      s.synth.note('marimba', s.out, at + i * 0.22, key - 12 + degree(s, n), 0.3, 0.55, i / 5 - 0.7); // prettier-ignore
      s.synth.drum(i % 2 ? 'woodblock' : 'tock', s.out, at + i * 0.22, 0.18);
    });
    sparkle(bus(s), at + 1.8, key, 8);
  },
  pet: (s, at, key, level) => {
    wood(s, at, key - 12 + degree(s, level % 5));
    wood(s, at + 0.1, key - 12 + degree(s, (level % 5) + 2), 0.45);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) => s.synth.note('celesta', s.out, at + i * 0.07, key - 12 + step, 0.3, 0.6, i / 5 - 0.4)); // prettier-ignore
    sparkle(bus(s), at + 0.4, key, 8);
  },
  signs: (s, at, key) => {
    // Stone cracks, and somebody jumps out.
    grind(s, at, 0.3, 0.14);
    [0, 4, 5].forEach((n, i) => wood(s, at + 0.4 + i * 0.12, key - 12 + degree(s, n)));
    sparkle(bus(s), at + 0.9, key, 6);
  },
};

/** The sounds of The Sunbeam Palace: stone, a harp and a marimba. Follows the effects switch. */
@Injectable()
export class RaySounds extends SoundEffects {
  play(kind: RaySound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
