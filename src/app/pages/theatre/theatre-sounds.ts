import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type TheatreSound =
  /** The show begins: three knocks on the boards, as in a real theatre. */
  | 'start'
  /** The curtain runs along its rail. */
  | 'curtain'
  /** A little move on the stage; `level` is how far the story is, so it climbs. */
  | 'move'
  /** The striped cloth falls over what nobody knows. */
  | 'cloth'
  /** A card is right (`level`: which step), or not. */
  | 'card'
  | 'oops'
  | 'key'
  /** The answer is right: the reveal, a step higher for every first try in a row (`level`). */
  | 'reveal'
  | 'applause'
  | 'golden'
  /** The audience's last patient seconds (`level` = seconds left), and their restless murmur. */
  | 'tick'
  | 'restless'
  | 'finale'
  /** After the fanfare: a new best score, a poster on the wall. */
  | 'best'
  | 'poster';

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

/** Small paws clapping: short dry bursts, never two at quite the same time. */
function claps(s: SoundOut, at: number, seconds: number, volume: number) {
  const { synth, out } = s;
  const count = Math.round(seconds * 22);
  for (let n = 0; n < count; n++) {
    const k = n / count;
    const t = at + k * seconds + Math.random() * 0.04;
    // The applause swells quickly and dies away.
    const loud = volume * Math.min(1, k * 6) * (1 - k * 0.8);
    synth.hiss(out, t, 0.022, 1300 + Math.random() * 1500, 0.05 * loud, 'bandpass', 1.6);
  }
}

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;

