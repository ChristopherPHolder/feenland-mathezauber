import type { Score } from '../../core/audio/score';

/**
 * The Dark Doll's House: a mouse with a tool belt tiptoes through dark rooms. A bassoon sneaks along
 * in short steps, a thumb piano ticks like current looking for its way, and whenever a lamp goes on
 * the vibraphone glows and the whole house turns from minor to major.
 */
export const VOLT_MUSIC: Score = {
  bpm: 107,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  tonic: 63,
  volume: 1.2,
  parts: {
    bassoon: {
      instrument: 'bassoon',
      as: 'line',
      volume: 0.72,
      pan: -0.15,
      space: 0.25,
    },
    vibes: {
      instrument: 'vibes',
      as: 'line',
      volume: 0.6,
      pan: 0.2,
      space: 0.5,
      mellow: 2400,
    },
    ticks: {
      instrument: 'thumbpiano',
      as: 'arp',
      pattern: '0.2.1.2.|0.1.2.1.',
      at: 55,
      volume: 0.4,
      pan: 0.35,
      space: 0.3,
    },
    bass: {
      instrument: 'bass',
      as: 'bass',
      pattern: 'R...5...|R...5.R.',
      at: 38,
      volume: 0.7,
      space: 0.15,
    },
    pizz: {
      instrument: 'pizzicato',
      as: 'chords',
      pattern: '..x...x.',
      at: 58,
      volume: 0.38,
      pan: -0.4,
      space: 0.3,
      from: 1,
    },
    clarinet: {
      instrument: 'clarinet',
      as: 'pad',
      at: 57,
      volume: 0.16,
      pan: 0.3,
      space: 0.4,
      attack: 0.2,
      from: 1,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 60,
      volume: 0.18,
      space: 0.5,
      attack: 0.4,
      from: 2,
    },
  },
  drums: {
    steps: { drum: 'framedrum', pattern: 'x...o...|x...o.o.', volume: 0.28, from: 1 },
    shaker: { drum: 'eggshaker', pattern: '..o...o.', volume: 0.16, pan: 0.35, from: 1 },
    glint: { drum: 'softtriangle', pattern: 'o.......|........|........|........', volume: 0.1, from: 2 }, // prettier-ignore
  },
  sections: {
    intro: { chords: 'Cm | G7', dynamics: 0.8 },
    // On tiptoe through the dark.
    A: {
      chords: 'Cm | Fm | G7 | Cm | Ab | Fm | G7 | Cm',
      dynamics: 0.9,
      play: {
        bassoon:
          'C4:1 r:1 Eb4:1 r:1 G4:2 Eb4:2 | F4:1 r:1 Ab4:1 r:1 C4:2 Ab3:2 | B3:1 r:1 D4:1 r:1 G4:2 F4:2 | Eb4:2 C4:2 G3:4 | C4:1 r:1 Eb4:1 r:1 Ab4:2 Eb4:2 | F4:2 C4:2 Ab3:4 | G3:1 r:1 B3:1 r:1 D4:2 G4:2 | C4:4 r:4',
        vibes: 'r:8 | r:8 | r:8 | r:4 Eb4:2 G4:2 | r:8 | r:4 F4:2 Ab4:2 | r:8 | r:4 G4:2 C5:2',
      },
    },
    // Where does this cable go?
    B: {
      chords: 'Eb | Bb | Cm | Gm | Ab | Eb | Fm | Bb7',
      play: {
        vibes:
          'G4:4 Bb4:4 | F4:4 D4:4 | Eb4:4 G4:4 | D4:6 r:2 | C4:4 Eb4:4 | G4:4 Eb4:4 | Ab4:4 F4:4 | D4:6 r:2',
        bassoon:
          'Eb4:2 r:6 | D4:2 r:6 | C4:2 r:6 | r:4 Bb3:2 G3:2 | Ab3:4 r:4 | Bb3:4 r:4 | C4:4 r:4 | Bb3:2 D4:2 F4:4',
      },
    },
    // Light!
    C: {
      chords: 'Eb | Ab | Bb7 | Eb | Cm | Ab | Bb7 | Eb',
      dynamics: 1.05,
      play: {
        vibes:
          'G4:2 Bb4:2 Eb4:2 G4:2 | Ab4:4 C5:4 | Bb4:2 Ab4:2 F4:2 D4:2 | Eb4:6 r:2 | G4:2 C5:2 G4:2 Eb4:2 | Ab4:4 Eb4:4 | F4:2 Ab4:2 Bb4:2 D4:2 | Eb4:6 r:2',
        bassoon:
          'Eb4:4 Bb3:4 | C4:4 Ab3:4 | D4:4 Bb3:4 | G3:2 Bb3:2 Eb4:4 | C4:4 G3:4 | Ab3:4 C4:4 | D4:4 Bb3:4 | Eb4:4 r:4',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C'],
};
