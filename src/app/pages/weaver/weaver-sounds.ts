import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';
import { beadLook, type BeadId } from './weaver-beads';
import { SONG_SECONDS } from './weaver-frame';

export type WeaverSound =
  /** The round begins. */
  | 'start'
  /** A finger on a bead of the ribbon, or a control. */
  | 'tap'
  /** The stamp frame or the tile tower changes size (`level` = its size). */
  | 'size'
  /** A bead or number that does not fit bounces off. */
  | 'miss'
  /** One thump of the stamp (`level` = which one, climbing). */
  | 'stamp'
  /** The stamped piece does not match the ribbon. */
  | 'clash'
  /** The wrong bead has been found and taken off. */
  | 'found'
  /** The shuttle flies through and the ribbon joins the blanket (`level` = the streak). */
  | 'weave'
  | 'golden'
  | 'finale'
  /** The last seconds before the gust, and the gust. */
  | 'tick'
  | 'gust'
  /** After the fanfare. */
  | 'best'
  | 'hang';

/** The tune is in D major: its pentatonic makes every ribbon sound right. */
const scale = (s: SoundOut) => (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]);
const degree = (s: SoundOut, n: number) => scale(s)[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);

const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});

/** Wood and thread: the click of a bead on its peg. */
function click(s: SoundOut, at: number, volume = 1) {
  s.synth.partial(s.out, at, 1500, 0.05 * volume, 0.001, 0.03, 'sine', 1.3);
  s.synth.hiss(s.out, at, 0.012, 3200, 0.04 * volume, 'bandpass', 3);
}

/** The loom's beater: a soft double knock. */
function beat(s: SoundOut, at: number, volume = 1) {
  s.synth.partial(s.out, at, 170, 0.22 * volume, 0.002, 0.11, 'triangle', 1.7);
  s.synth.drum('tock', s.out, at + 0.02, 0.5 * volume);
}

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;

