import { noteToMidi, parseChord, type Chord } from './notes';
import type { Recorded } from './recorded';

/**
 * A game's music, written out for a small band of real instruments. Every section says who plays
 * what, so a tune can start with one harp and end with everybody.
 *
 * How busy the game is decides who joins in (`from`): 0 in menus and calm moments, 1 while
 * playing, 2 on a streak or in the last stretch. At 0 the music must already be complete.
 */
export interface Score {
  readonly bpm: number;
  /** Grid steps in a bar and per counted beat: 8 and 2 for eighths in 4/4, 6 and 3 for 6/8. */
  readonly stepsPerBar: number;
  readonly stepsPerBeat: number;
  /** Delays every second step by this share of a step (0.33 is a light shuffle). */
  readonly swing?: number;
  /** Tonic as a midi note near middle C; fanfares are played in this key. */
  readonly tonic: number;
  readonly minor?: boolean;
  /** Evens out the loudness between the games. */
  readonly volume?: number;
  /** The players, by name. */
  readonly parts: Readonly<Record<string, Part>>;
  readonly drums?: Readonly<Record<string, DrumPart>>;
  readonly sections: Readonly<Record<string, Section>>;
  /** Played once, before `form`. */
  readonly intro?: readonly string[];
  /** The sections in order; loops. */
  readonly form: readonly string[];
}

export interface Part {
  readonly instrument: Recorded;
  /**
   * - `line`: plays what a section writes for it, and rests otherwise
   * - `bass`, `chords`, `arp`: play `pattern` on the section's chords, or a line if there is one
   * - `pad`: holds every chord
   */
  readonly as: 'line' | 'bass' | 'chords' | 'arp' | 'pad';
  /**
   * One character per step, `|` between bars (the bars take turns); `-` holds, `.` rests.
   * Bass: `R` root, `3`, `5`, `7`, `O` octave, `a` leads into the next chord. Chords: `x`, `X`
   * strong, `o` soft. Arp: `0`–`7`, the chord's notes from the bottom.
   */
  readonly pattern?: string;
  /** Bass: the lowest note. Chords, arp and pad: the middle of the chord. */
  readonly at?: number;
  readonly volume?: number;
  readonly pan?: number;
  /** Extra room around the instrument, 0 to 1: far away players sound softer than quiet ones. */
  readonly space?: number;
  /** Takes the edge off a bright instrument: nothing above this frequency, in Hz. */
  readonly mellow?: number;
  readonly from?: 0 | 1 | 2;
  /** The last level it plays at. */
  readonly until?: 0 | 1 | 2;
  /** Slurs a line's notes together. */
  readonly legato?: boolean;
  /** Seconds between the notes of a chord, like a hand over strings. */
  readonly strum?: number;
  /** Seconds to swell into each note. */
  readonly attack?: number;
}

export interface DrumPart {
  readonly drum: Recorded;
  /** `x` hit, `X` strong, `o` soft, `g` ghost, `.` rest; `|` between bars that take turns. */
  readonly pattern: string;
  readonly volume?: number;
  readonly pan?: number;
  readonly space?: number;
  /** Default 1: menus have no drums. */
  readonly from?: 0 | 1 | 2;
  /** Semitones up or down. */
  readonly tune?: number;
}

export interface Section {
  /** Chords per bar, `|` between bars; a space splits a bar evenly. `C/E` puts E in the bass. */
  readonly chords: string;
  /** 1 is normal; softer or louder sections make the piece breathe. */
  readonly dynamics?: number;
  /** What a part plays here: a line, another pattern, or `''` to rest. */
  readonly play?: Readonly<Record<string, string>>;
  /** Another drum pattern here, or `''` to rest. `'all'` names every drum without its own. */
  readonly drums?: Readonly<Record<string, string>>;
}

export interface LineNote {
  readonly step: number;
  readonly steps: number;
  readonly pitches: readonly number[];
  readonly accent: boolean;
  /** Follows the note before without a gap. */
  readonly joined: boolean;
}

export interface CompiledSection {
  readonly bars: number;
  readonly dynamics: number;
  readonly chordAt: readonly Chord[];
  /** Length in steps of the chord that starts on a step. */
  readonly chordStarts: ReadonlyMap<number, number>;
  readonly lines: ReadonlyMap<string, ReadonlyMap<number, LineNote>>;
  /** Pattern bars per part and per drum. */
  readonly patterns: ReadonlyMap<string, readonly string[]>;
  readonly hits: ReadonlyMap<string, readonly string[]>;
  /** The melody's lowest and highest note per part, to shape phrases. */
  readonly spans: ReadonlyMap<string, readonly [number, number]>;
}

export interface CompiledScore {
  readonly score: Score;
  readonly sections: ReadonlyMap<string, CompiledSection>;
  readonly instruments: ReadonlySet<Recorded>;
}

