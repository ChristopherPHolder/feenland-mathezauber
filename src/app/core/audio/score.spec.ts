import { describe, expect, it } from 'vite-plus/test';
import { bassNote, tones } from './ensemble';
import { parseChord } from './notes';
import { compileScore, parseLine, type Score } from './score';
import { checkScore } from './score-check';

const SMALL: Score = {
  bpm: 100,
  stepsPerBar: 4,
  stepsPerBeat: 2,
  tonic: 60,
  parts: {
    tune: { instrument: 'clarinet', as: 'line' },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R-5-' },
  },
  drums: { shaker: { drum: 'eggshaker', pattern: 'x.x.' } },
  sections: { A: { chords: 'C | % | F G', play: { tune: 'E4:4 | r:4 | A4:2 G4:2' } } },
  form: ['A'],
};

describe('scores', () => {
  it('reads lines with rests, chords, lengths and accents', () => {
    expect(parseLine('E5:2 r C4+E4:3! | D4')).toEqual({
      steps: 7,
      notes: [
        { step: 0, steps: 2, pitches: [76], accent: false, joined: false },
        { step: 3, steps: 3, pitches: [60, 64], accent: true, joined: false },
        { step: 6, steps: 1, pitches: [62], accent: false, joined: true },
      ],
    });
    expect(() => parseLine('H4')).toThrow();
    expect(() => parseLine('C4:0')).toThrow();
  });

  it('holds a chord over a repeat sign and knows who has to be loaded', () => {
    const { sections, instruments } = compileScore(SMALL);
    const section = sections.get('A')!;
    expect(section.bars).toBe(3);
    expect([...section.chordStarts]).toEqual([
      [0, 8],
      [8, 2],
      [10, 2],
    ]);
    expect([...instruments]).toEqual(['clarinet', 'bass', 'eggshaker']);
  });

  it('refuses a line that does not fill its section, an unknown player or section', () => {
    const wrong = (change: Partial<Score>) => () => compileScore({ ...SMALL, ...change });
    expect(wrong({ sections: { A: { chords: 'C', play: { tune: 'E4:3' } } } })).toThrow('3 steps');
    expect(wrong({ sections: { A: { chords: 'C', play: { flute: 'E4:4' } } } })).toThrow('flute');
    expect(wrong({ sections: { A: { chords: 'C', play: { bass: 'R-' } } } })).toThrow('4 steps');
    expect(wrong({ form: ['A', 'B'] })).toThrow('missing section');
  });

  it('voices chords near their centre and walks the bass into the next chord', () => {
    for (const symbol of ['C', 'F#m7b5', 'Bbmaj9', 'G13']) {
      const notes = tones(parseChord(symbol), 60);
      expect(notes.length).toBeLessThanOrEqual(4);
      for (const note of notes) expect(Math.abs(note - 60)).toBeLessThanOrEqual(8);
    }
    const [c, f, slash] = ['C', 'F', 'C/E'].map(parseChord);
    expect(bassNote('R', c, f, 36)).toBe(36);
    expect(bassNote('5', c, f, 36)).toBe(43);
    expect(bassNote('a', c, f, 36)).toBe(40);
    expect(bassNote('R', slash, f, 36)).toBe(40);
  });

  it('hears wrong notes on paper', () => {
    expect(checkScore(SMALL)).toEqual([]);
    const rub = { A: { chords: 'C', play: { tune: 'F4:4' } } };
    expect(checkScore({ ...SMALL, sections: rub })).toHaveLength(1);
    const shrill = { A: { chords: 'C', play: { tune: 'E7:4' } } };
    expect(checkScore({ ...SMALL, sections: shrill })[0]).toContain('E7');
  });
});
