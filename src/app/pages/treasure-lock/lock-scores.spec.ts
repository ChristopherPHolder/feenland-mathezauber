import { describe, expect, it } from 'vite-plus/test';
import { parseLockScores } from './lock-scores';

describe('treasure lock best coins', () => {
  it('keeps whole coin counts for any level number and drops everything else', () => {
    expect(
      parseLockScores({
        version: 1,
        best: {
          'treasure-lock-1': 120,
          'treasure-lock-12': 90,
          'treasure-lock-0': 50,
          'treasure-lock-3': -1,
          'treasure-lock-4': 2.5,
          'castle-1': 10,
        },
      }),
    ).toEqual({ 'treasure-lock-1': 120, 'treasure-lock-12': 90 });
    expect(parseLockScores({ version: 2, best: { 'treasure-lock-1': 1 } })).toEqual({});
    expect(parseLockScores(null)).toEqual({});
  });
});
