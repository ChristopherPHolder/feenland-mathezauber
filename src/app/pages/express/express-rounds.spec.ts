import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { createJourney, expressStages } from './express-riddles';
import {
  clockSeconds,
  departurePoints,
  EXPRESS_PACES,
  isMastered,
  journeyStars,
  parseExpressPace,
} from './express-rounds';

const plain = { firstTry: false, onTime: false, steam: false, big: false };
const RIDDLES = expressStages.flatMap((stage) => createJourney(stage, seeded(5)).riddles);

describe('points and stars', () => {
  it('counts the train, the first try and the time', () => {
    expect(departurePoints(plain)).toBe(10);
    expect(departurePoints({ ...plain, firstTry: true })).toBe(20);
    expect(departurePoints({ ...plain, firstTry: true, onTime: true })).toBe(35);
  });

  it('doubles the train under full steam and at the last stop, not the bonus for time', () => {
    const first = { ...plain, firstTry: true, onTime: true };
    expect(departurePoints({ ...first, steam: true })).toBe(55);
    expect(departurePoints({ ...first, steam: true, big: true })).toBe(95);
  });

  it('gives a star to everybody who arrives, and forgives one slip on every level', () => {
    for (const { orders, stage } of expressStages) {
      const { length } = orders;
      expect(journeyStars(length, length)).toBe(3);
      expect(journeyStars(length - 1, length), `level ${stage}`).toBe(3);
      expect(journeyStars(0, length)).toBe(1);
    }
    expect(journeyStars(3, 6)).toBe(2);
    expect(journeyStars(2, 6)).toBe(1);
  });

  it('masters a level with two stars and the great journey with three', () => {
    expect(isMastered(expressStages[2]!, 2)).toBe(true);
    expect(isMastered(expressStages[2]!, 1)).toBe(false);
    expect(isMastered(expressStages.at(-1)!, 2)).toBe(false);
    expect(isMastered(expressStages.at(-1)!, 3)).toBe(true);
  });
});

describe('the station clock', () => {
  it('waits for the child unless a pace was chosen', () => {
    for (const riddle of RIDDLES) expect(clockSeconds('off', riddle)).toBe(0);
    expect(parseExpressPace(null)).toBe('off');
    expect(parseExpressPace('nonsense')).toBe('off');
    for (const { id } of EXPRESS_PACES) expect(parseExpressPace(id)).toBe(id);
  });

  it('gives time to read every clue, also at the fast pace', () => {
    for (const riddle of RIDDLES) {
      const at = (pace: 'relaxed' | 'normal' | 'fast') => clockSeconds(pace, riddle);
      expect(at('relaxed')).toBeGreaterThan(at('normal'));
      expect(at('normal')).toBeGreaterThan(at('fast'));
      const read = riddle.mode === 'seat' ? riddle.clues.length : 4;
      expect(at('fast')).toBeGreaterThanOrEqual(read * 5);
      expect(at('fast') % 5).toBe(0);
    }
  });

  it('gives more time where more is to think', () => {
    const [short, , , , , long] = createJourney(expressStages[0]!, seeded(1)).riddles;
    expect(clockSeconds('normal', long!)).toBeGreaterThan(clockSeconds('normal', short!));
  });
});
