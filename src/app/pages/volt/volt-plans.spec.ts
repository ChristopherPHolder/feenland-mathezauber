import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import type { Foot } from './volt-circuit';
import { planOf, startPlay } from './volt-game';
import { toHouse, toScreen, voltLayout } from './volt-layout';
import { batteryAt, bowOf, type Dot, feetOf, footAt, houseOf } from './volt-plans';
import { openHouse, voltStages } from './volt-stages';
import { spotsOf, targetAt } from './volt-targets';

const PLAN = { rooms: 2, spots: ['left', 'right'] } as const;
const STAIRS = { rooms: 1, spots: ['left', 'room'], ways: [1, 2] } as const;

describe('the plan of the doll’s house', () => {
  it('hangs every cable from foot to foot, inside the house', () => {
    for (const plan of [PLAN, STAIRS]) {
      const house = houseOf(plan.rooms);
      const ways = 'ways' in plan ? plan.ways : [];
      const feet = feetOf(plan);
      for (const a of feet)
        for (const b of feet) {
          if (a === b) continue;
          const way = bowOf(plan, a, b);
          const ends = [way[0]!, way.at(-1)!];
          for (const [n, foot] of [a, b].entries())
            for (const axis of [0, 1] as const)
              expect(ends[n]![axis], `${a} ${b}`).toBeCloseTo(
                footAt(house, plan.spots, foot, ways)[axis],
              );
          for (const [x, y] of way) {
            expect(x).toBeGreaterThan(0);
            expect(x).toBeLessThan(house.width);
            expect(y).toBeLessThan(house.bottom);
          }
        }
    }
  });

  it('leads a cable round the battery, and not behind it', () => {
    const [x, y] = batteryAt(houseOf(2));
    for (const lamp of ['l1a', 'l1b', 'l2a', 'l2b', 'b+'] as readonly Foot[])
      for (const way of [bowOf(PLAN, 'b-', lamp), bowOf(PLAN, lamp, 'b-')])
        for (const [a, b] of way)
          expect(Math.abs(a - x) < 7.5 && Math.abs(b - y) < 8, `${lamp} ${a} ${b}`).toBe(false);
  });

  it('finds under a finger what is drawn there', () => {
    for (const { tasks } of voltStages)
      for (const seed of [7, 8, 9, 10, 11])
        for (const task of openHouse({ tasks }, seeded(seed))) {
          const play = startPlay(task);
          for (const { target, at } of spotsOf(play)) {
            // A lamp or a switch lies over the middle of some cables.
            const found = targetAt(play, at);
            if (task.kind === 'fault' && target.on === 'cable') expect(found).toBeTruthy();
            else expect(found, JSON.stringify([task, target])).toEqual(target);
          }
        }
  });

  it('fits into every window, and finds the way back from the screen', () => {
    for (const [width, height] of [
      [390, 520],
      [768, 620],
      [360, 250],
    ] as const)
      for (const rooms of [1, 2, 4] as const) {
        const layout = voltLayout(width, height, { rooms, timed: true });
        const house = houseOf(rooms);
        for (const dot of [
          [0, house.top],
          [house.width, house.bottom],
        ] as const satisfies readonly Dot[]) {
          const [x, y] = toScreen(layout, dot);
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(width);
          expect(y).toBeGreaterThan(0);
          expect(y).toBeLessThanOrEqual(height);
          const [a, b] = toHouse(layout, [x, y]);
          expect(a).toBeCloseTo(dot[0]);
          expect(b).toBeCloseTo(dot[1]);
        }
      }
  });

  it('knows the plan of every task', () => {
    for (const { tasks } of voltStages)
      for (const task of openHouse({ tasks }, seeded(2)))
        expect([1, 2, 4]).toContain(planOf(task).rooms);
  });
});
