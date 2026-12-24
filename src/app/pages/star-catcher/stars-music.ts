import type { Score } from '../../core/audio/score';

/**
 * The star catcher: a night piece. The left hand of the piano rocks like a boat, the right hand
 * puts single stars into the sky, and strings, a horn and a far away choir are the dark between
 * them. Drums stay in bed until the very last stretch, and even then they whisper.
 */
export const STARS_MUSIC: Score = {
  bpm: 76,
  stepsPerBar: 8,
  stepsPerBeat: 2,
  tonic: 60,
  volume: 0.98,
  parts: {
    piano: { instrument: 'piano', as: 'line', volume: 1, pan: 0.15, space: 0.5 },
    left: {
      instrument: 'piano',
      as: 'arp',
      pattern: '01232123',
      at: 53,
      volume: 0.45,
      pan: -0.2,
      space: 0.4,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R-------', at: 29, volume: 0.55 },
    strings: {
      instrument: 'strings',
      as: 'line',
      volume: 0.33,
      space: 0.7,
      legato: true,
      attack: 0.35,
    },
    horn: { instrument: 'horn', as: 'line', volume: 0.6, pan: -0.35, space: 0.8, from: 1 },
    harp: {
      instrument: 'harp',
      as: 'arp',
      pattern: '....0123|0123....',
      at: 72,
      volume: 0.36,
      pan: 0.45,
      space: 0.5,
      from: 1,
    },
    choir: {
      instrument: 'choir',
      as: 'pad',
      at: 60,
      volume: 0.17,
      space: 0.9,
      attack: 0.6,
      from: 2,
    },
  },
  drums: {
    heart: { drum: 'framedrum', pattern: 'x...o...', volume: 0.35, space: 0.5, from: 2 },
    shaker: { drum: 'eggshaker', pattern: 'o.o.o.o.', volume: 0.22, pan: 0.4, space: 0.4, from: 2 },
  },
  sections: {
    intro: { chords: 'Cmaj7 | D/C', dynamics: 0.8 },
    A: {
      chords: 'Cmaj7 | D/C | Cmaj7 | D/C | Am7 | Em7 | Fmaj7 | Gsus4 G',
      play: {
        piano:
          'E5:3 D5 B4:4 | A4:6 r:2 | E5:3 D5 G5:4 | F#5:6 r:2 | E5:3 C5 A4:4 | B4:3 G4 D5:4 | C5:2 A4:2 E5:4 | D5:6 r:2',
        strings: 'G3:8 | A3:8 | G3:8 | A3:8 | C4:8 | B3:8 | A3:8 | C4:4 B3:4',
        horn: 'r:32 | E4:8 | D4:8 | C4:8 | C4:4 D4:4',
      },
    },
    B: {
      chords: 'Fmaj7 | Em7 | Dm7 | Cmaj7 | Fmaj7 | Em7 A7 | Dm7 | G7sus4 G7',
      dynamics: 1.05,
      play: {
        strings:
          'A4:4 C5:4 | B4:6 G4:2 | F4:4 A4:4 | G4:8 | A4:4 E5:4 | D5:4 C#5:4 | A4:4 F4:4 | G4:4 F4:4',
        piano:
          'r:2 E5 C5 r:2 A5 E5 | r:2 D5 B4 r:2 G5 D5 | r:2 C5 A4 r:2 F5 C5 | r:2 B4 G4 r:2 E5 B4 | r:2 E5 C5 r:2 A5 E5 | r:2 D5 B4 r:2 E5 C#5 | r:2 C5 A4 r:2 F5 D5 | C5:4 B4:4',
        horn: 'C4:8 | B3:8 | D4:8 | E4:8 | C4:8 | B3:4 G3:4 | A3:8 | C4:4 B3:4',
        harp: '',
      },
    },
    C: {
      chords: 'Abmaj7 | Bb/Ab | Abmaj7 | Bb/Ab | Fm7 | Gm7 | Abmaj7 | Gsus4 G',
      dynamics: 0.85,
      play: {
        piano:
          'C5:3 Bb4 G4:4 | F4:6 r:2 | C5:3 Bb4 Eb5:4 | D5:6 r:2 | C5:3 Ab4 F4:4 | Bb4:3 G4 F4:4 | Eb5:2 C5:2 G4:4 | C5:4 B4:4',
        strings: 'Eb4:8 | D4:8 | Eb4:8 | F4:8 | Eb4:8 | D4:8 | C4:8 | C4:4 D4:4',
        horn: 'r:8 | r:4 Bb3:4 | r:8 | r:4 D4:4 | C4:8 | Bb3:8 | C4:8 | r:8',
      },
    },
  },
  intro: ['intro'],
  form: ['A', 'B', 'C', 'A', 'B'],
};
