import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type CalendarSound =
  /** The big key turns, and the house clock strikes. */
  | 'start'
  /** A visitor rings; `level` is who it is, so each has their own ring. */
  | 'bell'
  /** What sits behind a wrong door: `level` is the gag. Funny, never a buzzer. */
  | 'gag'
  /** Tilo shakes his head at a card. */
  | 'no'
  /** One window of three. */
  | 'some'
  /** Counting to the answer: `level` is the step, so the way climbs like a scale. */
  | 'hop'
  /** The right door swings open with a happy tune, higher for every first try in a row. */
  | 'open'
  /** Something new goes into the house. */
  | 'thing'
  | 'golden'
  | 'feast'
  /** Tilo's last seconds (`level` = seconds left), and his snoring. */
  | 'tick'
  | 'snore'
  | 'best';

const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5]! + 12 * Math.floor(n / 5);

/** The stingers' sparkle, played into this game's channel. */
const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;

/** A small wooden door on its hinges, and its knock against the wall. */
const hinge = ({ synth, out }: SoundOut, at: number) => {
  synth.slide(out, at, 0.16, 210, 390, 0.032, 'sawtooth');
  synth.drum('tock', out, at + 0.17, 0.4);
};

/** In the order of the gags in `calendar-art`: each one is a tiny scene. */
const GAG_VOICES: readonly Voice[] = [
  // The other sock flops out.
  ({ synth, out }, at) => {
    synth.slide(out, at, 0.26, 900, 260, 0.04, 'sine');
    synth.partial(out, at + 0.27, 120, 0.2, 0.002, 0.14, 'sine', 1.7);
  },
  // A moth, woken up: it yawns and flutters.
  ({ synth, out }, at) => {
    synth.slide(out, at, 0.24, 420, 720, 0.045, 'triangle');
    synth.slide(out, at + 0.24, 0.32, 720, 330, 0.045, 'triangle');
    for (let n = 0; n < 5; n++) synth.hiss(out, at + 0.62 + n * 0.05, 0.03, 2600, 0.05, 'bandpass');
  },
  // A jack-in-the-box.
  ({ synth, out }, at) => {
    for (let n = 0; n < 4; n++)
      synth.slide(out, at + n * 0.11, 0.1, 260 + n * 30, 620 - n * 70, 0.06, 'triangle');
  },
  // A pillow that snores.
  ({ synth, out }, at) => {
    synth.hiss(out, at, 0.34, 420, 0.1, 'bandpass', 1.4, 0.15);
    synth.slide(out, at + 0.4, 0.36, 1100, 720, 0.03, 'sine');
  },
  // A spider lets itself down on its thread, and bobs.
  ({ synth, out }, at) => {
    synth.slide(out, at, 0.34, 1300, 520, 0.035, 'sine');
    synth.slide(out, at + 0.34, 0.12, 520, 780, 0.045, 'triangle');
    synth.slide(out, at + 0.48, 0.12, 780, 600, 0.04, 'triangle');
  },
];

