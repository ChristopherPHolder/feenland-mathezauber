import { describe, expect, it } from 'vite-plus/test';
import { drumSong, SONG_BARS, STEPS } from './drum-songs';

const LEVELS = Array.from({ length: 20 }, (_, index) => index + 1);
const MAJOR = [0, 2, 4, 5, 7, 9, 11];

describe('the drum songs', () => {
  it('gives every level a song of its own', () => {
    const tunes = LEVELS.map((level) => JSON.stringify([...drumSong(level).tune]));
    expect(new Set(tunes).size).toBe(20);
  });

  it.each(LEVELS)('song %i fits its bars, its key and its chords, and comes home', (level) => {
    const { root, chords, tune, low } = drumSong(level);
    expect(chords).toHaveLength(SONG_BARS);
    expect(low).toMatch(/^x[x.]{7}$/);
    const inKey = (midi: number) => MAJOR.includes((((midi - root) % 12) + 12) % 12);
    let end = 0;
    for (const [step, { midi, steps }] of tune) {
      expect(step).toBeGreaterThanOrEqual(end);
      end = step + steps;
      expect(inKey(midi)).toBe(true);
      // Within the flute's reach and never shrill.
      expect(midi).toBeGreaterThanOrEqual(57);
      expect(midi).toBeLessThanOrEqual(82);
      if (step % 4) continue;
      const chord = chords[Math.floor(step / STEPS)];
      expect(
        chord.intervals.map((interval) => (chord.root + interval) % 12),
        `step ${step}`,
      ).toContain(midi % 12);
    }
    expect(end).toBeLessThanOrEqual(SONG_BARS * STEPS);
    for (const chord of chords)
      for (const interval of chord.intervals) expect(inKey(chord.root + interval)).toBe(true);
    expect([...tune.values()].at(-1)!.midi % 12).toBe(root % 12);
  });
});
