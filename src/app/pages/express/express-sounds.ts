import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type ExpressSound =
  /** The station wakes up: its bell, and the engine breathes. */
  | 'start'
  /** A new platform: brakes and a little bell. */
  | 'arrive'
  /** A passenger is picked up, or stands on the platform again. */
  | 'pick'
  | 'out'
  /** Somebody sits down; `level` is the carriage, so the train plays a scale. */
  | 'seat'
  | 'key'
  | 'pencil'
  | 'lamp'
  /** A digit is written; `level` is the digit. */
  | 'number'
  /** A clue is not kept yet. */
  | 'oops'
  /** Off it goes: the whistle, higher for every first try in a row, and the wheels. */
  | 'whistle'
  | 'chuff'
  | 'steam'
  | 'big'
  /** The clock's last seconds (`level` = seconds left), and its gong. */
  | 'tick'
  | 'late'
  | 'best';

const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5]! + 12 * Math.floor(n / 5);
const within = (level: number, most: number) => Math.min(Math.max(0, Math.round(level)), most);

/** The stingers' sparkle, played into this game's channel. */
const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;

/** One stroke of the pistons. */
const puff = ({ synth, out }: SoundOut, at: number, loud: number) => {
  synth.hiss(out, at, 0.16, 900, 0.13 * loud, 'bandpass', 0.7, 0.01);
  synth.partial(out, at, 85, 0.13 * loud, 0.004, 0.1, 'sine', 1.5);
};
/** The station bell: two strokes of the same small bell. */
const bell = ({ synth, out }: SoundOut, at: number, key: number, loud = 0.7) => {
  synth.note('glock', out, at, key + 12, 0.35, loud);
  synth.note('glock', out, at + 0.2, key + 12, 0.45, loud * 0.8);
};
/** A steam whistle: three pipes and the air in them. */
const pipes = ({ synth, out }: SoundOut, at: number, key: number, long: number, loud = 1) => {
  for (const [step, share] of [
    [0, 1],
    [4, 0.8],
    [7, 0.7],
  ] as const) {
    synth.note('flute', out, at, key + step, long, 0.5 * share * loud);
    synth.note('horn', out, at + 0.01, key + step - 12, long, 0.18 * share * loud);
  }
  synth.hiss(out, at, long, 3200, 0.05 * loud, 'bandpass', 0.8, 0.02);
};

