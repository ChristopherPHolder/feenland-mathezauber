import type { Score } from '../../core/audio/score';

/**
 * Who Is Still Awake?: a detective on tiptoe, told as a bedtime story. A soft saxophone walks round
 * the house, plucked strings creep along behind it, the vibraphone is the light in the windows, and
 * a brush sweeps so quietly that nobody wakes up. In the middle the vibraphone has a kind word.
 */
export const AWAKE_MUSIC: Score = {
  bpm: 78,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  swing: 0.3,
  tonic: 65,
  minor: true,
  parts: {
    sax: { instrument: 'sax', as: 'line', volume: 0.55, pan: -0.15, space: 0.45, mellow: 2200 },
    vibes: { instrument: 'vibes', as: 'line', volume: 0.55, pan: 0.3, space: 0.5 },
    creep: { instrument: 'pizzicato', as: 'line', volume: 0.6, pan: 0.4, space: 0.3 },
    piano: {
      instrument: 'piano',
      as: 'chords',
      pattern: '..x...x-|..x..x..',
      at: 58,
      volume: 0.3,
      pan: -0.35,
      space: 0.35,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R-3-5-3-|R-5-8-5-', at: 35, volume: 0.85 },
    guitar: {
      instrument: 'guitar',
      as: 'arp',
      pattern: '..0.2.1.|..1.3.2.',
      at: 55,
      volume: 0.34,
      pan: 0.45,
      space: 0.3,
      from: 1,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 56,
      volume: 0.13,
      attack: 0.7,
      space: 0.6,
      from: 2,
    },
  },
  drums: {
    brush: { drum: 'eggshaker', pattern: 'o.x.o.x.', volume: 0.2, pan: 0.2 },
    toes: {
      drum: 'wood',
      pattern: '......o.|..o.....',
      volume: 0.12,
      pan: -0.4,
      tune: -10,
      from: 1,
    },
    heart: { drum: 'tomlow', pattern: 'o.......', volume: 0.22, from: 2 },
  },
  sections: {
    intro: {
      chords: 'Fm | C7',
      dynamics: 0.8,
      play: { creep: 'F3 r C4 r Ab3 r C4 r | E3 r G3 r Bb3 r r:2' },
    },
    A: {
      chords: 'Fm | Bbm | C7 | Fm | Db | Bbm | C7 | Fm',
      play: {
        sax: 'Ab4:3 G4 F4:2 C4:2 | Db4:3 F4 Bb4:4 | G4:3 F4 E4:2 G4:2 | F4:6 r:2 | r:2 Ab4:2 F4:2 Db4:2 | Bb3:3 Db4 F4:4 | E4:3 G4 Bb4:2 G4:2 | F4:6 r:2',
        creep: 'r:8 | r:8 | r:8 | r:2 C4 r Ab3 r F3 r | r:8 | r:8 | r:8 | r:2 F3 r Ab3 r C4 r',
      },
    },
    B: {
      chords: 'Ab | Db | Eb7 | Ab | Db | Ab | Bbm | C7',
      dynamics: 0.88,
      play: {
        vibes:
          'C5:3 Bb4 Ab4:4 | F4:3 Ab4 Db5:4 | Bb4:3 G4 Eb4:4 | C5:6 r:2 | Db5:3 C5 Ab4:2 F4:2 | Eb4:3 Ab4 C5:4 | Db5:3 Bb4 F4:4 | E4:2 G4:2 C5:4',
        creep: 'r:8 | r:8 | r:8 | r:2 Eb4 r C4 r Ab3 r | r:8 | r:8 | r:8 | r:2 Bb3 r G3 r E3 r',
      },
    },
    C: {
      chords: 'Fm | C7 | Fm | Bbm | Db | Ab | Bbm C7 | Fm',
      play: {
        sax: 'C4:2 F4:2 Ab4:4 | G4:3 E4 C4:4 | F4:2 Ab4:2 C5:4 | Bb4:6 r:2 | Ab4:3 F4 Db4:4 | Eb4:3 Ab4 C5:4 | Bb4:2 F4:2 E4:2 G4:2 | F4:6 r:2',
        vibes: 'r:8 | r:4 Bb4:4 | r:8 | r:4 Db5:4 | r:8 | r:8 | r:8 | r:4 C5:4',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'C', 'A', 'B', 'C'],
};
