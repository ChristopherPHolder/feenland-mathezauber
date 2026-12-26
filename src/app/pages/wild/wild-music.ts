import type { Score } from '../../core/audio/score';

/**
 * The Little Wilderness: the first hour of a day beside a pond. An oboe calls like the bird that is
 * awake before all the others, the harp is the water, and one after the other joins in, until the horn
 * comes out of the woods. Three slow beats of three, like something that breathes.
 */
export const WILD_MUSIC: Score = {
  bpm: 66,
  stepsPerBar: 9,
  stepsPerBeat: 3,
  tonic: 57,
  volume: 1.2,
  parts: {
    oboe: {
      instrument: 'oboe',
      as: 'line',
      volume: 0.62,
      pan: -0.15,
      space: 0.45,
      legato: true,
      mellow: 2600,
    },
    thumb: { instrument: 'thumbpiano', as: 'line', volume: 0.7, pan: 0.35, space: 0.3 },
    horn: { instrument: 'horn', as: 'line', volume: 0.55, pan: 0.2, space: 0.6, legato: true },
    harp: {
      instrument: 'harp',
      as: 'arp',
      pattern: '0.12.13.2|0.21.32.1',
      at: 55,
      volume: 0.55,
      pan: -0.35,
      space: 0.35,
    },
    bass: {
      instrument: 'bass',
      as: 'bass',
      pattern: 'R-----5..|R-----...',
      at: 33,
      volume: 0.7,
      space: 0.15,
    },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: '...x..o.x',
      at: 57,
      volume: 0.38,
      pan: 0.4,
      space: 0.25,
      strum: 0.02,
      from: 1,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 58,
      volume: 0.16,
      space: 0.5,
      attack: 0.6,
      from: 2,
    },
  },
  drums: {
    pulse: { drum: 'framedrum', pattern: 'x.....o..|x..o.....', volume: 0.28, from: 1 },
    reeds: { drum: 'eggshaker', pattern: '..o..o..x', volume: 0.15, pan: 0.3, from: 1 },
  },
  sections: {
    intro: { chords: 'A | E7', dynamics: 0.8 },
    // The first one is awake.
    A: {
      chords: 'A | D | A | E7 | F#m | D | E7 | A',
      play: {
        oboe: 'E4:3 C#4:2 E4 A4:3 | F#4:6 D4:3 | E4:3 C#4:2 B3 C#4:3 | B3:6 r:3 | C#4:3 A3:2 C#4 F#4:3 | A4:6 F#4:3 | E4:3 D4:2 B3 E4:3 | C#4:6 r:3',
        thumb: 'r:9 | r:9 | r:9 | r:6 E4 D4 B3 | r:9 | r:9 | r:9 | r:6 A3 C#4 E4',
      },
    },
    // The horn answers from the woods.
    B: {
      chords: 'D | A | Bm | E7 | D | C#m | Bm | E7',
      dynamics: 0.9,
      play: {
        horn: 'F#4:6 A4:3 | E4:6 C#4:3 | D4:3 B3:2 D4 F#4:3 | E4:6 r:3 | F#4:3 D4:3 A3:3 | G#4:3 E4:3 C#4:3 | D4:3 F#4:3 B3:3 | B3:6 r:3',
        thumb:
          'r:9 | r:6 A3 C#4 E4 | r:9 | r:6 G#3 B3 D4 | r:9 | r:6 E4 C#4 G#3 | r:9 | r:6 B3 D4 E4',
      },
    },
    // Everybody is up.
    C: {
      chords: 'A | F#m | D | E7 | A | Bm | E7 | A',
      dynamics: 1.08,
      play: {
        oboe: 'A4:3 E4:2 A4 C#5:3 | A4:6 F#4:3 | F#4:3 A4:2 F#4 D4:3 | E4:6 G#4:3 | A4:3 E4:2 C#4 E4:3 | F#4:6 D4:3 | E4:3 G#4:2 B4 G#4:3 | A4:6 r:3',
        horn: 'C#4:6 E4:3 | C#4:6 A3:3 | A3:6 F#3:3 | B3:6 E4:3 | C#4:6 A3:3 | D4:6 B3:3 | G#3:6 D4:3 | C#4:6 r:3',
        thumb:
          'r:9 | r:6 A3 C#4 F#4 | r:9 | r:6 E4 D4 B3 | r:9 | r:6 B3 D4 F#4 | r:9 | r:6 A3 C#4 E4',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C'],
};
