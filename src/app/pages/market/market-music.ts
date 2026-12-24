import type { Score } from '../../core/audio/score';

/**
 * The fairy market in the evening, when the lanterns go on. Accordion and clarinet pass the tune
 * across the square, two hand drums talk below them, and the middle part turns to the major, where
 * the good cakes are.
 */
export const MARKET_MUSIC: Score = {
  bpm: 112,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  tonic: 62,
  volume: 1.23,
  minor: true,
  parts: {
    accordion: {
      instrument: 'accordion',
      as: 'line',
      volume: 0.7,
      pan: -0.25,
      space: 0.25,
      mellow: 2600,
    },
    clarinet: { instrument: 'clarinet', as: 'line', volume: 0.9, pan: 0.2, space: 0.3 },
    violin: {
      instrument: 'violin',
      as: 'line',
      volume: 0.32,
      pan: 0.4,
      space: 0.4,
      legato: true,
      from: 2,
    },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: 'x-.ox-o-|x-.ox-oo',
      at: 56,
      volume: 0.42,
      pan: 0.4,
      strum: 0.014,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R--R5---|R--R5-a-', at: 33, volume: 0.66 },
  },
  drums: {
    doum: { drum: 'doum', pattern: 'x..xx...|x..x..x.', volume: 0.5, space: 0.15 },
    tek: { drum: 'tek', pattern: '.ox..oxo|.ox.x.xo', volume: 0.3, pan: -0.3 },
    jingles: { drum: 'jingles', pattern: '..x...x.', volume: 0.24, pan: 0.35, from: 2 },
  },
  sections: {
    intro: { chords: 'Dm | A7', dynamics: 0.85 },
    A: {
      chords: 'Dm | Gm | A7 | Dm | Dm | Gm | A7 | Dm',
      play: {
        accordion:
          'D4:3 E4 F4:2 A4:2 | Bb4:2 A4 G4 D4:4 | C#4:3 D4 E4:2 G4:2 | F4:2 E4 D4 A3:4 | D4:3 E4 F4:2 A4:2 | D5:2 C5 Bb4 G4:4 | A4:2 G4 E4 C#4:2 E4:2 | D4:6 r:2',
        clarinet:
          'r:8 | r:4 r D4 G4 Bb4 | r:8 | r:4 r A4 D5 A4 | r:8 | r:4 r Bb4 D5 Bb4 | r:8 | r:4 F4 G4 A4 C5',
        violin: 'F4:8 | G4:8 | G4:8 | F4:8 | F4:8 | G4:8 | E4:8 | F4:8',
      },
    },
    B: {
      chords: 'F | C | Dm | Am | Bb | F | Gm | A7',
      dynamics: 0.96,
      play: {
        clarinet:
          'A4:3 Bb4 C5:2 F4:2 | G4:3 A4 E4:4 | F4:3 G4 A4:2 D4:2 | C4:2 E4:2 A4:4 | D5:3 C5 Bb4:2 F4:2 | A4:3 C5 F4:4 | G4:2 Bb4:2 D5:2 Bb4:2 | A4:4 C#5:4',
        accordion: 'F4:8 | E4:8 | D4:8 | E4:8 | F4:4 D4:4 | C4:8 | D4:8 | E4:4 G4:4',
        violin: 'C5:8 | C5:8 | A4:8 | C5:8 | Bb4:8 | A4:8 | Bb4:8 | A4:8',
      },
    },
    A2: {
      chords: 'Dm | Gm | A7 | Dm | Dm | Gm | A7 | Dm',
      dynamics: 1.05,
      play: {
        clarinet:
          'D4:3 E4 F4:2 A4:2 | Bb4:2 A4 G4 D4:4 | C#4:3 D4 E4:2 G4:2 | F4:2 E4 D4 A3:4 | D4:3 E4 F4:2 A4:2 | D5:2 C5 Bb4 G4:4 | A4:2 G4 E4 C#4:2 E4:2 | D4:6 r:2',
        accordion:
          'F4:4 D4:4 | D4:4 G4:4 | E4:4 A4:4 | A4:4 F4:4 | F4:4 D4:4 | Bb4:4 D4:4 | E4:4 G4:4 | F4:6 r:2',
        violin:
          'r:4 D5 E5 F5:2 | r:4 D5 Bb4 G4:2 | r:4 E5 C#5 A4:2 | r:4 D5 A4 F4:2 | r:4 F5 E5 D5:2 | r:4 G5 F5 D5:2 | C#5:4 E5:4 | D5:6 r:2',
      },
    },
    C: {
      chords: 'Bb | F | C | Dm | Bb | F | Em7b5 | A7',
      dynamics: 0.82,
      play: {
        accordion:
          'D5:3 Bb4 F4:4 | C5:3 A4 F4:4 | E4:2 G4:2 C5:2 E4:2 | F4:6 r:2 | D5:3 Bb4 F4:4 | C5:3 A4 F4:4 | G4:2 Bb4:2 E4:4 | A4:2 E4:2 C#4:4',
        clarinet: 'r:24 | r:2 A3 D4 F4:4 | r:24 | r:4 A3 C#4 E4 G4',
        guitar: 'x---o---',
      },
      drums: { all: '', doum: 'x...o...' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A2', 'C'],
};
