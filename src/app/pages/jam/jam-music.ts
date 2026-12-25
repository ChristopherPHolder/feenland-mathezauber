import type { Score } from '../../core/audio/score';

/**
 * Caterpillar Jam: a tiptoe march for somebody with sixteen feet. The bassoon is the caterpillar,
 * round and a little too long for the leaf; plucked strings are her feet and always come a bit
 * later. A clarinet looks for the way out, and in the middle a flute and a harp already dream of
 * flying.
 */
export const JAM_MUSIC: Score = {
  bpm: 84,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.24,
  tonic: 66,
  volume: 1.16,
  parts: {
    bassoon: { instrument: 'bassoon', as: 'line', volume: 0.95, pan: -0.15, space: 0.25 },
    feet: { instrument: 'pizzicato', as: 'line', volume: 0.8, pan: 0.3, space: 0.25 },
    clarinet: { instrument: 'clarinet', as: 'line', volume: 0.8, pan: 0.2, space: 0.35 },
    flute: {
      instrument: 'flute',
      as: 'line',
      volume: 0.62,
      pan: -0.3,
      space: 0.5,
      legato: true,
      mellow: 3000,
    },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: '..x...x.|..x...xo',
      at: 58,
      volume: 0.42,
      pan: 0.4,
      strum: 0.01,
      space: 0.2,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R---5---|R---5-a-', at: 34, volume: 0.9 },
    harp: {
      instrument: 'harp',
      as: 'arp',
      pattern: '0.1.2.3.|0.2.3.1.',
      at: 60,
      volume: 0.4,
      pan: -0.4,
      space: 0.4,
      from: 1,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 57,
      volume: 0.2,
      attack: 0.4,
      space: 0.5,
      from: 2,
    },
  },
  drums: {
    shaker: { drum: 'eggshaker', pattern: 'o.x.o.x.', volume: 0.22, pan: 0.3 },
    wood: { drum: 'wood', pattern: 'x...o...|x...o.o.', volume: 0.16, pan: -0.25, tune: -7 },
    tom: { drum: 'tomlow', pattern: 'x...x...', volume: 0.26, from: 2 },
  },
  sections: {
    intro: {
      chords: 'Gb | Db7',
      dynamics: 0.8,
      play: { feet: 'Gb4 r Bb3 r Db4 r Bb3 r | Ab3 r B3 r Db4 r r:2' },
    },
    A: {
      chords: 'Gb | Gb | B | Gb | Ebm | Abm | Db7 | Gb',
      play: {
        bassoon:
          'Gb3:2 Bb3 Db4 Bb3:2 Gb3:2 | Ab3 Bb3 Db4:2 Bb3:2 r:2 | B3:2 Eb4 Db4 B3:2 Ab3:2 | Bb3:3 Ab3 Gb3:2 r:2 | Eb4:2 Db4 Bb3 Gb3:2 Bb3:2 | B3:2 Ab3 B3 Eb4:2 B3:2 | Db4 B3 Ab3 F3 Ab3:2 Db4:2 | Gb3:4 r:4',
        feet: 'r:8 | r:6 Gb4 Bb4 | r:8 | r:6 Db4 Gb4 | r:8 | r:8 | r:8 | r:3 Bb4 Db5 Bb4 Gb4:2',
      },
    },
    B: {
      chords: 'Ebm | Bbm | B | Gb | Abm | Ebm | Abm Db7 | Db7',
      dynamics: 0.9,
      play: {
        clarinet:
          'Eb4:3 Gb4 Bb4:4 | Ab4:2 F4:2 Db4:4 | Eb4:3 Gb4 B4:4 | Bb4:6 r:2 | Ab4:3 B4 Ab4:2 Eb4:2 | Gb4:2 Bb4:2 Eb4:4 | B4:2 Ab4:2 F4:2 Ab4:2 | Db4:6 r:2',
        bassoon:
          'r:8 | r:6 Bb3 F3 | r:8 | r:2 Db4 Bb3 Gb3:2 r:2 | r:8 | r:6 Eb3 Gb3 | r:8 | r:2 Ab3 F3 Db3:2 r:2',
        feet: '',
      },
    },
    C: {
      chords: 'B | Gb | Abm | Db7 | B | Bbm | Abm Db7 | Gb',
      dynamics: 0.78,
      play: {
        flute:
          'Gb4:4 B4:4 | Bb4:6 r:2 | Ab4:4 B4:4 | Ab4:2 F4:2 Db4:4 | Eb4:4 Gb4:4 | F4:4 Db4:2 F4:2 | Ab4:4 B4:2 Ab4:2 | Gb4:6 r:2',
        feet: 'r:8 | r:6 Db4 Gb4 | r:8 | r:6 Db4 F4 | r:8 | r:8 | r:8 | r:4 Db4 Gb4 Bb4:2',
      },
      drums: { wood: '' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C', 'B', 'A'],
};
