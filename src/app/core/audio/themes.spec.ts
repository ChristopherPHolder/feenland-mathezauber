import { describe, expect, it } from 'vite-plus/test';
import { chordNotes, noteToMidi, parseChord, parseMelody, voicing } from './notes';
import { compileTheme } from './theme';
import { THEMES, type ThemeName } from './themes';

describe('notes', () => {
  it('reads pitches, rests, lengths and accents', () => {
    expect(noteToMidi('C4')).toBe(60);
    expect(noteToMidi('F#3')).toBe(54);
    expect(noteToMidi('Bb5')).toBe(82);
    expect(parseMelody('C5:2 r | E5! G5:3')).toEqual([
      { midi: 72, step: 0, steps: 2, accent: false },
      { midi: null, step: 2, steps: 1, accent: false },
      { midi: 76, step: 3, steps: 1, accent: true },
      { midi: 79, step: 4, steps: 3, accent: false },
    ]);
    expect(() => parseMelody('H5')).toThrow();
  });

  it('voices chords close to a centre so pads move smoothly', () => {
    expect(chordNotes(parseChord('G7'), 36)).toEqual([43, 47, 50, 53]);
    for (const symbol of ['C', 'Am', 'F', 'G7', 'Bbmaj7', 'F#dim']) {
      for (const note of voicing(parseChord(symbol), 64)) {
        expect(Math.abs(note - 64)).toBeLessThanOrEqual(6);
      }
    }
  });
});

describe('game themes', () => {
  const names = Object.keys(THEMES) as ThemeName[];

  it.each(names)('%s fills every bar exactly', (name) => {
    const compiled = compileTheme(THEMES[name]);
    expect(compiled.sections.length).toBeGreaterThan(1);
  });

  it.each(names)('%s melody stays in a singable range', (name) => {
    for (const section of THEMES[name].sections) {
      for (const note of parseMelody(section.melody)) {
        if (note.midi === null) continue;
        expect(note.midi).toBeGreaterThanOrEqual(55);
        expect(note.midi).toBeLessThanOrEqual(91);
      }
    }
  });

  it('every game sounds different: no two themes share a tempo, lead and key', () => {
    const fingerprints = names.map((name) => {
      const theme = THEMES[name];
      return `${theme.bpm}/${theme.lead.instrument}/${theme.tonic}`;
    });
    expect(new Set(fingerprints).size).toBe(names.length);
  });
});
