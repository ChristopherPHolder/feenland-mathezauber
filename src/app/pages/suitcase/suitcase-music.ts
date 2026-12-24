import type { Score } from '../../core/audio/score';

/**
 * Pack my suitcase: a bossa nova on the evening before the journey. The guitar is already at the
 * sea, a saxophone hums quietly while folding shirts, and the vibraphone remembers the things that
 * nobody must forget.
 */
export const SUITCASE_MUSIC: Score = {
  bpm: 128,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  tonic: 63,
  volume: 1.06,
  parts: {
    sax: { instrument: 'sax', as: 'line', volume: 0.85, pan: -0.15, space: 0.35, mellow: 2000 },
    vibes: { instrument: 'vibes', as: 'line', volume: 0.75, pan: 0.3, space: 0.4 },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: 'x..x..x.|..x..x.o',
      at: 57,
      volume: 0.45,
      pan: 0.25,
      strum: 0.006,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R--55--R|R--55-a-', at: 31, volume: 0.72 },
    flute: {
      instrument: 'flute',
      as: 'line',
      volume: 0.5,
      pan: -0.35,
      space: 0.45,
      legato: true,
      from: 2,
    },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 60,
      volume: 0.11,
      attack: 0.35,
      space: 0.6,
      from: 2,
    },
  },
  drums: {
    clave: {
      drum: 'sidestick',
      pattern: 'x..x..x.|..x..x..',
      volume: 0.36,
      pan: -0.2,
      space: 0.15,
    },
    shaker: { drum: 'eggshaker', pattern: 'xooxxoox', volume: 0.36, pan: 0.4 },
    kick: { drum: 'cajonlow', pattern: 'x..xx..x', volume: 0.32 },
  },
  sections: {
    intro: { chords: 'Ebmaj9 | Ebmaj9 | Fm9 | Bb13', dynamics: 0.85 },
    A: {
      chords: 'Ebmaj9 | Ebmaj9 | F9 | F9 | Fm9 | Bb13 | Ebmaj9 | Bb7sus4',
      play: {
        sax: 'G3:3 Bb3:3 D4:2 | C4:3 Bb3:5 | A3:3 C4:3 Eb4:2 | D4:3 C4 A3:4 | Ab3:3 C4:3 Eb4:2 | D4:3 C4 G3:4 | Bb3:8 | r:8',
        vibes:
          'r:8 | r:4 r F5 D5 Bb4 | r:8 | r:4 r G4 A4 C5 | r:8 | r:4 r G4 Bb4 D5 | r:3 F5 r D5 r Bb4 | Ab4:3 C5:3 F5:2',
        flute: 'r:48 | G4:8 | Ab4:8',
      },
    },
    B: {
      chords: 'Abmaj7 | Abm6 | Gm7 | C7b9 | Fm7 | Bb7sus4 | Ebmaj9 | Bb7',
      dynamics: 1,
      play: {
        vibes:
          'C5:3 Eb5:3 G5:2 | F5:3 Eb5 B4:4 | D5:3 F5:3 Bb4:2 | Db5:3 C5 E4:4 | Ab4:3 C5:3 Eb5:2 | F5:3 Eb5 Ab4:4 | G4:3 Bb4:3 D5:2 | C5:3 Ab4:3 F4:2',
        sax: 'r:8 | r:4 F3 Ab3 B3 D4 | D4:6 r:2 | r:4 E3 G3 Bb3 Db4 | C4:6 r:2 | r:4 F3 Ab3 Bb3 C4 | Bb3:6 r:2 | r:8',
        flute: 'Eb4:8 | F4:8 | F4:8 | E4:8 | Eb4:8 | Eb4:8 | D4:8 | D4:8',
      },
    },
    A2: {
      chords: 'Ebmaj9 | Ebmaj9 | F9 | F9 | Fm9 | Bb13 | Eb69 | Eb69',
      dynamics: 1.04,
      play: {
        sax: 'G3:3 Bb3:3 D4:2 | C4:3 Bb3:5 | A3:3 C4:3 Eb4:2 | D4:3 C4 A3:4 | Ab3:3 C4:3 Eb4:2 | D4:3 C4 G3:2 Ab3:2 | Bb3:4 G3:4 | Eb3:6 r:2',
        flute:
          'Bb4:3 D5:3 F5:2 | Eb5:3 D5:5 | C5:3 Eb5:3 G5:2 | F5:3 Eb5 C5:4 | C5:3 Eb5:3 G5:2 | F5:3 D5 Bb4:2 C5:2 | D5:4 Bb4:4 | G4:6 r:2',
        vibes:
          'r:4 r Bb4 r D5 | r F5:3 r:4 | r:4 r A4 r C5 | r C5:3 r:4 | r:4 r Ab4 r C5 | r D5:3 r:4 | r G4 Bb4 C5 F5:2 C5:2 | Bb4:4 r:4',
      },
    },
    C: {
      chords: 'Cm9 | F7 | Bbm7 | Eb9 | Abmaj7 | Db9 | Gm7 C7 | Fm7 Bb7',
      dynamics: 0.86,
      play: {
        vibes:
          'G4:2 Eb5:2 D5:2 Bb4:2 | A4:4 C5:4 | F4:2 Db5:2 C5:2 Ab4:2 | G4:4 Bb4:4 | Eb5:3 C5:3 G4:2 | F4:3 Ab4 Cb5:4 | Bb4:2 F4:2 E4:2 G4:2 | Ab4:2 C5:2 D5:2 F5:2',
        sax: 'r:8 | Eb4:3 C4 A3:4 | r:8 | Db4:3 Bb3 G3:4 | r:8 | r:8 | D4:4 C4:4 | C4:4 Ab3:4',
        flute: '',
      },
      drums: { kick: '' },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'A2', 'C', 'A2'],
};