const VOICES: Record<WeaverSound, Voice> = {
  // The loom wakes: two beats of the frame and a harp run.
  start: (s, at, key) => {
    beat(s, at);
    beat(s, at + 0.22, 0.8);
    [0, 1, 2, 3, 4, 5].forEach((n) =>
      s.synth.note('harp', s.out, at + 0.36 + n * 0.07, key + degree(s, n), 0.4, 0.8, n / 5 - 0.5),
    );
  },
  tap: (s, at) => click(s, at),
  size: (s, at, key, level) => {
    click(s, at, 0.7);
    s.synth.note('kalimba', s.out, at, key + degree(s, level), 0.15, 0.4);
  },
  // Not quite: the bead bounces with a hollow "tock" and two soft falling notes. Never a buzzer.
  miss: (s, at, key) => {
    s.synth.partial(s.out, at + 0.24, 420, 0.13, 0.001, 0.07, 'sine', 1.4);
    s.synth.note('clarinet', s.out, at + 0.3, key + 7, 0.14, 0.4);
    s.synth.note('clarinet', s.out, at + 0.46, key + (s.minor ? 3 : 4), 0.3, 0.36);
  },
  // The stamp: a deep thump, a woody clack and a bright chord that climbs with each piece.
  stamp: (s, at, key, level) => {
    const { synth, out } = s;
    synth.partial(out, at, 92, 0.4, 0.002, 0.24, 'sine', 1.9);
    synth.drum('lowtom', out, at, 0.7);
    beat(s, at, 1.1);
    const n = Math.min(9, level * 2);
    synth.note('marimba', out, at + 0.02, key + degree(s, n), 0.25, 1, -0.2);
    synth.note('glock', out, at + 0.05, key + 12 + degree(s, n + 2), 0.35, 0.6, 0.2);
  },
  clash: (s, at, key) => {
    s.synth.partial(s.out, at, 92, 0.3, 0.002, 0.2, 'sine', 1.8);
    s.synth.note('marimba', s.out, at + 0.12, key + 1, 0.2, 0.6);
    s.synth.note('marimba', s.out, at + 0.12, key, 0.2, 0.6);
    s.synth.note('clarinet', s.out, at + 0.5, key + 4, 0.3, 0.35);
  },
  found: (s, at, key) => {
    click(s, at);
    s.synth.slide(s.out, at, 0.16, 520, 980, 0.05);
    s.synth.note('glock', s.out, at + 0.12, key + 19, 0.3, 0.6);
  },
  // The shuttle whizzes through, the beater knocks, and a harp climbs with the streak.
  weave: (s, at, key, level) => {
    const { synth, out } = s;
    synth.whoosh(out, at, 0.3, 700, 2600, 0.08);
    beat(s, at + 0.28);
    const n = Math.min(6, Math.max(0, Math.round(level)));
    [0, 2, 4].forEach((step, i) =>
      synth.note('harp', out, at + 0.32 + i * 0.07, key + 12 + degree(s, n + step), 0.5, 0.9),
    );
    synth.drum('triangle', out, at + 0.5, 0.4);
    if (n >= 2) sparkle(bus(s), at + 0.52, key, Math.min(8, n + 2));
  },
  golden: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12].forEach((step, i) =>
      s.synth.note('brass', s.out, at + i * 0.1, key + step, i === 3 ? 0.5 : 0.1, 0.8),
    );
    s.synth.drum('triangle', s.out, at + 0.3, 0.7);
    sparkle(bus(s), at + 0.36, key, 7);
  },
  finale: (s, at, key) => {
    for (let n = 0; n < 6; n++) beat(s, at + n * 0.1, 0.35 + n * 0.12);
    s.synth.drum('timpani', s.out, at + 0.62, 0.8);
    [0, 7, 12].forEach((step) => s.synth.note('strings', s.out, at + 0.62, key + step, 0.8, 0.6));
    sparkle(bus(s), at + 0.7, key, 5);
  },
  tick: (s, at, _key, level) => {
    s.synth.drum(level <= 1 ? 'woodblock' : 'tock', s.out, at, 0.3 + Math.max(0, 3 - level) * 0.1);
  },
  // The gust: wind through leaves, and the bonus thread whistling away with it.
  gust: (s, at, key) => {
    s.synth.whoosh(s.out, at, 0.9, 380, 1500, 0.16);
    s.synth.whoosh(s.out, at + 0.5, 0.9, 1500, 420, 0.1);
    s.synth.hiss(s.out, at + 0.1, 1.1, 5200, 0.04, 'highpass', 0.7, 0.3);
    s.synth.note('whistle', s.out, at + 0.35, key + 19, 0.2, 0.3);
    s.synth.note('whistle', s.out, at + 0.55, key + 24, 0.35, 0.22);
  },
  best: (s, at, key) => {
    const third = s.minor ? 3 : 4;
    [0, third, 7, 12, 12 + third].forEach((step, i) =>
      s.synth.note('glock', s.out, at + i * 0.07, key + 12 + step, 0.25, 0.8, i / 5 - 0.4),
    );
    sparkle(bus(s), at + 0.4, key, 8);
  },
  // A blanket on its hook: a rope's creak, the cloth falling open, a glassy chime.
  hang: (s, at, key) => {
    s.synth.slide(s.out, at, 0.18, 260, 340, 0.04, 'triangle');
    s.synth.whoosh(s.out, at + 0.16, 0.35, 1600, 500, 0.1);
    s.synth.note('celesta', s.out, at + 0.4, key + 19, 0.5, 0.6);
    s.synth.note('glass', s.out, at + 0.5, key + 24, 0.5, 0.5);
  },
};

/**
 * The loom's sounds, on the app's shared audio engine and in the key of the weaving tune. Every
 * kind of bead has its own note, so threading a ribbon plays a melody and `song` plays the whole
 * ribbon back: a pattern can be heard as well as seen. Follows the effects switch.
 */
@Injectable()
export class WeaverSounds extends SoundEffects {
  play(kind: WeaverSound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }

  /** One bead's own note, with the click of its peg. */
  bead(bead: BeadId, delay = 0, threaded = true) {
    this.schedule((s, at) => {
      if (threaded) click(s, at);
      const midi = s.tonic + degree(s, beadLook(bead).note);
      s.synth.note('kalimba', s.out, at, midi, 0.4, 1.1);
      s.synth.note('harp', s.out, at, midi, 0.3, 0.5);
    }, delay);
  }

  /** A number bead or a tile: the higher the number, the higher the note. */
  number(value: number, delay = 0) {
    this.schedule((s, at) => {
      click(s, at);
      const n = Math.min(12, Math.round(Math.log2(Math.max(1, value)) * 1.9));
      s.synth.note('marimba', s.out, at, s.tonic + degree(s, n), 0.3, 1);
    }, delay);
  }

  /** Plays a ribbon bead by bead; an empty peg is a rest. */
  song(beads: readonly (BeadId | null)[], delay = 0) {
    beads.forEach((bead, n) => {
      if (bead) this.bead(bead, delay + n * SONG_SECONDS, false);
    });
  }
}
