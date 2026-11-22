import { describe, expect, it } from 'vite-plus/test';
import { knowledgeAt, minusKind, plusKind } from './knowledge';
import { beyond, isTrue, read, solutions } from './statement';

describe('reading a lesson question', () => {
  it.each([
    ['7 × 2 = □', 14],
    ['□ × 5 = 30', 6],
    ['6 × 5 = □ × 3', 10],
    ['47 + 3 + 5 = □', 55],
    ['10 × 6 − 6 = □', 54],
    ['Half of 46 = □', 23],
    ['2 dm 8 cm = □ cm', 28],
    ['1 m = □ cm', 100],
    ['100 cm − 35 cm = □ cm', 65],
    ['45 c + □ c = 1 €', 55],
    ['1 h = □ min', 60],
    ['1 min = □ s', 60],
    ['1 kg = □ dag', 100],
    ['50 dag ÷ 2 = □ dag', 25],
    ['4 T 7 O = □', 47],
    ['5 H 0 T 3 O = □', 503],
    ['37 = □ T 7 O', 3],
    ['12 < □ < 14', 13],
    ['45 ≈ □', 50],
    ['44 ≈ □', 40],
    ['54, 58, 62, □', 66],
    ['40, □, 60, 70', 50],
    ['4□ + 23 = 70', 7],
  ])('%s has the answer %i', (text, answer) => {
    expect(isTrue(text, answer)).toBe(true);
    expect(solutions(text)).toEqual([answer]);
  });

  it.each([
    ['7 × 2 = □', 15],
    ['54, 58, 62, □', 65],
    ['13 ÷ 2 = □', 6],
    ['2 m + 3 kg = □', 5],
  ])('%s is not true with %i', (text, answer) => {
    expect(isTrue(text, answer)).toBe(false);
  });

  it('notices a question with more than one answer', () => {
    expect(solutions('0 × □ = 0', 20)).toHaveLength(21);
  });

  it('works out steps in the smallest unit on screen', () => {
    expect(read('1 m − 35 cm = 65 cm').steps).toEqual([{ op: '−', a: 100, b: 35, result: 65 }]);
  });

  it('refuses units in the wrong order and unknown signs', () => {
    expect(read('5 cm 2 m = 205 cm').ok).toBe(false);
    expect(read('3 ^ 2 = 9').ok).toBe(false);
  });
});

describe('kinds of plus and minus', () => {
  it.each([
    [13, 4, 'to20'],
    [8, 5, 'carry20'],
    [7, 3, 'to20'],
    [30, 40, 'tens+tens'],
    [40, 6, 'tens+ones'],
    [25, 4, 'mixed+ones'],
    [57, 3, 'toNextTen'],
    [34, 20, 'mixed+tens'],
    [45, 23, 'mixed+mixed'],
    [64, 36, 'to100'],
    [35, 25, 'to60'],
    [47, 8, 'mixed+ones carry'],
    [47, 36, 'mixed+mixed carry'],
  ] as const)('%i + %i is %s', (a, b, kind) => expect(plusKind(a, b)).toBe(kind));

  it.each([
    [17, 4, 'to20'],
    [13, 6, 'borrow20'],
    [20, 7, 'borrow20'],
    [70, 30, 'tens−tens'],
    [46, 6, 'mixed−ownOnes'],
    [46, 40, 'mixed−ownTens'],
    [58, 7, 'mixed−ones'],
    [67, 30, 'mixed−tens'],
    [68, 25, 'mixed−mixed'],
    [60, 7, 'tens−ones'],
    [40, 12, 'tens−mixed'],
    [43, 7, 'mixed−ones borrow'],
    [72, 28, 'mixed−mixed borrow'],
  ] as const)('%i − %i is %s', (a, b, kind) => expect(minusKind(a, b)).toBe(kind));
});

