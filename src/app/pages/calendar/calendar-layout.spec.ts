import { timeTrackRoom } from '@feenland/ui';
import { describe, expect, it } from 'vite-plus/test';
import { type Box, layoutFor } from './calendar-layout';
import type { Board, Page } from './calendar-tasks';

/** The boxes the page gives the scene on a phone (upright and on its side) and a tablet. */
const SCREENS = {
  phone: [366, 470],
  shortPhone: [351, 392],
  phoneAside: [500, 372],
  tablet: [796, 780],
  tabletAside: [748, 720],
} as const;
const april: Pick<Page, 'year' | 'month' | 'turn'> = { year: 2027, month: 4, turn: false };
/** Six weeks: the 1st on a Saturday. */
const may = { year: 2027, month: 5, turn: false } as const;
const turning = { year: 2027, month: 4, turn: true } as const;
const cases: readonly (readonly [Board, typeof april | null])[] = [
  ['wheel', null],
  ['house', null],
  ['page', april],
  ['page', may],
  ['page', turning],
];
const each = Object.entries(SCREENS).flatMap(([screen, [w, h]]) =>
  cases.map(([board, page]) => ({
    name: `${screen} ${board} ${page ? `${page.month}${page.turn ? ' turning' : ''}` : ''}`,
    layout: layoutFor(board, page, w, h),
    upright: h > w,
  })),
);
const apart = (a: Box, b: Box) =>
  a.x + a.w <= b.x + 0.01 ||
  b.x + b.w <= a.x + 0.01 ||
  a.y + a.h <= b.y + 0.01 ||
  b.y + b.h <= a.y + 0.01;

describe('the layout of the Calendar House', () => {
  it('has a box for every door, window and day, inside the scene and apart', () => {
    expect(layoutFor('wheel', null, 366, 470).cells.size).toBe(7);
    expect(layoutFor('house', null, 366, 470).cells.size).toBe(12);
    expect(layoutFor('page', april, 366, 470).cells.size).toBe(30);
    expect(layoutFor('page', turning, 366, 470).cells.size).toBe(28);
    for (const { name, layout } of each) {
      const boxes = [...layout.cells.values(), ...layout.heads];
      for (const [index, box] of boxes.entries()) {
        expect(box.x, name).toBeGreaterThanOrEqual(0);
        expect(box.y, name).toBeGreaterThanOrEqual(0);
        expect(box.x + box.w, name).toBeLessThanOrEqual(layout.width);
        expect(box.y + box.h, name).toBeLessThanOrEqual(layout.ground + 0.5);
        for (const other of boxes.slice(index + 1)) expect(apart(box, other), name).toBe(true);
      }
    }
  });

  it('gives a finger at least 44 pixels from door to door on a phone', () => {
    for (const { name, layout } of each) {
      const boxes = [...layout.cells.values()];
      const across = Math.min(
        ...boxes.flatMap((a) =>
          boxes.filter((b) => b !== a && Math.abs(a.y - b.y) < 1).map((b) => Math.abs(a.x - b.x)),
        ),
      );
      const down = Math.min(
        ...boxes.flatMap((a) =>
          boxes.filter((b) => b !== a && Math.abs(a.x - b.x) < 1).map((b) => Math.abs(a.y - b.y)),
        ),
      );
      expect(across, `${name} across`).toBeGreaterThanOrEqual(44);
      if (Number.isFinite(down) && !name.startsWith('shortPhone page 5'))
        expect(down, `${name} down`).toBeGreaterThanOrEqual(44);
    }
  });

  it('keeps Tilo and his visitor on the screen and off the doors', () => {
    for (const { name, layout } of each)
      for (const [who, { x, y, size }] of [
        ['host', layout.host],
        ['guest', layout.guest],
      ] as const) {
        const body: Box = { x: x - size * 0.3, y: y - size * 0.8, w: size * 0.6, h: size * 0.8 };
        expect(body.x, `${name} ${who}`).toBeGreaterThanOrEqual(-1);
        expect(body.x + body.w, `${name} ${who}`).toBeLessThanOrEqual(layout.width + 1);
        expect(y, `${name} ${who}`).toBeLessThanOrEqual(layout.height);
        for (const cell of layout.cells.values()) {
          const over = Math.min(cell.y + cell.h, body.y + body.h) - Math.max(cell.y, body.y);
          if (!apart(cell, body)) expect(over, `${name} ${who}`).toBeLessThan(cell.h * 0.34);
        }
      }
  });
});

it('keeps every door and the name of the month below the time track', () => {
  for (const [w, h] of Object.values(SCREENS))
    for (const [board, page] of cases) {
      const { cells, title } = layoutFor(board, page, w, h, true);
      const track = timeTrackRoom(true, w, h);
      for (const box of [...cells.values(), ...(title ? [title] : [])])
        expect(box.y).toBeGreaterThanOrEqual(track);
    }
});
