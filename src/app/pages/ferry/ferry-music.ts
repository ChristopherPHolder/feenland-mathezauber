import type { Score } from '../../core/audio/score';

/**
 * The penguin ferry: a sailors' jig that waddles. The accordion is the captain, the tuba takes one
 * step left and one step right, the bassoon is the penguin at the end of the queue who always comes
 * a little late, and the glockenspiel is the ice.
 */
export const FERRY_MUSIC: Score = {
  bpm: 102,
  stepsPerBar: 6,
  stepsPerBeat: 3,
  tonic: 67,
  volume: 1.2,
  parts: {
    accordion: { instrument: 'accordion', as: 'line', volume: 0.62, pan: -0.15, space: 0.3 },
    bassoon: { instrument: 'bassoon', as: 'line', volume: 0.7, pan: 0.3, space: 0.3 },
    tuba: { instrument: 'tubastac', as: 'bass', pattern: 'R..5..|R..3..', at: 34, volume: 0.6 },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: '..x..x|..x..x',
      at: 60,
      volume: 0.42,
      pan: 0.4,
      strum: 0.012,
    },
    ice: {
      instrument: 'glockenspiel',
      as: 'arp',
      pattern: '3.....|..2...',
      at: 79,
      volume: 0.16,
      pan: -0.4,
      space: 0.6,
      from: 1,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 62,
      volume: 0.1,
      attack: 0.3,
      space: 0.5,
      from: 2,
    },
  },
  drums: {
    deck: { drum: 'framesmall', pattern: 'x..o..', volume: 0.34, space: 0.3 },
    feet: { drum: 'wood', pattern: '..o..o|..o.oo', volume: 0.2, pan: 0.3 },
    shaker: { drum: 'eggshaker', pattern: 'x.ox.o', volume: 0.26, pan: -0.35, from: 2 },
  },
  sections: {
    intro: { chords: 'G | D7', dynamics: 0.8 },
    A: {
      chords: 'G | G | C | G | G | Em | Am | D7',
      play: {
        accordion:
          'D5:2 B4 G4:2 A4 | B4:2 C5 D5:3 | E5:2 D5 C5:2 E5 | D5:3 B4:3 | D5:2 B4 G4:2 A4 | B4:2 G4 E4:3 | A4:2 B4 C5:2 A4 | F#4:3 D4:3',
      },
    },
    A2: {
      chords: 'G | G | C | G | C | G | D7 | G',
      dynamics: 1.05,
      play: {
        accordion:
          'D5:2 B4 G4:2 A4 | B4:2 C5 D5:3 | E5:2 D5 C5:2 E5 | D5:3 B4:3 | E5:2 G5 E5:2 C5 | D5:2 B4 G4:3 | A4:2 B4 C5:2 A4 | G4:4 r:2',
        bassoon:
          'r:6 | r:3 G3:2 B3 | C4:3 E3:3 | G3:3 D3:3 | r:3 C4:2 E4 | D4:3 B3:3 | A3:2 F#3 D3:3 | G3:4 r:2',
      },
    },
    B: {
      chords: 'Em | Bm | C | G | Am | Em | C | D7',
      dynamics: 0.88,
      play: {
        bassoon:
          'E4:3 G3:2 A3 | B3:4 r:2 | C4:3 E4:2 D4 | B3:4 r:2 | C4:3 A3:2 B3 | G3:4 r:2 | E3:2 G3 C4:3 | A3:4 r:2',
        accordion: 'r:6 | r:3 D5:2 B4 | r:6 | r:3 G4:2 B4 | r:6 | r:3 E5:2 G5 | r:6 | r:3 F#4:2 A4',
      },
    },
    C: {
      chords: 'C | G/B | Am | G | C | G | A7 | D7',
      dynamics: 0.95,
      play: {
        accordion:
          'E5:3 G5:3 | D5:4 B4:2 | C5:3 E5:3 | D5:6 | E5:2 G5 E5:3 | D5:2 B4 G4:3 | A4:2 C#5 E5:3 | D5:4 r:2',
        bassoon: 'r:6 | r:3 G3:3 | A3:3 C4:3 | B3:6 | r:6 | r:3 B3:3 | C#4:3 A3:3 | F#3:4 r:2',
        guitar: 'x..x..|x..x..',
      },
      drums: { feet: '......|......' },
    },
  },
  intro: ['intro'],
  form: ['A', 'A2', 'B', 'A2', 'C', 'B', 'A', 'A2'],
};
