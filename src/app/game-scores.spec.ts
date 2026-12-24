import { describe, expect, it } from 'vite-plus/test';
import { RECORDINGS } from './core/audio/recordings';
import { compileScore, type Score } from './core/audio/score';
import { checkScore } from './core/audio/score-check';

/** Every game's own music: `pages/<game>/<game>-music.ts`. */
const files = import.meta.glob<Record<string, Score>>('./pages/*/*-music.ts', { eager: true });
const scores = Object.entries(files).map(
  ([path, exports]) => [path.split('/')[2], Object.values(exports)[0]] as const,
);

describe('game scores', () => {
  it.each(scores)('%s: every line fills its bars', (_, score) => {
    expect(() => compileScore(score)).not.toThrow();
  });

  it.each(scores)('%s: nobody plays a wrong or a shrill note', (_, score) => {
    expect(checkScore(score)).toEqual([]);
  });

  it.each(scores)('%s: the calm music of the menu is already complete', (_, score) => {
    const calm = Object.values(score.parts).filter((part) => !part.from);
    expect(calm.length).toBeGreaterThanOrEqual(3);
  });

  it.each(scores)('%s: plays for a while before it repeats', (_, score) => {
    const { sections } = compileScore(score);
    const bars = score.form.reduce((sum, name) => sum + sections.get(name)!.bars, 0);
    const seconds = (bars * score.stepsPerBar * 60) / score.stepsPerBeat / score.bpm;
    expect(seconds).toBeGreaterThan(60);
  });

  it.each(scores)('%s: loads few enough instruments for a phone', (_, score) => {
    const { instruments } = compileScore(score);
    expect(instruments.size).toBeLessThanOrEqual(13);
    for (const name of instruments) expect(RECORDINGS).toHaveProperty(name);
  });

  it('no two games sound alike', () => {
    const looks = scores.map(([, score]) =>
      [score.bpm, score.tonic, Object.values(score.parts)[0].instrument].join(' '),
    );
    expect(new Set(looks).size).toBe(scores.length);
  });
});
