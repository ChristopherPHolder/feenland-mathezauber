import type { Score } from '../../core/audio/score';

/**
 * The fairy castle: music for a courtyard in spring. An oboe sings over a plucked lute and a small
 * drum, the horn answers from the tower, and the strings fill the hall when the gate is in danger.
 */
export const CASTLE_MUSIC: Score = {
  bpm: 108,
  stepsPerBar: 6,
  stepsPerBeat: 2,
  tonic: 62,
  volume: 0.92,
  minor: true,
  parts: {
    oboe: { instrument: 'oboe', as: 'line', volume: 0.85, pan: 0.1, space: 0.35 },
    horn: { instrument: 'horn', as: 'line', volume: 0.8, pan: -0.3, space: 0.5 },
    violin: {
      instrument: 'violin',
      as: 'line',
      volume: 0.6,
      pan: 0.3,
      space: 0.4,
      legato: true,
      from: 1,
    },
    lute: {
      instrument: 'guitar',
      as: 'arp',
      pattern: '0-2-1-|0-2312',
      at: 57,
      volume: 0.62,
      pan: -0.25,
      space: 0.15,
    },
    harp: {
      instrument: 'harp',
      as: 'chords',
      pattern: 'x-----',
      at: 60,
      volume: 0.42,
      pan: 0.4,
      strum: 0.05,
      space: 0.3,
    },
    bass: {
      instrument: 'pizzicato',
      as: 'bass',
      pattern: 'R---5-',
      at: 38,
      volume: 0.7,
      space: 0.15,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 58,
      volume: 0.13,
      attack: 0.3,
      space: 0.5,
      from: 2,
    },
  },
  drums: {
    drum: { drum: 'framedrum', pattern: 'X..x.o|X..xo.', volume: 0.6, space: 0.2 },
    small: { drum: 'framesmall', pattern: '..o..o', volume: 0.51, pan: 0.3 },
    jingles: { drum: 'jingles', pattern: 'o.x.x.', volume: 0.25, pan: 0.4, from: 2 },
  },
  sections: {
    intro: { chords: 'Dm | C | Dm | Dm', dynamics: 0.8 },
    A: {
      chords: 'Dm | C | Dm | Am | F | C | Dm | Dm | Dm | C | F | Am | G | C | Dm | Dm',
      play: {
        oboe:
          'D4:2 A4:3 G4 | E4:2 G4:3 E4 | F4:2 E4:2 D4:2 | E4:4 r:2 | A4:2 C5:3 A4 | G4:2 E4:2 G4:2 | F4:3 E4 D4:2 | D4:4 r:2 | ' +
          'D4:2 A4:3 B4 | C5:2 G4:3 E4 | A4:2 F4:2 A4:2 | E4:4 r:2 | B4:2 D5:2 B4:2 | C5:2 G4:2 E4:2 | F4:3 E4 C4:2 | D4:4 r:2',
        horn: 'r:18 | r:2 A3:2 C4:2 | r:18 | r:2 D4 C4 A3:2 | r:18 | r:2 A3:2 E4:2 | r:18 | r:2 A3:2 D4:2',
        violin: 'r:48 | A4:6 | G4:6 | F4:6 | A4:6 | G4:6 | G4:6 | A4:6 | F4:6',
      },
    },
    B: {
      chords: 'F | C/E | Dm | Am | G | F | Em7 | A7sus4',
      dynamics: 0.9,
      play: {
        horn: 'C4:4 A3:2 | G3:4 C4:2 | A3:4 D4:2 | C4:6 | B3:4 D4:2 | C4:4 F4:2 | E4:4 D4:2 | D4:3 E4:3',
        oboe: 'r:24 | r:2 G4 A4 B4:2 | A4:4 r:2 | r:2 G4:2 B4:2 | A4:6',
        violin: 'A4:3 G4 F4:2 | E4:6 | F4:3 E4 D4:2 | E4:6 | G4:6 | A4:6 | G4:6 | A4:6',
        lute: '012321',
      },
    },
    A2: {
      chords: 'Dm | C | Dm | Am | F | C | Dm | Dm | Dm | C | F | Am | G | C | Dm | Dm',
      dynamics: 1.05,
      play: {
        violin:
          'D5:2 A5:3 G5 | E5:2 G5:3 E5 | F5:2 E5:2 D5:2 | E5:4 r:2 | A4:2 C5:3 A4 | G4:2 E4:2 G4:2 | F4:3 E4 D4:2 | D4:4 r:2 | ' +
          'D5:2 A5:3 B5 | G5:2 E5:3 C5 | A4:2 F4:2 A4:2 | E4:4 r:2 | B4:2 D5:2 B4:2 | C5:2 G4:2 E4:2 | F4:3 E4 C4:2 | D4:4 r:2',
        oboe:
          'F4:6 | G4:6 | A4:4 F4:2 | A4:4 r:2 | F4:4 A4:2 | E4:6 | A4:4 F4:2 | F4:4 r:2 | ' +
          'A4:6 | G4:4 C5:2 | C5:4 A4:2 | C5:4 r:2 | G4:4 B4:2 | E4:6 | A4:4 G4:2 | F4:4 r:2',
        horn: 'A3:6 | G3:6 | A3:6 | C4:4 A3:2 | C4:6 | G3:6 | A3:6 | D4 r A3 r D4:2 | A3:6 | G3:6 | C4:6 | C4:4 A3:2 | D4:6 | C4:6 | A3:4 G3:2 | A3:6',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A2'],
};
