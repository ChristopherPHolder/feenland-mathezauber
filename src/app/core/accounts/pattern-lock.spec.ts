import { patternWithDot } from '@feenland/ui';
import { addDot, dotBetween, isPattern, PATTERN_DOTS, randomPattern } from './pattern-lock';

/** Builds a pattern the way a finger or a keyboard does: one dot after another. */
const draw = (...dots: number[]) => dots.reduce(addDot, [] as readonly number[]);

describe('pattern lock', () => {
  it('finds the dot halfway on a straight line, and none between neighbours', () => {
    expect(dotBetween(0, 2)).toBe(1);
    expect(dotBetween(0, 8)).toBe(4);
    expect(dotBetween(6, 2)).toBe(4);
    expect(dotBetween(1, 7)).toBe(4);
    expect(dotBetween(3, 5)).toBe(4);
    expect(dotBetween(2, 8)).toBe(5);
    expect(dotBetween(0, 1)).toBeNull();
    expect(dotBetween(0, 4)).toBeNull();
    // A knight's move passes between dots, not over one.
    expect(dotBetween(0, 5)).toBeNull();
    expect(dotBetween(0, 7)).toBeNull();
  });

  it('takes a jumped dot on the way, unless it is used already', () => {
    expect(draw(0, 2)).toEqual([0, 1, 2]);
    expect(draw(0, 8, 6)).toEqual([0, 4, 8, 7, 6]);
    expect(draw(4, 0, 8)).toEqual([4, 0, 8]);
    expect(draw(1, 0, 2)).toEqual([1, 0, 2]);
    // A dot already in the pattern is passed over, not added again.
    expect(draw(0, 1, 2, 1, 5)).toEqual([0, 1, 2, 5]);
    expect(draw(9, -1, 0)).toEqual([0]);
  });

  it('accepts 4 to 9 different dots a finger can draw', () => {
    expect(isPattern([0, 1, 2, 5])).toBe(true);
    expect(isPattern([4, 0, 8, 5])).toBe(true);
    expect(isPattern([0, 1, 2, 3, 4, 5, 6, 7, 8])).toBe(true);
    expect(isPattern([0, 1, 2])).toBe(false);
    expect(isPattern([0, 1, 2, 2])).toBe(false);
    expect(isPattern([0, 1, 2, 9])).toBe(false);
    expect(isPattern([0, 1, 2, 4.5])).toBe(false);
    expect(isPattern('0125')).toBe(false);
    expect(isPattern(null)).toBe(false);
    // 0 → 2 would draw through 1, which is not used yet.
    expect(isPattern([0, 2, 5, 8])).toBe(false);
    expect(isPattern(draw(0, 2, 5, 8))).toBe(true);
  });

  it('agrees with drawing: every pattern built dot by dot that is long enough is valid', () => {
    for (let a = 0; a < PATTERN_DOTS; a++) {
      for (let b = 0; b < PATTERN_DOTS; b++) {
        for (let c = 0; c < PATTERN_DOTS; c++) {
          for (let d = 0; d < PATTERN_DOTS; d++) {
            const pattern = draw(a, b, c, d);
            expect(isPattern(pattern)).toBe(pattern.length >= 4);
          }
        }
      }
    }
  });

  it('draws on the grid by the same rule the server checks', () => {
    // ui-pattern-lock keeps its own copy of the rule, since the design system cannot import this.
    for (let a = 0; a < PATTERN_DOTS; a++) {
      for (let b = 0; b < PATTERN_DOTS; b++) {
        for (let c = 0; c < PATTERN_DOTS; c++) {
          const start = draw(a, b);
          expect(patternWithDot(start, c)).toEqual(addDot(start, c));
        }
      }
    }
  });

  it('draws random patterns of four reachable dots', () => {
    // mulberry32: a small seeded generator, so the spec always sees the same patterns.
    let seed = 7;
    const random = (n: number) => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n);
    };
    const seen = new Set<string>();
    for (let i = 0; i < 2000; i++) {
      const pattern = randomPattern(random);
      expect(pattern).toHaveLength(4);
      expect(isPattern(pattern)).toBe(true);
      seen.add(pattern.join());
    }
    // Four dots make 1,624 patterns a finger can draw; random ones spread over most of them.
    expect(seen.size).toBeGreaterThan(600);
    expect(randomPattern(() => 0, 9)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });
});
