import type { Score } from '../../core/audio/score';

/**
 * The Ghost Hotel: a quarter to midnight in the lobby. The old lift goes up and down, and the hotel's
 * own little band plays a slow foxtrot for guests who float a hand above the carpet. A saxophone with
 * plenty of air has the tune, a vibraphone rings like the bell on the desk, and a brushed box walks
 * along on tiptoe. In the middle the choir of the ghosts hums through the wall.
 */
export const HOTEL_MUSIC: Score = {
  bpm: 97,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.28,
  tonic: 61,
  parts: {
    sax: {
      instrument: 'sax',
      as: 'line',
      volume: 0.6,
      pan: -0.12,
      space: 0.4,
      mellow: 2000,
      legato: true,
    },
    bell: {
      instrument: 'vibes',
      as: 'line',
      volume: 0.5,
      pan: 0.3,
      space: 0.5,
      mellow: 2200,
    },
    piano: {
      instrument: 'piano',
      as: 'chords',
      pattern: '..o...x.|..o..x..',
      at: 58,
      volume: 0.34,
      pan: 0.15,
      space: 0.3,
      mellow: 2000,
      strum: 0.01,
    },
    bass: {
      instrument: 'bass',
      as: 'bass',
      pattern: 'R...5...|R.3.5.a.',
      at: 37,
      volume: 0.8,
      space: 0.15,
    },
    ghosts: {
      instrument: 'choir',
      as: 'pad',
      at: 57,
      volume: 0.17,
      pan: -0.3,
      space: 0.7,
      attack: 0.5,
      from: 1,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 60,
      volume: 0.16,
      pan: 0.3,
      space: 0.5,
      attack: 0.4,
      from: 2,
    },
  },
  drums: {
    steps: { drum: 'cajonlow', pattern: 'x...o...', volume: 0.16, from: 1 },
    brush: { drum: 'eggshaker', pattern: 'o.xoo.xo', volume: 0.12, pan: 0.3, from: 1 },
    stick: { drum: 'sidestick', pattern: '..o...o.', volume: 0.08, pan: -0.3, from: 2 },
  },
  sections: {
    intro: {
      chords: 'Db6 | Ab7',
      dynamics: 0.8,
      play: { bell: 'Ab4:2 F4:2 Db4:4 | Gb4:2 Eb4:2 C4:4' },
    },
    // The lift doors open, and somebody floats out.
    A: {
      chords: 'Db6 | Bbm7 | Ebm7 | Ab7 | Db6 | Bbm7 | Ebm7 Ab7 | Db6',
      dynamics: 0.92,
      play: {
        sax: 'F4:3 Ab4 F4:4 | Db4:2 F4:2 Ab4:4 | Gb4:3 F4 Eb4:4 | C4:2 Eb4:2 Gb4:4 | F4:3 Ab4 Bb4:4 | Ab4:2 F4:2 Db4:4 | Eb4:2 Gb4:2 Eb4:2 C4:2 | Db4:6 r:2',
        bell: 'r:8 | r:8 | r:8 | r:4 Gb4:2 Eb4:2 | r:8 | r:8 | r:8 | r:2 Ab4:2 F4:4',
      },
    },
    // Upstairs the ghosts hum along.
    B: {
      chords: 'Gb | Ab7 | Fm7 | Bbm7 | Gb | Ab7 | Db6 | Db6',
      play: {
        bell: 'Bb4:4 Gb4:4 | Ab4:4 Eb4:4 | C4:4 Eb4:4 | Db4:6 r:2 | Gb4:4 Bb4:4 | C5:4 Ab4:4 | F4:4 Ab4:4 | F4:6 r:2',
        sax: 'r:4 Db4:2 Bb3:2 | C4:4 r:4 | r:4 Ab3:2 C4:2 | Db4:4 r:4 | r:4 Db4:2 Gb4:2 | Eb4:4 C4:4 | Db4:4 r:4 | r:8',
      },
    },
    // The last dance before midnight.
    C: {
      chords: 'Bbm | Ebm | Ab7 | Db | Gb | Ebm | Ab7 | Db6',
      dynamics: 1.05,
      play: {
        sax: 'Db4:2 F4:2 Bb4:4 | Bb4:2 Gb4:2 Eb4:4 | Ab4:3 Gb4 Eb4:2 C4:2 | Db4:2 F4:2 Ab4:4 | Bb4:3 Ab4 Gb4:4 | Gb4:2 Eb4:2 Bb3:4 | C4:2 Eb4:2 Gb4:2 Eb4:2 | Db4:6 r:2',
        bell: 'r:4 F4:4 | r:4 Gb4:4 | r:8 | r:4 Ab4:2 F4:2 | r:4 Bb4:4 | r:4 Gb4:4 | r:8 | r:2 F4:2 Ab4:4',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C'],
};
