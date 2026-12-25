import type { Score } from '../../core/audio/score';

/**
 * The Picky Monsters: a very fine dinner with guests who are not fine at all. A harpsichord plays for
 * the table, politely and a little too fast; the tuba stomps in with its own tune and its mouth full;
 * and when the pudding comes, a violin makes everybody quiet for a moment.
 */
export const PICKY_MUSIC: Score = {
  bpm: 104,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  tonic: 60,
  minor: true,
  parts: {
    harpsichord: {
      instrument: 'harpsichord',
      as: 'line',
      volume: 0.8,
      pan: -0.2,
      space: 0.25,
      mellow: 3600,
    },
    tuba: { instrument: 'tuba', as: 'line', volume: 0.95, pan: 0.2, space: 0.2 },
    violin: {
      instrument: 'violin',
      as: 'line',
      volume: 0.55,
      pan: 0.3,
      space: 0.4,
      legato: true,
      mellow: 3200,
    },
    bass: {
      instrument: 'pizzicato',
      as: 'bass',
      pattern: 'R...5...',
      at: 38,
      volume: 0.9,
      space: 0.2,
    },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: '..x...o.',
      at: 57,
      volume: 0.45,
      pan: -0.35,
      space: 0.2,
      strum: 0.01,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 55,
      volume: 0.2,
      pan: 0.1,
      space: 0.5,
      attack: 0.3,
      from: 1,
    },
    spoons: {
      instrument: 'pizzicato',
      as: 'arp',
      pattern: '.1.2.3.2|.1.3.2.1',
      at: 62,
      volume: 0.26,
      pan: 0.4,
      space: 0.3,
      from: 2,
    },
  },
  drums: {
    stomp: { drum: 'cajonlow', pattern: 'x...x...', volume: 0.24 },
    fork: { drum: 'wood', pattern: '..x...x.|..x..xx.', volume: 0.1, pan: 0.35, from: 1 },
    grater: { drum: 'guiro', pattern: '....x...|........', volume: 0.07, pan: -0.4, from: 2 },
  },
  sections: {
    intro: {
      chords: 'Cm | G7',
      dynamics: 0.8,
      play: { harpsichord: 'C4 Eb4 G4 Eb4 C4:2 G3:2 | B3 D4 F4 D4 B3:2 G3:2' },
    },
    // The table is laid, and everybody sits up straight.
    A: {
      chords: 'Cm | Fm | G7 | Cm | Ab | Fm | G7 | Cm | Eb | Bb7 | Eb | Ab | Fm | Cm | G7 | Cm',
      play: {
        harpsichord:
          'G4:2 Eb4 F4 G4:2 C4:2 | Ab4:2 F4 G4 Ab4:2 C4:2 | G4:2 F4:2 D4 Eb4 F4:2 | Eb4:3 D4 C4:2 r:2 | C5:2 Ab4 Bb4 C5:2 Eb4:2 | Ab4:2 G4 F4 Ab4:2 C5:2 | B4:2 G4:2 F4 Eb4 D4:2 | C4:4 r:4 | Bb4:2 G4 Ab4 Bb4:2 Eb4:2 | Ab4:2 F4:2 D4 Eb4 F4:2 | G4:3 Ab4 Bb4:2 G4:2 | C5:2 Ab4:2 Eb4:4 | F4:2 Ab4:2 C5:2 Ab4:2 | G4:2 Eb4:2 C4:2 Eb4:2 | D4:2 F4 Eb4 D4:2 B3:2 | C4:6 r:2',
        // Somebody cannot wait.
        tuba: 'r:8 | r:8 | r:8 | r:6 G2 B2 | C3:2 r:6 | r:8 | r:8 | r:4 G2:2 C3:2 | r:8 | r:8 | r:8 | r:4 C3:2 Ab2:2 | r:8 | r:8 | r:8 | r:4 G2:2 C3:2',
      },
    },
    // Dinner at last: stomping, with a full mouth.
    B: {
      chords: 'Cm | Cm | Fm | Fm | Ab | Eb | Fm | G7 | Cm | Cm | Fm | Bb7 | Eb | Ab | G7 | Cm',
      play: {
        tuba: 'C3:2 G2:2 Eb3:2 C3:2 | G3:3 F3 Eb3:4 | F3:2 C3:2 Ab3:2 F3:2 | C4:3 Bb3 Ab3:4 | Ab3:2 Eb3:2 C3:2 Eb3:2 | G3:3 F3 Eb3:4 | F3:2 Ab3:2 C4:2 Ab3:2 | G3:4 G2:4 | C3:2 G2:2 Eb3:2 C3:2 | G3:3 Ab3 G3:4 | F3:2 C3:2 Ab3:2 F3:2 | Bb3:3 Ab3 F3:4 | Eb3:2 G3:2 Bb3:2 G3:2 | C4:3 Bb3 Ab3:4 | G3:2 F3:2 D3:2 B2:2 | C3:4 r:4',
        harpsichord:
          'r:8 | r:4 G4 C5 G4 Eb4 | r:8 | r:4 Ab4 C5 Ab4 F4 | r:8 | r:4 Bb4 G4 Eb4 G4 | r:8 | r:4 F4 D4 B3 D4 | r:8 | r:4 G4 C5 G4 Eb4 | r:8 | r:4 F4 Ab4 F4 D4 | r:8 | r:4 Ab4 C5 Ab4 Eb4 | r:8 | r:4 C4 Eb4 G4 C5',
      },
    },
    // Pudding.
    C: {
      chords: 'Ab | Bb7 | Eb | Cm | Fm | Bb7 | Eb | Eb | Ab | Bb7 | G7 | Cm | Fm | G7 | Cm | Cm',
      dynamics: 0.86,
      play: {
        violin:
          'C5:4 Ab4:2 Eb4:2 | D4:2 F4:2 Ab4:4 | G4:4 Bb4:2 G4:2 | Eb4:8 | F4:4 Ab4:2 C5:2 | Bb4:4 Ab4:2 F4:2 | G4:8 | Eb4:4 r:4 | C5:4 Ab4:2 C5:2 | Bb4:3 Ab4 F4:4 | D4:2 G4:2 B4:2 G4:2 | C5:6 r:2 | Ab4:4 F4:4 | D4:4 B3:4 | C4:6 r:2 | r:8',
        harpsichord:
          'r:8 | r:8 | r:8 | r:4 C4 Eb4 G4 Eb4 | r:8 | r:8 | r:4 Eb4 G4 Bb4 G4 | r:4 Eb4 F4 G4 Bb4 | r:8 | r:8 | r:8 | r:4 G4 Eb4 C4 Eb4 | r:8 | r:8 | r:4 G4 Eb4 C4:2 | G3 C4 Eb4 G4 C5:2 r:2',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C'],
};
