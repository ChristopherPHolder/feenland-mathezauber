import type { Score } from '../../core/audio/score';

/**
 * The Meerkat Dig: an evening at an old wall in the desert, in a seven that trots along on short
 * legs. A guitar sits on a warm stone and picks the tune, an oboe calls over from the next dune,
 * and a goblet drum keeps the brushes going. When the mosaic shines, everybody claps the long
 * three at the end of the bar.
 */
export const DIG_MUSIC: Score = {
  bpm: 115,
  stepsPerBar: 7,
  stepsPerBeat: 2,
  tonic: 59,
  minor: true,
  parts: {
    guitar: { instrument: 'guitar', as: 'line', volume: 0.95, pan: -0.15, space: 0.2 },
    oboe: { instrument: 'oboe', as: 'line', volume: 0.5, pan: 0.3, space: 0.45, legato: true },
    thumbs: {
      instrument: 'thumbpiano',
      as: 'arp',
      pattern: '0.2.1.3|0.2.3.1',
      at: 59,
      volume: 0.34,
      pan: 0.4,
      space: 0.3,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R---5--|R---5-a', at: 35, volume: 0.7 },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 57,
      volume: 0.14,
      attack: 0.6,
      space: 0.5,
      from: 1,
    },
    harp: {
      instrument: 'harp',
      as: 'chords',
      pattern: 'x...o..',
      at: 62,
      volume: 0.3,
      pan: -0.4,
      strum: 0.03,
      space: 0.3,
      from: 2,
    },
  },
  drums: {
    doum: { drum: 'doum', pattern: 'x...o..|x..o...', volume: 0.4 },
    tek: { drum: 'tek', pattern: '..o.x.o|..o.x.g', volume: 0.24, pan: 0.2 },
    sand: { drum: 'eggshaker', pattern: 'o.g.o.g', volume: 0.2, pan: -0.3 },
    claps: { drum: 'handclap', pattern: '....x..|....x.o', volume: 0.14, space: 0.3, from: 2 },
  },
  sections: {
    intro: {
      chords: 'Bm | A',
      dynamics: 0.8,
      play: { guitar: 'B3:2 F#3:2 B3:3 | A3:2 E4:2 C#4:3' },
    },
    A: {
      chords: 'Bm | Bm | G | A | Bm | Em | F#m7 | Bm',
      play: {
        guitar:
          'B3:2 D4:2 F#4:3 | E4 D4 C#4:2 B3:3 | B3:2 D4:2 G4:3 | F#4 E4 E4:2 C#4:3 | B3:2 F#4:2 B4:3 | A4 G4 F#4:2 E4:3 | C#4:2 E4:2 F#4:3 | D4 C#4 B3:5',
        oboe: 'r:7 | r:7 | r:7 | r:7 | r:7 | r:7 | r:7 | r:2 F#4:2 B4:3',
      },
    },
    B: {
      chords: 'D | A | Em | Bm | G | D | Em | F#',
      dynamics: 0.92,
      play: {
        oboe: 'F#4:2 A4:2 D5:3 | C#5 B4 A4:2 E4:3 | E4:2 G4:2 B4:3 | A4 G4 F#4:2 D4:3 | G4:2 B4:2 D5:3 | C#5 B4 A4:2 F#4:3 | E4:2 G4:2 B4:3 | F#4:2 Bb4:2 C#5:3',
        guitar:
          'r:4 D4 F#4 A4 | r:7 | r:4 B3 E4 G4 | r:7 | r:4 B3 D4 G4 | r:7 | r:4 B3 E4 G4 | r:4 Bb3:3',
      },
    },
    C: {
      chords: 'G | A | Bm | Bm | G | A | D | D',
      dynamics: 0.85,
      play: {
        guitar:
          'G3:2 B3:2 D4:3 | A3:2 C#4:2 E4:3 | F#4:4 D4:3 | B3:7 | G3:2 D4:2 G4:3 | A3:2 E4:2 A4:3 | F#4:4 E4:3 | D4:7',
        oboe: 'r:7 | r:7 | r:4 B4 A4 F#4 | F#4:7 | r:7 | r:7 | r:4 A4 B4 D5 | A4:7',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C', 'B'],
};
