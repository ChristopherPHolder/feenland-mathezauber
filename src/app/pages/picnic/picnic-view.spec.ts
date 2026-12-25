import { describe, expect, it } from 'vite-plus/test';
import type { Food } from './picnic-levels';
import {
  blanketBoxes,
  closeView,
  flatBlankets,
  FOOD_Z,
  layFlat,
  layOnFood,
  pairView,
  type Laid,
  PIE_RADIUS,
  projectClose,
  STRIP_LENGTH,
  trackInset,
} from './picnic-view';

/** Scenes from the smallest phone to a big iPad, upright and sideways. */
const BOXES = [
  [300, 190],
  [300, 260],
  [355, 330],
  [370, 560],
  [420, 300],
  [560, 260],
  [640, 620],
  [768, 780],
  [780, 700],
];
const FOODS: Food[] = ['pie', 'cake', 'bar', 'ribbon'];
const TOPS = { pie: 0.28, cake: 0.5, bar: 0.33, ribbon: 0.1 };
const round = (food: Food) => food === 'pie' || food === 'cake';

/** Where the browser draws a point of the drawing (0 to 1 each way) with this transform. */
function drawn({ width, height, transform }: Laid, u: number, v: number) {
  const m = transform.slice('matrix3d('.length, -1).split(',').map(Number);
  const [x, y] = [u * width, v * height];
  const w = m[3] * x + m[7] * y + m[15];
  return { x: (m[0] * x + m[4] * y + m[12]) / w, y: (m[1] * x + m[5] * y + m[13]) / w };
}
/** The middles of `ticks` marks round a pie's cutting board, or along a bar's. */
const marks = (food: Food, ticks: number) =>
  Array.from({ length: round(food) ? ticks : ticks - 1 }, (_, i) => {
    const angle = (i / ticks) * 2 * Math.PI;
    return round(food)
      ? { u: 0.5 + (57 / 124) * Math.sin(angle), v: 0.5 - (57 / 124) * Math.cos(angle) }
      : { u: (4 + (112 * (i + 1)) / ticks) / 120, v: 0.5 };
  });

describe('the food on the blanket and what lies over it', () => {
  for (const food of FOODS)
    it(`lays the drawing of a ${food} exactly on it`, () => {
      for (const [width, height] of BOXES) {
        const view = closeView(food, 4, width, height, true);
        const laid = layOnFood(view, food, true);
        const y = TOPS[food];
        const middle = projectClose(view, { x: 0, y, z: FOOD_Z });
        const half = round(food) ? PIE_RADIUS : STRIP_LENGTH / 2;
        const right = projectClose(view, { x: half, y, z: FOOD_Z });
        const shown = drawn(laid, 0.5, 0.5);
        const edge = drawn(laid, 0.5 + (round(food) ? 44 / 124 : 56 / 120), 0.5);
        expect(shown.x).toBeCloseTo(middle.x, 1);
        expect(shown.y).toBeCloseTo(middle.y, 1);
        expect(edge.x).toBeCloseTo(right.x, 1);
        expect(edge.y).toBeCloseTo(right.y, 1);
      }
    });

  it('finds the place on the drawing under a finger again', () => {
    for (const food of FOODS)
      for (const [width, height] of BOXES)
        for (const laid of [
          layOnFood(closeView(food, 3, width, height, false), food, true),
          layFlat(food, true, width, height, false),
        ])
          for (const [u, v] of [
            [0.1, 0.2],
            [0.5, 0.5],
            [0.9, 0.7],
          ]) {
            const place = laid.transform.startsWith('matrix3d')
              ? drawn(laid, u, v)
              : {
                  x: Number(/\((-?[\d.]+)px/.exec(laid.transform)![1]) + u * laid.width,
                  y: Number(/, (-?[\d.]+)px/.exec(laid.transform)![1]) + v * laid.height,
                };
            const back = laid.locate(place.x, place.y);
            expect(back.x).toBeCloseTo(u, 3);
            expect(back.y).toBeCloseTo(v, 3);
          }
  });

  it('keeps every mark in the picture, below the time track', () => {
    for (const food of FOODS)
      for (const [width, height] of BOXES)
        for (const friends of [2, 4, 8]) {
          const laid = layOnFood(closeView(food, friends, width, height, true), food, true);
          for (const { u, v } of marks(food, 16)) {
            const { x, y } = drawn(laid, u, v);
            const name = `${food} for ${friends} in ${width}x${height}`;
            expect(x, name).toBeGreaterThan(0);
            expect(x, name).toBeLessThan(width);
            expect(y, name).toBeGreaterThan(trackInset(width, height));
            expect(y, name).toBeLessThan(height);
          }
        }
  });

  it('shows every friend where there is room, and stays close where there is not', () => {
    const unit = (width: number, height: number, friends: number) =>
      projectClose(closeView('pie', friends, width, height, true), { x: 0, y: 0.28, z: FOOD_Z })
        .unit;
    expect(unit(768, 780, 8)).toBeLessThan(unit(768, 780, 1));
    expect(unit(370, 560, 8)).toBe(unit(370, 560, 1));
  });

  it('gives each blanket of a comparison its own half to tap, below the time track', () => {
    for (const [width, height] of BOXES)
      for (const [left, right] of [
        blanketBoxes(pairView(width, height, true)),
        flatBlankets(width, height, true),
      ]) {
        const name = `${width}x${height}`;
        expect(left.left, name).toBeGreaterThanOrEqual(0);
        expect(left.left + left.width, name).toBeLessThan(right.left);
        expect(right.left + right.width, name).toBeLessThanOrEqual(width);
        for (const box of [left, right]) {
          expect(box.width, name).toBeGreaterThan(70);
          expect(box.height, name).toBeGreaterThan(70);
          expect(box.top, name).toBeGreaterThan(trackInset(width, height));
          expect(box.top + box.height, name).toBeLessThanOrEqual(height);
        }
      }
  });

  it('shows the food at some size before the scene is measured', () => {
    expect(layOnFood(closeView('pie', 2, 0, 0, false), 'pie', true).width).toBeGreaterThan(100);
    expect(layFlat('bar', true, 0, 0, false).width).toBeGreaterThan(100);
  });
});
