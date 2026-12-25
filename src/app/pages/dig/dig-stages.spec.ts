import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { TOTAL_STAGES } from './dig-levels';
import { clueAt, linesOf, solveByLines } from './dig-lines';
import { cluesOf, GLAZES, pictureOf, PICTURES } from './dig-pictures';
import { digStage, digStages, openRound } from './dig-stages';

describe('the pictures of The Meerkat Dig', () => {
  it.each(PICTURES)('%s: can be read line by line, looking either way', (id) => {
    for (const mirrored of [false, true]) {
      const picture = pictureOf(id, mirrored);
      const { width, height, squares, ground } = picture;
      expect(squares).toHaveLength(width * height);
      // Big enough for a finger on a phone.
      expect(Math.max(width, height)).toBeLessThanOrEqual(8);
      for (const glaze of squares)
        if (glaze) {
          expect(GLAZES[glaze], glaze).toBeTruthy();
          expect(glaze).not.toBe(ground);
        }
      const { known, solved } = solveByLines(cluesOf(picture));
      expect(solved).toBe(true);
      expect(known.map((one) => one === 'stone')).toEqual(squares.map((one) => one !== null));
    }
  });
});

describe('the levels of The Meerkat Dig', () => {
  it('has a stage for every level, and no picture twice', () => {
    expect(digStages).toHaveLength(TOTAL_STAGES);
    expect(digStage('dig-3')?.stage).toBe(3);
    expect(digStage('dig-99')).toBeUndefined();
    const used = digStages.flatMap(({ star, others }) => [star, ...others]);
    expect(new Set(used).size).toBe(used.length);
    expect([...used].sort()).toEqual([...PICTURES].sort());
  });

  it.each(digStages.map(({ stage }) => stage))('level %i: never needs a guess', (stage) => {
    const { star, before, lost, film } = digStages[stage - 1]!;
    for (let seed = 1; seed <= 20; seed++) {
      const round = openRound(digStages[stage - 1]!, seeded(seed * 17 + stage));
      expect(round).toHaveLength(before + 1);
      expect(round.at(-1)!.picture.id).toBe(star);
      for (const { clues } of round) {
        expect(solveByLines(clues).solved).toBe(true);
        const numbers = linesOf(clues).map((line) => clueAt(clues, line));
        const gone = numbers.filter((one) => !one).length;
        expect(gone).toBeLessThanOrEqual(lost);
        expect(gone > 0).toBe(lost > 0);
        const most = Math.max(...numbers.map((one) => one?.length ?? 0));
        if (film === 'one' || film === 'sure') expect(most).toBe(1);
        else if (!lost) expect(most).toBeGreaterThan(1);
      }
    }
  });

  it('grows from wall to wall', () => {
    const sizes = [1, 2, 4, 9, 11].map((stage) => {
      const { width, height } = pictureOf(digStages[stage - 1]!.star);
      return width * height;
    });
    expect([...sizes].sort((a, b) => a - b)).toEqual(sizes);
  });
});
