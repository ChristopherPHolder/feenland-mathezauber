import { describe, expect, it } from 'vite-plus/test';
import { CHART_FACTS, factAt, factKey, isChartFact, keyAt } from './fact-key';

describe('factKey', () => {
  it.each([
    ['7 × 8 = □', '7×8'],
    ['8 × 7', '7×8'],
    ['8 + 5 = ?', '5+8'],
    ['13 − 6', '13−6'],
    ['42 ÷ 6 = □', '42÷6'],
    ['half of 18', '18÷2'],
    ['Half of 14 = □', '14÷2'],
    ['Half of □ = 7', '2×7'],
    ['34 + 25', '25+34'],
  ])('%s is %s', (text, key) => expect(factKey(text)).toBe(key));

  it.each([
    ['7 + □ = 12', '12−7'],
    ['? + 6 = 14', '14−6'],
    ['15 − ? = 9', '15−9'],
    ['□ − 8 = 12', '8+12'],
    ['3 × □ = 12', '12÷3'],
    ['□ × 6 = 42', '42÷6'],
    ['20 ÷ ? = 5', '20÷5'],
    ['? ÷ 4 = 3', '3×4'],
  ])('a hidden number is the sum that finds it: %s is %s', (text, key) =>
    expect(factKey(text)).toBe(key),
  );

  it('leaves what is no single sum as it is', () => {
    expect(factKey('2 + 3 + 4')).toBe('2 + 3 + 4');
    expect(factKey('17 = 10 + □')).toBe('17 = 10 + ?');
  });
});

describe('the chart', () => {
  it('has a sky per sign, with turned-round facts counted once', () => {
    expect(CHART_FACTS['+'].size).toBe(55);
    expect(CHART_FACTS['×'].size).toBe(45);
    expect(CHART_FACTS['−'].size).toBe(100);
    expect(CHART_FACTS['÷'].size).toBe(81);
  });
  it('undoes plus and times in the other two skies', () => {
    expect(factAt({ sign: '−', row: 7, col: 5 })).toEqual({ a: 12, b: 5, answer: 7 });
    expect(factAt({ sign: '÷', row: 7, col: 5 })).toEqual({ a: 35, b: 5, answer: 7 });
    expect(keyAt({ sign: '×', row: 8, col: 7 })).toBe('7×8');
  });
  it('knows its own facts', () => {
    expect(isChartFact('7×8')).toBe(true);
    expect(isChartFact('13−6')).toBe(true);
    expect(isChartFact('25+34')).toBe(false);
    expect(isChartFact('9−9')).toBe(false);
    expect(isChartFact('1×9')).toBe(false);
  });
});
