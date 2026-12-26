import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { TOTAL_STAGES } from './dig-cards';
import { clueAt, linesOf, solveByLines, squaresOf } from './dig-lines';
import { cluesOf, GLAZES, pictureOf, PICTURES, toneCluesOf } from './dig-pictures';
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
      const tones = digStages.some(
        ({ kind, star, others }) => kind === 'tones' && [star, ...others].includes(id),
      );
      const { known, solved } = solveByLines(tones ? toneCluesOf(picture) : cluesOf(picture));
      expect(solved).toBe(true);
      expect(known.map((one) => one !== 'none')).toEqual(squares.map((one) => one !== null));
    }
  });
});

describe('the levels of The Meerkat Dig', () => {
  it('has a stage for every level, and no picture twice', () => {
    expect(digStages).toHaveLength(TOTAL_STAGES);
    expect(digStages).toHaveLength(20);
    // Every number once, and none that is new to old saves.
    expect(digStages.map(({ stage }) => stage).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 20 }, (_, n) => n + 1),
    );
    expect(digStage('dig-3')?.stage).toBe(3);
    expect(digStage('dig-3')?.star).toBe('sail');
    expect(digStage('dig-14')?.star).toBe('meerkat');
    expect(digStage('dig-99')).toBeUndefined();
    const used = digStages.flatMap(({ star, others }) => [star, ...others]);
    expect(new Set(used).size).toBe(used.length);
    expect([...used].sort()).toEqual([...PICTURES].sort());
  });

  it.each(digStages.map(({ stage }) => stage))('level %i: never needs a guess', (stage) => {
    const level = digStage(`dig-${stage}`)!;
    const { star, before, lost, film, kind } = level;
    for (let seed = 1; seed <= 20; seed++) {
      const round = openRound(level, seeded(seed * 17 + stage));
      expect(round).toHaveLength(before + 1);
      expect(round.at(-1)!.picture.id).toBe(star);
      for (const { clues, found, picture } of round) {
        const { known, solved } = solveByLines(clues, found);
        expect(solved).toBe(true);
        expect(known.map((one) => one !== 'none')).toEqual(
          picture.squares.map((one) => one !== null),
        );
        const numbers = linesOf(clues).map((line) => clueAt(clues, line));
        const gone = numbers.filter((one) => !one).length;
        const mirrored = kind === 'mirror' ? Math.floor(picture.width / 2) : 0;
        expect(gone - mirrored).toBeLessThanOrEqual(lost);
        expect(gone > 0).toBe(lost > 0);
        const most = Math.max(...numbers.map((one) => one?.length ?? 0));
        if (film === 'one' || film === 'sure') expect(most).toBe(1);
        else if (!lost && film !== 'round') expect(most).toBeGreaterThan(1);
      }
    }
  });

  const walls = (stage: number) =>
    Array.from({ length: 40 }, (_, seed) =>
      openRound(digStage(`dig-${stage}`)!, seeded(seed * 13 + stage)),
    ).flat();

  it.each([15, 16])('level %i: gives every number the colour of its stones', (stage) => {
    let touching = 0;
    for (const { picture, clues } of walls(stage)) {
      const { rows, glazes } = clues.tones!;
      expect(new Set(glazes).size).toBe(2);
      rows.forEach((tones, y) => {
        expect(tones).toHaveLength(clues.rows[y]!.filter(Boolean).length);
        const row = picture.squares.slice(y * picture.width, (y + 1) * picture.width);
        for (const tone of tones) expect(row).toContain(glazes[tone - 1]);
        if (tones.length > 1 && !row.includes(null)) touching++;
      });
    }
    expect(touching).toBeGreaterThan(20);
  });

  it.each([17, 20])('level %i: makes a number round when it counts the whole line', (stage) => {
    for (const { picture, clues } of walls(stage)) {
      const all = linesOf(clues).filter(
        ({ way, n }) => (way === 'row' ? clues.round!.rows : clues.round!.columns)[n],
      );
      expect(all.length).toBeGreaterThanOrEqual(3);
      for (const line of all) {
        const stones = squaresOf(clues, line).filter((n) => picture.squares[n]).length;
        expect(clueAt(clues, line)).toEqual([stones]);
      }
    }
  });

  it.each([18, 20])('level %i: cannot be read without the stones that lie free', (stage) => {
    for (const { picture, clues, found } of walls(stage)) {
      expect(found.length).toBeGreaterThan(0);
      for (const n of found) expect(picture.squares[n]).toBeTruthy();
      expect(solveByLines(clues).solved).toBe(false);
    }
  });

  it('level 19: is the same on both sides, and only one of them has numbers', () => {
    for (const { picture, clues } of walls(19)) {
      const { width, squares } = picture;
      squares.forEach((glaze, n) => {
        expect(glaze).toBe(squares[n - (n % width) + width - 1 - (n % width)]);
      });
      expect(clues.mirror).toBe(true);
      expect(clues.columns.slice(Math.ceil(width / 2)).every((clue) => clue === null)).toBe(true);
    }
  });

  it('grows from wall to wall', () => {
    const sizes = [1, 2, 4, 9, 11].map((stage) => {
      const { width, height } = pictureOf(digStage(`dig-${stage}`)!.star);
      return width * height;
    });
    expect([...sizes].sort((a, b) => a - b)).toEqual(sizes);
  });
});
