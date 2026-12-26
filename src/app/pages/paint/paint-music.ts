import type { Score } from '../../core/audio/score';

/**
 * Wet Paint!: a warm morning, and nobody is in a hurry. A guitar and a sidestick play a small bossa
 * nova, and a clarinet whistles to it like somebody up on a ladder. A marimba answers from across
 * the street, brush stroke by brush stroke, and when the town is nearly done the strings open the
 * windows.
 */
export const PAINT_MUSIC: Score = {
  bpm: 134,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  tonic: 69,
  parts: {
    clarinet: {
      instrument: 'clarinet',
      as: 'line',
      volume: 0.66,
      pan: -0.12,
      space: 0.35,
      mellow: 2200,
      legato: true,
    },
    marimba: { instrument: 'marimba', as: 'line', volume: 0.6, pan: 0.3, space: 0.35 },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: 'x..x..x.|..x..x..',
      at: 57,
      volume: 0.37,
      pan: -0.35,
      strum: 0.008,
      space: 0.2,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R--R5--5|R--R5-a-', at: 33, volume: 0.55 },
    piano: {
      instrument: 'piano',
      as: 'chords',
      pattern: '...o...o|.o....o.',
      at: 62,
      volume: 0.24,
      pan: 0.15,
      space: 0.35,
      mellow: 2000,
      from: 1,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 60,
      volume: 0.17,
      pan: 0.25,
      space: 0.6,
      attack: 0.5,
      from: 2,
    },
  },
  drums: {
    clave: { drum: 'sidestick', pattern: 'x..x..x.|..x..x..', volume: 0.1, pan: 0.2 },
    brush: { drum: 'eggshaker', pattern: 'oxoxoxox', volume: 0.12, pan: -0.3 },
    low: { drum: 'cajonlow', pattern: 'x..ox..o', volume: 0.16 },
  },
  sections: {
    intro: {
      chords: 'A6 | E7',
      dynamics: 0.8,
      play: { marimba: 'E4 r C#4 E4 r A4 r:2 | D4 r G#4 E4 r D4 r:2' },
    },
    // Up the ladder, and the first long brush stroke.
    A: {
      chords: 'A6 | F#m7 | Bm7 | E7 | A6 | F#m7 | Bm7 E7 | A6',
      play: {
        clarinet:
          'E4:3 C#4 E4:4 | F#4:3 E4 C#4:4 | D4:2 F#4:2 B4:3 A4 | G#4:5 r:3 | E4:3 C#4 E4:2 A4:2 | A4:3 F#4 E4:4 | D4:2 F#4:2 E4:2 G#4:2 | A4:6 r:2',
        marimba: 'r:8 | r:8 | r:8 | r:4 D4 E4 G#4:2 | r:8 | r:8 | r:8 | r:4 E4 C#4 A3:2',
      },
    },
    // Somebody on the other side of the street answers.
    B: {
      chords: 'Dmaj7 | C#m7 | Bm7 | A6 | Dmaj7 | C#m7 | Bm7 E7 | A6',
      dynamics: 0.92,
      play: {
        marimba:
          'F#4 A4 r F#4 A4:2 r:2 | E4 G#4 r E4 G#4:2 r:2 | D4 F#4 r D4 F#4:2 B4:2 | A4:2 E4:2 C#4:4 | F#4 A4 r F#4 A4:2 r:2 | G#4 E4 r G#4 E4:2 r:2 | D4 F#4 B4:2 G#4 E4 D4:2 | C#4:4 A3:2 r:2',
        clarinet:
          'r:8 | r:8 | r:8 | r:4 E4:2 A4:2 | A4:4 F#4:4 | E4:4 G#4:4 | F#4:4 E4:4 | E4:6 r:2',
      },
    },
    // The last corner of the wall.
    C: {
      chords: 'F#m7 | C#m7 | Dmaj7 | A6 | F#m7 | C#m7 | Bm7 E7 | A6',
      dynamics: 1.05,
      play: {
        clarinet:
          'A4:2 F#4:2 C#4:4 | G#4:2 E4:2 C#4:4 | F#4:3 E4 D4:2 F#4:2 | E4:6 r:2 | A4:2 B4:2 A4:4 | G#4:3 F#4 E4:4 | D4:2 F#4:2 E4:2 D4:2 | C#4:6 r:2',
        marimba:
          'r:4 A3 C#4 F#4:2 | r:4 G#3 C#4 E4:2 | r:8 | r:4 C#4 E4 A4:2 | r:4 A3 C#4 F#4:2 | r:4 G#3 C#4 E4:2 | r:8 | r:4 E4 C#4 A3:2',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C', 'B'],
};