describe('what the class knows', () => {
  it('learns the times tables in the book order', () => {
    expect(knowledgeAt(30).tables).toEqual([]);
    expect(knowledgeAt(31).tables).toEqual([2]);
    expect(knowledgeAt(100).tables).toEqual([2, 10, 5, 1, 0, 4]);
    expect(knowledgeAt(203).tables).toEqual([2, 10, 5, 1, 0, 4, 3, 6, 8, 9, 7]);
  });

  it('keeps a child on the 2 table away from other tables', () => {
    const known = knowledgeAt(32);
    expect(beyond('7 × 2 = □', 14, known)).toEqual([]);
    expect(beyond('3 × 5 = □', 15, known)).not.toEqual([]);
  });

  it('keeps sums to 100 from crossing a ten until the book teaches it', () => {
    expect(beyond('25 + 4 = □', 29, knowledgeAt(72))).toEqual([]);
    expect(beyond('47 + 8 = □', 55, knowledgeAt(72))).not.toEqual([]);
    expect(beyond('47 + 8 = □', 55, knowledgeAt(140))).toEqual([]);
    expect(beyond('72 − 28 = □', 44, knowledgeAt(140))).not.toEqual([]);
    expect(beyond('72 − 28 = □', 44, knowledgeAt(169))).toEqual([]);
  });

  it('moves one step in the Hunderterfeld from page 47, and only one step', () => {
    expect(beyond('40 − 1 = □', 39, knowledgeAt(46))).not.toEqual([]);
    expect(beyond('40 − 1 = □', 39, knowledgeAt(47))).toEqual([]);
    expect(beyond('32 + 1 + 1 + 10 = □', 44, knowledgeAt(47))).toEqual([]);
    expect(beyond('32 + 5 = □', 37, knowledgeAt(47))).not.toEqual([]);
    expect(beyond('47 − 20 = □', 27, knowledgeAt(47))).not.toEqual([]);
  });

  it('completes an hour from page 129, before two-digit sums cross a ten', () => {
    expect(beyond('35 min + □ min = 1 h', 25, knowledgeAt(128))).not.toEqual([]);
    expect(beyond('35 min + □ min = 1 h', 25, knowledgeAt(129))).toEqual([]);
    expect(beyond('1 h = 51 min + □ min', 9, knowledgeAt(129))).toEqual([]);
    expect(beyond('35 + 26 = □', 61, knowledgeAt(129))).not.toEqual([]);
    expect(beyond('35 c + □ c = 1 €', 65, knowledgeAt(129))).toEqual([]);
  });

  it('makes a euro from equal coins on page 117, other whole-ten products from page 147', () => {
    expect(beyond('□ × 20 c = 1 €', 5, knowledgeAt(116))).not.toEqual([]);
    expect(beyond('□ × 20 c = 1 €', 5, knowledgeAt(117))).toEqual([]);
    expect(beyond('2 × 50 c = □ c', 100, knowledgeAt(117))).toEqual([]);
    expect(beyond('4 × 20 c = □ c', 80, knowledgeAt(117))).not.toEqual([]);
    expect(beyond('3 × 20 dag = □ dag', 60, knowledgeAt(147))).toEqual([]);
  });

  it('doubles without crossing a ten on page 152, any number from page 157', () => {
    expect(beyond('2 × 43 = □', 86, knowledgeAt(150))).not.toEqual([]);
    expect(beyond('2 × 43 = □', 86, knowledgeAt(152))).toEqual([]);
    expect(beyond('2 × 37 = □', 74, knowledgeAt(156))).not.toEqual([]);
    expect(beyond('9 × 6 = 2 × □', 27, knowledgeAt(157))).toEqual([]);
  });

  it('shares only within the tables learnt', () => {
    expect(beyond('35 ÷ 5 = □', 7, knowledgeAt(82))).toEqual([]);
    expect(beyond('24 ÷ 4 = □', 6, knowledgeAt(82))).not.toEqual([]);
    expect(beyond('24 ÷ 4 = □', 6, knowledgeAt(96))).toEqual([]);
  });
});
