/** Pitch and chord helpers for the synthesised music. Pure, so the specs can check every theme. */

const LETTERS: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** `C4` → 60, `F#3` → 54, `Bb5` → 82. Returns undefined for anything else. */
export function noteToMidi(name: string): number | undefined {
  const match = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!match) return undefined;
  const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
  return LETTERS[match[1]] + accidental + (Number(match[3]) + 1) * 12;
}

export interface MelodyNote {
  /** Midi note, or null for a rest. */
  readonly midi: number | null;
  /** Start, in steps from the beginning of the phrase. */
  readonly step: number;
  /** Length in steps. */
  readonly steps: number;
  /** Accent (`!` suffix) plays the note louder. */
  readonly accent: boolean;
}

/**
 * Parses a melody line like `"E5:2 D5 C5:2 r:2 G5:4!"`: pitch, then `:steps` (default 1),
 * `r` for a rest and a trailing `!` for an accent. `|` bar lines are ignored, so lines can be
 * written bar by bar.
 */
export function parseMelody(line: string): MelodyNote[] {
  const notes: MelodyNote[] = [];
  let step = 0;
  for (const token of line.split(/\s+/)) {
    if (!token || token === '|') continue;
    const accent = token.endsWith('!');
    const [pitch, length = '1'] = (accent ? token.slice(0, -1) : token).split(':');
    const steps = Number(length);
    if (!Number.isFinite(steps) || steps <= 0) throw new Error(`Bad length in "${token}"`);
    const midi = pitch === 'r' ? null : noteToMidi(pitch);
    if (midi === undefined) throw new Error(`Bad pitch in "${token}"`);
    notes.push({ midi, step, steps, accent });
    step += steps;
  }
  return notes;
}

/** Total length of a parsed melody in steps. */
export const melodySteps = (notes: readonly MelodyNote[]) =>
  notes.reduce((total, note) => Math.max(total, note.step + note.steps), 0);

const QUALITIES: Readonly<Record<string, readonly number[]>> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  '7': [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  '6': [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  dim: [0, 3, 6],
  dim7: [0, 3, 6, 9],
  aug: [0, 4, 8],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  add9: [0, 4, 7, 14],
  '9': [0, 4, 7, 10, 14],
  m9: [0, 3, 7, 10, 14],
  maj9: [0, 4, 7, 11, 14],
  '69': [0, 4, 7, 9, 14],
  m11: [0, 3, 7, 10, 17],
  '13': [0, 4, 10, 14, 21],
  '7sus4': [0, 5, 7, 10],
  '9sus4': [0, 5, 7, 10, 14],
  '7b9': [0, 4, 7, 10, 13],
  m7b5: [0, 3, 6, 10],
  mmaj7: [0, 3, 7, 11],
  madd9: [0, 3, 7, 14],
};

export interface Chord {
  /** Pitch class of the root, 0 = C. */
  readonly root: number;
  /** Intervals above the root. */
  readonly intervals: readonly number[];
  /** Pitch class in the bass when it is not the root: `C/E`. */
  readonly bass?: number;
}

/** `Am`, `G7`, `Fmaj7`, `C/E`, `F#dim`… Throws on an unknown symbol so a typo fails the specs. */
export function parseChord(symbol: string): Chord {
  const [name, below] = symbol.split('/');
  if (below) return { ...parseChord(name), bass: parseChord(below).root };
  const match = /^([A-G])([#b]?)(.*)$/.exec(name);
  const intervals = match ? QUALITIES[match[3]] : undefined;
  if (!match || !intervals) throw new Error(`Unknown chord "${symbol}"`);
  const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
  return { root: (LETTERS[match[1]] + accidental + 12) % 12, intervals };
}

/** The chord's notes stacked from the lowest root at or above `floor`. */
export function chordNotes(chord: Chord, floor: number): number[] {
  const root = floor + ((chord.root - floor + 120) % 12);
  return chord.intervals.map((interval) => root + interval);
}

/**
 * A close voicing near `centre`: every chord tone folded into the octave around it, so pads and
 * stabs move smoothly from chord to chord instead of jumping with the root.
 */
export function voicing(chord: Chord, centre: number): number[] {
  return chord.intervals
    .map((interval) => {
      const pitchClass = (chord.root + interval) % 12;
      let note = centre - 6 + ((pitchClass - (centre - 6) + 120) % 12);
      if (note > centre + 6) note -= 12;
      return note;
    })
    .sort((a, b) => a - b);
}

/** The root of the chord in the bass register (between `floor` and `floor + 11`). */
export const bassRoot = (chord: Chord, floor: number) => floor + ((chord.root - floor + 120) % 12);
