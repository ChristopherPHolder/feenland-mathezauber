import { pick, randomInt, seeded, shuffle } from './random';

describe('random', () => {
  it('repeats a seeded sequence', () => {
    const a = seeded(7);
    const b = seeded(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(seeded(8)()).not.toBe(seeded(7)());
  });

  it('keeps whole numbers inside both ends', () => {
    expect(randomInt(() => 0, 3, 5)).toBe(3);
    expect(randomInt(() => 0.999_999, 3, 5)).toBe(5);
    expect(randomInt(() => 1, 3, 5)).toBe(5);
  });

  it('picks and shuffles without changing the input', () => {
    const items = [1, 2, 3, 4, 5] as const;
    const random = seeded(3);
    expect(items).toContain(pick(random, items));
    const mixed = shuffle(random, items);
    expect([...mixed].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5]);
    expect(items).toEqual([1, 2, 3, 4, 5]);
  });
});
