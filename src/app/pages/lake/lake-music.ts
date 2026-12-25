import type { Score } from '../../core/audio/score';

/**
 * The Lantern Lake: a barcarolle, the song of a rowing boat. The harp is the water, a flute sings
 * for the suns and a clarinet answers for the moons, one after the other like the two sides of
 * the game, and when a row is near they sing together.
 */
export const LAKE_MUSIC: Score = {
  bpm: 60,
  stepsPerBar: 6,
  stepsPerBeat: 3,
  tonic: 65,
  parts: {
    flute: { instrument: 'flute', as: 'line', volume: 0.7, pan: -0.25, space: 0.5, legato: true },
    clarinet: {
      instrument: 'clarinet',
      as: 'line',
      volume: 0.62,
      pan: 0.3,
      space: 0.45,
      legato: true,
    },
    harp: { instrument: 'harp', as: 'arp', pattern: '012321|013231', at: 58, volume: 0.6 },
    bass: {
      instrument: 'pizzicato',
      as: 'bass',
      pattern: 'R--5--|R-----',
      at: 41,
      volume: 0.6,
      from: 1,
    },
    vibes: {
      instrument: 'vibes',
      as: 'chords',
      pattern: '...x--|......',
      at: 69,
      volume: 0.22,
      pan: 0.45,
      space: 0.6,
      strum: 0.05,
      from: 1,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 60,
      volume: 0.13,
      attack: 0.6,
      space: 0.6,
      from: 2,
    },
  },
  drums: {
    oar: { drum: 'framesmall', pattern: 'o.....|o..g..', volume: 0.3, space: 0.4 },
    drops: { drum: 'softtriangle', pattern: '......|...o..', volume: 0.12, pan: 0.4, space: 0.6 },
    shaker: { drum: 'eggshaker', pattern: 'x.ox.o', volume: 0.26, pan: -0.35, from: 2 },
  },
  sections: {
    intro: { chords: 'F | Bb/F', dynamics: 0.8 },
    A: {
      chords: 'F | Bb | C7 | F | Dm | Gm | C7 | F',
      play: {
        flute:
          'A4:2 C5 F5:3 | D5:2 C5 Bb4:3 | G4:2 A4 Bb4:3 | A4:6 | r:6 | r:6 | r:3 C5:2 E5 | F5:4 r:2',
        clarinet:
          'r:6 | r:6 | r:6 | r:3 C4:2 E4 | F4:2 A4 D5:3 | Bb4:2 A4 G4:3 | E4:2 G4 Bb4:3 | A4:4 r:2',
      },
    },
    B: {
      chords: 'Dm | Am | Bb | F | Gm | Dm | Gm | C7',
      dynamics: 0.92,
      play: {
        clarinet:
          'F4:3 A4:3 | E4:4 A4:2 | D4:3 F4:3 | C4:6 | r:6 | r:3 A4:2 G4 | Bb4:3 G4:3 | E4:4 r:2',
        flute:
          'r:6 | r:3 E5:2 C5 | D5:3 Bb4:3 | A4:4 r:2 | D5:2 Bb4 G4:3 | F5:3 D5:3 | D5:2 E5 F5 D5 Bb4 | C5:4 r:2',
      },
    },
    A2: {
      chords: 'F | Bb | C7 | F | Dm | Gm | C7 | F',
      dynamics: 1.05,
      play: {
        flute:
          'A4:2 C5 F5:3 | D5:2 C5 Bb4:3 | G4:2 A4 Bb4:3 | A4:6 | A4:2 D5 F5:3 | G5:2 F5 D5:3 | E5:2 D5 C5:3 | F5:4 r:2',
        clarinet:
          'F4:3 A4:3 | F4:3 D4:3 | E4:3 G4:3 | F4:6 | F4:3 A4:3 | Bb4:3 G4:3 | G4:3 E4:3 | F4:4 r:2',
      },
    },
    C: {
      chords: 'Bb | F/A | Gm | F | Bb | F/A | Gm7 | C7',
      dynamics: 0.8,
      play: {
        flute: 'r:6 | r:3 A5:2 F5 | D5:6 | C5:4 r:2 | r:6 | r:3 C5:2 F5 | D5:3 F5:3 | E5:4 r:2',
        clarinet:
          'D4:3 F4:3 | A4:6 | r:3 G4:2 Bb4 | A4:4 r:2 | F4:3 Bb4:3 | A4:6 | G4:3 Bb4:3 | G4:4 r:2',
        harp: '0-2-1-|0-3-2-',
      },
      drums: { drops: '......|......' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A2', 'C'],
};
