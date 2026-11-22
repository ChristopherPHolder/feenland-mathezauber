import { describe, expect, it } from 'vite-plus/test';
import { forgetFact, parseTricky, rememberMiss, TRICKY_LIMIT } from './tricky-facts';

describe('tricky facts', () => {
  it('keeps the newest misses per stage, once each, up to the limit', () => {
    let record = {};
    for (let n = 1; n <= TRICKY_LIMIT + 2; n++)
      record = rememberMiss(record, 'practice-30-38', `8 × ${n} = □`);
    record = rememberMiss(record, 'practice-30-38', '8 × 4 = □');
    const facts = parseTricky(record)['practice-30-38']!;
    expect(facts).toHaveLength(TRICKY_LIMIT);
    expect(facts[0]).toBe('8 × 4 = □');
    expect(new Set(facts).size).toBe(facts.length);
  });
  it('forgets a fact once it is known and drops an empty stage', () => {
    const record = rememberMiss({}, 'practice-30-38', '8 × 7 = □');
    expect(forgetFact(record, 'practice-30-38', '8 × 6 = □')).toBe(record);
    expect(forgetFact(record, 'practice-30-38', '8 × 7 = □')).toEqual({});
  });
  it('reads damaged saves as nothing missed', () => {
    expect(parseTricky(null)).toEqual({});
    expect(parseTricky([1])).toEqual({});
    expect(parseTricky({ 'practice-30-38': [1, '8 × 7 = □'], other: ['x'] })).toEqual({
      'practice-30-38': ['8 × 7 = □'],
    });
  });
});
