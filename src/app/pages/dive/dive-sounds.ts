import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type DiveSound =
  /** Down we go. */
  | 'start'
  /** The boat moves on to the next mark (`level` = which one, from the top). */
  | 'step'
  /** A stroke of a pump (`level` = 0 for ones to 3 for thousands; upwards from 10). */
  | 'pump'
  /** An animal has found its place (`level` = how many have). */
  | 'place'
  /** Not that one. */
  | 'miss'
  /** The boat dives to where it belongs (`level` = first tries so far). */
  | 'dive'
  /** The light finds the animal. */
  | 'found'
  | 'finale'
  /** The bubble's last seconds, and when it pops. */
  | 'tick'
  | 'out'
  /** After the fanfare: a new best, and a new animal in the logbook. */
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
/** Water that moves; bubbles are short notes sliding out of it. */
const water = (s: SoundOut, at: number, seconds: number, volume = 1) =>
  s.synth.whoosh(s.out, at, seconds, 700, 220, 0.08 * volume);
const bubbles = (s: SoundOut, at: number, key: number, count: number) => {
  for (let n = 0; n < count; n++)
    s.synth.note('marimba', s.out, at + n * 0.055, key + 12 + degree(s, (n * 3) % 7), 0.1, 0.3);
};

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;

const VOICES: Record<DiveSound, Voice> = {
  start: (s, at, key) => {
    water(s, at, 0.9);
    [7, 5, 4, 2, 0].forEach((n, i) =>
      s.synth.note('marimba', s.out, at + 0.1 + i * 0.09, key + degree(s, n), 0.3, 0.7),
    );
    bubbles(s, at + 0.55, key, 6);
  },
  // Deeper marks sound deeper.
  step: (s, at, key, level) =>
    s.synth.note('marimba', s.out, at, key + 12 - Math.min(20, Math.max(0, level)), 0.12, 0.42),
  pump: (s, at, key, level) => {
    const up = level >= 10;
    const size = level % 10;
    s.synth.drum(size > 1 ? 'lowtom' : 'tock', s.out, at, 0.16 + size * 0.05);
    s.synth.note('marimba', s.out, at + 0.02, key + (up ? 7 : 0) - size * 3, 0.2, 0.6);
    if (size > 1) water(s, at, 0.2, 0.6);
  },
  place: (s, at, key, level) => {
    const n = Math.min(6, Math.max(0, level));
    s.synth.note('marimba', s.out, at, key + degree(s, n), 0.3, 0.8);
    s.synth.note('glock', s.out, at + 0.07, key + 12 + degree(s, n + 1), 0.3, 0.45);
  },
  // The boat bobs and sighs. Never a buzzer.
  miss: (s, at, key) => {
    water(s, at, 0.3);
    s.synth.note('clarinet', s.out, at + 0.04, key - 5, 0.16, 0.34);
    s.synth.note('clarinet', s.out, at + 0.22, key - (s.minor ? 9 : 8), 0.34, 0.3);
  },
  dive: (s, at, key, level) => {
    const n = Math.min(5, Math.max(0, level));
    water(s, at, 1.1, 1.2);
    for (let i = 0; i < 6; i++)
      s.synth.note('marimba', s.out, at + 0.08 + i * 0.1, key + degree(s, n + 5 - i), 0.3, 0.55);
  },
  found: (s, at, key) => {
    s.synth.note('glock', s.out, at, key + 12, 0.6, 0.7);
    s.synth.note('glock', s.out, at + 0.12, key + 19, 0.6, 0.6);
    sparkle(bus(s), at + 0.18, key, 6);
  },
  finale: (s, at, key) => {
    for (let n = 0; n < 5; n++) s.synth.drum('lowtom', s.out, at + n * 0.12, 0.16 + n * 0.05);
    [0, 7, 12].forEach((step) => s.synth.note('horn', s.out, at + 0.64, key + step, 0.6, 0.42));
    sparkle(bus(s), at + 0.74, key, 6);
  },
  tick: (s, at, _key, level) => {
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1);
  },
  // Plop.
  out: (s, at, key) => {
    s.synth.note('marimba', s.out, at, key + 14, 0.08, 0.6);
    s.synth.note('marimba', s.out, at + 0.07, key + 2, 0.2, 0.4);
    water(s, at + 0.05, 0.25, 0.7);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('glock', s.out, at + i * 0.07, key + 12 + step, 0.25, 0.8, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  album: (s, at, key) => {
    bubbles(s, at, key, 5);
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('marimba', s.out, at + 0.3 + i * 0.09, key + 12 + degree(s, n), 0.3, 0.8),
    );
    sparkle(bus(s), at + 0.7, key, 7);
  },
};

/** The sounds of the dive, in the key of its tune. Follows the effects switch. */
@Injectable()
export class DiveSounds extends SoundEffects {
  play(kind: DiveSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
