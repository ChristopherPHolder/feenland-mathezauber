import type { Drum, Instrument } from './synth';
import { MelodyNote, melodySteps, parseChord, parseMelody, type Chord } from './notes';

/**
 * A game's tune, written as data. Each section has chords per bar (`|` between bars, a space
 * splits a bar between two chords) and a melody line (see `parseMelody`). The band plays the
 * sections in `form` order and loops; layers join as the game's intensity rises:
 *
 * - intensity 0 (menus, calm moments): melody, bass and pad
 * - intensity 1 (playing): adds the drums and the chord stabs
 * - intensity 2 (a streak, the last stretch): adds the arpeggio and the counter melody
 */
export interface Theme {
  readonly bpm: number;
  /** Grid steps in a bar: 8 = eighth notes in 4/4, 6 = eighths in 3/4 or 6/8, 12 = 12/8. */
  readonly stepsPerBar: number;
  /** Grid steps per counted beat, so `bpm` means beats: 2 for 4/4 eighths, 3 for 6/8. */
  readonly stepsPerBeat: number;
  /** Delays every second step by this share of a step (0.33 is a light shuffle). */
  readonly swing?: number;
  /** Tonic as a midi note near middle C; fanfares are played in this key. */
  readonly tonic: number;
  readonly minor?: boolean;
  /** Evens out loudness between themes (1 = as written). */
  readonly volume?: number;
  readonly sections: readonly ThemeSection[];
  readonly form: readonly number[];
  readonly lead: Voice;
  /** Plays the melody on every second time through the form, for variety. */
  readonly leadAlt?: Voice;
  readonly counter?: Voice;
  readonly bass: PatternVoice;
  readonly comp?: PatternVoice;
  readonly arp?: PatternVoice;
  readonly pad?: Voice & { readonly centre: number };
  /** One step string per drum, `stepsPerBar` long: `x` hit, `X` accent, `g` ghost, `.` rest. */
  readonly drums?: Partial<Record<Drum, string>>;
  /** Drums for the last bar of each section, instead of `drums`. */
  readonly fill?: Partial<Record<Drum, string>>;
  /** The intensity the drums join at (default 1). */
  readonly drumsFrom?: number;
}

export interface ThemeSection {
  readonly chords: string;
  readonly melody: string;
  readonly counter?: string;
}

export interface Voice {
  readonly instrument: Instrument;
  readonly volume?: number;
  readonly pan?: number;
  /** Semitones added to every note. */
  readonly shift?: number;
  /** The intensity this voice joins at (defaults: counter and arp 2, comp 1, the rest 0). */
  readonly from?: number;
}

export interface PatternVoice extends Voice {
  /**
   * One character per step. Bass: `R` root, `5` fifth, `3` third, `O` octave, `-` hold.
   * Comp: `x` short chord, `X` held chord, `-` hold. Arp: `0`–`5` chord tone, `-` hold.
   */
  readonly pattern: string;
  /** Bass: the lowest note allowed; comp/arp: the centre of the voicing. */
  readonly register: number;
}

/** A theme ready to play: chords and notes parsed and checked once. */
export interface CompiledTheme {
  readonly theme: Theme;
  readonly sections: readonly CompiledSection[];
}

export interface CompiledSection {
  readonly bars: number;
  /** Chord sounding on each step of the section. */
  readonly chordAt: readonly Chord[];
  /** Steps where a new chord starts. */
  readonly chordStarts: ReadonlySet<number>;
  readonly melody: ReadonlyMap<number, MelodyNote>;
  readonly counter: ReadonlyMap<number, MelodyNote>;
}

const byStep = (notes: readonly MelodyNote[]) =>
  new Map(notes.filter((note) => note.midi !== null).map((note) => [note.step, note]));

/** Parses and checks a theme. Throws when a line does not fill its section exactly. */
export function compileTheme(theme: Theme): CompiledTheme {
  const per = theme.stepsPerBar;
  for (const [name, voice] of [
    ['bass', theme.bass],
    ['comp', theme.comp],
    ['arp', theme.arp],
  ] as const) {
    if (voice && voice.pattern.length !== per) {
      throw new Error(`${name} pattern is ${voice.pattern.length} steps, bar is ${per}`);
    }
  }
  for (const [drum, line] of Object.entries({ ...theme.drums, ...theme.fill })) {
    if (line && line.length !== per) throw new Error(`${drum} line is not ${per} steps`);
  }
  const sections = theme.sections.map((section, index) => {
    const bars = section.chords.split('|').map((bar) => bar.trim().split(/\s+/));
    const chordAt: Chord[] = [];
    const chordStarts = new Set<number>();
    bars.forEach((symbols, bar) => {
      const share = per / symbols.length;
      if (!Number.isInteger(share)) throw new Error(`Section ${index} bar ${bar} splits unevenly`);
      symbols.forEach((symbol, i) => {
        const chord = parseChord(symbol);
        chordStarts.add(bar * per + i * share);
        for (let s = 0; s < share; s++) chordAt.push(chord);
      });
    });
    const total = bars.length * per;
    const melody = parseMelody(section.melody);
    if (melodySteps(melody) !== total) {
      throw new Error(`Section ${index} melody is ${melodySteps(melody)} steps, not ${total}`);
    }
    const counter = section.counter ? parseMelody(section.counter) : [];
    if (section.counter && melodySteps(counter) !== total) {
      throw new Error(`Section ${index} counter is ${melodySteps(counter)} steps, not ${total}`);
    }
    return {
      bars: bars.length,
      chordAt,
      chordStarts,
      melody: byStep(melody),
      counter: byStep(counter),
    };
  });
  for (const index of theme.form) {
    if (!sections[index]) throw new Error(`Form names missing section ${index}`);
  }
  return { theme, sections };
}
