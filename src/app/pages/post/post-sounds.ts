import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type PostSound =
  /** The post office opens: a post horn. */
  | 'start'
  /** A card goes onto the desk; `level` is its place, so a way climbs like a scale. */
  | 'card'
  | 'key'
  /** A card leaves the desk. */
  | 'out'
  | 'takeoff'
  /** Each step of a flight: a wing beat, a turn to one side, the wind. */
  | 'ahead'
  | 'left'
  | 'right'
  | 'blown'
  /** Down the rainbow: a run on the celesta. */
  | 'slid'
  /** A letter scooped up on the way. */
  | 'pick'
  /** Where a flight ends that was meant to end somewhere else. */
  | 'forgot'
  | 'door'
  | 'pond'
  | 'meadow'
  | 'office'
  | 'cat'
  | 'edge'
  | 'still'
  /** A house that is not the one. */
  | 'oops'
  /** At the right door: the bell and a happy tune, higher for every first try in a row. */
  | 'home'
  | 'stamp'
  | 'tailwind'
  | 'express'
  /** The clouds' last seconds (`level` = seconds left), and the rain. */
  | 'tick'
  | 'rain'
  | 'best';

/** The pentatonic of the tune's key: every step sounds right. */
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

/** One beat of leathery wings: air, and a soft thump under it. */
const flap = ({ synth, out }: SoundOut, at: number, loud = 1) => {
  synth.whoosh(out, at, 0.2, 700, 260, 0.1 * loud);
  synth.partial(out, at + 0.04, 95, 0.1 * loud, 0.004, 0.09, 'sine', 1.5);
};
/** A turn: the wings lean, and two notes say to which side. */
const lean = (s: SoundOut, at: number, key: number, side: -1 | 1) => {
  s.synth.whoosh(s.out, at, 0.3, side < 0 ? 900 : 500, side < 0 ? 500 : 900, 0.06);
  s.synth.note('marimba', s.out, at, key + (side < 0 ? 9 : 4), 0.12, 0.5, side * 0.5);
  s.synth.note('marimba', s.out, at + 0.09, key + (side < 0 ? 4 : 9), 0.14, 0.5, side * 0.5);
};
/** A door on its hinges. */
const doorOpens = ({ synth, out }: SoundOut, at: number) => {
  synth.slide(out, at, 0.22, 190, 330, 0.035, 'sawtooth');
  synth.drum('tock', out, at + 0.24, 0.45);
};

