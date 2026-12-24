import { describe, expect, it } from 'vite-plus/test';
import { chordNotes, noteToMidi, parseChord, parseMelody, voicing } from './notes';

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
