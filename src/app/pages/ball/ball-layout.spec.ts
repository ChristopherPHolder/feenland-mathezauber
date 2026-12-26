import { describe, expect, it } from 'vite-plus/test';
import {
  ballLayout,
  type BallNeeds,
  DANCE,
  dancing,
  flight,
  project,
  SITTING,
  trackInset,
} from './ball-layout';
import { ballStages } from './ball-stages';

/** The box of the scene on the windows that children play in. */
const BOXES = [
  ['a phone', 390, 480],
  ['a phone with its bars', 390, 390],
  ['the smallest phone', 320, 300],
  ['a small phone on its side', 340, 250],
  ['a phone on its side', 520, 300],
  ['an iPad on its side', 690, 590],
  ['an iPad', 768, 660],
  ['a desk', 860, 700],
] as const;
/** Every kind of garden; the mixed ball has several. */
const gardens = ballStages.flatMap((level) =>
  (level.parts.length ? level.parts : [level]).map((part) => ({ ...part, stage: level.stage })),
);
const needsOf = ({ field, want, kind }: (typeof gardens)[number], timed: boolean): BallNeeds => ({
  places: field,
  want,
  rival: kind === 'rival',
  timed,
});

describe('where everything is', () => {
  for (const [name, width, height] of BOXES)
    for (const timed of [false, true])
      it(`fits on ${name}${timed ? ', under the time track' : ''}`, () => {
        for (const garden of gardens) {
          const { stage } = garden;
          const needs = needsOf(garden, timed);
          const layout = ballLayout(width, height, needs);
          const { cell, places, floor, lamps, nox } = layout;
          const half = (cell * SITTING) / 2;
          expect(places, `level ${stage}`).toHaveLength(needs.places);
          const top = timed ? trackInset(height) : 0;
          for (const spot of [...places, ...floor, ...lamps, ...(needs.rival ? [nox] : [])]) {
            const { x, y } = project(layout, spot);
            const size = lamps.includes(spot) ? cell * 0.15 : half;
            expect(x - size, `level ${stage}`).toBeGreaterThanOrEqual(-1);
            expect(x + size, `level ${stage}`).toBeLessThanOrEqual(width + 1);
            expect(y - size, `level ${stage}`).toBeGreaterThanOrEqual(top - 1);
            expect(y + size, `level ${stage}`).toBeLessThanOrEqual(height + 1);
          }
          // Two flowers never share a finger, and nobody sits on the dance floor.
          const all = [...places, ...floor];
          all.forEach((a, n) => {
            for (const b of all.slice(n + 1))
              expect(Math.hypot(a.x - b.x, a.y - b.y), `level ${stage}`).toBeGreaterThan(0.9);
          });
        }
      });

  it('has flowers that a finger can hit on every phone', () => {
    for (const garden of gardens) {
      const { cell } = ballLayout(320, 300, needsOf(garden, false));
      expect(cell * 0.92, `level ${garden.stage}`).toBeGreaterThanOrEqual(40);
    }
  });
  it('puts three flowers in one row', () => {
    const { places } = ballLayout(390, 480, needsOf(gardens[0]!, false));
    expect(new Set(places.map(({ y }) => y)).size).toBe(1);
  });
});

describe('how they fly', () => {
  it('from one place to the other', () => {
    const [from, to] = [
      { x: 0, y: 2 },
      { x: 1, y: 0 },
    ];
    expect(flight(from, to, 0)).toEqual(from);
    expect(flight(from, to, 1).x).toBeCloseTo(1);
    expect(flight(from, to, 1).y).toBeCloseTo(0);
  });
  it('dance from their places, and rise in the end', () => {
    for (const n of [0, 1, 2]) {
      const start = dancing(n, 0);
      expect(start.x).toBeCloseTo((n - 1) * 1.02);
      expect(start.y).toBeCloseTo(0);
      expect(dancing(n, DANCE).y).toBeLessThan(-3);
      for (let t = 0; t < DANCE * 0.8; t += 0.02) {
        const [a, b] = [dancing(n, t), dancing(n, t + 0.02)];
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(0.2);
      }
    }
  });
});