const WRITTEN = /[A-G][#b]?-?\d/;

/** Parses `"E5:2 D5 r:2 C4+E4:4!"`: `+` stacks notes, `:` gives steps, `!` accents, `r` rests. */
export function parseLine(line: string): { notes: LineNote[]; steps: number } {
  const notes: LineNote[] = [];
  let step = 0;
  let joined = false;
  for (const token of line.split(/\s+/)) {
    if (!token || token === '|') continue;
    const accent = token.endsWith('!');
    const [pitch, length = '1'] = (accent ? token.slice(0, -1) : token).split(':');
    const steps = Number(length);
    if (!Number.isFinite(steps) || steps <= 0) throw new Error(`Bad length in "${token}"`);
    if (pitch === 'r') {
      joined = false;
    } else {
      const pitches = pitch.split('+').map((name) => {
        const midi = noteToMidi(name);
        if (midi === undefined) throw new Error(`Bad pitch in "${token}"`);
        return midi;
      });
      notes.push({ step, steps, pitches, accent, joined });
      joined = true;
    }
    step += steps;
  }
  return { notes, steps: step };
}

function patternBars(name: string, pattern: string, per: number) {
  const bars = pattern.split('|').map((bar) => bar.trim());
  for (const bar of bars) {
    if (bar.length !== per) throw new Error(`${name}: "${bar}" is not ${per} steps`);
  }
  return bars;
}

function compileSection(score: Score, name: string, section: Section): CompiledSection {
  const per = score.stepsPerBar;
  const bars = section.chords.split('|').map((bar) => bar.trim().split(/\s+/));
  const total = bars.length * per;
  const chordAt: Chord[] = [];
  const starts: number[] = [];
  bars.forEach((symbols, bar) => {
    const share = per / symbols.length;
    if (!Number.isInteger(share)) throw new Error(`${name}: bar ${bar + 1} splits unevenly`);
    for (const symbol of symbols) {
      // `%` keeps the chord of the bar before.
      const chord = symbol === '%' ? chordAt[chordAt.length - 1] : parseChord(symbol);
      if (symbol !== '%') starts.push(chordAt.length);
      for (let s = 0; s < share; s++) chordAt.push(chord);
    }
  });
  const chordStarts = new Map(starts.map((at, i) => [at, (starts[i + 1] ?? total) - at]));
  const lines = new Map<string, ReadonlyMap<number, LineNote>>();
  const spans = new Map<string, readonly [number, number]>();
  const patterns = new Map<string, readonly string[]>();
  for (const key of Object.keys(section.play ?? {})) {
    if (!score.parts[key]) throw new Error(`${name}: nobody is called ${key}`);
  }
  for (const [key, part] of Object.entries(score.parts)) {
    const written = section.play?.[key];
    if (written === '') continue;
    if (written && WRITTEN.test(written)) {
      const { notes, steps } = parseLine(written);
      if (steps !== total) throw new Error(`${name}: ${key} has ${steps} steps, not ${total}`);
      lines.set(key, new Map(notes.map((note) => [note.step, note])));
      const tops = notes.map((note) => Math.max(...note.pitches));
      spans.set(key, [Math.min(...tops), Math.max(...tops)]);
    } else if (part.as !== 'line' && part.as !== 'pad') {
      const pattern = written ?? part.pattern;
      if (pattern) patterns.set(key, patternBars(`${name}: ${key}`, pattern, per));
    } else if (part.as === 'pad') {
      patterns.set(key, []);
    } else if (written) {
      throw new Error(`${name}: ${key} plays lines, not patterns`);
    }
  }
  const hits = new Map<string, readonly string[]>();
  for (const [key, part] of Object.entries(score.drums ?? {})) {
    const pattern = section.drums?.[key] ?? section.drums?.['all'] ?? part.pattern;
    if (pattern) hits.set(key, patternBars(`${name}: ${key}`, pattern, per));
  }
  return {
    bars: bars.length,
    dynamics: section.dynamics ?? 1,
    chordAt,
    chordStarts,
    lines,
    patterns,
    hits,
    spans,
  };
}

/** Parses and checks a score. Throws when a line does not fill its section exactly. */
export function compileScore(score: Score): CompiledScore {
  const sections = new Map(
    Object.entries(score.sections).map(([name, section]) => [
      name,
      compileSection(score, name, section),
    ]),
  );
  for (const name of [...(score.intro ?? []), ...score.form]) {
    if (!sections.has(name)) throw new Error(`The form names a missing section, ${name}`);
  }
  if (!score.form.length) throw new Error('A score needs a form');
  const instruments = new Set<Recorded>([
    ...Object.values(score.parts).map((part) => part.instrument),
    ...Object.values(score.drums ?? {}).map((part) => part.drum),
  ]);
  return { score, sections, instruments };
}

const compiled = new WeakMap<Score, CompiledScore>();

/** A score compiled once and then reused. */
export function compiledScore(score: Score): CompiledScore {
  let entry = compiled.get(score);
  if (!entry) compiled.set(score, (entry = compileScore(score)));
  return entry;
}
