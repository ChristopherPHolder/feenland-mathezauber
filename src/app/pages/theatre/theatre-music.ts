import type { Score } from '../../core/audio/score';

/**
 * The story theatre: the overture of a very small theatre with a very serious orchestra. A gavotte
 * for strings and harpsichord, a bassoon who comes in too early on purpose, and one trumpet for
 * when the curtain goes up.
 */
export const THEATRE_MUSIC: Score = {
  bpm: 132,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  tonic: 70,
  volume: 1.1,
  parts: {
    violin: { instrument: 'violin', as: 'line', volume: 0.9, pan: -0.25, space: 0.3 },
    oboe: { instrument: 'oboe', as: 'line', volume: 0.65, pan: 0.2, space: 0.35 },
    bassoon: { instrument: 'bassoon', as: 'line', volume: 0.8, pan: 0.3, space: 0.25 },
    harpsichord: {
      instrument: 'harpsichord',
      as: 'chords',
      pattern: 'x.x.x.x.|x.x.x.oo',
      at: 60,
      volume: 0.24,
      pan: 0.4,
      strum: 0.012,
      space: 0.2,
      mellow: 3000,
    },
    cello: {
      instrument: 'pizzicato',
      as: 'bass',
      pattern: 'R.3.5.3.|R.5.R.a.',
      at: 38,
      volume: 0.85,
      pan: 0.1,
      space: 0.2,
    },
    strings: {
      instrument: 'spiccato',
      as: 'chords',
      pattern: 'x...x.x.',
      at: 62,
      volume: 0.28,
      pan: -0.4,
      space: 0.3,
      from: 1,
    },
    trumpet: { instrument: 'trumpet', as: 'line', volume: 0.4, pan: 0.1, space: 0.6, from: 2 },
  },
  drums: {
    drum: { drum: 'framesmall', pattern: 'x...x.o.', volume: 0.42, pan: -0.2, space: 0.25 },
    jingles: { drum: 'jingles', pattern: '..x...x.', volume: 0.17, pan: 0.45 },
    timpani: { drum: 'timpano', pattern: 'x.......|........', volume: 0.3, space: 0.4, from: 2 },
  },
  sections: {
    intro: {
      chords: 'Bb | F7',
      dynamics: 0.9,
      play: { bassoon: 'Bb2 D3 F3 Bb3 F3:2 D3:2 | C3 Eb3 A3 C4 F3:2 r:2' },
    },
    A: {
      chords: 'Bb | F | Gm | D | Eb | Bb/D | C7 | F',
      play: {
        violin:
          'D5:2 F5:2 D5 C5 Bb4:2 | C5:2 A4:2 F4:4 | Bb4:2 D5:2 Bb4 A4 G4:2 | A4:2 F#4:2 D4:4 | G4:2 Bb4:2 Eb5 D5 C5:2 | D5:2 Bb4:2 F4:4 | E4:2 G4:2 C5 Bb4 G4:2 | A4:4 F4:2 r:2',
        bassoon:
          'r:8 | r:4 r F3 A3 C4 | r:8 | r:4 r F#3 A3 D4 | r:8 | r:4 r F3 Bb3 D4 | r:8 | r:2 F3 G3 A3 C4 F3:2',
        trumpet: 'r:56 | r:4 F4 F4 F4:2',
      },
    },
    A2: {
      chords: 'Bb | F | Gm | D | Eb | Bb/D | Cm7 F7 | Bb',
      dynamics: 1.04,
      play: {
        violin:
          'D5:2 F5:2 D5 C5 Bb4:2 | C5:2 A4:2 F4:4 | Bb4:2 D5:2 Bb4 A4 G4:2 | A4:2 F#4:2 D4:4 | G4:2 Bb4:2 Eb5 D5 C5:2 | D5:2 F5:2 Bb4:4 | C5:2 Eb5:2 A4 Bb4 C5:2 | Bb4:4 Bb4:2 r:2',
        oboe: 'F4:4 Bb4:4 | A4:4 C5:2 A4:2 | G4:4 Bb4:4 | F#4:4 A4:4 | Bb4:4 G4:4 | F4:4 D5:4 | G4:4 Eb4:4 | D4:4 D4:2 r:2',
        bassoon:
          'Bb3:2 F3:2 D3:2 Bb2:2 | A3:2 F3:2 C3:4 | G3:2 D3:2 Bb2:2 G2:2 | F#3:2 A3:2 D3:4 | Eb3:2 G3:2 Bb3:2 G3:2 | F3:2 D3:2 Bb2:4 | C3:2 Eb3:2 F3:2 A2:2 | Bb2:4 Bb2:2 r:2',
        trumpet: 'r:48 | r:4 F4 F4 F4:2 | F4:4 D4:2 r:2',
      },
    },
    B: {
      chords: 'Gm | Cm | F7 | Bb | Ebmaj7 | Am7b5 | D7 | Gm',
      dynamics: 0.86,
      play: {
        oboe: 'D5:3 C5 Bb4:2 G4:2 | Eb5:3 D5 C5:4 | C5:3 Bb4 A4:2 F4:2 | D5:3 C5 Bb4:4 | Bb4:3 A4 G4:2 Eb4:2 | A4:3 Bb4 C5:4 | A4:2 F#4:2 D4:2 F#4:2 | G4:6 r:2',
        bassoon:
          'r:8 | G3:4 Eb3:4 | r:8 | F3:4 D3:4 | r:8 | Eb3:4 C3:4 | r:8 | Bb3:2 D3:2 G2:2 r:2',
        violin:
          'r:8 | r:4 r G4 C5 Eb5 | r:8 | r:4 r F4 Bb4 D5 | r:8 | r:4 r Eb4 A4 C5 | C4:4 C5:4 | Bb4:6 r:2',
        harpsichord: 'x...x...',
      },
      drums: { jingles: '' },
    },
    C: {
      chords: 'Eb | Bb | F7 | Bb | Eb | Bb/D | C7 | F7',
      dynamics: 0.94,
      play: {
        bassoon:
          'Eb3 F3 G3 Eb3 Bb3:2 G3:2 | F3 G3 F3 D3 Bb2:4 | A2 C3 Eb3 C3 F3:2 Eb3:2 | D3 F3 D3 Bb2 F3:4 | Eb3 F3 G3 Eb3 C4:2 Bb3:2 | Bb3 D4 Bb3 F3 D3:4 | E3 G3 Bb3 G3 C4:2 E3:2 | F3:2 A3:2 C4:2 r:2',
        violin:
          'r:4 Bb4:2 Eb5:2 | r:4 F4:2 Bb4:2 | r:4 A4:2 C5:2 | r:4 D5:2 Bb4:2 | r:4 G4:2 Bb4:2 | r:4 F5:2 D5:2 | r:4 C5:2 G4:2 | A4 C5 Eb5 C5 A4:2 F4:2',
        cello: 'R...5...',
        strings: '',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'A2', 'B', 'A2', 'C'],
};
