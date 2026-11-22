import { emptyProgress } from '../../core/catalog';
import { comparisonStages, ROUND_LENGTH } from './comparison';
import {
  comboFor,
  earnedHats,
  goldenSnacks,
  hats as allHats,
  isHatId,
  wornHat,
  parseBestScores,
  perfectScore,
  snackKind,
  snackPoints,
} from './crocodile-score';
describe('crocodile scoring and rewards', () => {
  it('doubles points after three in a row and triples after six', () => {
    expect([1, 2, 3, 5, 6, 9].map(comboFor)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(snackPoints('plain', 1)).toBe(10);
    expect(snackPoints('golden', 3)).toBe(60);
    expect(snackPoints('boss', 6)).toBe(150);
  });
  it('shines two middle snacks gold and makes the last snack the big fish', () => {
    let seed = 7;
    const golden = goldenSnacks(() => ((seed = (seed * 48271) % 2147483647) % 1000) / 1000);
    expect(golden.size).toBe(2);
    for (const index of golden) {
      expect(index).toBeGreaterThan(0);
      expect(index).toBeLessThan(ROUND_LENGTH - 1);
    }
    expect(snackKind(0, golden)).toBe('plain');
    expect(snackKind(ROUND_LENGTH - 1, golden)).toBe('boss');
    expect(snackKind([...golden][0], golden)).toBe('golden');
    expect(perfectScore(new Set([3, 5]))).toBe(10 + 10 + 20 + 60 + 20 + 90 + 30 + 30 + 30 + 150);
  });
  it('awards a hat for every level with two stars and recovers best scores safely', () => {
    expect(earnedHats(emptyProgress)).toEqual([]);
    const hats = earnedHats({
      ...emptyProgress,
      stars: { 'crocodile-1': 3, 'crocodile-2': 1, 'crocodile-3': 2, 'crocodile-9': 3 },
    });
    // Listed in the order the levels are played: level 9 (numbers to 1000) comes before level 3.
    expect(hats.map((hat) => hat.id)).toEqual(['party', 'explorer', 'pirate']);
    expect(parseBestScores(null)).toEqual({});
    expect(parseBestScores({ version: 2, best: { 'crocodile-1': 10 } })).toEqual({});
    expect(
      parseBestScores({
        version: 1,
        best: { 'crocodile-1': 240, 'crocodile-2': -5, other: 3, 'crocodile-3': 'x' },
      }),
    ).toEqual({ 'crocodile-1': 240 });
  });
  it('keeps the best scores of every level and of heron races after a reload', () => {
    const best = {
      'crocodile-9': 120,
      'crocodile-17': 310,
      'crocodile-1/race': 260,
      'crocodile-12/race': 405,
      // School-book lessons played in the pond.
      'zr2-31': 180,
      'zr2-120/race': 230,
    };
    expect(parseBestScores({ version: 1, best })).toEqual(best);
    expect(
      parseBestScores({ version: 1, best: { 'crocodile-170': 5, 'crocodile-3/slow': 5 } }),
    ).toEqual({});
  });
  it('has a different hat for each of the seventeen levels, in level order', () => {
    expect(allHats.map((hat) => hat.stage)).toEqual(comparisonStages.map((stage) => stage.stage));
    expect(new Set(allHats.map((hat) => hat.id)).size).toBe(17);
    expect(new Set(allHats.map((hat) => hat.name)).size).toBe(17);
    // Hats won before levels 8 to 17 had any keep their names and levels.
    const old = earnedHats({
      ...emptyProgress,
      stars: Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((n) => [`crocodile-${n}`, 2])),
    });
    expect(old.map((hat) => [hat.stage, hat.id])).toEqual([
      [1, 'party'],
      [2, 'crown'],
      [3, 'pirate'],
      [4, 'wizard'],
      [5, 'flower'],
      [6, 'gold'],
      [7, 'top'],
    ]);
  });
  it('wears the picked hat while it is owned, otherwise the hat of the hardest level won', () => {
    const owned = earnedHats({
      ...emptyProgress,
      stars: { 'crocodile-8': 2, 'crocodile-7': 3, 'crocodile-15': 2 },
    });
    expect(wornHat(owned, null)).toBe('cowboy');
    expect(wornHat(owned, 'lily')).toBe('lily');
    expect(wornHat(owned, 'unicorn')).toBe('cowboy');
    expect(wornHat([], 'lily')).toBe('none');
    expect(isHatId('unicorn')).toBe(true);
    expect(isHatId('helmet')).toBe(false);
  });
});
