import type { Score } from '../../core/audio/score';

/**
 * The giants' scales: two hands that keep each other in balance. The piano sets down a small motif
 * in three, three and two, the marimba puts the same weight on the other side, and once in a while
 * the whole thing gently tips into a new key and comes back level.
 */
export const SCALES_MUSIC: Score = {
  bpm: 100,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  tonic: 60,
  volume: 1.05,
  parts: {
    piano: { instrument: 'piano', as: 'line', volume: 0.95, pan: -0.15, space: 0.3 },
    marimba: { instrument: 'marimba', as: 'line', volume: 0.7, pan: 0.35, space: 0.3 },
    left: {
      instrument: 'piano',
      as: 'arp',
      pattern: '0-2-1-2-',
      at: 52,
      volume: 0.42,
      pan: -0.2,
      space: 0.25,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R--R--5-', at: 33, volume: 0.58 },
    plucked: {
      instrument: 'pizzicato',
      as: 'arp',
      pattern: '0..1..2.',
      at: 64,
      volume: 0.42,
      pan: 0.45,
      space: 0.3,
      from: 1,
    },
    strings: {
      instrument: 'strings',
      as: 'line',
      volume: 0.3,
      space: 0.5,
      legato: true,
      attack: 0.15,
      from: 1,
    },
    flute: { instrument: 'flute', as: 'line', volume: 0.5, pan: 0.2, space: 0.45, from: 2 },
  },
  drums: {
    kick: { drum: 'cajonlow', pattern: 'x..x..o.', volume: 0.4 },
    shaker: { drum: 'eggshaker', pattern: 'x.ox.ox.', volume: 0.32, pan: 0.35 },
    stick: { drum: 'sidestick', pattern: '....x...', volume: 0.3, pan: -0.25, space: 0.3, from: 2 },
  },
  sections: {
    intro: { chords: 'Cmaj9 | Cmaj9', dynamics: 0.85 },
    A: {
      chords: 'Cmaj9 | Cmaj9 | Am7 | Am7 | Fmaj7 | Fmaj7 | G7sus4 | G',
      play: {
        piano:
          'G4:3 E4:3 D4:2 | E4:6 r:2 | G4:3 E4:3 C5:2 | A4:6 r:2 | A4:3 C5:3 E5:2 | C5:6 r:2 | C5:3 D5:3 G4:2 | B4:6 r:2',
        marimba:
          'r:8 | r:2 C5 E5 r G4 r D5 | r:8 | r:2 C5 E5 r G4 r E5 | r:8 | r:2 F4 A4 r C5 r E5 | r:8 | r:2 G4 B4 r D5 r G5',
        strings: 'E4:16 | E4:16 | E4:16 | D4:16',
      },
    },
    B: {
      chords: 'Fmaj7 | Em7 | Dm7 | Cmaj7 | Fmaj7 | Em7 | Dm7 | Gsus4 G',
      dynamics: 0.95,
      play: {
        marimba:
          'C5 A4 E5 C5 A4 E5 C5:2 | B4 G4 D5 B4 G4 D5 B4:2 | A4 F4 C5 A4 F4 C5 D5:2 | E5 C5 G4 E5 C5 G4 E4:2 | C5 A4 E5 C5 A4 E5 A5:2 | G5 D5 B4 G5 D5 B4 G4:2 | F4 A4 C5 F4 A4 C5 D5:2 | C5:4 B4:4',
        piano:
          'r:8 | r:6 D4:2 | F4:3 A4:3 C5:2 | B4:6 r:2 | r:8 | r:6 G4:2 | A4:3 C5:3 F5:2 | D5:6 r:2',
        strings: 'A3:8 | B3:8 | C4:8 | B3:8 | C4:8 | D4:8 | F4:8 | C4:4 D4:4',
        flute: 'r:16 | A4:8 | G4:8 | r:16 | A4:8 | G4:8',
        plucked: '',
      },
    },
    C: {
      chords: 'Abmaj7 | Eb/G | Fm7 | Cm7 | Abmaj7 | Bb | G7sus4 | G7',
      dynamics: 1.05,
      play: {
        piano:
          'Eb5:3 C5:3 Bb4:2 | G4:6 r:2 | Ab4:3 C5:3 Eb5:2 | G4:6 r:2 | Eb5:3 C5:3 G4:2 | F4:3 Bb4:3 D5:2 | C5:3 D5:3 F5:2 | D5:6 r:2',
        marimba:
          'r:8 | r:2 Bb4 Eb5 r G5 r Eb5 | r:8 | r:2 Bb4 Eb5 r G4 r C5 | r:8 | r:8 | r:8 | r:2 F4 G4 r B4 r D5',
        strings: 'C4:8 | Bb3:8 | C4:8 | Eb4:8 | Eb4:8 | D4:8 | C4:8 | B3:8',
        flute: 'G4:8 | G4:8 | Ab4:8 | Bb4:8 | C5:8 | Bb4:8 | G4:8 | F4:8',
      },
    },
    A2: {
      chords: 'Cmaj9 | Cmaj9 | Am7 | Am7 | Fmaj7 | Fmaj7 | G7sus4 | C',
      play: {
        piano:
          'G4:3 E4:3 D4:2 | E4:6 r:2 | G4:3 E4:3 C5:2 | A4:6 r:2 | A4:3 C5:3 E5:2 | C5:6 r:2 | C5:3 A4:3 G4:2 | G4:6 r:2',
        marimba:
          'C5 G4 E5 C5 G4 E5 D5 G4 | C5 G4 E5 C5 G4 E5 D5 G4 | C5 G4 E5 C5 G4 E5 A4 G4 | C5 G4 E5 C5 G4 E5 A4 G4 | C5 A4 E5 C5 A4 E5 F4 A4 | C5 A4 E5 C5 A4 E5 F4 A4 | D5 G4 C5 D5 G4 C5 F4 G4 | E5 C5 G4 E4 r:4',
        strings: 'E4:16 | E4:8 G4:8 | A4:16 | G4:8 | E4:8',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'C', 'A2'],
};
