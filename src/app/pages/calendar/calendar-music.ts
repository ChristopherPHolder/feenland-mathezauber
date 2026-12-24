import type { Score } from '../../core/audio/score';

/**
 * The Calendar House: one small waltz that lives through the year. The same four notes open every
 * season: the flute has them in spring, the accordion dances in summer, clarinet and bassoon walk
 * through autumn leaves in the minor, and in winter hand chimes ring them over the snow.
 */
export const CALENDAR_MUSIC: Score = {
  bpm: 94,
  stepsPerBar: 6,
  stepsPerBeat: 2,
  tonic: 68,
  volume: 1.2,
  parts: {
    flute: { instrument: 'flute', as: 'line', volume: 0.8, pan: -0.2, space: 0.35, mellow: 3200 },
    accordion: {
      instrument: 'accordion',
      as: 'line',
      volume: 0.6,
      pan: 0.2,
      space: 0.3,
      mellow: 2600,
    },
    clarinet: {
      instrument: 'clarinet',
      as: 'line',
      volume: 0.7,
      pan: -0.1,
      space: 0.35,
      legato: true,
    },
    bassoon: { instrument: 'bassoon', as: 'line', volume: 0.6, pan: 0.25, space: 0.3 },
    chimes: {
      instrument: 'handchimes',
      as: 'line',
      volume: 0.6,
      pan: 0.1,
      space: 0.45,
      mellow: 2600,
    },
    harp: { instrument: 'harp', as: 'arp', pattern: '0.2.1.', at: 60, volume: 0.5, pan: -0.35 },
    guitar: {
      instrument: 'guitar',
      as: 'chords',
      pattern: '..x-o-',
      at: 58,
      volume: 0.42,
      pan: 0.35,
      strum: 0.014,
      from: 1,
    },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R---..|R---a.', at: 32, volume: 0.7 },
    strings: {
      instrument: 'strings',
      as: 'pad',
      at: 62,
      volume: 0.1,
      space: 0.5,
      attack: 0.3,
      from: 2,
    },
  },
  drums: {
    frame: { drum: 'framedrum', pattern: 'x.....', volume: 0.5 },
    shaker: { drum: 'eggshaker', pattern: 'o.x.o.', volume: 0.32, pan: 0.3 },
    sleigh: { drum: 'sleighbells', pattern: '......', volume: 0.12, pan: -0.3, space: 0.3 },
  },
  sections: {
    intro: { chords: 'Ab | Eb7', dynamics: 0.85 },
    spring: {
      chords: 'Ab | Db | Ab | Eb7 | Ab | Db | Bbm7 Eb7 | Ab',
      play: {
        flute:
          'Eb4:2 Ab4:2 C5:2 | Db5:3 C5 Ab4:2 | C5:2 Ab4:2 Eb4:2 | G4:4 r:2 | Eb4:2 Ab4:2 C5:2 | F5:3 Eb5 Db5:2 | Db5:2 Bb4 G4:2 Bb4 | Ab4:4 r:2',
        clarinet:
          'r:6 | r:6 | r:6 | r:2 Bb3 Db4 Eb4:2 | C4:6 | Ab4:6 | F4:3 Eb4:3 | C4:2 Eb4 F4 Ab4:2',
      },
    },
    summer: {
      chords: 'Db | Ab/C | Bbm7 | Ab | Db | Ab | Bb7 | Eb7',
      play: {
        accordion:
          'F4 Ab4 Db5:2 Ab4:2 | Eb5:3 C5 Ab4:2 | Db5 C5 Bb4:2 F4:2 | Ab4:4 C5:2 | F4 Ab4 Db5:2 F5:2 | Eb5:3 C5 Ab4:2 | D5:2 F5:2 D5:2 | Eb5:3 Db5 Bb4:2',
        flute: 'r:6 | r:6 | r:6 | r:2 Eb5 F5 Eb5:2 | r:6 | r:2 C5 Eb5 Ab5:2 | r:6 | G5:4 r:2',
        guitar: 'o.x-x-',
      },
    },
    autumn: {
      chords: 'Fm | C7 | Fm | Bbm | Fm | Db | G7 | C7',
      dynamics: 0.85,
      play: {
        clarinet:
          'C4:2 F4:2 Ab4:2 | G4:3 F4 E4:2 | Ab4:2 F4:2 C4:2 | Db4:4 F4:2 | C4:2 F4:2 Ab4:2 | Db5:3 C5 Ab4:2 | B4:2 G4:2 D4:2 | E4:4 r:2',
        bassoon:
          'F3:4 C3:2 | Bb2:4 C3:2 | F3:4 Eb3:2 | Db3:4 Bb2:2 | F3:4 C3:2 | Db3:4 F3:2 | G2:4 B2:2 | C3:2 E3:2 G3:2',
        bass: '......',
      },
      drums: { shaker: '' },
    },
    winter: {
      chords: 'Ab | Fm7 | Db | Eb7 | Ab | Fm7 | Db Eb7 | Ab',
      dynamics: 0.92,
      play: {
        chimes:
          'C5:2 Eb5:2 Ab5:2 | Ab5:3 G5 Eb5:2 | F5:2 Db5:2 Ab4:2 | Bb4:4 r:2 | C5:2 Eb5:2 Ab5:2 | C6:3 Bb5 Ab5:2 | F5:2 Ab5 G5:2 Bb4 | Ab4:4 r:2',
        clarinet: 'Eb4:6 | C4:6 | Db4:6 | Db4:4 Eb4:2 | Eb4:6 | Ab4:6 | Ab4:3 G4:3 | Eb4:6',
        harp: '012321',
        guitar: '......',
      },
      drums: { shaker: '', sleigh: 'x.o.o.' },
    },
  },
  intro: ['intro'],
  form: ['spring', 'summer', 'autumn', 'winter'],
};
