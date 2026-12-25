import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';
import { INHALE_SECONDS } from './suitcase-frame';

export type SuitcaseSound =
  /** The trip begins: the catches click open. */
  | 'start'
  /** A new thing is held up for everyone to see (`level` = its place in the list). */
  | 'show'
  /** A thing comes off the list again: two soft notes going down, like a door bell. */
  | 'home'
  /** The arrow shows which way round (`level` 1 = backwards: the notes go down). */
  | 'sign'
  /** It drops into the case. */
  | 'drop'
  /** The dragon breathes in and sneezes; things rattle down on to the shelf. */
  | 'sneeze'
  /** A right thing goes back in: a chime that climbs the scale with the list (`level`). */
  | 'pack'
  /** Not that one yet. */
  | 'oops'
  /** Looking again: one soft note a thing (`level`). */
  | 'peek'
  /** The lid falls and two catches snap. */
  | 'close'
  /** Packed by heart (`level` = turns in a row). */
  | 'heart'
  | 'golden'
  /** The balloon timer's last seconds (`level` = seconds left), and the balloon gone. */
  | 'tick'
  | 'late'
  /** Setting off: the sticker is slapped on and the horn toots. */
  | 'sticker'
  | 'leave'
  /** After the fanfare: a new best score, and the longest list ever. */
  | 'best'
  | 'longest';

/** The pentatonic of the tune's key: every step sounds right. */
const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});

/** A brass catch: a tiny click with a bright ping. */
function click(s: SoundOut, at: number, hz = 2400, volume = 1) {
  const { synth, out } = s;
  synth.hiss(out, at, 0.015, 4200, 0.09 * volume, 'bandpass', 2);
  synth.partial(out, at, hz, 0.05 * volume, 0.001, 0.06);
  synth.partial(out, at + 0.012, hz * 0.62, 0.05 * volume, 0.001, 0.05);
}

/** Something soft lands: a padded bump. */
function bump(s: SoundOut, at: number, volume = 1, hz = 150) {
  s.synth.partial(s.out, at, hz, 0.22 * volume, 0.002, 0.1, 'sine', 1.7);
  s.synth.hiss(s.out, at, 0.04, 700, 0.07 * volume, 'lowpass', 0.8);
}

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;

