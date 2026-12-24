import type { Score } from '../../core/audio/score';

/**
 * The fireworks: an evening by the lake, everyone looking up. The piano pulses, the strings climb
 * step by step, and the big tune belongs to horns and trumpets playing broadly instead of loudly.
 */
export const FIREWORKS_MUSIC: Score = {
  bpm: 120,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  tonic: 70,
  volume: 0.85,
  parts: {
    horn: { instrument: 'horn', as: 'line', volume: 0.9, pan: -0.25, space: 0.45 },
    strings: {
      instrument: 'strings',
      as: 'line',
      volume: 0.75,
      pan: 0.15,
      space: 0.45,
      legato: true,
      attack: 0.08,
    },
    piano: {
      instrument: 'piano',
      as: 'chords',
      pattern: 'x.o.o.x.|o.x.o.x.',
      at: 61,
      volume: 0.42,
      pan: 0.25,
      space: 0.3,
    },
    harp: {
      instrument: 'harp',
      as: 'arp',
      pattern: '01234321',
      at: 58,
      volume: 0.36,
      pan: 0.45,
      space: 0.35,
    },
    bass: {
      instrument: 'pizzicato',
      as: 'bass',
      pattern: 'R---R-5-',
      at: 36,
      volume: 0.8,
      space: 0.15,
    },
    pulse: {
      instrument: 'spiccato',
      as: 'chords',
      pattern: 'x.xxx.xx',
      at: 58,
      volume: 0.35,
      pan: -0.35,
      space: 0.25,
      from: 1,
    },
    trumpet: { instrument: 'trumpet', as: 'line', volume: 0.5, pan: 0.3, space: 0.55, from: 2 },
  },
  drums: {
    boom: { drum: 'bassdrum', pattern: 'X.......|x...o..o', volume: 0.55, space: 0.35 },
    snare: { drum: 'marchsnare', pattern: 'g.g.x.gg', volume: 0.34, pan: 0.2, space: 0.35 },
    timpani: {
      drum: 'timpano',
      pattern: 'x.......|........',
      volume: 0.35,
      pan: -0.2,
      space: 0.4,
      from: 2,
    },
  },
  sections: {
    intro: { chords: 'Bb | Bb/D | Eb | F', dynamics: 0.8 },
    A: {
      chords: 'Bb | F/A | Gm | Eb | Bb/D | Eb | Cm7 | F',
      play: {
        horn: 'F4:3 Bb4 D5:4 | C5:3 Bb4 A4:2 F4:2 | G4:3 A4 Bb4:4 | G4:6 r:2 | F4:3 Bb4 D5:4 | Eb5:3 D5 C5:2 Bb4:2 | C5:3 Bb4 G4:4 | A4:6 r:2',
        strings: 'D4:8 | F4:8 | D4:8 | Eb4:8 | F4:8 | G4:8 | Eb4:8 | F4:4 Eb4:4',
        trumpet: 'r:24 | r:4 Bb4:4 | r:24 | r:4 C5:2 F5:2',
      },
    },
    B: {
      chords: 'Gm | Dm | Eb | Bb | Cm | Gm/Bb | Ab | F7',
      dynamics: 0.92,
      play: {
        strings:
          'D5:3 C5 Bb4:4 | A4:3 F4 D4:4 | G4:2 Bb4:2 Eb5:4 | D5:6 r:2 | Eb5:3 D5 C5:4 | D5:3 C5 Bb4:4 | C5:2 Eb5:2 Ab4:4 | A4:4 C5:4',
        horn: 'Bb3:8 | A3:8 | Bb3:8 | Bb3:4 F4:4 | G4:8 | G4:8 | Eb4:8 | Eb4:8',
        trumpet: 'r:56 | F4:2 F4 F4 A4:4',
      },
    },
    A2: {
      chords: 'Bb | F/A | Gm | Eb | Bb/D | Eb | Cm7 F | Bb',
      dynamics: 1.08,
      play: {
        strings:
          'F4:3 Bb4 D5:4 | C5:3 Bb4 A4:2 F4:2 | G4:3 A4 Bb4:4 | G4:6 r:2 | F5:3 D5 Bb4:4 | Eb5:3 D5 C5:2 Bb4:2 | C5:2 Bb4:2 A4:2 C5:2 | Bb4:6 r:2',
        horn: 'D4:4 F4:4 | F4:4 C4:4 | Bb3:4 D4:4 | Eb4:4 Bb3:4 | D4:4 F4:4 | G4:4 Eb4:4 | Eb4:4 F4:4 | D4:6 r:2',
        trumpet:
          'r:4 F4:2 Bb4:2 | A4:4 r:4 | r:4 D4:2 G4:2 | Bb4:4 G4:4 | r:4 F4:2 Bb4:2 | Bb4:4 G4:4 | G4:4 A4:4 | D5:6 r:2',
      },
    },
    C: {
      chords: 'Ebmaj7 | Ebmaj7 | Dm7 | Gm | Ebmaj7 | F | Bb | F',
      dynamics: 0.78,
      play: {
        piano:
          'r Bb4 D5 G5 D5:2 Bb4:2 | r:8 | r A4 C5 F5 C5:2 A4:2 | r:8 | r Bb4 D5 G5 D5:2 Bb4:2 | r A4 C5 F5 C5:2 A4:2 | r F4 Bb4 D5 F5:4 | r:8',
        strings: 'G4:8 | Bb4:8 | A4:8 | Bb4:8 | G4:8 | A4:8 | F4:8 | A4:8',
        horn: 'r:8 | r:2 G3:2 Bb3:2 D4:2 | r:8 | r:2 G3:2 Bb3:2 D4:2 | r:8 | r:2 A3:2 C4:2 F4:2 | r:8 | r:2 F4 F4 F4:4',
        pulse: '',
      },
      drums: { all: '' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A2', 'C'],
};
