import { describe, expect, it } from 'vite-plus/test';
import { createSack, postStage, postStages } from './post-letters';
import {
  isMastered,
  letterPoints,
  parsePostPace,
  POST_PACES,
  rainSeconds,
  roundStars,
} from './post-rounds';

const plain = {
  firstTry: false,
  inTime: false,
  shortest: false,
  tailwind: false,
  express: false,
};

describe('points and stars', () => {
  it('counts the letter, the first try and the extras', () => {
    expect(letterPoints(plain)).toBe(10);
    expect(letterPoints({ ...plain, firstTry: true })).toBe(20);
    expect(letterPoints({ ...plain, firstTry: true, inTime: true })).toBe(35);
    // A longer way that arrives is right; the shortest only shines a little more.
    expect(letterPoints({ ...plain, firstTry: true, shortest: true })).toBe(30);
  });

  it('doubles the letter with the tailwind and at the end, not the extras', () => {
    const first = { ...plain, firstTry: true, inTime: true, shortest: true };
    expect(letterPoints({ ...first, tailwind: true })).toBe(65);
    expect(letterPoints({ ...first, tailwind: true, express: true })).toBe(105);
  });

  it('gives a star to everybody who finishes, and three for four of five', () => {
    expect(roundStars(0, 6)).toBe(1);
    expect(roundStars(3, 6)).toBe(2);
    expect(roundStars(4, 6)).toBe(2);
    expect(roundStars(5, 6)).toBe(3);
    for (const stage of postStages) {
      const total = stage.orders.length;
      expect(roundStars(total - 1, total), `level ${stage.stage}`).toBe(3);
    }
  });

  it('masters most levels with two stars and the big round with three', () => {
    expect(isMastered(postStage('post-2')!, 2)).toBe(true);
    expect(isMastered(postStage('post-2')!, 1)).toBe(false);
    expect(isMastered(postStage('post-14')!, 2)).toBe(false);
    expect(isMastered(postStage('post-14')!, 3)).toBe(true);
  });
});

describe('the rain', () => {
  it('never comes in the sunshine, and that is where a child starts', () => {
    expect(rainSeconds('off', { mode: 'lay', best: 9, loop: true })).toBe(0);
    expect(parsePostPace(null)).toBe('off');
    expect(parsePostPace('nonsense')).toBe('off');
    for (const { id } of POST_PACES) expect(parsePostPace(id)).toBe(id);
  });

  it('leaves more time for a long way, for the loop card and at a relaxed pace', () => {
    const short = { mode: 'lay', best: 3, loop: false } as const;
    expect(rainSeconds('normal', { ...short, best: 9 })).toBeGreaterThan(
      rainSeconds('normal', short),
    );
    expect(rainSeconds('normal', { ...short, loop: true })).toBeGreaterThan(
      rainSeconds('normal', short),
    );
    for (const mode of ['lay', 'gaps', 'mend', 'where', 'plan', 'spot'] as const) {
      const at = (pace: 'relaxed' | 'normal' | 'fast') => rainSeconds(pace, { ...short, mode });
      expect(at('relaxed')).toBeGreaterThan(at('normal'));
      expect(at('normal')).toBeGreaterThan(at('fast'));
    }
  });

  it('gives a child four seconds for every card of a way, also at the fast pace', () => {
    for (const stage of postStages)
      for (const letter of createSack(stage).letters)
        if (letter.mode === 'lay')
          expect(rainSeconds('fast', letter), `level ${stage.stage}`).toBeGreaterThanOrEqual(
            letter.best * 4,
          );
  });
});