const VOICES: Record<SuitcaseSound, Voice> = {
  start: (s, at, key) => {
    click(s, at);
    click(s, at + 0.12, 2700);
    // The hinge creaks up into the tune.
    s.synth.slide(s.out, at + 0.24, 0.3, 240, 420, 0.03, 'triangle', 14);
    [0, 4, 7, 12].forEach((step, index) =>
      s.synth.note('pluck', s.out, at + 0.5 + index * 0.08, key + step, 0.3, 0.9, index / 4 - 0.4),
    );
  },
  show: (s, at, key, level) => {
    const { synth, out } = s;
    synth.whoosh(out, at, 0.3, 600, 1900, 0.06);
    synth.note('celesta', out, at + 0.18, key + 12 + degree(s, level), 0.5, 0.8);
    synth.note('glock', out, at + 0.24, key + 12 + degree(s, level + 2), 0.5, 0.35);
  },
  home: (s, at, key) => {
    const { synth, out } = s;
    synth.whoosh(out, at, 0.3, 1700, 600, 0.05);
    synth.note('celesta', out, at + 0.16, key + 12 + degree(s, 3), 0.4, 0.8);
    synth.note('celesta', out, at + 0.4, key + 12 + degree(s, 1), 0.7, 0.7);
  },
  sign: (s, at, key, level) => {
    const steps = level ? [4, 2, 0] : [0, 2, 4];
    steps.forEach((step, index) =>
      s.synth.note('marimba', s.out, at + index * 0.1, key + 12 + degree(s, step), 0.22, 0.8),
    );
  },
  drop: (s, at) => {
    s.synth.slide(s.out, at, 0.16, 620, 260, 0.04);
    bump(s, at + 0.24);
  },
  sneeze: (s, at, key) => {
    const { synth, out } = s;
    // "Ah… ah…": two little breaths in, each higher.
    synth.slide(out, at, 0.22, 330, 470, 0.05, 'triangle', 6);
    synth.slide(out, at + INHALE_SECONDS * 0.5, 0.26, 420, 700, 0.06, 'triangle', 7);
    // "-choo!", and the lid flies up.
    const t = at + INHALE_SECONDS;
    synth.hiss(out, t, 0.34, 2600, 0.24, 'bandpass', 0.7, 0.004);
    synth.slide(out, t, 0.2, 760, 210, 0.1, 'triangle');
    bump(s, t, 1.3, 120);
    synth.whoosh(out, t + 0.04, 0.6, 500, 2600, 0.12);
    // Everything rattles down on to the shelf.
    for (let n = 0; n < 7; n++) {
      const land = t + 0.55 + n * 0.075;
      synth.note('marimba', out, land, key + degree(s, (n * 3) % 7), 0.12, 0.4, (n % 3) - 1);
      s.synth.drum('tock', out, land, 0.18, ((n % 3) - 1) * 0.6);
    }
  },
  pack: (s, at, key, level) => {
    const { synth, out } = s;
    synth.slide(out, at, 0.14, 420, 760, 0.03);
    synth.note('marimba', out, at + 0.03, key + degree(s, level), 0.22, 1, -0.15);
    synth.note('glock', out, at + 0.08, key + 12 + degree(s, level), 0.35, 0.4, 0.15);
    bump(s, at + 0.34, 0.6);
  },
  oops: (s, at, key) => {
    const { synth, out } = s;
    synth.note('clarinet', out, at, key + 7, 0.14, 0.5);
    synth.note('clarinet', out, at + 0.17, key + (s.minor ? 3 : 4), 0.3, 0.45);
  },
  peek: (s, at, key, level) => {
    // The longest list has twelve things; higher than that no instrument speaks.
    s.synth.note('celesta', s.out, at, key + 12 + degree(s, Math.min(level, 11)), 0.6, 0.7);
  },
  close: (s, at) => {
    bump(s, at + 0.22, 1.4, 110);
    click(s, at + 0.46);
    click(s, at + 0.6, 2700);
  },
  heart: (s, at, key, level) => {
    const { synth, out } = s;
    [0, 2, 4].forEach((step, index) =>
      synth.note(
        'glock',
        out,
        at + index * 0.09,
        key + 12 + degree(s, step + Math.min(4, level)),
        0.4,
        0.7,
        index / 2 - 0.5,
      ),
    );
    sparkle(bus(s), at + 0.2, key, Math.min(8, 3 + level));
  },
  golden: (s, at, key) => {
    const { synth, out } = s;
    [0, s.minor ? 3 : 4, 7].forEach((step, index) =>
      synth.note('brass', out, at + index * 0.1, key + step, 0.1, 0.9),
    );
    synth.note('brass', out, at + 0.3, key + 12, 0.55, 1);
    synth.drum('triangle', out, at + 0.3, 0.7);
    sparkle(bus(s), at + 0.38, key, 6);
  },
  tick: (s, at, _key, level) => {
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1);
  },
  late: (s, at) => {
    // The rope snaps, the burner roars and the balloon is off in a rush of wind.
    s.synth.drum('woodblock', s.out, at, 0.6);
    s.synth.whoosh(s.out, at + 0.04, 1, 300, 2600, 0.13);
    s.synth.hiss(s.out, at, 0.7, 900, 0.09, 'bandpass', 0.7, 0.2);
    s.synth.slide(s.out, at + 0.1, 0.7, 420, 240, 0.03, 'sine', 5);
  },
  sticker: (s, at) => {
    s.synth.hiss(s.out, at, 0.05, 1500, 0.2, 'bandpass', 1, 0.001);
    bump(s, at, 1.1, 190);
  },
  leave: (s, at, key) => {
    const { synth, out } = s;
    // Two toots, then off.
    for (const [delay, length] of [
      [0, 0.16],
      [0.26, 0.5],
    ]) {
      synth.note('horn', out, at + delay, key, length, 0.8, -0.2);
      synth.note('horn', out, at + delay, key + 7, length, 0.7, 0.2);
    }
    for (let n = 0; n < 8; n++) synth.drum('shaker', out, at + 0.8 + n * (0.16 - n * 0.008), 0.35);
  },
  best: (s, at, key) => {
    const { synth, out } = s;
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, index) =>
      synth.note('glock', out, at + index * 0.07, key + 12 + step, 0.25, 0.8, index / 5 - 0.4),
    );
    synth.drum('triangle', out, at + 0.35, 0.8);
    sparkle(bus(s), at + 0.4, key, 8);
  },
  longest: (s, at, key) => {
    for (let n = 0; n < 8; n++)
      s.synth.note('marimba', s.out, at + n * 0.06, key + degree(s, n), 0.16, 0.8, n / 4 - 1);
    s.synth.note('celesta', s.out, at + 0.5, key + 24, 0.7, 0.8);
  },
};

/**
 * The packing room's sounds, on the app's shared audio engine in the key of the travel song:
 * brass catches, things dropping on soft clothes, the dragon's "ah… ah-choo!" and everything
 * rattling down on the shelf, and a scale that climbs one step for every thing remembered.
 */
@Injectable()
export class SuitcaseSounds extends SoundEffects {
  /** See `SuitcaseSound` for what `level` means; `delay` (seconds) lines a sound up. */
  play(kind: SuitcaseSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