const VOICES: Record<PostSound, Voice> = {
  start: ({ synth, out, minor }, at, key) => {
    [
      [7, 0],
      [7, 0.14],
      [12, 0.28],
      [minor ? 15 : 16, 0.46],
      [19, 0.62],
    ].forEach(([step, when]) => synth.note('horn', out, at + when!, key + step! - 12, 0.2, 0.7));
  },
  card: (s, at, key, level) => {
    const n = Math.min(Math.max(0, Math.round(level)), 11);
    s.synth.hiss(s.out, at, 0.03, 2600, 0.05, 'bandpass', 1.2);
    s.synth.note('pizz', s.out, at + 0.01, key + degree(s, n), 0.18, 0.7);
  },
  key: (s, at) => {
    s.synth.partial(s.out, at, 640, 0.045, 0.001, 0.04, 'sine', 1.25);
  },
  out: ({ synth, out }, at) => {
    synth.hiss(out, at, 0.09, 1900, 0.06, 'bandpass', 1.1);
    synth.slide(out, at, 0.1, 520, 300, 0.05, 'sine');
  },
  takeoff: (s, at, key) => {
    flap(s, at, 1.1);
    flap(s, at + 0.17, 1.2);
    s.synth.note('horn', s.out, at + 0.05, key, 0.12, 0.4);
    s.synth.note('horn', s.out, at + 0.18, key + 7, 0.2, 0.45);
  },
  ahead: (s, at, key, level) => {
    flap(s, at);
    const n = Math.min(Math.max(0, Math.round(level)), 11);
    s.synth.note('celesta', s.out, at + 0.05, key + degree(s, n % 8), 0.16, 0.45);
  },
  left: (s, at, key) => lean(s, at, key, -1),
  right: (s, at, key) => lean(s, at, key, 1),
  blown: ({ synth, out }, at) => {
    synth.whoosh(out, at, 0.5, 300, 1900, 0.16);
    synth.slide(out, at + 0.05, 0.4, 700, 1250, 0.03, 'sine');
  },
  slid: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.7, 900, 320, 0.08);
    [0, 1, 2, 3, 4, 5, 4, 3].forEach((n, step) =>
      s.synth.note('celesta', s.out, at + 0.04 + step * 0.09, key + degree(s, n), 0.2, 0.5),
    );
  },
  pick: (s, at, key, level) => {
    const n = Math.min(Math.max(0, Math.round(level)), 5);
    [0, 1, 2].forEach((step) =>
      s.synth.note('glock', s.out, at + step * 0.06, key + 12 + degree(s, n + step * 2), 0.2, 0.6),
    );
  },
  // Kind little scenes, never a buzzer.
  forgot: (s, at, key) => {
    doorOpens(s, at);
    s.synth.note('clarinet', s.out, at + 0.35, key + 7, 0.16, 0.4);
    s.synth.note('clarinet', s.out, at + 0.53, key + 12, 0.26, 0.4);
  },
  door: (s, at, key) => {
    doorOpens(s, at);
    [7, 9, 5].forEach((step, index) =>
      s.synth.note('clarinet', s.out, at + 0.34 + index * 0.13, key + step, 0.12, 0.45),
    );
  },
  pond: ({ synth, out }, at) => {
    synth.whoosh(out, at, 0.18, 1800, 300, 0.12);
    synth.hiss(out, at + 0.12, 0.5, 900, 0.16, 'bandpass', 0.7, 0.05);
    synth.partial(out, at + 0.12, 140, 0.2, 0.002, 0.16, 'sine', 1.8);
    for (let n = 0; n < 5; n++)
      synth.slide(out, at + 0.5 + n * 0.11, 0.07, 320 + n * 60, 620 + n * 80, 0.045, 'sine');
  },
  meadow: ({ synth, out }, at, key) => {
    synth.hiss(out, at, 0.16, 3000, 0.07, 'bandpass', 0.8);
    synth.drum('tock', out, at + 0.05, 0.3);
    synth.note('clarinet', out, at + 0.25, key + 7, 0.14, 0.4);
    synth.note('clarinet', out, at + 0.42, key + 11, 0.26, 0.4);
  },
  office: ({ synth, out }, at, key) => {
    synth.note('horn', out, at, key + 4, 0.14, 0.45);
    synth.note('horn', out, at + 0.17, key, 0.3, 0.45);
  },
  cat: ({ synth, out }, at) => {
    synth.hiss(out, at, 0.38, 3600, 0.12, 'bandpass', 0.9, 0.03);
    synth.slide(out, at + 0.34, 0.16, 520, 880, 0.06, 'sawtooth');
    synth.slide(out, at + 0.5, 0.26, 880, 420, 0.06, 'sawtooth');
  },
  edge: ({ synth, out }, at) => {
    synth.partial(out, at, 110, 0.24, 0.003, 0.14, 'sine', 1.6);
    synth.hiss(out, at, 0.35, 500, 0.12, 'lowpass', 0.7);
    synth.slide(out, at + 0.15, 0.4, 320, 180, 0.05, 'sine');
  },
  still: (s, at, key) => {
    flap(s, at, 0.7);
    s.synth.note('clarinet', s.out, at + 0.2, key + 7, 0.14, 0.4);
    s.synth.note('clarinet', s.out, at + 0.36, key + 7, 0.22, 0.4);
  },
  oops: ({ synth, out, minor }, at, key) => {
    synth.note('clarinet', out, at, key + 7, 0.16, 0.45);
    synth.note('clarinet', out, at + 0.19, key + (minor ? 3 : 4), 0.32, 0.4);
  },
  home: (s, at, key, level) => {
    const { synth, out } = s;
    const n = Math.min(Math.max(Math.round(level), 0), 9);
    synth.drum('triangle', out, at, 0.7);
    synth.drum('triangle', out, at + 0.14, 0.7);
    [0, 2, 4, 5].forEach((step, index) =>
      synth.note(
        'glock',
        out,
        at + 0.3 + index * 0.09,
        key + degree(s, n + step),
        0.32,
        0.75,
        index / 4 - 0.3,
      ),
    );
    synth.note('horn', out, at + 0.56, key, 0.5, 0.45);
    if (n >= 2) sparkle(bus(s), at + 0.65, key, Math.min(8, n + 2));
  },
  // The rubber stamp comes down.
  stamp: ({ synth, out }, at, key) => {
    synth.partial(out, at, 130, 0.22, 0.002, 0.1, 'sine', 1.8);
    synth.drum('tock', out, at, 0.6);
    synth.note('celesta', out, at + 0.12, key + 19, 0.4, 0.5);
    synth.note('celesta', out, at + 0.21, key + 24, 0.4, 0.5);
  },
  tailwind: (s, at, key) => {
    const { synth, out } = s;
    synth.whoosh(out, at, 0.6, 300, 2400, 0.14);
    [0, s.minor ? 3 : 4, 7, 12].forEach((step, index) =>
      synth.note('horn', out, at + 0.1 + index * 0.1, key + step, index === 3 ? 0.5 : 0.1, 0.75),
    );
    sparkle(bus(s), at + 0.45, key, 6);
  },
  express: ({ synth, out }, at, key) => {
    [0, 0.12, 0.24].forEach((t) => synth.note('brass', out, at + t, key + 7, 0.08, 0.55));
    synth.note('brass', out, at + 0.38, key + 12, 0.5, 0.65);
    synth.drum('timpani', out, at + 0.38, 0.7);
    synth.drum('crash', out, at + 0.38, 0.25);
  },
  tick: (s, at, _key, level) => {
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1);
  },
  // A few drops, then a soft patter. Not a bad sound.
  rain: ({ synth, out }, at) => {
    synth.hiss(out, at + 0.2, 1.6, 2400, 0.045, 'bandpass', 0.5, 0.5);
    for (let n = 0; n < 9; n++)
      synth.slide(out, at + n * 0.13, 0.05, 900 + (n % 4) * 160, 600 + (n % 3) * 90, 0.03, 'sine');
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
 * The sounds of the Dragon Post, played on the app's shared audio engine in the key of its tune:
 * a post horn, paper cards that climb like a scale, wing beats, a little scene for every funny
 * landing, the door bell with its tune, the rubber stamp, wind and rain. Follows the effects
 * switch.
 */
@Injectable()
export class PostSounds extends SoundEffects {
  /** `delay` (seconds) lines a sound up behind another; `level` is explained at each sound. */
  play(kind: PostSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
