import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type SnowSound =
  | 'start'
  /** A letter (`level` 0) or a number (1) into the radio. */
  | 'pad'
  /** Somebody runs off (`level` 1 = the fox). */
  | 'run'
  | 'dig'
  /** A small thing, or the last part of a long one (`level` = the how-manieth). */
  | 'found'
  | 'part'
  | 'empty'
  /** The nose of the dog shows where to go on. */
  | 'nose'
  /** The tin of biscuits is empty. */
  | 'tin'
  /** A tap that does nothing. */
  | 'knock'
  /** A peg into the snow. */
  | 'peg'
  | 'whistle'
  | 'storm'
  | 'tick'
  /** One field is done (`level` = which of the round), and all of them. */
  | 'done'
  | 'party'
  /** A dog of the kennel says hello (`level` = which). */
  | 'hello'
  /** After the fanfare: a new best, and a new dog. */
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

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;
/** Snow that flies, or falls. */
const puff = (s: SoundOut, at: number, long: number, loud: number) =>
  s.synth.whoosh(s.out, at, long, 700, 1500, loud);
/** A big soft "woof". */
const woof = (s: SoundOut, at: number, note: number, loud = 1) => {
  s.synth.note('horn', s.out, at, note, 0.09, 0.4 * loud);
  s.synth.note('bass', s.out, at, note - 5, 0.12, 0.5 * loud);
  s.synth.whoosh(s.out, at, 0.1, 700, 260, 0.08 * loud);
};
const paws = (s: SoundOut, at: number, count: number, each: number, loud: number) => {
  for (let n = 0; n < count; n++)
    s.synth.drum(n % 2 ? 'tock' : 'conga', s.out, at + n * each, loud * (n % 4 ? 0.7 : 1));
};

const VOICES: Record<SnowSound, Voice> = {
  start: (s, at, key) => {
    woof(s, at, key - 19);
    woof(s, at + 0.2, key - 17);
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('pluck', s.out, at + 0.4 + i * 0.09, key - 12 + degree(s, n), 0.3, 0.7),
    );
  },
  pad: (s, at, key, level) => {
    s.synth.drum('tock', s.out, at, 0.1);
    s.synth.note('pizz', s.out, at + 0.02, key - 5 + (level ? 5 : 0), 0.14, 0.5);
  },
  run: (s, at, key, level) => {
    if (!level) woof(s, at, key - 17, 0.7);
    paws(s, at + 0.05, level ? 10 : 8, level ? 0.1 : 0.125, level ? 0.07 : 0.1);
  },
  dig: (s, at) => {
    for (let n = 0; n < 4; n++) puff(s, at + n * 0.1, 0.12, 0.08);
  },
  found: (s, at, key, level) => {
    [0, 2, 4].forEach((n, i) =>
      s.synth.note(
        'marimba',
        s.out,
        at + i * 0.09,
        key - 12 + degree(s, n + (level % 4)),
        0.35,
        0.8,
      ),
    );
    s.synth.note('kalimba', s.out, at + 0.27, key + degree(s, level % 4), 0.4, 0.5);
    woof(s, at + 0.5, key - 15, 0.7);
  },
  part: (s, at, key, level) => {
    s.synth.note('marimba', s.out, at, key - 12 + degree(s, level % 6), 0.3, 0.8);
    s.synth.note('marimba', s.out, at + 0.1, key - 12 + degree(s, (level % 6) + 2), 0.35, 0.8);
  },
  // A sniff, and a small "hm".
  empty: (s, at, key) => {
    puff(s, at, 0.09, 0.07);
    puff(s, at + 0.13, 0.09, 0.07);
    s.synth.note('clarinet', s.out, at + 0.3, key - 10, 0.16, 0.32);
    s.synth.note('clarinet', s.out, at + 0.48, key - 13 + (s.minor ? 1 : 0), 0.22, 0.28);
  },
  nose: (s, at, key) => {
    puff(s, at, 0.09, 0.07);
    puff(s, at + 0.13, 0.09, 0.07);
    s.synth.note('pizz', s.out, at + 0.3, key - 5, 0.16, 0.55);
    s.synth.note('pizz', s.out, at + 0.42, key, 0.2, 0.55);
  },
  tin: (s, at, key) => {
    s.synth.drum('anvil', s.out, at, 0.05);
    s.synth.drum('woodblock', s.out, at + 0.12, 0.1);
    s.synth.note('clarinet', s.out, at + 0.25, key - 8, 0.18, 0.3);
    s.synth.note('clarinet', s.out, at + 0.45, key - 12, 0.25, 0.3);
  },
  knock: (s, at) => s.synth.drum('woodblock', s.out, at, 0.1),
  peg: (s, at, key) => {
    s.synth.drum('tock', s.out, at, 0.12);
    s.synth.note('pizz', s.out, at + 0.03, key + 2, 0.1, 0.35);
  },
  whistle: (s, at, key) => {
    s.synth.note('whistle', s.out, at, key, 0.12, 0.3);
    s.synth.note('whistle', s.out, at + 0.15, key + 7, 0.28, 0.3);
  },
  storm: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.9, 260, 1000, 0.14);
    s.synth.whoosh(s.out, at + 0.5, 1.1, 1100, 220, 0.14);
    s.synth.note('horn', s.out, at + 1, key - 17, 0.3, 0.28);
  },
  tick: (s, at, _key, level) =>
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1),
  done: (s, at, key, level) => {
    woof(s, at, key - 17);
    woof(s, at + 0.18, key - 15);
    [0, 2, 4, 5, 7].forEach((n, i) =>
      s.synth.note(
        'marimba',
        s.out,
        at + 0.35 + i * 0.1,
        key - 12 + degree(s, n + Math.min(2, level)),
        0.4,
        0.75,
        i / 5 - 0.4,
      ),
    );
    sparkle(bus(s), at + 0.9, key, 6);
  },
  party: (s, at, key) => {
    paws(s, at, 20, 0.12, 0.09);
    for (let n = 0; n < 12; n++) {
      s.synth.drum('tambourine', s.out, at + n * 0.2, 0.07);
      s.synth.note(
        'pluck',
        s.out,
        at + n * 0.2,
        key - 12 + degree(s, [0, 2, 4, 5, 4, 2][n % 6]! + (n > 5 ? 2 : 0)),
        0.3,
        0.6,
        n / 8 - 0.7,
      );
    }
    woof(s, at + 2.4, key - 19);
    woof(s, at + 2.6, key - 15);
    sparkle(bus(s), at + 2.5, key, 7);
  },
  hello: (s, at, key, level) => {
    const note = key - 21 + ((level * 5) % 12);
    woof(s, at, note);
    if (level % 2) woof(s, at + 0.17, note + 2);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('glock', s.out, at + i * 0.07, key + step, 0.25, 0.6, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  album: (s, at, key) => {
    woof(s, at, key - 17);
    [0, 2, 4, 5].forEach((n, i) =>
      s.synth.note('marimba', s.out, at + 0.2 + i * 0.09, key - 12 + degree(s, n), 0.3, 0.7),
    );
    sparkle(bus(s), at + 0.6, key, 7);
  },
};

/** The sounds of Snow Dogs, in the key of its tune. Follows the effects switch. */
@Injectable()
export class SnowSounds extends SoundEffects {
  play(kind: SnowSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
