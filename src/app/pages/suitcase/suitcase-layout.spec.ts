import { timeTrackRoom } from '@feenland/ui';
import { describe, expect, it } from 'vite-plus/test';
import {
  type Box,
  depthOf,
  labelHeight,
  project,
  SHELF_Z,
  suitcaseLayout,
  unproject,
} from './suitcase-layout';

/** The board's size on the screens the game is made for. */
const BOARDS = {
  phone: [366, 636],
  'phone with a long list': [366, 594],
  'small phone': [351, 380],
  'phone on its side': [642, 262],
  'tablet upright': [796, 916],
  'tablet on its side': [1156, 548],
  desktop: [1200, 620],
} as const;
const COUNTS = [6, 8, 9, 10, 12];

const inside = (box: Box, w: number, h: number) =>
  box.x >= -0.5 && box.y >= -0.5 && box.x + box.w <= w + 0.5 && box.y + box.h <= h + 0.5;

describe('the packing room on every screen', () => {
  for (const [name, [w, h]] of Object.entries(BOARDS))
    for (const count of COUNTS)
      it(`fits ${count} things on a ${name}`, () => {
        const plan = suitcaseLayout(count, w, h);
        expect(plan.cells).toHaveLength(count);
        for (const cell of plan.cells) {
          expect(inside(cell, w, h)).toBe(true);
          // Big enough for a small finger, and wide enough for its name.
          expect(cell.w).toBeGreaterThanOrEqual(75);
          expect(cell.h).toBeGreaterThanOrEqual(68);
          expect(cell.footY + labelHeight(cell.w)).toBeLessThanOrEqual(cell.y + cell.h);
        }
        for (const a of plan.cells)
          for (const b of plan.cells)
            if (a !== b)
              expect(
                a.x + a.w <= b.x + 0.5 ||
                  b.x + b.w <= a.x + 0.5 ||
                  a.y + a.h <= b.y + 0.5 ||
                  b.y + b.h <= a.y + 0.5,
              ).toBe(true);
        // A thing stays inside its cell, clear of its name.
        const size = plan.scale * plan.unit;
        expect(size).toBeGreaterThan(30);
        expect(size).toBeLessThan(plan.cells[0].w);
        expect(size).toBeLessThan(plan.cells[0].footY - plan.cells[0].y);
      });

  it('still shows what every thing is on the smallest phone held sideways', () => {
    for (const count of [6, 8, 9, 10, 12])
      for (const timed of [false, true]) {
        const plan = suitcaseLayout(count, 473, 254, timed);
        expect(plan.scale * plan.unit, `${count} things`).toBeGreaterThan(25);
        for (const cell of plan.cells) expect(inside(cell, 473, 254)).toBe(true);
      }
  });

  it('puts the shelf under the bed on upright screens and beside it on wide ones', () => {
    expect(suitcaseLayout(8, 366, 636).beside).toBe(false);
    expect(suitcaseLayout(8, 796, 916).beside).toBe(false);
    expect(suitcaseLayout(8, 1156, 548).beside).toBe(true);
    expect(suitcaseLayout(8, 642, 262).beside).toBe(true);
  });

  it('has a layout before the board is measured', () => {
    const plan = suitcaseLayout(8, 0, 0);
    expect(plan.width).toBeGreaterThan(0);
    expect(plan.cells.every((cell) => Number.isFinite(cell.footX + cell.footY))).toBe(true);
  });

  it('finds the point in the room under a pixel, and back', () => {
    const { lens } = suitcaseLayout(8, 1156, 548);
    for (const z of [-2.7, 0, SHELF_Z])
      for (const [x, y] of [
        [20, 30],
        [600, 270],
        [1100, 500],
      ]) {
        const point = unproject(lens, x, y, z);
        const back = project(lens, point);
        expect(point.z).toBe(z);
        expect(back.x).toBeCloseTo(x, 5);
        expect(back.y).toBeCloseTo(y, 5);
        expect(depthOf(point)).toBeGreaterThan(0);
      }
  });

  it('starts below the time track in a timed game', () => {
    for (const [w, h] of [
      [366, 636],
      [642, 262],
      [1156, 548],
    ]) {
      const { cells, room, shelf } = suitcaseLayout(8, w, h, true);
      const track = timeTrackRoom(true, w, h);
      expect(room.y).toBe(track);
      expect(shelf.y).toBeGreaterThanOrEqual(track);
      for (const cell of cells) expect(cell.y + cell.h).toBeLessThanOrEqual(h);
    }
  });
});
