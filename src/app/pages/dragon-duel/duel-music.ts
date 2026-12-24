import type { Score } from '../../core/audio/score';

/**
 * Dragon duels: two proud dragons bow before they fight. Low strings and big drums keep walking,
 * the horn calls, the oboe answers, and in the last part both sides sing together.
 */
export const DUEL_MUSIC: Score = {
  bpm: 126,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  tonic: 57,
  volume: 0.9,
  minor: true,
  parts: {
    horn: { instrument: 'horn', as: 'line', volume: 0.95, pan: -0.2, space: 0.4 },
    oboe: { instrument: 'oboe', as: 'line', volume: 0.75, pan: 0.25, space: 0.3 },
    strings: {
      instrument: 'strings',
      as: 'line',
      volume: 0.75,
      pan: 0.1,
      space: 0.4,
      legato: true,
      attack: 0.07,
    },
    low: {
      instrument: 'spiccato',
      as: 'bass',
      pattern: 'R.RR5.R.|R.RR5.7.',
      at: 38,
      volume: 0.85,
      pan: 0.15,
      space: 0.2,
    },
    harp: {
      instrument: 'harp',
      as: 'arp',
      pattern: '0.2.1.2.',
      at: 57,
      volume: 0.5,
      pan: -0.4,
      space: 0.3,
    },
    march: {
      instrument: 'spiccato',
      as: 'chords',
      pattern: 'x..x..x.',
      at: 60,
      volume: 0.4,
      pan: -0.3,
      space: 0.25,
      from: 1,
    },
    trumpet: { instrument: 'trumpet', as: 'line', volume: 0.45, pan: 0.35, space: 0.5, from: 2 },
  },
  drums: {
    big: { drum: 'bassdrum', pattern: 'X..o..x.|X..o..xo', volume: 0.72, space: 0.3 },
    frame: {
      drum: 'framedrum',
      pattern: '..x.x..x',
      volume: 0.56,
      pan: -0.25,
      space: 0.2,
      tune: -2,
    },
    snare: {
      drum: 'marchsnare',
      pattern: 'g.xg.gx.',
      volume: 0.39,
      pan: 0.25,
      space: 0.3,
      from: 2,
    },
  },
  sections: {
    intro: { chords: 'Am | Am', dynamics: 0.8 },
    A: {
      chords: 'Am | Am | F | G | Am | Dm | F E7 | Am',
      play: {
        horn: 'A3:3 C4 E4:4 | D4:2 C4 B3 A3:4 | A3:3 C4 F4:4 | G4:3 F4 D4:4 | E4:3 A4 C5:4 | A4:3 G4 F4:4 | F4:2 A4:2 G#4:2 E4:2 | A4:6 r:2',
        oboe: 'r:8 | r:8 | r:8 | r:4 B4:2 D5:2 | r:8 | r:4 A4 G4 F4 D4 | r:8 | r:4 E4 A4 B4 C5',
        trumpet: 'r:24 | r:4 D4:4 | r:16 | C4:4 B3:4 | C4:6 r:2',
      },
    },
    B: {
      chords: 'Dm7 | Am | F | C | Dm7 | Am/C | Bm7b5 | E7',
      dynamics: 0.88,
      play: {
        oboe: 'F4:2 A4 G4 F4:2 D4:2 | E4:4 A4:4 | C5:3 A4 F4:4 | G4:6 r:2 | A4:2 D5:2 C5:2 A4:2 | E4:2 A4:2 C5:4 | B4:3 A4 F4:2 D4:2 | E4:4 G#4:4',
        horn: 'r:16 | A3:4 C4:4 | E4:3 D4 C4:4 | r:16 | D4:4 F3:4 | E3:2 E3 E3 B3:4',
        march: '',
      },
    },
    A2: {
      chords: 'Am | Am | F | G | Am | Dm | F E7 | Am',
      play: {
        strings:
          'A4:3 C5 E5:4 | D5:2 C5 B4 A4:4 | A4:3 C5 F5:4 | G5:3 F5 D5:4 | E5:3 D5 C5:4 | A4:3 G4 F4:4 | F4:2 A4:2 G#4:2 E4:2 | A4:6 r:2',
        horn: 'A3:8 | r:4 E4:3 C4 | F3:4 A3:4 | B3:4 D4:4 | C4:4 E4:4 | D4:4 A3:4 | A3:4 B3:4 | C4:2 E4:2 A3:4',
        trumpet: 'r:28 | B4:4 | r:16 | A4:4 G#4:4 | A4:6 r:2',
        harp: '',
      },
    },
    C: {
      chords: 'F | G | C | Am | F | G | E7sus4 | E7',
      dynamics: 1.08,
      play: {
        horn: 'A3:2 C4:2 F4:4 | G4:3 F4 D4:4 | E4:2 G4:2 C5:4 | A4:6 r:2 | A4:3 G4 F4:2 A4:2 | B4:3 A4 G4:4 | A4:6 E4:2 | G#4:6 r:2',
        strings: 'C5:8 | B4:8 | C5:4 G4:4 | A4:4 C5:4 | C5:8 | D5:8 | B4:8 | B4:4 D5:4',
        oboe: 'r:56 | r:2 E4 F4 G#4 B4 D5:2',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A2', 'C'],
};
