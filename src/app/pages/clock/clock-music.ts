import type { Score } from '../../core/audio/score';

/**
 * The clock tower: an old clockwork in good spirits. Two pieces of wood tick and tock, the violin
 * walks round the dial above them, the harpsichord whirrs like the small wheels, and bassoon and
 * clarinet are the figures who come out on the hour.
 */
export const CLOCK_MUSIC: Score = {
  bpm: 104,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  tonic: 67,
  volume: 1.33,
  parts: {
    violin: { instrument: 'violin', as: 'line', volume: 0.72, pan: -0.2, space: 0.35 },
    harpsichord: {
      instrument: 'harpsichord',
      as: 'line',
      volume: 0.6,
      pan: 0.3,
      space: 0.25,
      mellow: 3200,
    },
    clarinet: { instrument: 'clarinet', as: 'line', volume: 0.75, pan: 0.15, space: 0.3 },
    bassoon: {
      instrument: 'bassoon',
      as: 'bass',
      pattern: 'R.5.R.5.|R.5.R.a.',
      at: 43,
      volume: 0.62,
      pan: 0.2,
      space: 0.2,
    },
    plucked: {
      instrument: 'pizzicato',
      as: 'chords',
      pattern: '..x...x.',
      at: 60,
      volume: 0.42,
      pan: -0.35,
      space: 0.25,
    },
    strings: {
      instrument: 'strings',
      as: 'line',
      volume: 0.25,
      space: 0.45,
      legato: true,
      attack: 0.12,
      from: 2,
    },
    bass: {
      instrument: 'pizzicato',
      as: 'bass',
      pattern: 'R...5...',
      at: 36,
      volume: 0.75,
      space: 0.15,
      from: 1,
    },
  },
  drums: {
    tick: { drum: 'wood', pattern: 'x.......', volume: 0.16, pan: -0.15, from: 0, tune: -2 },
    tock: { drum: 'wood', pattern: '....x...', volume: 0.16, pan: 0.15, from: 0, tune: -7 },
    side: { drum: 'sidestick', pattern: '..o...o.', volume: 0.3, pan: 0.3 },
    jingles: { drum: 'jingles', pattern: '....x..o', volume: 0.2, pan: -0.4, from: 2 },
  },
  sections: {
    intro: { chords: 'G | G', dynamics: 0.8 },
    A: {
      chords: 'G | D7 | G | D7 | G | C | A7 D7 | G',
      play: {
        violin:
          'B4:3 A4 G4:2 D4:2 | C5:3 B4 A4:4 | B4:3 C5 D5:2 G4:2 | F#4:2 A4:2 D4:4 | B4:3 A4 G4:2 B4:2 | E5:3 D5 C5:4 | C#5:2 E5:2 D5:2 C5:2 | B4:2 G4:2 G4:2 r:2',
        clarinet:
          'r:8 | r:4 r F#4 A4 F#4 | r:8 | r:4 r F#4 E4 D4 | r:8 | r:4 r E4 G4 E4 | r:8 | r:8',
        strings: 'D4:8 | F#4:8 | D4:8 | C4:8 | D4:8 | G4:8 | G4:4 F#4:4 | D4:8',
      },
    },
    B: {
      chords: 'Em | B7 | Em | Am | D7 | G | C A7 | D7',
      dynamics: 0.94,
      play: {
        harpsichord:
          'G4 B4 E5 B4 G4 B4 E5:2 | F#4 A4 D#5 A4 F#4 A4 B4:2 | G4 B4 E5 G5 F#5 E5 D5 B4 | C5 A4 E4 A4 C5:4 | A4 C5 F#5 C5 A4 F#4 D4:2 | B4 D5 G5 D5 B4:4 | C5 E5 G4 C5 C#5 E5 A4 C#5 | D5:2 F#4:2 D4:2 r:2',
        violin: 'r:8 | r:8 | r:8 | r:4 E4:2 A4:2 | r:8 | r:4 D4:2 G4:2 | r:8 | r:2 A4 B4 C5:2 A4:2',
        strings: 'B3:8 | B3:8 | B3:8 | C4:8 | C4:8 | B3:8 | C4:4 C#4:4 | C4:8',
      },
    },
    A2: {
      chords: 'G | D7 | G | D7 | G | C | A7 D7 | G',
      play: {
        violin:
          'B4:3 A4 G4:2 D4:2 | C5:3 B4 A4:4 | B4:3 C5 D5:2 G4:2 | F#4:2 A4:2 D4:4 | B4:3 A4 G4:2 B4:2 | E5:3 D5 C5:4 | C#5:2 E5:2 D5:2 C5:2 | B4:2 G4:2 G4:2 r:2',
        clarinet:
          'D4:4 B3:4 | A3:4 F#4:4 | G4:4 B4:4 | A4:4 F#4:4 | D4:4 G4:4 | G4:4 E4:4 | G4:4 F#4:4 | D4:4 B3:2 r:2',
        harpsichord:
          'r G4 B4 D5 r:4 | r F#4 A4 D5 r:4 | r G4 B4 D5 r:4 | r F#4 A4 C5 r:4 | r G4 B4 D5 r:4 | r G4 C5 E5 r:4 | r E5 A4 C#5 r F#5 D5 A4 | r G4 B4 D5 G5:2 r:2',
      },
    },
    C: {
      chords: 'C | G/B | Am | G | C | G/B | Am7 D7 | G',
      dynamics: 0.85,
      play: {
        clarinet:
          'E4:3 F4 G4:2 C5:2 | B4:2 D5:2 G4:4 | A4:3 B4 C5:2 E4:2 | D4:4 B3:4 | E4:3 F4 G4:2 E5:2 | D5:3 B4 G4:4 | C5:2 A4:2 F#4:2 A4:2 | G4:6 r:2',
        bassoon:
          'C3:2 E3:2 G3:2 E3:2 | G3:2 B3:2 D3:2 B2:2 | A2:2 E3:2 A3:2 C4:2 | B3:2 G3:2 D3:2 G2:2 | C3:2 E3:2 C4:2 G3:2 | B3:2 D4:2 G3:2 B2:2 | A2:2 C3:2 D3:2 F#3:2 | G3:2 D3:2 G2:2 r:2',
        strings: 'G4:8 | G4:8 | E4:8 | D4:8 | G4:8 | G4:8 | E4:4 C4:4 | B3:8',
        plucked: '....x...',
      },
      drums: { side: '' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A2', 'C'],
};
