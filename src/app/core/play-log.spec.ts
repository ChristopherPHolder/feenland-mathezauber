import { TestBed } from '@angular/core/testing';
import { levelSums, MAX_LOGGED_ROUNDS, parsePlayLog, PlayLog, type LoggedRound } from './play-log';

const round = (change: Partial<LoggedRound> = {}): LoggedRound => ({
  level: 'bakery-2',
  startedAt: 1_000_000,
  seconds: 60,
  correct: 6,
  mistakes: 1,
  stars: 3,
  ...change,
});

describe('PlayLog', () => {
  beforeEach(() => localStorage.clear());

  it('keeps rounds across visits', () => {
    TestBed.inject(PlayLog).add(round());
    TestBed.resetTestingModule();
    expect(TestBed.inject(PlayLog).rounds()).toEqual([round()]);
  });

  it('keeps the newest rounds when it is full, in little room', () => {
    const log = TestBed.inject(PlayLog);
    for (let n = 0; n < MAX_LOGGED_ROUNDS + 5; n++)
      log.add(round({ level: `zr2-117-${n}`, startedAt: 1_790_000_000_000 + n * 1000 }));
    expect(log.rounds()).toHaveLength(MAX_LOGGED_ROUNDS);
    expect(log.rounds()[0]!.level).toBe('zr2-117-5');
    expect(localStorage.getItem('feenland.play-log.v1')!.length).toBeLessThan(15_000);
  });

  it('drops damaged rows and keeps the rest', () => {
    const good = ['clock-1', 1000, 60, 5, 2, 2];
    const rows = [good, null, 'x', ['clock-1', 1000], ['', 1, 1, 1, 1, 1], ['a', -1, 0, 0, 0, 0]];
    expect(parsePlayLog({ version: 1, rounds: rows }).rounds).toEqual([good]);
    for (const nothing of [null, undefined, 3, 'x', [], { rounds: 'x' }])
      expect(parsePlayLog(nothing).rounds).toEqual([]);
  });

  it('sums up the days asked for per level, the last played first', () => {
    const sums = levelSums(
      [
        round({ startedAt: 1 }),
        round({ startedAt: 100, correct: 3, mistakes: 4, stars: 1 }),
        round({ startedAt: 200, level: 'clock-1' }),
        round({ startedAt: 300, stars: 2 }),
      ],
      100,
    );
    expect(sums).toEqual([
      { level: 'bakery-2', rounds: 2, seconds: 120, correct: 9, mistakes: 5, bestStars: 2 },
      { level: 'clock-1', rounds: 1, seconds: 60, correct: 6, mistakes: 1, bestStars: 3 },
    ]);
  });
});
