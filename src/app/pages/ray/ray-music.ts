import type { Score } from '../../core/audio/score';

/**
 * The Sunbeam Palace: morning in a jungle where nobody has been for a hundred years. An ocarina,
 * an old one of clay, sings what the palace remembers, and the drops that fall from the leaves
 * answer on a hang. A harp keeps walking through the empty halls; and when the sun comes in, a
 * choir somewhere behind the walls wakes up with the animals.
 */
export const RAY_MUSIC: Score = {
  bpm: 68,
  stepsPerBar: 6,
  stepsPerBeat: 3,
  tonic: 64,
  minor: true,
  parts: {
    ocarina: { instrument: 'ocarina', as: 'line', volume: 0.62, pan: -0.12, space: 0.45, mellow: 2000, legato: true }, // prettier-ignore
    hang: { instrument: 'hang', as: 'line', volume: 0.9, pan: 0.28, space: 0.4 },
    harp: { instrument: 'harp', as: 'arp', pattern: '012321|021231', at: 57, volume: 0.42, pan: -0.32, space: 0.35, mellow: 2200 }, // prettier-ignore
    bass: { instrument: 'bass', as: 'bass', pattern: 'R--5--|R----a', at: 28, volume: 0.6 },
    thumbpiano: { instrument: 'thumbpiano', as: 'chords', pattern: '..o..x|.o...o', at: 60, volume: 0.36, pan: 0.4, space: 0.3, from: 1 }, // prettier-ignore
    choir: { instrument: 'choir', as: 'pad', at: 59, volume: 0.2, pan: 0.1, space: 0.6, attack: 0.6, from: 2 }, // prettier-ignore
  },
  drums: {
    shaker: { drum: 'eggshaker', pattern: 'x.ox.o', volume: 0.14, pan: -0.35 },
    low: { drum: 'tomlow', pattern: 'x...o.|x.....', volume: 0.22 },
    wood: { drum: 'claves', pattern: '......|....o.', volume: 0.08, pan: 0.45 },
  },
  sections: {
    intro: {
      chords: 'Em | D',
      dynamics: 0.8,
      play: { hang: 'r B3 E4 G4:2 r | r A3 D4 F#4:2 r' },
    },
    // The palace remembers.
    A: {
      chords: 'Em | D | C | Em | Em | D | Am B7 | Em',
      play: {
        ocarina:
          'E4:3 G4:2 F#4 | A4:3 F#4:3 | G4:3 E4:2 D4 | E4:5 r | G4:3 B4:2 A4 | A4:3 F#4:2 D4 | C5:2 A4 B4:2 F#4 | E4:5 r',
        hang: 'r:6 | r:6 | r:6 | r:2 G4 E4 B3:2 | r:6 | r:6 | r:6 | r:2 B3 E4 G4:2',
      },
    },
    // Drops from leaf to leaf.
    B: {
      chords: 'G | D | Em | C | G | D | C D | G',
      dynamics: 0.9,
      play: {
        hang: 'B3 D4 G4 B4:2 r | A4 F#4 D4 A3:2 r | G4 B4 G4 E4:2 r | E4 G4 E4 C4:2 r | B3 D4 G4 B4:2 r | A4 F#4 D4 F#4:2 r | E4 G4 E4 F#4 A4 F#4 | G4 D4 B3 G3:3',
        ocarina: 'r:6 | r:6 | r:6 | r:6 | D4:3 G4:3 | F#4:3 A4:3 | G4:3 A4:3 | B4:5 r',
      },
    },
    // The sun comes in.
    C: {
      chords: 'C | G | Am | Em | C | D | G B7 | Em',
      dynamics: 1.08,
      play: {
        ocarina:
          'G4:3 E4:3 | D4:3 G4:3 | A4:3 C5:3 | B4:5 r | G4:3 C5:2 B4 | A4:3 F#4:3 | G4:3 F#4:2 D#4 | E4:5 r',
        hang: 'r:3 C4 E4 G4 | r:3 B3 D4 G4 | r:3 A3 C4 E4 | r:2 G4 E4 B3:2 | r:3 C4 E4 G4 | r:3 A3 D4 F#4 | r:6 | r:2 E4 B3 G3:2',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C', 'B'],
};
