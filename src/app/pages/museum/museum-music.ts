import type { Score } from '../../core/audio/score';

/**
 * The Time Museum: midnight in the big hall, and everybody has climbed down from the plinths. The old
 * barrel organ in the corner plays a slow habanera all by itself, bones tap the answer on their own
 * ribs, and a cello line of low strings steps along behind. Towards morning it all turns to major.
 */
export const MUSEUM_MUSIC: Score = {
  bpm: 82,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  tonic: 64,
  minor: true,
  parts: {
    organ: {
      instrument: 'organ',
      as: 'line',
      volume: 0.62,
      pan: -0.15,
      space: 0.4,
      mellow: 2200,
    },
    bones: {
      instrument: 'xylophone',
      as: 'line',
      volume: 0.5,
      pan: 0.3,
      space: 0.35,
      mellow: 2400,
    },
    oboe: {
      instrument: 'oboe',
      as: 'line',
      volume: 0.55,
      pan: 0.15,
      space: 0.45,
      legato: true,
    },
    // One, two-and, three, four: the step of the habanera.
    bass: {
      instrument: 'pizzicato',
      as: 'bass',
      pattern: 'R..5R.5.',
      at: 40,
      volume: 0.95,
      space: 0.25,
    },
    harp: {
      instrument: 'harp',
      as: 'arp',
      pattern: '..12.32.|..13.21.',
      at: 59,
      volume: 0.42,
      pan: -0.35,
      space: 0.35,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 55,
      volume: 0.22,
      pan: 0.1,
      space: 0.5,
      attack: 0.35,
      from: 1,
    },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: '..x...x.',
      at: 57,
      volume: 0.36,
      pan: 0.4,
      space: 0.25,
      strum: 0.014,
      from: 2,
    },
  },
  drums: {
    steps: { drum: 'cajonlow', pattern: 'x..xx.x.', volume: 0.16, from: 1 },
    ribs: { drum: 'wood', pattern: '..o...o.|..o..oo.', volume: 0.08, pan: 0.35, from: 1 },
    castanets: { drum: 'castanets', pattern: '......oo|........', volume: 0.07, pan: -0.4, from: 2 }, // prettier-ignore
  },
  sections: {
    intro: {
      chords: 'Em | B7',
      dynamics: 0.8,
      play: { bones: 'r:4 B4 r G4 r | r:4 A4 r F#4 r' },
    },
    // Midnight: the organ begins, and nobody has touched it.
    A: {
      chords: 'Em | Am | B7 | Em | C | Am | B7 | Em',
      dynamics: 0.92,
      play: {
        organ:
          'E4:3 F#4 G4:2 B4:2 | A4:3 G4 E4:4 | F#4:3 G4 A4:2 F#4:2 | G4:4 E4:4 | G4:3 F#4 E4:2 C4:2 | E4:3 D4 C4:4 | B3:2 D#4:2 F#4:2 A4:2 | G4:4 r:4',
        bones:
          'r:8 | r:4 C5 A4 E4:2 | r:8 | r:4 B4 G4 E4:2 | r:8 | r:4 A4 E4 C4:2 | r:8 | r:2 G4 B4 E4:2 r:2',
      },
    },
    // Something steps down from its plinth and tells of its time.
    B: {
      chords: 'G | D | Am | Em | C | G | Am | B7',
      play: {
        oboe: 'B4:4 G4:2 A4:2 | A4:3 G4 F#4:4 | E4:4 A4:2 C5:2 | B4:6 r:2 | G4:4 E4:2 G4:2 | D4:3 E4 G4:4 | A4:4 E4:2 C4:2 | D#4:4 F#4:4',
        bones:
          'r:8 | r:4 D4 F#4 A4:2 | r:8 | r:4 E4 G4 B4:2 | r:8 | r:4 D4 G4 B4:2 | r:8 | r:4 F#4 A4 B4:2',
      },
    },
    // The first light in the windows.
    C: {
      chords: 'E | A | B7 | E | C#m | A | B7 | E',
      dynamics: 1.05,
      play: {
        organ:
          'G#4:3 F#4 E4:2 B4:2 | A4:3 B4 C#5:4 | B4:3 A4 F#4:2 D#4:2 | E4:4 G#4:4 | G#4:3 A4 G#4:2 E4:2 | C#4:3 E4 A4:4 | F#4:2 A4:2 D#4:2 F#4:2 | E4:4 r:4',
        bones:
          'r:4 B4 G#4 E4:2 | r:4 E4 A4 C#5:2 | r:8 | r:4 E4 G#4 B4:2 | r:4 C#5 G#4 E4:2 | r:4 C#4 E4 A4:2 | r:8 | r:2 G#4 B4 E4:2 r:2',
        oboe: 'E4:8 | E4:4 C#4:4 | D#4:8 | E4:8 | C#4:8 | E4:8 | D#4:4 B3:4 | B3:6 r:2',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A', 'C'],
};
