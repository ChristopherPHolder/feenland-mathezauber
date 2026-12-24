import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { seeded } from '../../core/random';
import { at, hourOf } from './clock-time';
import {
  checkVisit,
  createVisits,
  dayPart,
  inOrder,
  type Visit,
  visitText,
  writtenNumber,
} from './clock-visits';

const days = (near: boolean) =>
  Array.from({ length: 300 }, (_, seed) =>
    createVisits(near, seed % 3 ? 'swim' : 'midnight', seeded(seed)),
  );

describe('three visitors on one day', () => {
  it('brings three different friends at three different times', () => {
    for (const visits of [...days(true), ...days(false)]) {
      expect(new Set(visits.map((visit) => visit.friend)).size).toBe(3);
      expect(new Set(visits.map((visit) => visit.time)).size).toBe(3);
      for (const { time } of visits) {
        expect(hourOf(time)).toBeGreaterThanOrEqual(7);
        expect(hourOf(time)).toBeLessThan(24);
        expect(time % 5).toBe(0);
      }
    }
  });

  it('mixes both ways of writing a time, so going by the numbers is always wrong', () => {
    for (const visits of [...days(true), ...days(false)]) {
      expect(new Set(visits.map((visit) => visit.said)).size).toBe(2);
      const byNumber = [...visits].sort((a, b) => writtenNumber(a) - writtenNumber(b));
      expect(byNumber).not.toEqual(inOrder(visits));
    }
  });

  it('never lays the cards out in the right order', () => {
    for (const visits of [...days(true), ...days(false)])
      expect(visits).not.toEqual(inOrder(visits));
  });

  it('keeps close visits within one afternoon and evening', () => {
    for (const visits of days(true)) {
      const [first, , last] = inOrder(visits);
      expect(last!.time - first!.time).toBeLessThanOrEqual(90);
    }
  });
});

describe('writing a visit', () => {
  const visit = (time: number, said: boolean): Visit => ({ friend: 'swim', time, said });

  it('writes 15:30, or 3:30 with its part of the day', () => {
    expect(visitText('en', visit(at(15, 30), false))).toEqual({ time: '15:30', part: '' });
    expect(visitText('en', visit(at(15, 30), true))).toEqual({
      time: '3:30',
      part: 'in the afternoon',
    });
    expect(visitText('de', visit(at(19), true))).toEqual({ time: '7:00', part: 'abends' });
  });

  it('never needs a part of the day that could mean two times', () => {
    // 7:30 in the morning and 7:30 in the evening must read differently, in every language.
    for (const locale of ['en', 'de', 'es', 'fr'] satisfies Locale[])
      for (let time = at(7); time < at(12); time += 5)
        expect(dayPart(locale, time)).not.toBe(dayPart(locale, time + 12 * 60));
  });
});

describe('tapping a visitor', () => {
  const visits: readonly Visit[] = [
    { friend: 'swim', time: at(15, 40), said: true },
    { friend: 'tea', time: at(15, 10), said: false },
    { friend: 'post', time: at(9, 30), said: false },
  ];

  it('takes the first who is still to come', () => {
    expect(checkVisit(visits, [], 'post')).toBe('right');
    expect(checkVisit(visits, ['post'], 'tea')).toBe('right');
    expect(checkVisit(visits, ['post', 'tea'], 'swim')).toBe('right');
  });

  it('tells a wrong hour from wrong minutes', () => {
    expect(checkVisit(visits, [], 'swim')).toBe('hour');
    expect(checkVisit(visits, ['post'], 'swim')).toBe('minutes');
  });
});
