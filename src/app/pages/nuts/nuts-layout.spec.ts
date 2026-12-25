import { describe, expect, it } from 'vite-plus/test';
import { type Parts, placesIn, rollAll } from './nuts-machine';
import {
  GAP,
  groundOf,
  landedBy,
  landingOf,
  nutAt,
  nutLayout,
  partsAt,
  passesAt,
  PERCH,
  project,
  rollTime,
  spotOf,
  STEP,
  trackInset,
  waiting,
} from './nuts-layout';

const BOXES = [
  [308, 220],
  [366, 330],
  [380, 420],
  [748, 560],
  [660, 640],
  [560, 260],
  [330, 210],
] as const;

describe('Where the machine is', () => {
  it.each(BOXES)('fits into %i × %i with every number of rows', (width, height) => {
    for (const rows of [3, 4, 5])
      for (const timed of [false, true]) {
        const at = nutLayout(width, height, rows, { timed });
        const top = timed ? trackInset(height) : 0;
        const ends = [landingOf(rows, 0), landingOf(rows, rows)].map((one) => project(at, one));
        expect(ends[0]!.x - at.cell / 2).toBeGreaterThanOrEqual(0);
        expect(ends[1]!.x + at.cell / 2).toBeLessThanOrEqual(width);
        expect(ends[0]!.y).toBeLessThanOrEqual(height);
        expect(project(at, waiting(0, 1)).y - at.cell * 0.2).toBeGreaterThanOrEqual(top);
        expect(project(at, PERCH).y).toBeGreaterThan(top);
      }
  });

  it('keeps every place big enough for a finger', () => {
    // The smallest phone upright, and a small one held sideways.
    expect(nutLayout(320, 220, 5).cell * 0.82).toBeGreaterThanOrEqual(24);
    expect(nutLayout(360, 236, 5).cell * 0.82).toBeGreaterThanOrEqual(24);
    expect(nutLayout(366, 400, 4).cell * 0.82).toBeGreaterThanOrEqual(44);
  });

  it('is a triangle over the places at the bottom', () => {
    expect(spotOf(0)).toEqual({ x: 0, y: 0 });
    expect(spotOf(placesIn(2)).x).toBe(-1);
    expect(landingOf(3, 0).x).toBe(-1.5);
    expect(landingOf(3, 3)).toEqual({ x: 1.5, y: groundOf(3) });
  });
});

describe('How the nuts roll', () => {
  const parts: Parts = [
    { id: 'switch', way: -1 },
    { id: 'board', way: -1 },
    { id: 'board', way: 1 },
  ];
  const { rolls } = rollAll(2, parts, 4);

  it('moves without a jump from the flap to the ground', () => {
    for (let k = 0; k < rolls.length; k++) {
      let last = nutAt(2, rolls, k, 0);
      for (let t = 0; t <= rollTime(2, rolls.length); t += 1 / 60) {
        const now = nutAt(2, rolls, k, t);
        expect(Math.hypot(now.x - last.x, now.y - last.y)).toBeLessThan(0.16);
        last = now;
      }
      expect(last.state).toBe('lies');
      expect(Math.abs(last.x - landingOf(2, rolls[k]!.lands!).x)).toBeLessThan(0.3);
    }
  });

  it('never lets a nut catch up with the one before', () => {
    for (let t = 0; t < rollTime(2, 4); t += 0.05) {
      const rolling = rolls
        .map((_, k) => nutAt(2, rolls, k, t))
        .filter(({ state }) => state === 'rolls');
      rolling.forEach((one, k) =>
        rolling
          .slice(k + 1)
          .forEach((other) =>
            expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(0.34),
          ),
      );
    }
  });

  it('tips a switch when a nut has gone by, not before', () => {
    const passes = passesAt(0, 0);
    expect(partsAt(parts, rolls, passes)[0]?.way).toBe(-1);
    expect(partsAt(parts, rolls, passes + STEP)[0]?.way).toBe(1);
    expect(partsAt(parts, rolls, passes + GAP + STEP)[0]?.way).toBe(-1);
  });

  it('counts the nuts in the baskets as they land', () => {
    expect(landedBy(2, rolls, 0)).toEqual([0, 0, 0]);
    expect(landedBy(2, rolls, passesAt(1, 2) + 0.3)).toEqual([1, 0, 1]);
    expect(landedBy(2, rolls, rollTime(2, 4))).toEqual([2, 0, 2]);
  });

  it('keeps the others up when the flap shuts again', () => {
    const end = rollTime(2, 2);
    expect(nutAt(2, rolls, 1, end, 2).state).toBe('lies');
    expect(nutAt(2, rolls, 2, end, 2)).toMatchObject({ state: 'waits' });
  });

  it('drops a nut to the ground where a part is missing', () => {
    const { rolls: falls } = rollAll(2, [parts[0]!, null, parts[2]!], 1);
    const at = nutAt(2, falls, 0, 4);
    expect(at.state).toBe('lost');
    expect(at.y).toBeLessThanOrEqual(groundOf(2));
  });
});
