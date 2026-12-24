import { Injectable } from '@angular/core';
import type { Buses } from '../../core/audio/audio-engine';
import { chime, count, sparkle, streak } from '../../core/audio/stingers';
import { SoundEffects, type SoundOut } from '../../shared/sound-effects';
import type { Seat } from './tug';

export type TugSound = 'breath' | 'heave' | 'together' | 'splash' | 'pick';

/** The shared stingers draw into this game's channel. */
const bus = (s: SoundOut): Buses => ({
  context: s.context,
  synth: s.synth,
  music: s.out,
  effects: s.out,
});

/**
 * The sounds of the rope pull, in the key of the village band. The two children hear which side
 * a sound belongs to: the left dragon grunts and chimes low, the right one a fourth higher.
 */
@Injectable()
export class TugSounds extends SoundEffects {
  /** The 3-2-1, and the start whistle after it. */
  countIn(go: boolean) {
    this.schedule((s, t) => {
      count(bus(s), t, s.tonic, go);
      if (go) s.synth.drum('timpani', s.out, t, 0.8);
    });
  }

  /** A right answer: a tug on the rope, a short grunt and a chime that climbs with the row. */
  pull(seat: Seat, row: number) {
    this.schedule((s, t) => {
      const { synth, out, tonic } = s;
      const up = seat === 0 ? 0 : 5;
      synth.whoosh(out, t, 0.16, 500, 1300, 0.08);
      synth.slide(out, t + 0.02, 0.18, 150 + up * 14, 105 + up * 10, 0.06, 'triangle', 18);
      synth.drum('tom', out, t + 0.05, 0.4);
      chime(bus(s), t + 0.03, tonic + up, Math.min(row, 4));
      if (row > 0 && row % 5 === 0) streak(bus(s), t + 0.2, tonic + up, 5);
    });
  }

  /** A slip: feet sliding in the grass and a soft bump. Nothing sad about it. */
  slip(seat: Seat) {
    this.schedule((s, t) => {
      const { synth, out } = s;
      const high = seat === 0 ? 1 : 1.3;
      synth.slide(out, t, 0.24, 520 * high, 260 * high, 0.05, 'triangle', 14);
      synth.hiss(out, t, 0.2, 1500, 0.05, 'bandpass', 1, 0.02);
      synth.drum('lowtom', out, t + 0.24, 0.45);
    });
  }

  play(kind: TugSound) {
    this.schedule((s, t) => {
      const { synth, out, tonic } = s;
      switch (kind) {
        case 'pick':
          synth.note('marimba', out, t, tonic, 0.2, 0.6);
          synth.note('marimba', out, t + 0.07, tonic + 7, 0.25, 0.6);
          return;
        case 'breath':
          // Grumble fills his cheeks.
          synth.whoosh(out, t, 1.1, 250, 1000, 0.09);
          synth.slide(out, t, 1.1, 60, 95, 0.05, 'sawtooth');
          return;
        case 'heave':
          synth.hiss(out, t, 0.9, 260, 0.2, 'lowpass', 0.7, 0.08);
          synth.slide(out, t, 0.8, 92, 58, 0.07, 'sawtooth', 9);
          synth.drum('timpani', out, t, 0.6);
          return;
        case 'together':
          synth.drum('kick', out, t, 0.8);
          synth.drum('crash', out, t, 0.4);
          streak(bus(s), t, tonic, 4);
          sparkle(bus(s), t + 0.1, tonic, 6);
          return;
        case 'splash':
          // Plop, a spray of mud, and three happy bubbles.
          synth.slide(out, t, 0.14, 480, 90, 0.12);
          synth.drum('lowtom', out, t + 0.05, 0.8);
          synth.hiss(out, t + 0.04, 0.5, 900, 0.2, 'lowpass', 0.8, 0.01);
          [0.45, 0.6, 0.72].forEach((offset, i) =>
            synth.slide(out, t + offset, 0.07, 300 + i * 90, 560 + i * 120, 0.05),
          );
          return;
      }
    });
  }
}
