import { describe, expect, it } from 'vite-plus/test';
import type { Grid } from './snow-field';
import { BESIDE, project, snowLayout, squareSpot } from './snow-layout';
import { snowStages } from './snow-stages';

/** The scene on the screens the game is played on, from a small phone to a big tablet. */
const SCREENS = [
  [300, 220],
  [320, 330],
  [366, 420],
  [390, 560],
  [500, 300],
  [330, 230],
  [744, 660],
  [660, 540],
  [780, 640],
] as const;
const FIELDS = snowStages.map(({ grid, counts }) => ({ grid, edge: counts }));

describe('snow-layout', () => {
  it.each(SCREENS)('keeps every field, its letters and its path on a screen of %i x %i', (w, h) => {
    for (const { grid, edge } of FIELDS)
      for (const timed of [false, true]) {
        const at = snowLayout(w, h, grid, { timed, edge });
        // The numbers at the edge have their own room beside and over the field.
        if (edge) {
          expect(at.left + (grid.columns + BESIDE) * at.cell).toBeLessThanOrEqual(w);
          expect(project(at, 0, grid.rows + BESIDE).y).toBeGreaterThanOrEqual(at.horizon - 0.5);
        }
        expect(at.left - BESIDE * at.cell).toBeGreaterThanOrEqual(0);
        expect(at.left + grid.columns * at.cell).toBeLessThanOrEqual(w);
        expect(at.horizon).toBeGreaterThan(at.bar + 28);
        expect(squareSpot(at, grid, grid.columns * grid.rows - 1).y).toBeGreaterThan(at.horizon);
        const path = project(at, at.home, at.lane - 0.15);
        expect(path.y).toBeLessThanOrEqual(h);
        expect(path.x).toBeGreaterThan(-at.cell * 0.2);
        expect(project(at, at.den, 0).x).toBeLessThan(w);
      }
  });

  it('is big enough for a finger on a phone and a tablet', () => {
    const grid: Grid = { columns: 8, rows: 8, points: false };
    expect(snowLayout(390, 520, grid, { timed: true }).cell).toBeGreaterThan(38);
    expect(snowLayout(744, 660, grid, { timed: true }).cell).toBeGreaterThan(60);
  });
});