const VOICES: Record<ExpressSound, Voice> = {
  start: (s, at, key) => {
    bell(s, at, key + 7);
    [0, 0.28, 0.5].forEach((t, index) => puff(s, at + 0.5 + t, 0.6 + index * 0.15));
  },
  arrive: (s, at, key) => {
    const { synth, out } = s;
    [0, 0.24, 0.52, 0.86].forEach((t, index) => puff(s, at + t, 0.8 - index * 0.15));
    synth.slide(out, at + 0.55, 0.5, 1500, 1150, 0.018, 'sine');
    synth.hiss(out, at + 1.1, 0.5, 2200, 0.08, 'bandpass', 0.6, 0.05);
    bell(s, at + 1.2, key + 7, 0.5);
  },
  pick: ({ synth, out }, at, key) => {
    synth.slide(out, at, 0.09, 420, 640, 0.05, 'sine');
    synth.note('pizz', out, at + 0.02, key + 7, 0.14, 0.5);
  },
  out: ({ synth, out }, at) => {
    synth.slide(out, at, 0.1, 520, 330, 0.05, 'sine');
    synth.drum('tock', out, at + 0.06, 0.25);
  },
  seat: (s, at, key, level) => {
    s.synth.drum('tock', s.out, at, 0.5);
    s.synth.note('marimba', s.out, at + 0.03, key + degree(s, within(level, 6)), 0.24, 0.75);
  },
  key: ({ synth, out }, at) => synth.partial(out, at, 640, 0.045, 0.001, 0.04, 'sine', 1.25),
  // Two quick strokes on paper.
  pencil: ({ synth, out }, at) => {
    synth.hiss(out, at, 0.07, 3400, 0.09, 'bandpass', 1.4);
    synth.hiss(out, at + 0.1, 0.08, 2900, 0.09, 'bandpass', 1.4);
  },
  lamp: (s, at, key) => {
    s.synth.drum('tock', s.out, at, 0.25);
    [0, 2, 4].forEach((step, index) =>
      s.synth.note(
        'celesta',
        s.out,
        at + 0.05 + index * 0.07,
        key + 12 + degree(s, step),
        0.3,
        0.45,
      ),
    );
  },
  number: (s, at, key, level) => {
    s.synth.hiss(s.out, at, 0.03, 2600, 0.05, 'bandpass', 1.2);
    s.synth.note('pizz', s.out, at + 0.01, key + degree(s, within(level, 9)), 0.18, 0.65);
  },
  // The engine only coughs a little: nothing bad has happened.
  oops: (s, at, key) => {
    puff(s, at, 0.6);
    puff(s, at + 0.16, 0.35);
    s.synth.note('clarinet', s.out, at + 0.1, key + 7, 0.16, 0.42);
    s.synth.note('clarinet', s.out, at + 0.29, key + (s.minor ? 3 : 4), 0.32, 0.38);
  },
  whistle: (s, at, key, level) => {
    const up = degree(s, within(level, 5));
    pipes(s, at, key + up, 0.16);
    pipes(s, at + 0.26, key + up, 0.55, 1.1);
    if (level >= 2) sparkle(bus(s), at + 0.75, key, within(level, 6) + 2);
  },
  // Slow at first, then faster and faster, and softer as the train gets away.
  chuff: (s, at) => {
    let when = at;
    for (let n = 0; n < 16; n++) {
      puff(s, when, (n % 4 === 0 ? 1 : 0.65) * (1 - n / 22));
      when += Math.max(0.13, 0.36 - n * 0.022);
    }
  },
  steam: (s, at, key) => {
    const { synth, out } = s;
    synth.hiss(out, at, 0.8, 1800, 0.12, 'bandpass', 0.5, 0.1);
    [0, s.minor ? 3 : 4, 7, 12].forEach((step, index) =>
      synth.note('brass', out, at + 0.1 + index * 0.1, key + step, index === 3 ? 0.5 : 0.1, 0.6),
    );
    sparkle(bus(s), at + 0.45, key, 6);
  },
  big: ({ synth, out }, at, key) => {
    [0, 0.12, 0.24].forEach((t) => synth.note('brass', out, at + t, key + 7, 0.08, 0.5));
    synth.note('brass', out, at + 0.38, key + 12, 0.5, 0.6);
    synth.drum('timpani', out, at + 0.38, 0.7);
    synth.drum('crash', out, at + 0.38, 0.22);
  },
  tick: (s, at, _key, level) => {
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1);
  },
  // The boiler cannot hold it any longer: a whistle, a cloud of steam, and the couplings clank.
  late: (s, at, key) => {
    const { synth, out } = s;
    pipes(s, at, key + 4, 0.6, 0.8);
    synth.hiss(out, at + 0.1, 1.3, 1500, 0.14, 'bandpass', 0.5, 0.05);
    [0.12, 0.22, 0.31, 0.39].forEach((t) => synth.drum('tock', out, at + t, 0.4));
    at += 1;
    synth.note('celesta', out, at, key + 4, 0.5, 0.5);
    synth.note('celesta', out, at + 0.35, key, 0.8, 0.5);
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
 * The sounds of the Riddle Express, played on the app's shared audio engine in the key of its
 * tune: the station bell, a three-note steam whistle that climbs with a streak, pistons that get
 * faster, and carriages that play a scale. Follows the effects switch.
 */
@Injectable()
export class ExpressSounds extends SoundEffects {
  /** `delay` (seconds) lines a sound up behind another; `level` is explained at each sound. */
  play(kind: ExpressSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
