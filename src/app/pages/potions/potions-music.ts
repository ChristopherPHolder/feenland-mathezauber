import type { Score } from '../../core/audio/score';

/**
 * The potion cauldron: a waltz for a witch who is in a good mood. The clarinet stirs down in its
 * dark low notes, the vibraphone lets the steam rise, and marimba bubbles come up between them.
 */
export const POTIONS_MUSIC: Score = {
  bpm: 138,
  stepsPerBar: 6,
  stepsPerBeat: 2,
  tonic: 64,
  volume: 0.95,
  minor: true,
  parts: {
    clarinet: { instrument: 'clarinet', as: 'line', volume: 1.05, pan: -0.15, space: 0.35 },
    vibes: { instrument: 'vibes', as: 'line', volume: 0.75, pan: 0.25, space: 0.4 },
    bubbles: { instrument: 'marimba', as: 'line', volume: 0.6, pan: 0.4, space: 0.3 },
    waltz: {
      instrument: 'pizzicato',
      as: 'chords',
      pattern: '..x.x.|..x.o.',
      at: 59,
      volume: 0.46,
      pan: -0.35,
      space: 0.25,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R-----|5-----', at: 28, volume: 0.65 },
    strings: {
      instrument: 'strings',
      as: 'line',
      volume: 0.38,
      pan: 0.05,
      space: 0.5,
      legato: true,
      attack: 0.12,
      from: 1,
    },
    choir: {
      instrument: 'choir',
      as: 'pad',
      at: 60,
      volume: 0.13,
      space: 0.7,
      attack: 0.4,
      from: 2,
    },
  },
  drums: {
    shaker: { drum: 'eggshaker', pattern: 'x.o.o.', volume: 0.4, pan: 0.3 },
    pot: { drum: 'congamute', pattern: 'x.....|x...o.', volume: 0.3, pan: -0.2, space: 0.2 },
    clack: {
      drum: 'castanets',
      pattern: '......|....oo',
      volume: 0.2,
      pan: -0.45,
      space: 0.3,
      from: 2,
    },
  },
  sections: {
    intro: {
      chords: 'Em | B7 | Em | B7',
      dynamics: 0.8,
      play: { bubbles: 'r:6 | r:2 D#4 r F#4 A4 | r:6 | r:2 B4 r F#4 D#4' },
    },
    A: {
      chords:
        'Em | Em | F#m7b5 | B7 | Em | C | Am | B7 | Em | Em/G | Am | C | F#m7b5 | B7 | Em | Em',
      play: {
        clarinet:
          'E3:2 G3:2 B3:2 | E4:5 D#4 | C4:2 A3:2 F#3:2 | D#4:6 | B3:2 E4:2 G4:2 | E4:5 D4 | C4:2 B3:2 A3:2 | B3:6 | ' +
          'E3:2 G3:2 B3:2 | E4:5 F#4 | G4:2 E4:2 C4:2 | E4:6 | A4:2 F#4:2 C4:2 | B3:2 D#4:2 F#4:2 | E4:6 | r:6',
        bubbles:
          'r:6 | r:6 | r:6 | r:2 B4 r D#5 F#5 | r:6 | r:6 | r:6 | r:2 D#5 r B4 A4 | r:6 | r:6 | r:6 | r:2 G4 r C5 E5 | r:6 | r:6 | r:2 B4 r E5 G5 | F#5 r E5 r B4 r',
        strings: 'r:48 | B3:6 | B3:6 | C4:6 | C4:6 | C4:6 | D#4:6 | B3:12',
      },
    },
    B: {
      chords: 'G | D/F# | Em | C | G/B | Am7 | D7 | D7 | C | G/B | Am | Em | F | C/E | F#m7b5 | B7',
      dynamics: 0.95,
      play: {
        vibes:
          'B4:4 D5:2 | A4:6 | G4:4 B4:2 | E4:6 | D4:2 G4:2 B4:2 | C5:4 A4:2 | F#4:4 A4:2 | D5:6 | ' +
          'E5:4 C5:2 | D5:4 B4:2 | C5:4 A4:2 | B4:6 | A4:4 C5:2 | G4:4 C5:2 | E5:2 C5:2 A4:2 | F#4:3 D#4:3',
        clarinet:
          'r:6 | r:2 D4:2 F#4:2 | r:6 | r:2 G3:2 C4:2 | r:6 | r:2 E4:2 C4:2 | r:6 | r:2 C4:2 A3:2 | ' +
          'G3:6 | G3:6 | A3:6 | G3:6 | C4:6 | C4:6 | A3:6 | A3:6',
        strings:
          'D4:6 | D4:6 | B3:6 | C4:6 | D4:6 | C4:6 | C4:6 | A3:6 | E4:6 | D4:6 | E4:6 | E4:6 | F4:6 | E4:6 | E4:6 | D#4:6',
      },
    },
    A2: {
      chords:
        'Em | Em | F#m7b5 | B7 | Em | C | Am | B7 | Em | Em/G | Am | C | F#m7b5 | B7 | Em | Em',
      dynamics: 1.05,
      play: {
        clarinet:
          'E3:2 G3:2 B3:2 | E4:5 D#4 | C4:2 A3:2 F#3:2 | D#4:6 | B3:2 E4:2 G4:2 | E4:5 D4 | C4:2 B3:2 A3:2 | B3:6 | ' +
          'E3:2 G3:2 B3:2 | E4:5 F#4 | G4:2 E4:2 C4:2 | E4:6 | A4:2 F#4:2 C4:2 | B3:2 D#4:2 F#4:2 | E4:6 | r:6',
        vibes:
          'r:2 B4:2 E5:2 | G5:4 B4:2 | r:2 C5:2 E5:2 | F#5:4 D#5:2 | r:2 E5:2 B4:2 | G5:4 E5:2 | r:2 A4:2 C5:2 | D#5:4 F#5:2 | ' +
          'r:2 E5:2 G5:2 | B5:4 G5:2 | r:2 A5:2 E5:2 | G5:4 C5:2 | r:2 E5:2 C5:2 | D#5:2 A4:2 B4:2 | G4:6 | B4:6',
        strings:
          'E4:12 | E4:6 | F#4:6 | E4:12 | E4:6 | D#4:6 | E4:12 | E4:12 | E4:6 | F#4:6 | G4:12',
      },
    },
    C: {
      chords: 'Am | Em | B7 | Em | Am | Em | F#7 | B7',
      dynamics: 0.78,
      play: {
        bubbles:
          'A4 r C5 E5 r C5 | B4 r G4 E4 r:2 | D#4 r F#4 A4 r B4 | G4 r E4 r:3 | C5 r E5 A5 r E5 | G5 r E5 B4 r:2 | A#4 r C#5 E5 r F#5 | D#5 r B4 r:3',
        vibes: 'E4:6 | r:6 | B4:6 | r:6 | A4:6 | r:6 | E4:6 | F#4:6',
      },
      drums: { all: '' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'C', 'A2'],
};
