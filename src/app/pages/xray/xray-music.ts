import type { Score } from '../../core/audio/score';

/**
 * The X-ray Clinic: a clinic at night, with one small light in it. Handchimes glow like the firefly
 * that carries it, a clarinet hums that nothing hurts any more, and the waltz sways as softly as a
 * patient who may go home.
 */
export const XRAY_MUSIC: Score = {
  bpm: 92,
  stepsPerBar: 6,
  stepsPerBeat: 2,
  tonic: 62,
  volume: 1.2,
  parts: {
    chimes: {
      instrument: 'handchimes',
      as: 'line',
      volume: 0.7,
      pan: -0.1,
      space: 0.5,
      mellow: 2400,
    },
    clarinet: {
      instrument: 'clarinet',
      as: 'line',
      volume: 0.6,
      pan: 0.2,
      space: 0.4,
      legato: true,
    },
    guitar: {
      instrument: 'guitar',
      as: 'arp',
      pattern: '0.1.2.|0.2.1.',
      at: 55,
      volume: 0.5,
      pan: 0.35,
      space: 0.3,
    },
    bass: {
      instrument: 'bass',
      as: 'bass',
      pattern: 'R.....|R...5.',
      at: 38,
      volume: 0.7,
      space: 0.15,
    },
    organ: {
      instrument: 'organ',
      as: 'pad',
      at: 57,
      volume: 0.12,
      pan: -0.35,
      space: 0.5,
      attack: 0.4,
      from: 1,
    },
    pizz: {
      instrument: 'pizzicato',
      as: 'chords',
      pattern: '..x.x.',
      at: 59,
      volume: 0.35,
      pan: -0.4,
      space: 0.3,
      from: 1,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 60,
      volume: 0.17,
      space: 0.5,
      attack: 0.4,
      from: 2,
    },
  },
  drums: {
    heart: { drum: 'framedrum', pattern: 'x.....|xo....', volume: 0.3, from: 1 },
    shaker: { drum: 'eggshaker', pattern: '..o.o.', volume: 0.16, pan: 0.35, from: 1 },
    glint: { drum: 'softtriangle', pattern: 'o.....|......|......|......', volume: 0.1, from: 2 },
  },
  sections: {
    intro: { chords: 'D | A7', dynamics: 0.8 },
    // The light goes round.
    A: {
      chords: 'D | Bm | G | A7 | D | Em | A7 | D',
      play: {
        chimes:
          'F#4:2 A4:2 D4:2 | F#4:4 D4:2 | G4:2 B4:2 G4:2 | E4:4 r:2 | F#4:2 A4:2 F#4:2 | G4:2 B4:2 G4:2 | E4:2 C#4:2 E4:2 | D4:4 r:2',
        clarinet: 'r:6 | r:6 | r:6 | r:2 A3:2 C#4:2 | D4:4 r:2 | r:6 | r:6 | r:2 D4:2 F#4:2',
      },
    },
    // Nothing hurts any more.
    B: {
      chords: 'G | D | Em | Bm | G | D | Em | A7',
      dynamics: 0.9,
      play: {
        clarinet:
          'G4:4 D4:2 | F#4:4 A4:2 | G4:2 F#4:2 E4:2 | D4:4 r:2 | B3:2 D4:2 G4:2 | A4:4 F#4:2 | E4:2 G4:2 B4:2 | A4:4 r:2',
        chimes: 'r:6 | r:6 | r:6 | r:2 F#4:2 B4:2 | G4:4 r:2 | r:6 | r:6 | r:2 E4:2 G4:2',
      },
    },
    // Everybody may go home.
    C: {
      chords: 'D | G | D | A7 | Bm | G | A7 | D',
      play: {
        chimes:
          'A4:2 F#4:2 A4:2 | B4:4 G4:2 | A4:2 F#4:2 D4:2 | E4:4 r:2 | F#4:2 B4:2 F#4:2 | G4:2 B4:2 D5:2 | C#5:2 A4:2 E4:2 | D4:4 r:2',
        clarinet:
          'D4:4 F#4:2 | G4:4 D4:2 | F#4:4 A3:2 | C#4:4 E4:2 | D4:4 B3:2 | D4:4 G4:2 | E4:4 C#4:2 | D4:4 r:2',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C'],
};
