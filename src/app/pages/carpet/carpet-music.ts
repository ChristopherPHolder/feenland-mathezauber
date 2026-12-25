import type { Score } from '../../core/audio/score';

/**
 * The flying carpets: an evening flight, slow and wide. The vibraphone hums the tune the way one
 * hums at work, the horn answers from the far towers, the guitar rocks like a carpet in a light
 * wind, and the shaker and the hang only join once it flies.
 */
export const CARPET_MUSIC: Score = {
  bpm: 88,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.12,
  tonic: 65,
  parts: {
    vibes: { instrument: 'vibes', as: 'line', volume: 0.72, pan: -0.15, space: 0.45 },
    horn: { instrument: 'horn', as: 'line', volume: 0.5, pan: 0.3, space: 0.5, legato: true },
    guitar: {
      instrument: 'guitar',
      as: 'arp',
      pattern: '0.12.12.|0.23.21.',
      at: 55,
      volume: 0.5,
      pan: 0.35,
      space: 0.25,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R---5---|R--5R---', at: 33, volume: 0.7 },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 57,
      volume: 0.13,
      attack: 0.35,
      space: 0.6,
      from: 1,
    },
    hang: {
      instrument: 'hang',
      as: 'arp',
      pattern: '..2...3.|...1..2.',
      at: 60,
      volume: 0.26,
      pan: -0.4,
      space: 0.4,
      from: 2,
    },
  },
  drums: {
    shaker: { drum: 'eggshaker', pattern: 'o.x.o.x.', volume: 0.24, pan: -0.3, from: 1 },
    cajon: { drum: 'cajonlow', pattern: 'x.....o.|x..o....', volume: 0.3, from: 2 },
  },
  sections: {
    intro: { chords: 'F | C7', dynamics: 0.8 },
    A: {
      chords: 'F | Dm | Bb | C7 | F | Dm | Bb C7 | F',
      play: {
        vibes:
          'A4:3 G4 F4:2 C4:2 | D4:3 F4 A4:4 | Bb4:3 A4 G4:2 F4:2 | G4:6 r:2 | A4:3 G4 F4:2 A4:2 | C5:3 A4 F4:4 | D4:2 F4:2 E4:2 G4:2 | F4:6 r:2',
      },
    },
    B: {
      chords: 'Bb | F | Gm | Dm | Bb | F | Gm | C7',
      dynamics: 0.9,
      play: {
        horn: 'D4:4 F4:4 | C4:6 A3:2 | Bb3:4 D4:4 | A3:6 r:2 | D4:4 F4:4 | A4:4 F4:4 | D4:4 Bb3:4 | C4:6 r:2',
        vibes:
          'r:4 r:2 Bb4 D5 | r:4 r:2 A4 C5 | r:4 r:2 G4 Bb4 | r:4 r:2 F4 A4 | r:4 r:2 Bb4 D5 | r:4 r:2 C5 A4 | r:4 r:2 Bb4 G4 | r:4 E4:2 G4:2',
      },
    },
    C: {
      chords: 'Dm | Am | Bb | F | Dm | Am | Bb | C7',
      dynamics: 0.95,
      play: {
        vibes:
          'F4:2 A4:2 D5:4 | C5:3 A4 E4:4 | D4:2 F4:2 Bb4:4 | A4:6 r:2 | F4:2 A4:2 D5:4 | C5:3 A4 E4:4 | F4:2 D4:2 Bb3:4 | C4:6 r:2',
        horn: 'r:8 | r:4 A3:4 | r:8 | r:4 C4:4 | r:8 | r:4 A3:4 | Bb3:8 | G3:6 r:2',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C', 'B', 'A'],
};
