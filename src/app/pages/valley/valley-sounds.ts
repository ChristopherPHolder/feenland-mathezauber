import { Injectable } from '@angular/core';
import { sparkle } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';

export type ValleySound =
  /** A patch is tapped, or a panel opens. */
  | 'tap'
  /** Something grows, or goes back into the box. */
  | 'plant'
  | 'away'
  /** The seeds do not reach. */
  | 'miss'
  /** Somebody rustles at the edge of the land. */
  | 'rustle'
  /** A friend moves in. */
  | 'meet'
  /** Somebody is petted; `level` gives each its own note. */
  | 'pet'
  /** A dragon takes off, and snow whirls in the globe. */
  | 'fly'
  | 'snow'
  /** The ship casts off. */
  | 'sail';

const STEPS = [0, 2, 4, 7, 9, 12, 14, 16];

type Voice = (s: SoundOut, at: number, key: number, level: number) => void;

const VOICES: Record<ValleySound, Voice> = {
  tap: (s, at) => s.synth.drum('tock', s.out, at, 0.28),
  // Earth, then the plant shoots up over four notes.
  plant: (s, at, key, level) => {
    s.synth.slide(s.out, at, 0.11, 170, 70, 0.2, 'sine');
    s.synth.hiss(s.out, at, 0.09, 900, 0.05, 'lowpass', 1, 0.002);
    [0, 1, 2, 3].forEach((n) =>
      s.synth.note(
        'kalimba',
        s.out,
        at + 0.07 + n * 0.07,
        key + STEPS[(n + level) % 5]! + 7,
        0.3,
        0.6 + n * 0.08,
      ),
    );
  },
  away: (s, at, key) => {
    [7, 4, 0].forEach((step, n) =>
      s.synth.note('kalimba', s.out, at + n * 0.07, key + step, 0.25, 0.6),
    );
  },
  miss: (s, at, key) => {
    s.synth.note('kalimba', s.out, at, key + 2, 0.2, 0.6);
    s.synth.note('kalimba', s.out, at + 0.12, key, 0.3, 0.6);
  },
  rustle: (s, at, key) => {
    [0, 0.14, 0.24].forEach((late, n) =>
      s.synth.hiss(s.out, at + late, 0.1, 1200 + n * 200, 0.05, 'bandpass', 1.2, 0.01),
    );
    s.synth.note('marimba', s.out, at + 0.36, key + 7, 0.25, 0.6);
    s.synth.note('marimba', s.out, at + 0.5, key + 12, 0.35, 0.7);
  },
  meet: (s, at, key) => {
    [0, 4, 7, 12, 7, 12].forEach((step, n) =>
      s.synth.note('marimba', s.out, at + n * 0.11, key + step, 0.35, 0.85),
    );
    [0, 4, 7].forEach((step) => s.synth.note('flute', s.out, at + 0.7, key + step, 0.9, 0.35));
    sparkle(
      { context: s.context, synth: s.synth, music: s.out, effects: s.out },
      at + 0.75,
      key,
      7,
    );
  },
  // Three slow wing beats, and a flute that rises with them.
  fly: (s, at, key) => {
    [0, 0.38, 0.72].forEach((late, n) => {
      s.synth.hiss(s.out, at + late, 0.28, 420 + n * 90, 0.12, 'lowpass', 0.8, 0.09);
      s.synth.note('flute', s.out, at + 0.2 + late, key + [0, 4, 7][n]!, 0.7, 0.4);
    });
  },
  snow: (s, at, key) => {
    [16, 14, 12, 9, 7].forEach((step, n) =>
      s.synth.note('kalimba', s.out, at + n * 0.1, key + step, 0.4, 0.45),
    );
  },
  // A bell, wind in the sail, and a tune that climbs away.
  sail: (s, at, key) => {
    [0, 0.3].forEach((late) => s.synth.note('marimba', s.out, at + late, key + 12, 0.5, 0.7));
    s.synth.hiss(s.out, at + 0.5, 0.9, 520, 0.12, 'lowpass', 0.8, 0.3);
    [0, 4, 7, 9, 12].forEach((step, n) =>
      s.synth.note('flute', s.out, at + 0.55 + n * 0.17, key + step, 0.45, 0.4),
    );
  },
  pet: (s, at, key, level) => {
    const step = STEPS[level % STEPS.length]!;
    s.synth.note('marimba', s.out, at, key + step, 0.25, 0.7);
    s.synth.note('marimba', s.out, at + 0.1, key + step + 4, 0.3, 0.7);
  },
};

/** The sounds of the valley: wood and earth, warm and low. Follows the effects switch. */
@Injectable()
export class ValleySounds extends SoundEffects {
  play(kind: ValleySound, level = 0, delay = 0) {
    this.schedule((s, at) => VOICES[kind](s, at, s.tonic, level), delay);
  }
}
