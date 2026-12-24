import { compileTheme, type CompiledTheme, type Theme } from './theme';

/**
 * Every game's own tune. Each one has a style that fits its world (a swing for the bakery, a
 * gallop for the race, a calypso for the pond, a musette for the market…) and two sections, so
 * the loop takes a minute or more before it repeats. Melodies are written bar by bar.
 */
export type ThemeName =
  | 'bakery'
  | 'race'
  | 'duel'
  | 'pond'
  | 'stars'
  | 'mine'
  | 'market'
  | 'clock'
  | 'fireworks'
  | 'glass'
  | 'gondola'
  | 'meadow'
  | 'picnic'
  | 'potions'
  | 'scales'
  | 'treasure'
  | 'castle'
  | 'wall'
  | 'garden'
  | 'bridge'
  | 'weaver'
  | 'suitcase'
  | 'theatre'
  | 'fair'
  | 'post'
  | 'calendar'
  | 'pasture';

export const THEMES: Readonly<Record<ThemeName, Theme>> = {
  // A jaunty swing in F: marimba tune, walking bass, brushes, a guitar comp.
  bakery: {
    bpm: 132,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    swing: 0.3,
    tonic: 65,
    sections: [
      {
        chords: 'F | Dm | Gm7 C7 | F | F | Bb | G7 | C7',
        melody:
          'A4:2 C5 A4 F4:2 A4:2 | D5:3 C5 A4:4 | Bb4:2 A4 G4 E4:2 G4:2 | F4:6 r:2 | ' +
          'A4:2 C5 A4 F5:2 E5:2 | D5:3 C5 Bb4:2 D5:2 | B4:2 D5 B4 G4:2 A4:2 | C5:2 Bb4:2 G4:2 E4:2',
      },
      {
        chords: 'Bb | F | Bb | C7 | Bb | F | G7 C7 | F',
        melody:
          'D5:2 F5:2 D5:2 Bb4:2 | C5:3 A4 F4:4 | D5:2 F5 G5 F5:2 D5:2 | E5:2 G5:2 E5:2 C5:2 | ' +
          'D5 Eb5 D5 C5 Bb4:2 D5:2 | C5:2 A4:2 F4:2 A4:2 | B4:2 D5:2 Bb4:2 E5:2 | F5:4 r:4',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'marimba', volume: 1.1 },
    leadAlt: { instrument: 'clarinet', volume: 0.9 },
    bass: { instrument: 'pluckbass', pattern: 'R.3.5.3.', register: 36 },
    comp: { instrument: 'pluck', pattern: '..x...x.', register: 60, volume: 0.45, pan: 0.3 },
    arp: { instrument: 'celesta', pattern: '0.1.2.3.', register: 76, volume: 0.35, pan: -0.3 },
    drums: { kick: 'x...x...', brush: '..x...x.', hat: 'x.xxx.xx' },
    fill: { kick: 'x...x...', brush: '..x.xxxx' },
  },

  // A gallop in 6/8, D major: brass tune, hoof-beat congas, driving bass.
  race: {
    bpm: 112,
    stepsPerBar: 6,
    stepsPerBeat: 3,
    tonic: 62,
    sections: [
      {
        chords: 'D | D | G | A | D | Bm | G A | D',
        melody:
          'A4:2 D5 F#5:3 | E5:2 D5 A4:3 | B4:2 D5 G5:2 F#5 | E5:6 | ' +
          'A4:2 D5 F#5:2 A5 | B5:2 A5 F#5:3 | G5:2 E5 C#5:2 E5 | D5:6',
      },
      {
        chords: 'Bm | G | D | A | Bm | G | Em A | D',
        melody:
          'F#5:3 D5:2 B4 | G5:3 D5:3 | A5:2 F#5 D5:3 | E5:3 C#5:3 | ' +
          'D5 E5 F#5 B5:3 | A5 G5 F#5 D5:3 | E5:2 G5 C#5:2 E5 | D5:3 r:3',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'brass', volume: 0.9 },
    leadAlt: { instrument: 'strings', volume: 1.4 },
    counter: { instrument: 'horn', volume: 0.5, shift: -12, pan: -0.3 },
    bass: { instrument: 'bass', pattern: 'R.5R.5', register: 38 },
    comp: { instrument: 'strings', pattern: 'x--x--', register: 64, volume: 0.6 },
    arp: { instrument: 'glock', pattern: '0.1.2.', register: 79, volume: 0.35, pan: 0.35 },
    drums: { kick: 'x..x..', snare: '...x..', conga: 'x.xx.x', shaker: 'xxxxxx' },
    fill: { kick: 'x..x..', snare: '...xxx', lowtom: 'x.....' },
  },

  // An epic battle in A minor: brass over pounding toms and strings.
  duel: {
    bpm: 120,
    volume: 1.15,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    tonic: 57,
    minor: true,
    sections: [
      {
        chords: 'Am | Am | F | G | Am | Am | F G | E',
        melody:
          'A4:3 E4 A4:2 C5:2 | B4 C5 B4 A4 E5:4 | F5:3 E5 C5:2 A4:2 | B4:3 D5 G5:4 | ' +
          'A5:3 G5 E5:2 C5:2 | D5 E5 D5 C5 A4:4 | C5:2 F5:2 D5:2 G5:2 | G#5:4 E5:4',
      },
      {
        chords: 'Dm | Am | Dm | E | F | C | Dm E | Am',
        melody:
          'D5:2 F5:2 A5:3 G5 | E5:4 C5:4 | D5 E5 F5:2 A5:2 F5:2 | E5:3 D5 B4:4 | ' +
          'C5:2 F5:2 A5:2 C6:2 | G5:3 E5 C5:4 | F5:2 D5:2 E5:2 G#5:2 | A5:4 r:4',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'brass', volume: 0.9 },
    leadAlt: { instrument: 'strings', volume: 1.4 },
    bass: { instrument: 'synthbass', pattern: 'R.RR.RR.', register: 33 },
    comp: { instrument: 'strings', pattern: 'x--x--x-', register: 60, volume: 0.6 },
    arp: { instrument: 'pizz', pattern: '01230123', register: 69, volume: 0.4, pan: 0.3 },
    drums: { kick: 'x..x..x.', snare: '....x...', tom: '......x.', hat: 'x.x.x.x.' },
    fill: { kick: 'x..x....', tom: 'x.x.x...', lowtom: '....x.xx' },
  },

  // A calypso by the pond, G major: steel pan, congas and a shaker.
  pond: {
    bpm: 112,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    tonic: 67,
    sections: [
      {
        chords: 'G | C | D7 | G | G | C | D7 | G',
        melody:
          'B4 D5:2 B4 G4:2 B4:2 | C5 E5:2 C5 G4:2 E4:2 | D5 F#5:2 D5 A4:2 C5:2 | B4:4 r:2 D5:2 | ' +
          'G5 F#5 G5:2 D5:2 B4:2 | E5 D5 E5:2 C5:2 G4:2 | A4 B4 C5:2 D5:2 F#4:2 | G4:4 r:4',
      },
      {
        chords: 'Em | C | G | D7 | Em | C | D7 | G',
        melody:
          'E5:2 G5:2 E5 D5 B4:2 | C5:2 E5:2 G5:4 | D5:2 B4:2 G4:2 B4:2 | A4:2 D5:2 F#5:2 A5:2 | ' +
          'G5 E5 B4:2 E5:2 G5:2 | G5 E5 C5:2 E5:2 G5:2 | F#5:2 E5 D5 C5:2 A4:2 | G5:4 r:4',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'steelpan', volume: 1.1 },
    leadAlt: { instrument: 'marimba', volume: 1.1 },
    bass: { instrument: 'bass', pattern: 'R..5R.5.', register: 36 },
    comp: { instrument: 'pluck', pattern: '.x.xx.x.', register: 62, volume: 0.4, pan: 0.3 },
    arp: { instrument: 'kalimba', pattern: '0.2.1.3.', register: 74, volume: 0.4, pan: -0.35 },
    drums: { kick: 'x..x....', conga: 'x..x.xx.', shaker: 'xxxxxxxx', snap: '....x...' },
    fill: { kick: 'x..x....', conga: 'x.xxx.xx', snap: '....x.x.' },
  },

  // A starry lullaby waltz in C: celesta over a soft pad and harp.
  stars: {
    bpm: 84,
    volume: 1.35,
    stepsPerBar: 6,
    stepsPerBeat: 2,
    tonic: 60,
    sections: [
      {
        chords: 'C | Am | F | G | C | Am | Dm G | C',
        melody:
          'E5:2 G5:2 C6:2 | B5:2 A5:2 E5:2 | F5:2 A5:2 C6:2 | B5:4 G5:2 | ' +
          'E5:2 G5:2 E6:2 | D6:2 C6:2 A5:2 | F5:2 D5 G5:3 | C6:6',
      },
      {
        chords: 'F | G | Em | Am | F | G | C | C',
        melody:
          'A5:3 G5 F5:2 | G5:2 D5:2 B4:2 | E5:2 G5:2 B5:2 | A5:6 | ' +
          'C6:2 A5:2 F5:2 | D6:2 B5:2 G5:2 | E5:2 D5:2 G5:2 | C5:6',
      },
    ],
    form: [0, 1],
    lead: { instrument: 'celesta', volume: 1.1 },
    leadAlt: { instrument: 'glass', volume: 1.2 },
    pad: { instrument: 'pad', centre: 60, volume: 0.9 },
    bass: { instrument: 'bass', pattern: 'R.....', register: 36, volume: 0.7 },
    arp: { instrument: 'harp', pattern: '012321', register: 60, volume: 0.35, from: 1, pan: 0.3 },
    drums: { triangle: 'x.....' },
    drumsFrom: 2,
  },

  // A dwarves' work song in D minor: tuba, marimba and the hammer on the anvil.
  mine: {
    bpm: 104,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    tonic: 62,
    minor: true,
    sections: [
      {
        chords: 'Dm | Dm | C | C | Bb | A | Dm A | Dm',
        melody:
          'D4:2 F4:2 A4:2 F4:2 | D5:3 C5 A4:4 | G4:2 C5:2 E5:2 C5:2 | G4:6 r:2 | ' +
          'F4:2 Bb4:2 D5:2 Bb4:2 | A4:2 C#5:2 E5:4 | F5:2 D5:2 E5:2 C#5:2 | D5:4 r:4',
      },
      {
        chords: 'F | C | Dm | A | F | C | Bb A | Dm',
        melody:
          'A4 A4 C5:2 F5:4 | E5 E5 D5:2 C5:4 | D5 E5 F5:2 A5:2 F5:2 | E5:6 r:2 | ' +
          'A5:2 G5:2 F5:2 C5:2 | G5:2 F5:2 E5:2 C5:2 | D5:2 Bb4:2 C#5:2 E5:2 | D5:6 r:2',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'marimba', volume: 1.1 },
    leadAlt: { instrument: 'horn', volume: 1 },
    bass: { instrument: 'tuba', pattern: 'R...5...', register: 38 },
    comp: { instrument: 'accordion', pattern: '..x...x.', register: 62, volume: 0.45 },
    arp: { instrument: 'pizz', pattern: '0.2.1.2.', register: 62, volume: 0.45, pan: 0.3 },
    drums: { kick: 'x...x...', snare: '..g...x.', anvil: '......x.', shaker: 'x.x.x.x.' },
    fill: { kick: 'x...x...', anvil: '..x.x.xx' },
  },

  // A musette waltz for the fairy market, C major: accordion, oom-pah-pah.
  market: {
    bpm: 150,
    volume: 1.45,
    stepsPerBar: 6,
    stepsPerBeat: 2,
    tonic: 60,
    sections: [
      {
        chords: 'C | Am | Dm | G7 | C | Am | Dm G7 | C',
        melody:
          'E5:2 D5 E5 G5:2 | A5:2 G5 E5 C5:2 | D5:2 E5 F5 A5:2 | G5:4 F5:2 | ' +
          'E5:2 D5 E5 G5:2 | C6:2 B5 A5 E5:2 | F5:2 A5 G5:2 B4 | C5:4 r:2',
      },
      {
        chords: 'F | C | G7 | C | F | C | Dm G7 | C',
        melody:
          'A5:3 G5 F5:2 | E5:3 D5 C5:2 | D5:2 F5:2 B5:2 | C6:4 G5:2 | ' +
          'A5 G5 F5 G5 A5:2 | G5 F5 E5 F5 G5:2 | F5:2 E5 D5:2 B4 | C5:4 r:2',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'accordion', volume: 1 },
    leadAlt: { instrument: 'clarinet', volume: 1.1 },
    bass: { instrument: 'pluckbass', pattern: 'R.....', register: 36 },
    comp: { instrument: 'pluck', pattern: '..x.x.', register: 62, volume: 0.45, from: 0 },
    arp: { instrument: 'glock', pattern: '0.1.2.', register: 79, volume: 0.25, pan: 0.35 },
    drums: { triangle: 'x.....', tambourine: '..x.x.' },
  },

  // A music box in the clock tower, D major, with the tick and the tock.
  clock: {
    bpm: 100,
    volume: 1.45,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    tonic: 62,
    sections: [
      {
        chords: 'D | A | Bm | F#m | G | D | G A | D',
        melody:
          'F#5 A5 D6:2 A5:2 F#5:2 | E5 A5 C#6:2 A5:2 E5:2 | D5 F#5 B5:2 F#5:2 D5:2 | C#5 F#5 A5:2 F#5:2 C#5:2 | ' +
          'B4:2 D5:2 G5:2 B5:2 | A5:2 F#5:2 D5:4 | B5:2 G5:2 A5:2 C#6:2 | D6:4 r:4',
      },
      {
        chords: 'G | D | Em | A | G | D | Em A | D',
        melody:
          'D6:2 B5:2 G5:2 B5:2 | A5:2 F#5:2 D5:4 | E5 F#5 G5:2 B5:2 E6:2 | C#6:4 A5:4 | ' +
          'B5 A5 G5:2 D5:2 G5:2 | F#5 E5 D5:2 A4:2 D5:2 | G5:2 E5:2 E5:2 C#5:2 | D5:6 r:2',
      },
    ],
    form: [0, 1],
    lead: { instrument: 'musicbox', volume: 1.2 },
    leadAlt: { instrument: 'celesta', volume: 1.1 },
    bass: { instrument: 'pizz', pattern: 'R...5...', register: 38, volume: 1.2 },
    comp: { instrument: 'pizz', pattern: '..x...x.', register: 62, volume: 0.5 },
    arp: { instrument: 'harp', pattern: '01210121', register: 62, volume: 0.35, pan: -0.3 },
    drums: { tock: 'x...x...', woodblock: '..x...x.' },
    drumsFrom: 0,
  },

  // A festival in F: brass and glockenspiel over a dance beat with claps.
  fireworks: {
    bpm: 128,
    volume: 1.3,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    tonic: 65,
    sections: [
      {
        chords: 'F | Bb | C | F | Dm | Bb | C7 | F',
        melody:
          'C5 F5 A5:2 C6:2 A5:2 | Bb5:2 D6:2 F5:2 D5:2 | E5 G5 C6:2 Bb5:2 G5:2 | A5:4 F5:4 | ' +
          'D5 F5 A5:2 D6:2 C6:2 | Bb5:2 A5:2 F5:4 | G5:2 Bb5:2 E5:2 G5:2 | F5:4 r:4',
      },
      {
        chords: 'Bb | F | Gm | C | Bb | F | Gm C7 | F',
        melody:
          'D6:3 C6 Bb5:2 F5:2 | C6:3 A5 F5:4 | G5 A5 Bb5:2 D6:2 G5:2 | E5:2 G5:2 C6:4 | ' +
          'D6:2 F6:2 D6:2 Bb5:2 | C6:2 A5:2 F5:2 A5:2 | Bb5:2 G5:2 E5:2 C6:2 | F5:6 r:2',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'brass', volume: 0.85 },
    leadAlt: { instrument: 'glock', volume: 1.3 },
    bass: { instrument: 'synthbass', pattern: 'R.R.5.R.', register: 36, volume: 0.9 },
    comp: { instrument: 'strings', pattern: '.x.x.x.x', register: 64, volume: 0.45 },
    arp: { instrument: 'celesta', pattern: '01230123', register: 77, volume: 0.3, pan: 0.35 },
    drums: { kick: 'x...x...', clap: '....x...', hat: '.x.x.x.x', tambourine: 'x.x.x.x.' },
    fill: { kick: 'x...x...', snare: '....xxxx' },
  },

  // A crystal tower in E major: glass harmonica, harp and a bright pad.
  glass: {
    bpm: 90,
    volume: 0.72,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    tonic: 64,
    sections: [
      {
        chords: 'E | C#m | A | B | E | G#m | A B | E',
        melody:
          'B4:2 E5:2 G#5:2 B5:2 | C#6:4 G#5:4 | A5:2 C#6:2 E6:2 C#6:2 | B5:6 r:2 | ' +
          'G#5:2 B5:2 E6:2 D#6:2 | D#6:2 B5:2 G#5:4 | A5:2 C#6:2 B5:2 D#6:2 | E6:6 r:2',
      },
      {
        chords: 'A | E | F#m | B | A | E | F#m B | E',
        melody:
          'C#6:3 B5 A5:4 | G#5:3 F#5 E5:4 | F#5:2 A5:2 C#6:2 F#6:2 | D#6:4 B5:4 | ' +
          'E6:2 C#6:2 A5:2 C#6:2 | B5:2 G#5:2 E5:4 | F#5:2 A5:2 F#5:2 D#5:2 | E5:6 r:2',
      },
    ],
    form: [0, 1],
    lead: { instrument: 'glass', volume: 1.2 },
    leadAlt: { instrument: 'celesta', volume: 1.1 },
    pad: { instrument: 'strings', centre: 62, volume: 0.7 },
    bass: { instrument: 'bass', pattern: 'R...5...', register: 40, volume: 0.8 },
    arp: { instrument: 'harp', pattern: '01231234', register: 64, volume: 0.3, from: 1, pan: 0.3 },
    drums: { triangle: 'x.......', shaker: '..x...x.' },
    drumsFrom: 2,
  },

  // An alpine waltz in G: whistle and accordion over the tuba.
  gondola: {
    bpm: 138,
    stepsPerBar: 6,
    stepsPerBeat: 2,
    tonic: 67,
    sections: [
      {
        chords: 'G | D7 | D7 | G | G | C | D7 | G',
        melody:
          'D5:2 G5 B5 D6:2 | C6:2 A5 F#5 D5:2 | C5:2 A4 D5 F#5:2 | G5:4 r:2 | ' +
          'B5 A5 G5:2 D5:2 | E5 G5 C6:2 E6:2 | D6:2 C6 A5 F#5:2 | G5:4 r:2',
      },
      {
        chords: 'C | G | D7 | G | C | G | Am D7 | G',
        melody:
          'E5:2 G5:2 C6:2 | B5:3 A5 G5:2 | A5 B5 C6:2 A5:2 | B5:4 G5:2 | ' +
          'C6 B5 A5 G5 E5:2 | D5 E5 G5:2 B5:2 | C6:2 A5 F#5:3 | G5:4 r:2',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'whistle', volume: 1 },
    leadAlt: { instrument: 'accordion', volume: 1 },
    bass: { instrument: 'tuba', pattern: 'R...5.', register: 38 },
    comp: { instrument: 'accordion', pattern: '..x.x.', register: 62, volume: 0.4, from: 0 },
    arp: { instrument: 'glock', pattern: '0.1.2.', register: 79, volume: 0.25, pan: 0.35 },
    drums: { woodblock: 'x.....', tambourine: '..x.x.' },
  },

  // A meadow pastorale in 6/8, F major: flute, harp and strings.
  meadow: {
    bpm: 88,
    stepsPerBar: 6,
    stepsPerBeat: 3,
    tonic: 65,
    sections: [
      {
        chords: 'F | C | Dm | Bb | F | C | Bb C | F',
        melody:
          'A5:2 G5 F5:3 | G5:2 E5 C5:3 | D5:2 F5 A5:3 | G5:2 F5 D5:3 | ' +
          'C5:2 F5 A5:2 C6 | Bb5:2 G5 E5:3 | F5:2 D5 E5:2 G5 | F5:6',
      },
      {
        chords: 'Bb | F | Gm | C | Bb | F | Gm C | F',
        melody:
          'D6:3 C6:2 Bb5 | A5:3 F5:3 | Bb5:2 A5 G5:3 | E5:2 G5 C6:3 | ' +
          'D6:2 C6 Bb5:2 D6 | C6:2 A5 F5:3 | G5:2 Bb5 E5:2 G5 | F5:3 r:3',
      },
    ],
    form: [0, 1],
    lead: { instrument: 'flute', volume: 1 },
    leadAlt: { instrument: 'kalimba', volume: 1.1 },
    pad: { instrument: 'strings', centre: 60, volume: 0.6 },
    bass: { instrument: 'bass', pattern: 'R..5..', register: 36, volume: 0.8 },
    arp: { instrument: 'harp', pattern: '012210', register: 65, volume: 0.3, from: 1, pan: 0.3 },
    drums: { shaker: 'x.xx.x', conga: 'x.....' },
  },

  // A sunny ukulele shuffle in C for the picnic: kalimba tune, strummed chords, finger snaps.
  picnic: {
    bpm: 120,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    swing: 0.25,
    tonic: 60,
    sections: [
      {
        chords: 'C | A7 | Dm | G7 | C | A7 | Dm G7 | C',
        melody:
          'E5:2 G5:2 E5 C5 G4:2 | A4:2 C#5:2 E5:2 G5:2 | F5:3 E5 D5:2 A4:2 | B4:2 D5:2 F5:2 G5:2 | ' +
          'E5:2 G5:2 C6:2 G5:2 | A5:2 G5 E5 C#5:2 A4:2 | D5:2 F5:2 B4:2 D5:2 | C5:4 r:4',
      },
      {
        chords: 'F | C | F | G7 | F | C | D7 G7 | C',
        melody:
          'A5:2 F5:2 C5:2 F5:2 | G5:2 E5:2 C5:4 | A5 Bb5 A5:2 F5:2 A5:2 | G5:4 F5:2 D5:2 | ' +
          'C5 D5 F5:2 A5:2 C6:2 | G5:2 E5:2 G5:4 | F#5:2 A5:2 G5:2 F5:2 | C5:4 r:4',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'kalimba', volume: 1.2 },
    leadAlt: { instrument: 'whistle', volume: 0.9 },
    bass: { instrument: 'pluckbass', pattern: 'R..R5...', register: 36 },
    comp: { instrument: 'pluck', pattern: 'x.xx.xx.', register: 62, volume: 0.4, pan: 0.25 },
    arp: { instrument: 'glock', pattern: '0...2...', register: 79, volume: 0.3, pan: -0.3 },
    drums: { kick: 'x...x...', snap: '..x...x.', shaker: 'xxxxxxxx' },
  },

  // A spooky-cute brew in E minor: clarinet and pizzicato, tiptoeing.
  potions: {
    bpm: 100,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    swing: 0.2,
    tonic: 64,
    minor: true,
    sections: [
      {
        chords: 'Em | Em | Am | B7 | Em | C | Am B7 | Em',
        melody:
          'E4 G4 B4:2 E5:2 B4:2 | D#5 E5 F#5 E5 B4:4 | C5 E5 A5:2 G5:2 E5:2 | D#5:3 F#5 B4:4 | ' +
          'E5 G5 B5:2 A5 G5 E5:2 | G5:2 E5:2 C5:4 | A4:2 C5:2 B4:2 D#5:2 | E5:4 r:4',
      },
      {
        chords: 'Am | Em | Am | B7 | C | G | Am B7 | Em',
        melody:
          'A5:3 G5 E5:2 C5:2 | B4:3 E5 G5:4 | C6 B5 A5:2 E5:2 A5:2 | F#5:2 A5:2 D#5:4 | ' +
          'E5 G5 C6:2 G5:2 E5:2 | D5 G5 B5:2 G5:2 D5:2 | C5:2 E5:2 D#5:2 F#5:2 | E5:6 r:2',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'clarinet', volume: 1.1 },
    leadAlt: { instrument: 'celesta', volume: 1.2 },
    bass: { instrument: 'pizz', pattern: 'R.5.R.5.', register: 40, volume: 1.3 },
    comp: { instrument: 'pizz', pattern: '..x...x.', register: 64, volume: 0.5 },
    arp: { instrument: 'glass', pattern: '0...2...', register: 76, volume: 0.3, pan: 0.35 },
    drums: { tock: 'x...x...', snap: '..x...x.' },
  },

  // A medieval dance in A minor for the bramble scales: flute, lute and tambourine.
  scales: {
    bpm: 100,
    stepsPerBar: 6,
    stepsPerBeat: 3,
    tonic: 57,
    minor: true,
    sections: [
      {
        chords: 'Am | G | Am | Em | Am | G | C G | Am',
        melody:
          'A4:2 C5 E5:3 | D5:2 B4 G4:3 | A4 B4 C5 E5:2 A5 | G5:2 E5 B4:3 | ' +
          'E5:2 A5 G5:2 E5 | D5:2 G5 B4:3 | C5:2 E5 D5:2 B4 | A4:6',
      },
      {
        chords: 'C | G | D | Am | C | G | D Em | Am',
        melody:
          'E5:2 G5 C6:3 | B5:2 A5 G5:3 | F#5:2 A5 D6:3 | C6:3 A5:3 | ' +
          'G5:2 E5 C5:3 | D5:2 G5 B5:3 | A5:2 F#5 G5:2 E5 | A5:3 r:3',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'flute', volume: 1 },
    leadAlt: { instrument: 'pluck', volume: 1.2 },
    bass: { instrument: 'bass', pattern: 'R..5..', register: 33 },
    comp: { instrument: 'pluck', pattern: 'x..x.x', register: 60, volume: 0.4, pan: 0.3 },
    arp: { instrument: 'harp', pattern: '012.2.', register: 69, volume: 0.3, pan: -0.3 },
    drums: { tom: 'x..x..', tambourine: '...x.x' },
  },

  // A jungle adventure in G minor: marimba, pan flute and hand drums.
  treasure: {
    bpm: 116,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    tonic: 67,
    minor: true,
    sections: [
      {
        chords: 'Gm | Gm | Eb | F | Gm | Gm | Eb D | Gm',
        melody:
          'G4 Bb4 D5:2 G5:2 D5:2 | F5 G5 F5 D5 Bb4:4 | Eb5:2 G5:2 Bb5:2 G5:2 | A5:3 F5 C5:4 | ' +
          'D5 D5 G5:2 A5:2 Bb5:2 | A5 G5 F5 D5 G5:4 | Eb5:2 G5:2 F#5:2 A5:2 | G5:4 r:4',
      },
      {
        chords: 'Cm | Gm | Cm | D | Eb | Bb | Cm D | Gm',
        melody:
          'C5:2 Eb5:2 G5:3 F5 | D5:4 Bb4:4 | C5 D5 Eb5:2 G5:2 C6:2 | A5:4 F#5:4 | ' +
          'G5:2 Bb5:2 Eb6:2 Bb5:2 | D6:3 C6 Bb5:4 | C6:2 G5:2 A5:2 F#5:2 | G5:6 r:2',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'marimba', volume: 1.1 },
    leadAlt: { instrument: 'flute', volume: 1 },
    bass: { instrument: 'pluckbass', pattern: 'R..R..5.', register: 31 },
    comp: { instrument: 'kalimba', pattern: '.x..x.x.', register: 62, volume: 0.45, pan: 0.3 },
    arp: { instrument: 'marimba', pattern: '0.1.2.1.', register: 74, volume: 0.35, pan: -0.35 },
    drums: { conga: 'x..x.xx.', lowtom: 'x......x', shaker: 'xxxxxxxx' },
    fill: { conga: 'xxx.xxx.', lowtom: 'x...x.xx' },
  },

  // A castle march in Bb: trumpets, tuba and a marching snare.
  castle: {
    bpm: 112,
    volume: 1.35,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    tonic: 70,
    sections: [
      {
        chords: 'Bb | F | Bb | F | Eb | Bb | F7 | Bb',
        melody:
          'F4:2 Bb4 Bb4 D5:2 F5:2 | Eb5:2 C5:2 A4:4 | D5 Eb5 F5:2 Bb5:2 F5:2 | C5:6 r:2 | ' +
          'G5:3 F5 Eb5:2 G5:2 | F5:3 D5 Bb4:4 | A4:2 C5:2 Eb5:2 A5:2 | Bb5:4 r:4',
      },
      {
        chords: 'Gm | Eb | Bb | F | Gm | Eb | C7 F7 | Bb',
        melody:
          'D5:2 G5:2 Bb5:2 G5:2 | Eb5:3 F5 G5:4 | F5:2 D5:2 Bb4:2 D5:2 | C5:2 F5:2 A5:4 | ' +
          'Bb5 A5 G5:2 D5:2 G5:2 | G5 F5 Eb5:2 Bb4:2 Eb5:2 | E5:2 G5:2 Eb5:2 A5:2 | Bb5:6 r:2',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'brass', volume: 0.9 },
    leadAlt: { instrument: 'flute', volume: 1.1 },
    bass: { instrument: 'tuba', pattern: 'R...5...', register: 34 },
    comp: { instrument: 'horn', pattern: '..x...x.', register: 62, volume: 0.4 },
    arp: { instrument: 'glock', pattern: '0.1.2.1.', register: 82, volume: 0.25, pan: 0.35 },
    drums: { kick: 'x...x...', snare: 'x.gxx.gx' },
    fill: { kick: 'x...x...', snare: 'xgxgxxxx' },
  },

  // A troll stomp in C minor for the number wall: low clarinet, tuba and heavy feet.
  wall: {
    bpm: 108,
    volume: 0.88,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    swing: 0.2,
    tonic: 60,
    minor: true,
    sections: [
      {
        chords: 'Cm | Cm | Fm | G | Cm | Ab | Fm G | Cm',
        melody:
          'C4:2 Eb4 G4 C5:2 G4:2 | Ab4 G4 F4 Eb4 C4:4 | F4:2 Ab4 C5 F5:2 C5:2 | B4:2 D5 B4 G4:4 | ' +
          'Eb5:2 D5 C5 G4:2 C5:2 | Eb5:2 C5:2 Ab4:4 | F4:2 Ab4:2 G4:2 B4:2 | C5:4 r:4',
      },
      {
        chords: 'Ab | Eb | Fm | G | Ab | Eb | Fm G | Cm',
        melody:
          'C5 C5 Eb5:2 Ab5:4 | G5 F5 Eb5:2 Bb4:4 | Ab4 Bb4 C5:2 F5:2 Ab5:2 | G5:4 D5:4 | ' +
          'Ab5:2 G5:2 F5:2 Eb5:2 | G5:2 Eb5:2 Bb4:4 | C5:2 F5:2 D5:2 B4:2 | C5:6 r:2',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'clarinet', volume: 1.1 },
    leadAlt: { instrument: 'marimba', volume: 1.1 },
    bass: { instrument: 'tuba', pattern: 'R.5.R.5.', register: 36 },
    comp: { instrument: 'pizz', pattern: '..x...x.', register: 60, volume: 0.5 },
    arp: { instrument: 'celesta', pattern: '0.1.2.1.', register: 72, volume: 0.3, pan: 0.3 },
    drums: { kick: 'x...x...', lowtom: '..x...x.', clap: '....x...' },
    fill: { kick: 'x...x.x.', lowtom: 'x.x.xxxx' },
  },

  // A moonlit hop in G for the hundred garden: a kalimba skipping over plucked strings, with
  // crickets (the shaker) and a wood block for Momo's feet.
  garden: {
    bpm: 96,
    volume: 1.3,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    swing: 0.25,
    tonic: 67,
    sections: [
      {
        chords: 'G | Em | C | D | G | Em | C D | G',
        melody:
          'D5 G5:2 B5 D6:2 B5:2 | E5 G5:2 B5 E6:2 B5:2 | C5 E5:2 G5 C6:2 A5:2 | A5:2 F#5:2 D5:4 | ' +
          'D5 G5:2 B5 D6:2 E6:2 | D6:2 B5 G5 E5:4 | E5:2 G5:2 F#5:2 A5:2 | G5:4 r:4',
      },
      {
        chords: 'C | G | Am | D | C | G | Am D7 | G',
        melody:
          'E5:2 G5 C6:3 G5:2 | D5:2 G5 B5:3 G5:2 | C5 E5 A5:2 C6:2 A5:2 | A5:2 F#5:2 D5:2 F#5:2 | ' +
          'G5 A5 G5 E5 C5:2 E5:2 | D5 E5 D5 B4 G4:2 B4:2 | C5:2 E5:2 F#5:2 A5:2 | G5:6 r:2',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'kalimba', volume: 1.15 },
    leadAlt: { instrument: 'flute', volume: 0.95 },
    pad: { instrument: 'pad', centre: 62, volume: 0.55 },
    bass: { instrument: 'pizz', pattern: 'R..5R...', register: 43, volume: 1.1 },
    comp: { instrument: 'pizz', pattern: '..x...x.', register: 62, volume: 0.45, pan: -0.25 },
    arp: { instrument: 'harp', pattern: '0.2.1.3.', register: 71, volume: 0.35, pan: 0.3 },
    drums: { woodblock: 'x..x....', shaker: '..x...xx', triangle: '....x...' },
    fill: { woodblock: 'x..x.x.x', shaker: '..x...xx', triangle: '....x...' },
  },

  // A woodland work song in F for the beaver's bridge: a whistled tune to hum along to, a
  // marimba knocking like a mallet on logs from the first bar, and a soft tuba on the beat. The
  // wood block hammers along once a round is on; shaker, tambourine and a clarinet that answers
  // the whistle join for golden teeth and the last gap.
  bridge: {
    bpm: 106,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    swing: 0.18,
    tonic: 65,
    sections: [
      {
        chords: 'F | F | Bb | C | F | Dm | Bb C | F',
        melody:
          'C5 F5 A5:2 F5:2 A5:2 | C6:3 A5 F5:4 | D5 F5 Bb5:2 F5:2 Bb5:2 | G5:2 E5:2 C5:4 | ' +
          'C5 F5 A5:2 F5:2 A5:2 | D6:3 C6 A5:4 | Bb5:2 A5:2 G5:2 E5:2 | F5:6 r:2',
        counter:
          'r:8 | r:4 A4 C5 A4 F4 | r:8 | r:4 E4 G4 Bb4 G4 | ' +
          'r:8 | r:4 F4 A4 D5 A4 | r:8 | r:2 C5 A4 F4:2 r:2',
      },
      {
        chords: 'Bb | F | C | F | Bb | F | G7 C7 | F',
        melody:
          'D6:2 Bb5:2 F5:2 Bb5:2 | C6:2 A5:2 F5:4 | G5 A5 G5 E5 C5:2 E5:2 | F5:2 A5:2 C6:4 | ' +
          'D6:2 Bb5 D6 Bb5:2 F5:2 | C6:2 A5 C6 A5:2 F5:2 | B5:2 D6:2 Bb5:2 G5:2 | F5:4 r:4',
        counter:
          'F4:4 D4:4 | r:4 A4 C5 A4 F4 | E4:4 G4:4 | r:8 | ' +
          'F4:4 D4:4 | r:8 | D4:4 E4:4 | r:4 C5 A4 F4:2',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'whistle', volume: 0.95 },
    leadAlt: { instrument: 'flute', volume: 1.05 },
    counter: { instrument: 'clarinet', volume: 0.7, pan: -0.3 },
    bass: { instrument: 'tuba', pattern: 'R...5.R.', register: 41, volume: 0.85 },
    comp: { instrument: 'pizz', pattern: '..x...x.', register: 60, volume: 0.4, pan: 0.25 },
    arp: { instrument: 'marimba', pattern: '0.2.1.2.', register: 65, volume: 0.5, from: 0 },
    drums: {
      kick: 'x...x...',
      woodblock: '..x..xx.',
      shaker: 'x.xxx.xx',
      tambourine: '....x...',
    },
    fill: { kick: 'x...x.x.', woodblock: '..x.xxxx' },
  },

  // A weaving round in D for Tilda's loom: a thumb-piano tune that runs over and under itself
  // like a shuttle, harp ripples behind it and the loom's beater knocking on the wood block.
  // A flute answers and the tambourine joins for the golden shuttle and the festival ribbon.
  weaver: {
    bpm: 100,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    swing: 0.12,
    tonic: 62,
    sections: [
      {
        chords: 'D | Bm | G | A | D | Bm | G A | D',
        melody:
          'D5 F#5 A5 F#5 D5 F#5 A5:2 | B4 D5 F#5 D5 B4 D5 F#5:2 | G4 B4 D5 B4 G5:2 F#5 E5 | E5:2 C#5 E5 A5:4 | ' +
          'D5 F#5 A5 F#5 D5 F#5 A5:2 | B5:2 A5 F#5 D5:2 F#5:2 | G5:2 F#5 E5 E5:2 C#5:2 | D5:6 r:2',
        counter:
          'r:8 | r:4 F#4 A4 B4:2 | r:8 | r:4 E4 A4 C#5:2 | ' +
          'r:8 | r:4 F#4 A4 D5:2 | r:8 | r:2 A4 F#4 D4:2 r:2',
      },
      {
        chords: 'G | D | Em | A | G | D | Em A | D',
        melody:
          'B5:2 G5 B5 D6:2 B5:2 | A5:2 F#5 A5 D5:4 | G5 F#5 E5 G5 B5:2 G5:2 | A5:2 E5 C#5 E5:4 | ' +
          'B5:2 G5 B5 D6:2 B5:2 | A5 F#5 A5 D6 A5:2 F#5:2 | G5:2 E5:2 C#5:2 E5:2 | D5:4 r:4',
        counter:
          'D4:4 G4:4 | F#4:4 A4:4 | E4:4 G4:4 | r:4 C#4 E4 A4:2 | ' +
          'D4:4 G4:4 | r:8 | E4:4 C#4:4 | r:4 A4 F#4 D4:2',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'kalimba', volume: 1.15 },
    leadAlt: { instrument: 'clarinet', volume: 0.9 },
    counter: { instrument: 'flute', volume: 0.7, pan: -0.3 },
    bass: { instrument: 'pluckbass', pattern: 'R...5...', register: 38, volume: 0.85 },
    comp: { instrument: 'pizz', pattern: '..x...x.', register: 62, volume: 0.4, pan: 0.25 },
    arp: { instrument: 'harp', pattern: '0.1.2.1.', register: 66, volume: 0.5, from: 0 },
    drums: {
      kick: 'x...x...',
      woodblock: '..x...xx',
      shaker: 'x.x.x.xx',
      tambourine: '....x...',
    },
    fill: { kick: 'x...x.x.', woodblock: '..x.x.xx' },
  },

  // A travel song in G for packing the suitcase: a plucked tune over a train-track shaker, with
  // an accordion on the off-beats like a platform band. A round brings the brushes in; a golden
  // case or the last list adds the harp and a flute that answers.
  suitcase: {
    bpm: 116,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    swing: 0.12,
    tonic: 67,
    volume: 0.92,
    sections: [
      {
        chords: 'G | G | C | D | G | Em | Am D | G',
        melody:
          'B4 D5 G5:2 F#5 G5 D5:2 | B4:2 D5 B4 G4:4 | C5 E5 G5:2 E5 G5 C5:2 | D5:2 A4:2 D5:4 | ' +
          'B4 D5 G5:2 F#5 G5 D5:2 | E5:2 G5 E5 B4:4 | C5:2 E5 C5 D5:2 F#5:2 | G5:6 r:2',
        counter:
          'r:8 | r:4 G4 A4 B4 D5 | r:8 | r:4 F#4 A4 D5 A4 | ' +
          'r:8 | r:4 E4 G4 B4 G4 | r:8 | r:2 B4 D5 G4:2 r:2',
      },
      {
        chords: 'C | G | D | G | C | G | A7 D7 | G',
        melody:
          'E5:3 F#5 G5:2 E5:2 | D5:3 C5 B4:4 | A4 B4 C5 D5 F#5:2 A5:2 | G5:2 D5:2 B4:4 | ' +
          'E5:3 F#5 G5:2 A5:2 | B5:2 G5 A5 G5:2 D5:2 | C#5:2 E5:2 C5:2 A4:2 | G4:4 r:4',
        counter:
          'G4:4 E4:4 | r:4 G4 A4 B4 G4 | F#4:4 A4:4 | r:8 | ' +
          'G4:4 E4:4 | r:8 | E4:4 F#4:4 | r:4 B4 A4 G4:2',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'pluck', volume: 1.15 },
    leadAlt: { instrument: 'whistle', volume: 0.85 },
    counter: { instrument: 'flute', volume: 0.7, pan: -0.3 },
    bass: { instrument: 'pluckbass', pattern: 'R...5...', register: 43 },
    comp: { instrument: 'accordion', pattern: '..x...x.', register: 62, volume: 0.35, pan: 0.25 },
    arp: { instrument: 'harp', pattern: '0.1.2.1.', register: 74, volume: 0.35, pan: -0.25 },
    drums: { kick: 'x...x...', brush: '..x...x.', shaker: 'xgxgxgxg' },
    fill: { kick: 'x...x.x.', brush: '..x.xxxx' },
  },

  // A little overture in C for the puppets: a cheeky clarinet over plucked strings and a tuba, as
  // a small theatre band plays it. Brushes and a tambourine come in once the curtain is up, and an
  // accordion takes the tune the second time round.
  theatre: {
    bpm: 126,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    swing: 0.15,
    tonic: 60,
    sections: [
      {
        chords: 'C | C | Dm | G7 | C | A7 | Dm G7 | C',
        melody:
          'E5 G5 E5 C5 E5:2 G5:2 | C6:3 B5 G5:4 | F5 A5 F5 D5 F5:2 A5:2 | B5:3 A5 G5:4 | ' +
          'E5 G5 E5 C5 E5:2 G5:2 | C#6:3 B5 A5:4 | D6:2 C6:2 B5:2 G5:2 | C6:4 r:4',
        counter:
          'r:8 | r:4 E4 G4 C5 G4 | r:8 | r:4 D4 F4 B4 F4 | ' +
          'r:8 | r:4 E4 G4 C#5 A4 | r:8 | r:2 G4 E4 C4:2 r:2',
      },
      {
        chords: 'F | C | D7 | G7 | F | C | D7 G7 | C',
        melody:
          'A5:2 C6:2 A5:2 F5:2 | G5:2 E5 G5 C6:4 | F#5 A5 F#5 D5 F#5:2 A5:2 | G5:4 r:4 | ' +
          'A5:2 C6 A5 F5:2 C5:2 | E5:2 G5 E5 C5:4 | D5:2 F#5:2 G5:2 B5:2 | C6:6 r:2',
        counter:
          'C4:4 F4:4 | r:8 | D4:4 F#4:4 | r:2 B4 D5 B4 G4 F4 D4 | ' +
          'C4:4 F4:4 | r:8 | F#4:4 F4:4 | r:4 G4 E4 C4:2',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'clarinet', volume: 1.05 },
    leadAlt: { instrument: 'accordion', volume: 0.85 },
    counter: { instrument: 'marimba', volume: 0.7, pan: -0.3 },
    bass: { instrument: 'tuba', pattern: 'R...5...', register: 40, volume: 0.85 },
    comp: { instrument: 'pizz', pattern: '..x...x.', register: 62, volume: 0.45, pan: 0.25 },
    arp: { instrument: 'glock', pattern: '0...2...', register: 76, volume: 0.3, pan: 0.3 },
    drums: { kick: 'x...x...', brush: '..x...x.', tambourine: '..x...xx' },
    fill: { kick: 'x...x.x.', brush: '..x.xxxx' },
  },

  // A merry-go-round by night: a music-box waltz in Eb over a soft fairground organ. A round
  // brings the brushes in; the big wish adds a glockenspiel run and a flute that answers.
  fair: {
    bpm: 126,
    stepsPerBar: 6,
    stepsPerBeat: 2,
    tonic: 63,
    volume: 0.92,
    sections: [
      {
        chords: 'Eb | Eb | Ab | Bb7 | Eb | Cm | Fm Bb7 | Eb',
        melody:
          'Bb4:2 Eb5:2 G5:2 | F5:2 Eb5 D5 Eb5:2 | C5:2 Eb5:2 Ab5:2 | G5:2 F5:4 | ' +
          'Bb4:2 Eb5:2 G5:2 | Eb5:2 D5 C5 G5:2 | Ab5:2 F5 D5:2 F5 | Eb5:6',
        counter:
          'r:6 | r:2 G4 Bb4 G4:2 | r:6 | r:2 D4 F4 Ab4:2 | ' +
          'r:6 | r:2 Eb4 G4 C5:2 | r:6 | r:2 Bb4 G4 Eb4:2',
      },
      {
        chords: 'Ab | Eb | Bb7 | Eb | Ab | Gm Cm | F7 Bb7 | Eb',
        melody:
          'C6:2 Bb5 Ab5 C6:2 | Bb5:2 G5:4 | Ab5:2 F5 D5 Ab5:2 | G5:2 Eb5:4 | ' +
          'C6:2 Bb5 Ab5 C6:2 | D6:2 Bb5 G5:2 Eb5 | A5:2 F5 Ab5:2 D5 | Eb5:4 r:2',
        counter:
          'Eb4:3 C4:3 | r:6 | D4:3 F4:3 | r:2 G4 Bb4 G4:2 | ' +
          'Eb4:3 C4:3 | r:6 | C4:3 D4:3 | r:2 Bb4 G4 Eb4:2',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'musicbox', volume: 1.1 },
    leadAlt: { instrument: 'whistle', volume: 0.75 },
    counter: { instrument: 'flute', volume: 0.65, pan: -0.3 },
    bass: { instrument: 'pluckbass', pattern: 'R.....', register: 39, volume: 0.9 },
    comp: { instrument: 'organ', pattern: '..x.x.', register: 63, volume: 0.3, pan: 0.25 },
    arp: { instrument: 'glock', pattern: '0.1.2.', register: 79, volume: 0.25, pan: -0.25 },
    drums: { kick: 'x.....', brush: '..x.x.', triangle: '....x.' },
    fill: { kick: 'x.....', brush: '..x.xx' },
  },

  // A postman's canter in G: a flute hums the round over a plucked bass, a post horn answers, and
  // the hooves of the old mail coach still trot along on a woodblock.
  post: {
    bpm: 138,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    swing: 0.08,
    tonic: 67,
    sections: [
      {
        chords: 'G | G | C | G | Em | Am | D7 | G',
        melody:
          'D5:2 G5 A5 B5:2 G5:2 | B5:3 A5 G5:4 | E5:2 G5 E5 C5:2 E5:2 | D5:6 r:2 | ' +
          'G5:2 B5 A5 G5:2 E5:2 | A5:2 C6 B5 A5:4 | F#5 G5 A5 F#5 D5:2 E5 F#5 | G5:6 r:2',
        counter:
          'r:8 | r:4 D4 G4 B4 G4 | r:8 | r:2 G4 G4 D5:4 | ' +
          'r:8 | r:4 E4 A4 C5 A4 | r:8 | r:2 G4 G4 D5:2 B4:2',
      },
      {
        chords: 'C | G | A7 | D | C | G | Am D7 | G',
        melody:
          'E5:2 G5:2 C6:4 | B5 A5 G5 B5 D5:4 | C#5:2 E5:2 A5:4 | F#5 E5 D5 F#5 A5:4 | ' +
          'G5 E5 G5 A5 C6:4 | B5:2 G5:2 D5:4 | E5 A5 C6 A5 F#5:2 A5:2 | G5:4 r:4',
        counter:
          'r:4 G4 C5 E5 C5 | r:8 | r:4 A4 E5 C#5 A4 | r:8 | ' +
          'r:4 G4 C5 E5 C5 | r:8 | r:8 | r:2 G4 G4 D5:4',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'flute', volume: 1 },
    leadAlt: { instrument: 'clarinet', volume: 0.95 },
    counter: { instrument: 'horn', volume: 0.55, pan: -0.3 },
    bass: { instrument: 'pluckbass', pattern: 'R...5.R.', register: 38 },
    comp: { instrument: 'pluck', pattern: '..x...x.', register: 60, volume: 0.45, pan: 0.3 },
    arp: { instrument: 'glock', pattern: '0.2.1.3.', register: 76, volume: 0.28, pan: 0.25 },
    drums: { kick: 'x...x...', brush: '..x...x.', woodblock: 'x.xxx.xx' },
    fill: { kick: 'x...x.x.', brush: '..x.xxxx' },
  },

  // The Calendar House has a music box for a clock: a waltz in A that turns like a wheel, with a
  // woodblock ticking under it and a clarinet that yawns through the second round.
  calendar: {
    bpm: 138,
    volume: 1.3,
    stepsPerBar: 6,
    stepsPerBeat: 2,
    tonic: 69,
    sections: [
      {
        chords: 'A | E7 | A | D | A | F#m | Bm E7 | A',
        melody:
          'E5:2 A5:2 C#6:2 | B5:3 G#5 E5:2 | C#5:2 E5:2 A5:2 | F#5:4 E5 D5 | ' +
          'C#5:2 E5 A5 C#6:2 | A5:3 F#5 C#5:2 | D5:2 F#5 G#5:2 B5 | A5:4 r:2',
      },
      {
        chords: 'D | A | E7 | A | D | A | B7 | E7',
        melody:
          'F#5 G#5 A5 F#5 D5:2 | E5 F#5 E5 C#5 A4:2 | G#4 B4 D5 F#5 E5:2 | C#5:4 E5:2 | ' +
          'F#5 G#5 A5 B5 A5:2 | C#6:2 A5 E5:3 | D#5:2 F#5:2 A5:2 | G#5:4 E5:2',
      },
    ],
    form: [0, 1, 0],
    lead: { instrument: 'celesta', volume: 1.15 },
    leadAlt: { instrument: 'clarinet', volume: 1 },
    bass: { instrument: 'pluckbass', pattern: 'R.....', register: 38 },
    comp: { instrument: 'pluck', pattern: '..x.x.', register: 62, volume: 0.42, pan: 0.25 },
    arp: { instrument: 'harp', pattern: '012321', register: 69, volume: 0.4, pan: -0.3 },
    drums: { woodblock: 'x.g.g.', triangle: 'x.....' },
    fill: { woodblock: 'x.xxx.', triangle: 'x.....' },
  },

  // A morning on the hill, F major: a wooden flute skips along over a plucked guitar, and a
  // whistle calls from the next meadow. The big order brings the tambourine in.
  pasture: {
    bpm: 104,
    stepsPerBar: 8,
    stepsPerBeat: 2,
    tonic: 65,
    volume: 0.95,
    sections: [
      {
        chords: 'F | Bb | F | C7 | F | Bb | Gm C7 | F',
        melody:
          'C5 F5:2 A5 G5 F5 C5:2 | D5 F5:2 Bb5 A5 F5 D5:2 | C5 F5 A5:2 C6:2 A5:2 | G5:3 E5 C5:4 | ' +
          'C5 F5:2 A5 G5 F5 C5:2 | D5 F5:2 Bb5 D6 Bb5 F5:2 | G5 Bb5 A5 G5 E5:2 G5:2 | F5:6 r:2',
        counter:
          'r:8 | r:4 F4:2 D4:2 | r:8 | r:4 E4 G4 Bb4:2 | ' +
          'r:8 | r:4 F4:2 Bb4:2 | Bb4:4 E4:4 | r:2 A4 C5 F4:4',
      },
      {
        chords: 'Dm | Bb | F | C | Dm | Bb | C7 | F',
        melody:
          'A5:2 F5 D5 A5:2 F5:2 | Bb5:2 A5 G5 F5:4 | C6:2 A5 F5 C5:2 F5:2 | E5 G5:2 E5 C5:4 | ' +
          'D5 E5 F5 A5 D6:2 A5:2 | Bb5 A5 G5 F5 D5:4 | E5 G5 Bb5:2 A5 G5 E5:2 | F5:4 r:4',
        counter:
          'F4:4 A4:4 | r:8 | A4:4 C5:4 | r:4 G4 E4 C4:2 | ' +
          'F4:4 A4:4 | r:8 | G4:4 Bb4:4 | r:2 A4 C5 F4:4',
      },
    ],
    form: [0, 0, 1, 0],
    lead: { instrument: 'flute', volume: 1 },
    leadAlt: { instrument: 'whistle', volume: 0.7 },
    counter: { instrument: 'clarinet', volume: 0.55, pan: -0.3 },
    bass: { instrument: 'pluckbass', pattern: 'R...5...', register: 41, volume: 0.9 },
    comp: { instrument: 'pluck', pattern: '..x.x.x.', register: 60, volume: 0.42, pan: 0.3 },
    arp: { instrument: 'kalimba', pattern: '0.2.1.3.', register: 72, volume: 0.35, pan: -0.25 },
    drums: { kick: 'x...x...', brush: '..x...x.', tambourine: '...x...x' },
    fill: { kick: 'x...x.x.', brush: '..x.xxx.' },
  },
};

const compiled = new Map<ThemeName, CompiledTheme>();

/** A theme parsed once and then reused. */
export function theme(name: ThemeName): CompiledTheme {
  let entry = compiled.get(name);
  if (!entry) {
    entry = compileTheme(THEMES[name]);
    compiled.set(name, entry);
  }
  return entry;
}
