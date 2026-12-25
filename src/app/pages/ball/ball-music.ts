import type { Score } from '../../core/audio/score';

/**
 * The Butterfly Ball: a slow waltz in a garden at midnight. A harp leads the dance from flower to
 * flower, a violin takes over in the shade of the hedge, and a clarinet lifts everybody up to the moon.
 * Plucked strings and a guitar step one, two, three, and far away the rim of a glass is singing.
 */
export const BALL_MUSIC: Score = {
  bpm: 136,
  stepsPerBar: 6,
  stepsPerBeat: 2,
  tonic: 63,
  parts: {
    harp: { instrument: 'harp', as: 'line', volume: 1, pan: -0.2, space: 0.35 },
    violin: {
      instrument: 'violin',
      as: 'line',
      volume: 0.55,
      pan: 0.3,
      space: 0.4,
      legato: true,
      mellow: 3200,
    },
    clarinet: { instrument: 'clarinet', as: 'line', volume: 0.6, pan: 0.15, space: 0.35 },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: '..x.o.',
      at: 56,
      volume: 0.5,
      pan: -0.35,
      space: 0.2,
      strum: 0.012,
    },
    bass: {
      instrument: 'pizzicato',
      as: 'bass',
      pattern: 'R.....|5.....',
      at: 39,
      volume: 0.95,
      space: 0.2,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 57,
      volume: 0.24,
      pan: 0.1,
      space: 0.5,
      attack: 0.3,
      from: 1,
    },
    glass: {
      instrument: 'wineglass',
      as: 'pad',
      at: 62,
      volume: 0.14,
      space: 0.6,
      attack: 0.4,
      mellow: 2400,
      from: 2,
    },
    ripple: {
      instrument: 'harp',
      as: 'arp',
      pattern: '012321|123432',
      at: 60,
      volume: 0.26,
      pan: 0.35,
      space: 0.45,
      from: 2,
    },
  },
  drums: {
    grass: { drum: 'eggshaker', pattern: 'o.x.x.', volume: 0.1, pan: 0.4 },
    step: { drum: 'cajonlow', pattern: 'x.....', volume: 0.2 },
    clap: { drum: 'handclap', pattern: '..x.x.', volume: 0.08, space: 0.4, from: 2 },
  },
  sections: {
    intro: {
      chords: 'Eb | Bb7',
      dynamics: 0.8,
      play: { harp: 'Eb4 G4 Bb4 G4 Eb4:2 | D4 F4 Ab4 F4 D4:2' },
    },
    // The harp asks one after the other to dance.
    A: {
      chords: 'Eb | Eb | Bb7 | Bb7 | Cm | Gm | Ab | Bb7 | Eb | Eb | Ab | Fm | Bb7 | Bb7 | Eb | Eb',
      play: {
        harp: 'G4:4 Bb4:2 | Eb4:2 G4:4 | F4:4 Ab4:2 | D4:2 F4:4 | Eb4:4 G4:2 | D4:2 Bb3:4 | C4:2 Eb4:2 Ab4:2 | F4:6 | G4:4 Bb4:2 | Bb4:2 G4:4 | C5:4 Ab4:2 | Ab4:2 F4:4 | Bb3:2 D4:2 F4:2 | Ab4:4 F4:2 | Eb4:6 | r:6',
        clarinet:
          'r:6 | r:6 | r:6 | r:6 | r:6 | r:6 | r:6 | r:2 D4:2 F4:2 | Eb4:6 | r:6 | Eb4:6 | r:6 | r:6 | D4:6 | r:2 Bb3:2 Eb4:2 | G4:4 r:2',
      },
    },
    // Under the hedge, a little darker.
    B: {
      chords: 'Cm | Cm | Ab | Ab | Fm | Fm | Bb7 | Bb7 | Cm | Gm | Ab | Eb | Fm | Bb7 | Eb | Eb',
      dynamics: 0.86,
      play: {
        violin:
          'Eb4:4 D4:2 | C4:6 | C4:4 Bb3:2 | Ab3:6 | F4:4 Eb4:2 | C4:6 | D4:3 Eb4 F4:2 | Ab4:6 | G4:4 Eb4:2 | D4:6 | C4:2 Eb4:2 Ab4:2 | G4:6 | F4:4 Ab4:2 | F4:4 D4:2 | Eb4:6 | r:6',
        harp: 'r:6 | r:2 G4:2 Eb4:2 | r:6 | r:2 Eb4:2 C4:2 | r:6 | r:2 Ab4:2 F4:2 | r:6 | r:2 F4:2 D4:2 | r:6 | r:2 Bb4:2 G4:2 | r:6 | r:2 Bb4:2 G4:2 | r:6 | r:6 | r:2 G4:2 Bb4:2 | G4:4 r:2',
      },
    },
    // Up to the moon, and round and round.
    C: {
      chords: 'Ab | Bb | Gm | Cm | Fm | Bb7 | Eb | Eb | Ab | Bb | Gm | Cm | Fm | Bb7 | Eb | Eb',
      play: {
        clarinet:
          'C4:2 Eb4:2 Ab4:2 | Bb4:4 F4:2 | G4:4 D4:2 | Eb4:6 | F4:2 Ab4:2 C5:2 | Bb4:4 Ab4:2 | G4:6 | r:6 | C4:2 Eb4:2 Ab4:2 | Bb4:4 F4:2 | G4:4 Bb4:2 | G4:6 | Ab4:4 F4:2 | D4:4 F4:2 | Eb4:6 | r:6',
        harp: 'r:6 | r:2 D4 F4 Bb4:2 | r:6 | r:2 C4 Eb4 G4:2 | r:6 | r:2 D4 F4 Ab4:2 | r:2 Eb4 G4 Bb4:2 | G4:4 r:2 | r:6 | r:2 D4 F4 Bb4:2 | r:6 | r:2 C4 Eb4 G4:2 | r:6 | r:2 D4 F4 Ab4:2 | r:2 Eb4 G4 Bb4:2 | G4:4 r:2',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C'],
};
