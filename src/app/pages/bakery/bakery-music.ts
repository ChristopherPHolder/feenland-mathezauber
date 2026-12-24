import type { Score } from '../../core/audio/score';

/**
 * The bakery: a café trio on a slow morning. A clarinet hums over a strummed guitar and an upright
 * bass that walks from chord to chord; the vibraphone answers in the middle part and the last time
 * round they share the tune. An egg shaker and a side stick swing along once the oven is hot.
 */
export const BAKERY_MUSIC: Score = {
  bpm: 124,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.3,
  tonic: 65,
  parts: {
    clarinet: { instrument: 'clarinet', as: 'line', volume: 1.15, pan: -0.12, space: 0.25 },
    vibes: { instrument: 'vibes', as: 'line', volume: 0.7, pan: 0.3, space: 0.3 },
    strings: {
      instrument: 'strings',
      as: 'line',
      volume: 0.5,
      pan: -0.35,
      space: 0.5,
      from: 2,
      legato: true,
      attack: 0.12,
    },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: 'o.x-o.x-|o.x-o.xo',
      at: 57,
      volume: 0.38,
      pan: 0.35,
      strum: 0.011,
    },
    bass: {
      instrument: 'bass',
      as: 'bass',
      pattern: 'R---5-a-|R-3-5-a-',
      at: 29,
      volume: 0.6,
    },
  },
  drums: {
    shaker: { drum: 'eggshaker', pattern: 'o.xoo.xo', volume: 0.35, pan: 0.45 },
    stick: { drum: 'sidestick', pattern: '..x...x.', volume: 0.28, pan: -0.2, space: 0.2 },
    kick: { drum: 'cajonlow', pattern: 'x...o...|x...o..g', volume: 0.45 },
    hat: { drum: 'hihat', pattern: '..x...x.', volume: 0.22, pan: 0.25, from: 2 },
  },
  sections: {
    intro: {
      chords: 'F6 D7 | Gm7 C7 | F6 D7 | Gm7 C7',
      dynamics: 0.85,
      play: { bass: 'R---R---', vibes: 'r:8 | r:8 | A4 C5 D5:2 F#4 A4 C5:2 | Bb4:2 D5:2 E5:4' },
    },
    A: {
      chords: 'F6 | F6 | D7b9 | D7b9 | Gm7 | C9 | F6 D7 | Gm7 C7',
      play: {
        clarinet:
          'r C5 A4 C5 D5:2 C5 A4 | F4:3 G4 A4:4 | r C5 A4 F#4 Eb5:2 D5 C5 | A4:6 r:2 | ' +
          'r Bb4 G4 Bb4 D5:2 Bb4 G4 | E4:3 F4 G4:4 | A4:2 C5 A4 F#4:2 A4 C5 | Bb4:2 G4:2 E4:2 r:2',
        strings: 'C4:8 | D4:8 | Eb4:8 | F#4:8 | F4:8 | E4:8 | F4:4 F#4:4 | D4:4 E4:4',
      },
    },
    A2: {
      chords: 'F6 | F6 | D7b9 | D7b9 | Gm7 | C9 | Am7 D7 | Gm7 C7 | F6 | F6',
      play: {
        clarinet:
          'r C5 A4 C5 D5:2 F5 D5 | C5:3 A4 F4:4 | r A4 C5 Eb5 D5:2 C5 A4 | F#4:6 r:2 | ' +
          'r Bb4 D5 F5 E5:2 D5 Bb4 | G4:3 A4 Bb4:4 | C5:2 A4 G4 F#4:2 A4 C5 | Bb4:2 G4 A4 G4:2 E4:2 | F4:6 r:2 | r:8',
        vibes:
          'r:8 | r:8 | r:8 | r:4 A4 C5 Eb5 F#5 | r:8 | r:4 E4 G4 Bb4 D5 | r:8 | r:8 | r:2 C5 D5 F5:2 D5 C5 | A4:4 r:4',
        strings: 'C4:8 | D4:8 | Eb4:8 | F#4:8 | F4:8 | E4:8 | E4:4 F#4:4 | D4:4 E4:4 | C4:16',
      },
    },
    B: {
      chords: 'Bbmaj7 | Bbm6 | Am7 | D7 | Gm7 | C9 | Am7 D7 | Gm7 C7',
      dynamics: 0.94,
      play: {
        vibes:
          'D5:3 C5 D5 F5 A5:2 | G5:4 F5 Db5 Bb4:2 | C5:3 B4 C5 E5 G5:2 | F#5:4 E5 C5 A4:2 | ' +
          'Bb4 D5 F5 A5 G5:4 | E5:3 D5 C5:2 Bb4:2 | C5:2 A4:2 F#4:2 A4 C5 | Bb4:4 E4:2 G4:2',
        clarinet: 'r:8 | r:4 G4:4 | E4:8 | r:4 F#4:4 | r:8 | r:4 E4 F4 G4:2 | r:8 | r:4 G4:2 r:2',
        strings: 'F4:8 | Db4:8 | E4:8 | D4:8 | D4:8 | E4:8 | E4:4 D4:4 | D4:4 C4:4',
      },
    },
    C: {
      chords: 'F6 | F6 | D7b9 | D7b9 | Gm7 | C9 | F6 | F6',
      dynamics: 1.05,
      play: {
        clarinet:
          'r C5 A4 C5 D5:2 F5 D5 | C5:3 A4 F4:4 | r A4 C5 Eb5 D5:2 C5 A4 | F#4:6 r:2 | ' +
          'r D5 F5 D5 Bb4:2 G4 Bb4 | E5:3 D5 C5 Bb4 G4:2 | F4:6 r:2 | r:8',
        vibes:
          'r A4 F4 A4 A4:2 D5 A4 | A4:3 F4 C4:4 | r F#4 A4 C5 A4:2 A4 F#4 | D4:6 r:2 | ' +
          'r Bb4 D5 Bb4 G4:2 D4 G4 | G4:3 G4 E4 D4 E4:2 | A4 C5 D5 F5 A5:4 | G5 F5 D5 C5 A4:4',
        strings: 'C4:8 | D4:8 | Eb4:8 | F#4:8 | F4:8 | E4:8 | C4:16',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'A2', 'B', 'A2', 'B', 'C'],
};
