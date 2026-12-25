import type { Score } from '../../core/audio/score';

/**
 * Washing Day: a country two-step with the wind in the sheets. The ukulele strums like somebody
 * who pegs while talking, a recorder whistles along, the violin blows round the corner in the
 * middle, and somebody rubs a washboard. The plucked strings are the pegs: they click a bit later.
 */
export const WASH_MUSIC: Score = {
  bpm: 122,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.12,
  tonic: 57,
  volume: 1.1,
  parts: {
    recorder: { instrument: 'recorder', as: 'line', volume: 0.7, pan: -0.15, space: 0.3 },
    violin: { instrument: 'violin', as: 'line', volume: 0.6, pan: 0.25, space: 0.4, mellow: 3000 },
    pegs: { instrument: 'pizzicato', as: 'line', volume: 0.6, pan: 0.35, space: 0.25 },
    ukulele: {
      instrument: 'ukulele',
      as: 'chords',
      pattern: 'x..xx.x.|x.x.x.xo',
      at: 62,
      volume: 0.46,
      pan: -0.35,
      strum: 0.014,
      space: 0.15,
    },
    guitar: {
      instrument: 'guitar',
      as: 'arp',
      pattern: '0.2.1.2.|0.2.1.3.',
      at: 52,
      volume: 0.4,
      pan: 0.4,
      space: 0.2,
      from: 1,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R---5---|R---5-R-', at: 33, volume: 0.9 },
    accordion: {
      instrument: 'accordion',
      as: 'pad',
      at: 57,
      volume: 0.16,
      attack: 0.3,
      space: 0.35,
      from: 2,
    },
  },
  drums: {
    washboard: { drum: 'guiro', pattern: '..x...x.|..x...xo', volume: 0.12, pan: -0.2 },
    wood: { drum: 'wood', pattern: '..x...x.', volume: 0.14, pan: 0.3, tune: -8 },
    tom: { drum: 'tomlow', pattern: 'x...x...', volume: 0.26, from: 2 },
  },
  sections: {
    intro: {
      chords: 'A | E7',
      dynamics: 0.8,
      play: { pegs: 'A3 r C#4 r E4 r C#4 r | B3 r D4 r E4 r r:2' },
    },
    A: {
      chords: 'A | D | A | E7 | F#m | D | Bm E7 | A',
      play: {
        recorder:
          'E4:3 F#4 A4:2 E4:2 | F#4:3 E4 D4:4 | E4:3 C#4 E4:2 A4:2 | G#4:6 r:2 | A4:3 G#4 F#4:2 C#4:2 | F#4:3 A4 F#4:4 | D4:2 F#4:2 G#4:2 B4:2 | A4:6 r:2',
        pegs: 'r:8 | r:6 A3 D4 | r:8 | r:4 E4 r G#3 r | r:8 | r:6 A3 F#3 | r:8 | r:3 E4 C#4 r A3 r',
      },
    },
    B: {
      chords: 'F#m | C#m | D | A | Bm | F#m | Bm | E7',
      dynamics: 0.9,
      play: {
        violin:
          'C#4:4 F#4:4 | G#4:3 F#4 E4:4 | F#4:3 E4 D4:2 F#4:2 | E4:6 r:2 | D4:3 F#4 B4:4 | A4:3 G#4 F#4:4 | D4:2 F#4:2 B4:2 A4:2 | G#4:6 r:2',
        pegs: 'r:8 | r:8 | r:8 | r:2 C#4 r E4 r A3 r | r:8 | r:8 | r:8 | r:2 B3 r D4 r E4 r',
      },
    },
    C: {
      chords: 'D | A | E7 | A | D | A | Bm E7 | A',
      play: {
        recorder:
          'A4:2 F#4:2 D4:2 F#4:2 | E4:3 C#4 E4:4 | D4:2 E4:2 G#4:2 B4:2 | A4:6 r:2 | F#4:2 A4:2 B4:2 A4:2 | E4:3 F#4 E4:2 C#4:2 | D4:2 F#4:2 E4:2 G#4:2 | A4:6 r:2',
        violin:
          'D4:8 | C#4:4 E4:4 | B3:8 | A3:4 C#4:4 | D4:4 F#4:4 | C#4:4 A3:4 | B3:4 G#3:4 | A3:8',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C', 'B', 'C'],
};
