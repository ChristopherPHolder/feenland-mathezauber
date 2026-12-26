import { describe, expect, it } from 'vite-plus/test';
import {
  CALENDAR_PACES,
  doorPoints,
  isMastered,
  parseCalendarPace,
  roundStars,
  sleepySeconds,
} from './calendar-rounds';
import { calendarStage } from './calendar-tasks';

describe('a round in the Calendar House', () => {
  it('starts without a clock unless a pace was chosen', () => {
    expect(parseCalendarPace(null)).toBe('off');
    expect(parseCalendarPace('soon')).toBe('off');
    expect(parseCalendarPace('fast')).toBe('fast');
    expect(sleepySeconds('off', { kind: 'over' })).toBe(0);
  });

  it('gives counting over the end of a month more time than finding tomorrow', () => {
    for (const { id } of CALENDAR_PACES.slice(1)) {
      expect(sleepySeconds(id, { kind: 'over' })).toBeGreaterThan(
        sleepySeconds(id, { kind: 'near' }),
      );
    }
    // Four birthdays, or two clues, are more to read than one date.
    for (const kind of ['row', 'secret', 'rhythm'] as const)
      expect(sleepySeconds('normal', { kind })).toBeGreaterThanOrEqual(40);
    const near = CALENDAR_PACES.map(({ id }) => sleepySeconds(id, { kind: 'near' }));
    expect(near).toEqual([0, 45, 28, 17]);
  });

  it('doubles the door for the golden key and the feast, never the time bonus', () => {
    const plain = { firstTry: true, inTime: false, golden: false, feast: false };
    expect(doorPoints({ ...plain, firstTry: false })).toBe(10);
    expect(doorPoints(plain)).toBe(20);
    expect(doorPoints({ ...plain, inTime: true })).toBe(35);
    expect(doorPoints({ ...plain, golden: true, inTime: true })).toBe(55);
    expect(doorPoints({ ...plain, golden: true, feast: true })).toBe(80);
  });

  it('counts stars by first tries', () => {
    expect([7, 6, 5, 4, 3, 0].map((n) => roundStars(n, 7))).toEqual([3, 3, 2, 2, 1, 1]);
    expect(isMastered(calendarStage('calendar-1')!, 2)).toBe(true);
    expect(isMastered(calendarStage('calendar-14')!, 2)).toBe(false);
  });
});