const VOICES: Record<TheatreSound, Voice> = {
  start: (s, at, key) => {
    const { synth, out } = s;
    for (const [n, t] of [0, 0.26, 0.52].entries()) {
      synth.partial(out, at + t, 150 + n * 12, 0.26, 0.002, 0.12, 'sine', 1.7);
      synth.drum('tock', out, at + t, 0.5);
    }
    [0, 4, 7, 12].forEach((step, index) =>
      synth.note(
        'clarinet',
        out,
        at + 0.84 + index * 0.09,
        key + (s.minor && step === 4 ? 3 : step),
        0.18,
        0.5,
      ),
    );
  },
  curtain: (s, at) => {
    const { synth, out } = s;
    synth.whoosh(out, at, 0.7, 380, 1300, 0.06);
    for (let n = 0; n < 9; n++)
      synth.hiss(out, at + 0.06 + n * 0.065, 0.012, 5200, 0.014, 'bandpass', 5);
  },
  move: (s, at, key, level) => {
    const { synth, out } = s;
    const n = Math.min(Math.max(0, Math.round(level)), 9);
    synth.note('marimba', out, at, key + degree(s, n), 0.16, 0.6, -0.15);
    synth.note('marimba', out, at + 0.12, key + degree(s, n + 1), 0.16, 0.5, 0.15);
  },
  cloth: (s, at) => {
    const { synth, out } = s;
    synth.whoosh(out, at, 0.32, 1500, 420, 0.09);
    synth.partial(out, at + 0.3, 120, 0.12, 0.002, 0.1, 'sine', 1.5);
  },
  card: (s, at, key, level) => {
    const { synth, out } = s;
    const n = Math.min(Math.max(0, Math.round(level)), 2) * 2;
    synth.note('celesta', out, at, key + 12 + degree(s, n), 0.24, 0.7);
    synth.note('celesta', out, at + 0.1, key + 12 + degree(s, n + 2), 0.3, 0.7);
  },
  // "Hm, look again": two soft notes falling. Kind, never a buzzer.
  oops: (s, at, key) => {
    const { synth, out } = s;
    synth.note('clarinet', out, at, key + 7, 0.16, 0.45);
    synth.note('clarinet', out, at + 0.19, key + (s.minor ? 3 : 4), 0.32, 0.4);
  },
  key: (s, at) => {
    s.synth.partial(s.out, at, 640, 0.045, 0.001, 0.04, 'sine', 1.25);
  },
  reveal: (s, at, key, level) => {
    const { synth, out } = s;
    const n = Math.min(Math.max(Math.round(level), 0), 9);
    synth.whoosh(out, at, 0.35, 420, 1900, 0.08);
    [0, 2, 4].forEach((step, index) =>
      synth.note(
        'glock',
        out,
        at + 0.18 + index * 0.09,
        key + degree(s, n + step),
        0.35,
        0.75,
        index / 3 - 0.3,
      ),
    );
    synth.note('horn', out, at + 0.36, key, 0.5, 0.4);
    synth.drum('triangle', out, at + 0.4, 0.5);
    if (n >= 2) sparkle(bus(s), at + 0.45, key, Math.min(8, n + 2));
  },
  applause: (s, at) => claps(s, at, 1.9, 1),
  golden: (s, at, key) => {
    const { synth, out } = s;
    const third = s.minor ? 3 : 4;
    [0, third, 7].forEach((step, index) =>
      synth.note('brass', out, at + index * 0.1, key + step, 0.1, 0.8),
    );
    synth.note('brass', out, at + 0.3, key + 12, 0.55, 0.9);
    synth.drum('crash', out, at + 0.3, 0.25);
    sparkle(bus(s), at + 0.38, key, 6);
  },
  tick: (s, at, _key, level) => {
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1);
  },
  // The curtain slips with a bump, popcorn patters on the boards, a murmur in the seats and
  // somebody's little cough. Not a bad sound.
  restless: (s, at) => {
    const { synth, out } = s;
    synth.drum('timpani', out, at, 0.35);
    for (let n = 0; n < 14; n++)
      synth.drum(n % 3 ? 'tock' : 'woodblock', out, at + 0.55 + n * 0.05 + (n % 4) * 0.013, 0.1);
    synth.hiss(out, at, 1.1, 420, 0.05, 'bandpass', 0.8, 0.3);
    for (let n = 0; n < 5; n++)
      synth.slide(
        out,
        at + 0.1 + n * 0.17,
        0.12,
        190 + (n % 3) * 40,
        170 + (n % 2) * 50,
        0.025,
        'triangle',
      );
    synth.hiss(out, at + 0.8, 0.05, 900, 0.06, 'bandpass', 1.5);
  },
  finale: (s, at, key) => {
    const { synth, out } = s;
    for (let r = 0; r < 0.7; r += 0.04) synth.drum('snare', out, at + r, 0.08 + r * 0.5);
    synth.drum('timpani', out, at + 0.72, 0.8);
    synth.drum('crash', out, at + 0.72, 0.3);
    synth.note('brass', out, at + 0.72, key + 7, 0.6, 0.6);
    synth.note('brass', out, at + 0.72, key + 12, 0.6, 0.5);
  },
  best: (s, at, key) => {
    const { synth, out } = s;
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, index) =>
      synth.note('glock', out, at + index * 0.07, key + 12 + step, 0.25, 0.8, index / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  // A hammer taps the poster's nail in, and it hangs.
  poster: (s, at, key) => {
    const { synth, out } = s;
    for (const [n, t] of [0, 0.16, 0.32].entries()) {
      synth.partial(out, at + t, 900 + n * 90, 0.09, 0.001, 0.05, 'triangle', 1.5);
      synth.drum('tock', out, at + t, 0.4);
    }
    synth.note('celesta', out, at + 0.5, key + 19, 0.5, 0.6);
    synth.note('celesta', out, at + 0.6, key + 24, 0.5, 0.6);
  },
};

/**
 * The theatre's sounds, played on the app's shared audio engine in the key of the overture:
 * three knocks before the show, the curtain on its rail, a soft marimba step for every move of
 * the story, the cloth falling, a celesta for a right card, two gentle notes for a wrong one,
 * the reveal with the paws' applause, the golden spotlight, the audience's patience, and the
 * poster hammered to the wall. Follows the effects switch.
 */
@Injectable()
export class TheatreSounds extends SoundEffects {
  /** `delay` (seconds) lines a sound up behind another; `level` is explained at each sound. */
  play(kind: TheatreSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
