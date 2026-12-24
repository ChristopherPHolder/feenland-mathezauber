import type { Score } from '../../core/audio/score';

/**
 * The unicorn race: a gallop over open country. The horn has the broad tune, spiccato strings and
 * a guitar run underneath, and halfway the flute looks up at the sky for a moment. Trumpets and a
 * snare drum join only for the last stretch.
 */
export const RACE_MUSIC: Score = {
  bpm: 108,
  stepsPerBar: 6,
  stepsPerBeat: 3,
  tonic: 62,
  volume: 0.85,
  parts: {
    horn: { instrument: 'horn', as: 'line', volume: 0.95, pan: -0.15, space: 0.4 },
    strings: {
      instrument: 'strings',
      as: 'line',
      volume: 0.75,
      pan: 0.15,
      space: 0.4,
      legato: true,
      attack: 0.06,
    },
    flute: { instrument: 'flute', as: 'line', volume: 0.7, pan: 0.25, space: 0.4 },
    harp: {
      instrument: 'harp',
      as: 'arp',
      pattern: '012321',
      at: 62,
      volume: 0.45,
      pan: 0.4,
      space: 0.3,
    },
    gallop: {
      instrument: 'spiccato',
      as: 'chords',
      pattern: 'X.ox.o',
      at: 57,
      volume: 0.42,
      pan: -0.35,
      space: 0.2,
      from: 1,
    },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: 'X-ox-o',
      at: 55,
      volume: 0.36,
      pan: 0.45,
      strum: 0.012,
      from: 1,
    },
    bass: {
      instrument: 'pizzicato',
      as: 'bass',
      pattern: 'R--5--|R--R-a',
      at: 38,
      volume: 0.75,
      space: 0.15,
    },
    trumpet: { instrument: 'trumpet', as: 'line', volume: 0.42, pan: 0.3, space: 0.5, from: 2 },
  },
  drums: {
    drum: { drum: 'framedrum', pattern: 'X.ox.o', volume: 0.5, space: 0.2 },
    jingles: { drum: 'jingles', pattern: '..o..o', volume: 0.34, pan: 0.4 },
    snare: { drum: 'marchsnare', pattern: 'g.gx.g', volume: 0.42, pan: -0.2, space: 0.3, from: 2 },
  },
  sections: {
    intro: {
      chords: 'D | D | G/D | A7sus4',
      dynamics: 0.85,
      play: { horn: 'r:6 | r:6 | r:3 D4:3 | E4:6' },
    },
    A: {
      chords: 'D | D | G | A | D | Bm | Em7 | A | D | D | G | A | Bm | G A | D | D',
      play: {
        horn:
          'A3:3 D4:3 | F#4:5 E4 | D4:3 G4:3 | E4:6 | F#4:3 A4:3 | D5:4 C#5 B4 | B4:3 G4:3 | A4:6 | ' +
          'A3:3 D4:3 | F#4:5 E4 | D4:3 B4:3 | C#5:6 | D5:3 B4:3 | G4:3 E4:3 | D4:6 | r:6',
        flute: 'r:36 | r:6 | r:3 E5 C#5 A4 | r:36 | r:3 F#4 A4 D5 | F#5:3 E5 D5 A4',
        trumpet: 'r:42 | E4:3 C#4:3 | r:18 | E4:6 | F#4:3 D4:3 | D4:3 C#4:3 | F#4:6 | r:6',
      },
    },
    B: {
      chords: 'Bm | F#m | G | D | Em7 | D/F# | G | A7sus4 A7',
      dynamics: 0.95,
      play: {
        strings:
          'F#5:3 D5:3 | C#5:4 A4:2 | B4:3 D5:3 | A4:6 | G4:3 B4:3 | A4:3 D5:3 | B4:3 G4 A4 B4 | D5:3 C#5:3',
        horn: 'D4:6 | C#4:6 | D4:6 | F#4:6 | E4:6 | D4:6 | D4:6 | D4:3 E4:3',
        trumpet: 'r:42 | A4:2 A4 A4:3',
      },
    },
    A2: {
      chords: 'D | D | G | A | D | Bm | Em7 | A | D | D | G | A | Bm | G A | D | D',
      dynamics: 1.05,
      play: {
        strings:
          'A4:3 D5:3 | F#5:5 E5 | D5:3 G5:3 | E5:6 | F#5:3 A5:3 | D5:4 C#5 B4 | B4:3 G4:3 | A4:6 | ' +
          'A4:3 D5:3 | F#5:5 E5 | D5:3 B4:3 | C#5:6 | D5:3 B4:3 | G4:3 E4:3 | D4:6 | r:6',
        horn:
          'F#3:6 | A3:4 A3 A3 | B3:6 | C#4:3 A3:3 | A3:6 | B3:3 D4:3 | B3:6 | C#4:4 C#4 C#4 | ' +
          'F#3:6 | A3:4 A3 A3 | B3:3 D4:3 | E4:6 | F#4:3 D4:3 | B3:3 C#4:3 | A3:6 | r:6',
        trumpet: 'r:42 | A4:4 A4 A4 | r:36 | A4:4 A4 A4 | D5:6',
      },
    },
    C: {
      chords: 'D | A/C# | Bm7 | G | D/F# | G | Em7 | A7',
      dynamics: 0.75,
      play: {
        flute:
          'r:3 F#4 A4 D5 | E5:3 C#5:3 | D5:3 B4 C#5 D5 | B4:6 | A4:3 F#4 G4 A4 | B4:3 D5:3 | G4:3 B4:3 | A4:6',
        gallop: '',
        guitar: 'X-----',
      },
      drums: { all: '', drum: 'x.....' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A2', 'C', 'B'],
};
