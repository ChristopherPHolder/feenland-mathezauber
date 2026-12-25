import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';
import { LOOKS, type Kind } from './fair-things';

export type FairSound =
  /** The stall opens. */
  | 'start'
  | 'tap'
  /** A ball goes into the bag or comes out, a field is painted (`level` = how many now). */
  | 'put'
  /** Not that one. */
  | 'miss'
  /** A cone, a disguise or a row of lanterns goes onto the shelf (`level` = which one). */
  | 'shelve'
  /** That one is on the shelf already. */
  | 'twin'
  /** The guest is served (`level` = first tries so far). */
  | 'served'
  | 'finale'
  /** The wheel is off (`level` = seconds it turns), the dice are off. */
  | 'spin'
  | 'roll'
  /** The lantern's last seconds, and when it goes out. */
  | 'tick'
  | 'out'
  /** After the fanfare: a new best, and a part of the fair lights up. */
  | 'best'
  | 'light';

const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});

/** Glass on glass: a ball touches the others. */
function clink(s: SoundOut, at: number, volume = 1) {
  s.synth.partial(s.out, at, 1480, 0.045 * volume, 0.001, 0.09, 'sine', 1.05);
  s.synth.partial(s.out, at, 2220, 0.02 * volume, 0.001, 0.05, 'sine', 1);
}
/** The brass bell on Rosa's counter. */
function bell(s: SoundOut, at: number, key: number, volume = 1) {
  s.synth.note('glock', s.out, at, key + 24, 0.5, 0.9 * volume);
  s.synth.note('bell', s.out, at, key + 12, 0.4, 0.4 * volume);
}

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;

const VOICES: Record<FairSound, Voice> = {
  // The shutter goes up, the bell rings, a music-box run.
  start: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.35, 300, 1200, 0.08);
    bell(s, at + 0.3, key);
    [0, 1, 2, 3, 4, 5].forEach((n) =>
      s.synth.note('musicbox', s.out, at + 0.4 + n * 0.08, key + 12 + degree(s, n), 0.3, 0.9),
    );
  },
  tap: (s, at) => clink(s, at, 0.8),
  put: (s, at, key, level) => {
    clink(s, at);
    s.synth.note('marimba', s.out, at, key + degree(s, level), 0.12, 0.5);
  },
  // Not quite: a soft "hm-hm" of two notes. Never a buzzer.
  miss: (s, at, key) => {
    s.synth.partial(s.out, at, 330, 0.1, 0.002, 0.1, 'sine', 1.5);
    s.synth.note('clarinet', s.out, at + 0.08, key + 7, 0.14, 0.4);
    s.synth.note('clarinet', s.out, at + 0.24, key + (s.minor ? 3 : 4), 0.3, 0.36);
  },
  shelve: (s, at, key, level) => {
    s.synth.whoosh(s.out, at, 0.24, 600, 1800, 0.06);
    s.synth.drum('tock', s.out, at + 0.42, 0.5);
    s.synth.note('marimba', s.out, at + 0.42, key + degree(s, level), 0.2, 0.9);
    s.synth.note('celesta', s.out, at + 0.46, key + 12 + degree(s, level), 0.3, 0.6);
  },
  twin: (s, at, key) => {
    s.synth.note('marimba', s.out, at, key + 7, 0.12, 0.8);
    s.synth.note('marimba', s.out, at + 0.14, key + 7, 0.12, 0.8);
    s.synth.note('clarinet', s.out, at + 0.34, key + (s.minor ? 3 : 4), 0.28, 0.34);
  },
  served: (s, at, key, level) => {
    bell(s, at, key);
    const n = Math.min(5, Math.max(0, level));
    [0, 2, 4].forEach((step, i) =>
      s.synth.note('musicbox', s.out, at + 0.1 + i * 0.08, key + 12 + degree(s, n + step), 0.5, 1),
    );
    sparkle(bus(s), at + 0.34, key, 4 + Math.min(4, n));
  },
  finale: (s, at, key) => {
    for (let n = 0; n < 8; n++) s.synth.drum('snare', s.out, at + n * 0.07, 0.12 + n * 0.035);
    s.synth.drum('timpani', s.out, at + 0.6, 0.7);
    [0, 7, 12].forEach((step) => s.synth.note('brass', s.out, at + 0.6, key + step, 0.6, 0.55));
    sparkle(bus(s), at + 0.7, key, 6);
  },
  // The wheel's leather flap clicks past the pegs, slower and slower.
  spin: (s, at, _key, level) => {
    const seconds = Math.max(0.2, level);
    for (let n = 0; n < 9; n++)
      s.synth.drum('woodblock', s.out, at + seconds * (1 - (1 - n / 9) ** 1.7), 0.16);
  },
  roll: (s, at) => {
    for (const [n, wait] of [0, 0.045, 0.1].entries())
      s.synth.drum(n % 2 ? 'tock' : 'woodblock', s.out, at + wait, 0.24 - n * 0.05);
  },
  tick: (s, at, _key, level) => {
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1);
  },
  // The last bulb pops, and the lantern sighs out.
  out: (s, at, key) => {
    s.synth.drum('woodblock', s.out, at, 0.3);
    s.synth.hiss(s.out, at, 0.09, 5200, 0.12, 'bandpass', 1, 0.004);
    s.synth.hiss(s.out, at, 0.5, 2400, 0.05, 'bandpass', 1, 0.05);
    s.synth.slide(s.out, at, 0.5, 620, 240, 0.05);
    s.synth.note('flute', s.out, at + 0.35, key + 7, 0.35, 0.25);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('glock', s.out, at + i * 0.07, key + 12 + step, 0.25, 0.8, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  // A big switch, and bulb after bulb comes on.
  light: (s, at, key) => {
    s.synth.drum('tock', s.out, at, 0.8);
    s.synth.slide(s.out, at + 0.05, 0.5, 180, 720, 0.05, 'triangle');
    for (let n = 0; n < 8; n++)
      s.synth.note(
        'celesta',
        s.out,
        at + 0.12 + n * 0.07,
        key + 12 + degree(s, n),
        0.35,
        0.7,
        n / 4 - 1,
      );
    sparkle(bus(s), at + 0.7, key, 8);
  },
};

/** The sounds of Rosa's stall, in the key of the fair's waltz. Follows the effects switch. */
@Injectable()
export class FairSounds extends SoundEffects {
  play(kind: FairSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }

  /** A drawn ball drops into its tube: every colour has its own note. */
  drawn(kind: Kind, delay = 0) {
    this.schedule((s, at) => {
      clink(s, at, 0.7);
      s.synth.note(
        'kalimba',
        s.out,
        at + 0.04,
        s.tonic + 12 + degree(s, LOOKS[kind].note),
        0.25,
        0.7,
      );
    }, delay);
  }
}