const VOICES: Record<CalendarSound, Voice> = {
  start: (s, at, key) => {
    const { synth, out } = s;
    synth.hiss(out, at, 0.05, 2600, 0.09, 'bandpass', 1.3);
    synth.drum('tock', out, at + 0.12, 0.5);
    hinge(s, at + 0.3);
    [0, 4, 7, 12].forEach((step, index) =>
      synth.note(
        'celesta',
        out,
        at + 0.55 + index * 0.13,
        key + (s.minor && step === 4 ? 3 : step),
        0.5,
        0.7,
      ),
    );
  },
  bell: (s, at, key, level) => {
    const n = Math.min(Math.max(0, Math.round(level)), 5);
    s.synth.note('glock', s.out, at, key + 12 + degree(s, n), 0.22, 0.6);
    s.synth.note('glock', s.out, at + 0.16, key + 12 + degree(s, n + (n % 2 ? 1 : -1)), 0.34, 0.6);
  },
  gag: (s, at, key, level) => {
    hinge(s, at);
    GAG_VOICES[Math.abs(Math.round(level)) % GAG_VOICES.length]!(s, at + 0.2, key, level);
  },
  no: ({ synth, out, minor }, at, key) => {
    synth.note('clarinet', out, at, key + 7, 0.15, 0.4);
    synth.note('clarinet', out, at + 0.18, key + (minor ? 3 : 4), 0.28, 0.36);
  },
  some: (s, at, key, level) => {
    hinge(s, at);
    const n = Math.min(Math.max(0, Math.round(level)), 6);
    [0, 2].forEach((step) =>
      s.synth.note('marimba', s.out, at + 0.12 + step * 0.05, key + degree(s, n + step), 0.2, 0.7),
    );
  },
  hop: (s, at, key, level) => {
    const n = Math.min(Math.max(0, Math.round(level)), 13);
    s.synth.note('marimba', s.out, at, key + degree(s, n % 10), 0.12, 0.6);
    s.synth.hiss(s.out, at, 0.03, 2200, 0.03, 'bandpass', 1.2);
  },
  open: (s, at, key, level) => {
    const { synth, out } = s;
    const n = Math.min(Math.max(Math.round(level), 0), 9);
    hinge(s, at);
    [0, 2, 4, 5].forEach((step, index) =>
      synth.note(
        'celesta',
        out,
        at + 0.16 + index * 0.09,
        key + degree(s, n + step),
        0.34,
        0.8,
        index / 4 - 0.3,
      ),
    );
    synth.note('marimba', out, at + 0.52, key, 0.4, 0.5);
    if (n >= 2) sparkle(bus(s), at + 0.6, key, Math.min(8, n + 2));
  },
  thing: ({ synth, out }, at, key) => {
    synth.partial(out, at, 180, 0.12, 0.002, 0.08, 'sine', 1.6);
    synth.note('glock', out, at + 0.06, key + 19, 0.4, 0.5);
    synth.note('glock', out, at + 0.15, key + 24, 0.4, 0.5);
  },
  golden: (s, at, key) => {
    const { synth, out } = s;
    synth.whoosh(out, at, 0.4, 400, 2600, 0.1);
    [0, s.minor ? 3 : 4, 7, 12].forEach((step, index) =>
      synth.note('celesta', out, at + 0.1 + index * 0.09, key + 12 + step, 0.4, 0.8),
    );
    sparkle(bus(s), at + 0.4, key, 6);
  },
  feast: ({ synth, out }, at, key) => {
    [0, 0.12, 0.24].forEach((t) => synth.note('brass', out, at + t, key + 7, 0.08, 0.5));
    synth.note('brass', out, at + 0.38, key + 12, 0.5, 0.6);
    synth.drum('timpani', out, at + 0.38, 0.6);
    synth.drum('triangle', out, at + 0.38, 0.6);
  },
  tick: (s, at, _key, level) => {
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1);
  },
  // In, and out with a whistle. Not a bad sound.
  snore: ({ synth, out }, at) => {
    for (const from of [0, 1.15]) {
      synth.hiss(out, at + from, 0.42, 420, 0.09, 'bandpass', 1.4, 0.2);
      synth.slide(out, at + from + 0.5, 0.42, 1180, 760, 0.028, 'sine');
    }
  },
  best: (s, at, key) => {
    const { synth, out } = s;
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, index) =>
      synth.note('glock', out, at + index * 0.07, key + 12 + step, 0.25, 0.8, index / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
};

/**
 * The sounds of the Calendar House, played on the app's shared audio engine in the key of its
 * tune: the key and the clock, a ring for each visitor, a little scene behind every wrong door,
 * steps that climb like a scale, the right door with its tune, and Tilo snoring. Follows the
 * effects switch.
 */
@Injectable()
export class CalendarSounds extends SoundEffects {
  /** `delay` (seconds) lines a sound up behind another; `level` is explained at each sound. */
  play(kind: CalendarSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
