import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { aboardIn, boardSeconds, hopAt, whereIs } from './ferry-frame';
import { harbourOf, harbourView, NO_WORK } from './ferry-frames';
import {
  ferrySize,
  ground,
  layoutFor,
  placeAt,
  project,
  seatAt,
  type Mooring,
} from './ferry-layout';
import { ferryStages } from './ferry-levels';
import { asksOf, createRound, MOST_FERRIES, type Task } from './ferry-tasks';

/** The scene's box on real screens: phones upright and sideways, tablets, half windows, the film. */
const BOXES = [
  [366, 440],
  [351, 290],
  [366, 360],
  [520, 300],
  [400, 270],
  [744, 520],
  [1000, 400],
  [796, 760],
  [1156, 560],
  [400, 190],
] as const;
const TASKS: readonly Task[] = ferryStages.flatMap((stage) =>
  Array.from(
    { length: 40 },
    (_, n) => createRound(stage, seeded(n * 13 + stage.stage)).tasks,
  ).flat(),
);
const solvedView = (task: Task) =>
  harbourView(task, { ...NO_WORK, solved: true, sent: 'seats' in task ? [task.seats] : [] });

describe('the harbour on every screen', () => {
  it('keeps the crowd on the quay, big enough to be counted', () => {
    let smallest = Infinity;
    for (const [width, height] of BOXES)
      for (const task of TASKS) {
        const at = layoutFor(width, height, harbourOf(task));
        if (height > 200) smallest = Math.min(smallest, at.p);
        // One check per task: an `expect` for each penguin made this the slowest test of all.
        const crowd = Array.from({ length: Math.min(harbourOf(task).ashore, task.n) });
        const off = crowd.findIndex((_, place) => {
          const { x, y } = placeAt(at, place);
          return (
            x - at.p * 0.4 < at.quay.x ||
            x + at.p * 0.4 > at.quay.x + at.quay.width ||
            y - at.p * 0.6 < at.quay.y - 1 ||
            y > height
          );
        });
        if (off >= 0) expect.fail(`${width}x${height} penguin ${off} of ${JSON.stringify(task)}`);
      }
    expect(smallest).toBeGreaterThan(13);
  });

  it('keeps all ferries on the water, and none on top of another', () => {
    const smallest: Record<string, number> = {};
    for (const [width, height] of BOXES)
      for (const task of TASKS) {
        const harbour = harbourOf(task);
        const at = layoutFor(width, height, harbour);
        const box = ({ x, y, q }: Mooring, seats: number) => {
          const size = ferrySize(seats);
          return {
            left: x - (size.width * q) / 2,
            right: x + (size.width * q) / 2,
            top: y - (size.height * q) / 2,
            bottom: y + (size.height * q) / 2,
          };
        };
        const lanes = at.lanes.map((lane) => box(lane, harbour.decks[0]!));
        const berths = at.berths.map((berth, n) => box(berth, harbour.berths[n]!));
        const together = harbour.busy ? [...lanes, ...berths] : lanes;
        together.forEach((one, n) => {
          expect(one.left).toBeGreaterThanOrEqual(at.wide ? at.quay.width - 1 : -1);
          expect(one.right).toBeLessThanOrEqual(width + 1);
          expect(one.top).toBeGreaterThanOrEqual(at.shore - 6);
          expect(one.bottom).toBeLessThanOrEqual((at.wide ? height : at.quay.y) + 6);
          for (const other of together.slice(n + 1)) {
            const across = Math.min(one.right, other.right) - Math.max(one.left, other.left);
            const down = Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top);
            if (across > 2 && down > 2) expect.fail(`${width}x${height} ${JSON.stringify(task)}`);
          }
        });
        const key = `${width}x${height}`;
        smallest[key] = Math.min(smallest[key] ?? 99, at.lanes[0]!.q);
      }
    for (const q of Object.values(smallest)) expect(q).toBeGreaterThan(6);
  });

  it('knows the point of the world behind every pixel', () => {
    const at = { width: 520, height: 300 };
    for (const [x, y] of [
      [0, 0],
      [260, 150],
      [500, 290],
      [40, 260],
    ] as const) {
      const spot = ground(at, { x, y });
      const back = project(at, spot.x, 0, spot.z);
      expect(back.x).toBeCloseTo(x, 6);
      expect(back.y).toBeCloseTo(y, 6);
    }
  });

  it('gives every penguin a seat of its own', () => {
    for (let seats = 2; seats <= 10; seats++) {
      const spots = Array.from({ length: seats }, (_, seat) => seatAt(seats, seat));
      expect(new Set(spots.map(({ x, y }) => `${x} ${y}`)).size).toBe(seats);
      const { width } = ferrySize(seats);
      for (const { x } of spots) expect(Math.abs(x) + 0.5).toBeLessThan(width / 2);
    }
  });
});

describe('who is where', () => {
  it('fills the ferries to the last seat and lets the others move up', () => {
    for (const task of TASKS) {
      const view = solvedView(task);
      const seats = new Set<string>();
      const all = aboardIn(view);
      for (let i = 0; i < view.n; i++) {
        const spot = whereIs(view, i);
        if ('place' in spot) expect(spot.place).toBe(i - all);
        else {
          expect(spot.seat).toBeLessThan(view.convoy[spot.ferry]!.aboard);
          seats.add(`${spot.ferry} ${spot.seat}`);
        }
      }
      expect(seats.size).toBe(all);
    }
  });
  it('has everybody aboard within a few seconds, however many there are', () => {
    for (const task of TASKS) {
      const view = solvedView(task);
      expect(view.convoy.length).toBeLessThanOrEqual(MOST_FERRIES);
      expect(boardSeconds(view)).toBeLessThan(5);
      if (view.convoy.length) expect(hopAt(view, 0)).toBeGreaterThan(0);
      expect(asksOf(task).length).toBeLessThanOrEqual(2);
    }
  });
});
