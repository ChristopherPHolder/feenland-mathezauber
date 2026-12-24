import type { Score } from '../../core/audio/score';

/**
 * The hundred garden: a pastorale in six eight. The harp waters the beds row by row, flute and oboe
 * stay low and take turns, and a clarinet and warm strings hold the hedge.
 */
export const GARDEN_MUSIC: Score = {
  bpm: 63,
  stepsPerBar: 6,
  stepsPerBeat: 3,
  tonic: 69,
  volume: 1,
  parts: {
    flute: { instrument: 'flute', as: 'line', volume: 0.85, pan: -0.2, space: 0.4, legato: true },
    oboe: { instrument: 'oboe', as: 'line', volume: 0.68, pan: 0.2, space: 0.4, legato: true },
    harp: {
      instrument: 'harp',
      as: 'arp',
      pattern: '012321|023123',
      at: 61,
      volume: 0.62,
      pan: 0.35,
      space: 0.3,
    },
    bass: {
      instrument: 'pizzicato',
      as: 'bass',
      pattern: 'R-----|R--5--',
      at: 40,
      volume: 0.75,
      space: 0.2,
    },
    clarinet: {
      instrument: 'clarinet',
      as: 'line',
      volume: 0.55,
      pan: 0.05,
      space: 0.4,
      legato: true,
      from: 1,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 57,
      volume: 0.14,
      attack: 0.3,
      space: 0.6,
      from: 1,
    },
    leaves: {
      instrument: 'pizzicato',
      as: 'arp',
      pattern: '..2..1',
      at: 69,
      volume: 0.35,
      pan: -0.4,
      space: 0.3,
      from: 2,
    },
  },
  drums: {
    shaker: { drum: 'eggshaker', pattern: 'x.ox.o', volume: 0.34, pan: 0.4 },
    skin: { drum: 'framesmall', pattern: 'x..o..', volume: 0.3, pan: -0.25, space: 0.3 },
  },
  sections: {
    intro: { chords: 'A | A', dynamics: 0.85 },
    A: {
      chords: 'A | D/A | A | E | F#m | D | A/E E7 | A',
      play: {
        flute:
          'C#5:2 B4 A4:2 E4 | F#4:3 A4:3 | C#5:2 D5 E5:2 C#5 | B4:6 | A4:2 C#5 F#5:2 E5 | D5:3 B4 A4 F#4 | E4:2 A4 G#4:2 B4 | A4:5 r',
        clarinet: 'E4:6 | D4:6 | E4:6 | E4:6 | C#4:6 | D4:6 | C#4:3 D4:3 | C#4:6',
      },
    },
    B: {
      chords: 'F#m | C#m | D | A/C# | Bm7 | F#m | Bm7 | E7',
      dynamics: 0.94,
      play: {
        oboe: 'A4:2 G#4 F#4:2 C#4 | E4:3 G#4:3 | F#4:2 A4 D5:2 C#5 | C#5:2 B4 A4:3 | D5:2 C#5 B4:2 A4 | C#5:2 A4 F#4:3 | B4:2 A4 F#4:2 D4 | E4:3 G#4:3',
        flute:
          'r:6 | r:3 C#5 D#5 E5 | r:6 | r:3 E5 C#5 A4 | r:6 | r:3 A4 C#5 F#5 | r:6 | r:3 E5 D5 B4',
        clarinet: 'C#4:6 | C#4:6 | D4:6 | E4:6 | D4:6 | C#4:6 | B3:6 | D4:6',
      },
    },
    A2: {
      chords: 'A | D/A | A | E | F#m | D | A/E E7 | A',
      dynamics: 1.05,
      play: {
        flute:
          'C#5:2 B4 A4:2 E4 | F#4:3 A4:3 | C#5:2 D5 E5:2 C#5 | B4:6 | A4:2 C#5 F#5:2 E5 | D5:3 B4 A4 F#4 | E4:2 A4 G#4:2 B4 | A4:5 r',
        oboe: 'A4:2 G#4 E4:2 C#4 | D4:3 F#4:3 | A4:2 B4 C#5:2 A4 | G#4:6 | F#4:2 A4 C#5:2 C#5 | B4:3 F#4:3 | C#4:3 E4:3 | C#4:5 r',
        clarinet: 'E4:6 | D4:6 | E4:6 | E4:3 D4:3 | C#4:6 | D4:6 | A3:3 B3:3 | A3:6',
      },
    },
    C: {
      chords: 'D | A/C# | Bm7 | E | G | D/F# | Bm7 | E7',
      dynamics: 0.85,
      play: {
        clarinet:
          'F#4:2 A4 D5:3 | C#5:2 B4 A4:3 | B4:2 A4 F#4:2 D4 | E4:3 G#4:3 | G4:2 B4 D5:3 | A4:2 F#4 D4:3 | F#4:2 A4 B4:2 D5 | G#4:3 E4:3',
        oboe: 'r:18 | r:3 B4 G#4 E4 | r:18 | r:3 E4 F#4 G#4',
        harp: '0-2-1-',
      },
      drums: { skin: '' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A2', 'C'],
};
