import { describe, expect, it } from 'vite-plus/test';
import { gatesOf } from './maze-board';
import { cellBox, gateAt, layoutFor, trackInset } from './maze-layout';
import { mazeStages } from './maze-stages';
import { openMaze } from './maze-board';

/** The scene's size on a phone, a small phone, both sideways, and tablets. */
const SCENES = [
  [390, 470], [375, 330], [320, 260], [844, 290], [430, 270], [768, 640], [680, 560], [820, 860], [1024, 440],
] as const; // prettier-ignore

describe('the layout of the library', () => {
  it.each(SCENES)('keeps every piece and every arrow in a scene of %i x %i', (width, height) => {
    for (const timed of [false, true])
      for (const { plan, stage } of mazeStages) {
        const at = layoutFor(width, height, plan.size, { timed });
        const top = timed ? trackInset(width, height) : 0;
        for (let cell = 0; cell < plan.size ** 2; cell++) {
          const box = cellBox(at, cell);
          expect(box.x, `${stage}`).toBeGreaterThan(0);
          expect(box.x + box.width).toBeLessThan(width);
          expect(box.y).toBeGreaterThan(top);
          expect(box.y + box.height).toBeLessThan(height);
        }
        for (const gate of gatesOf(openMaze(plan))) {
          const { x, y, size } = gateAt(at, gate);
          expect(x - size / 2).toBeGreaterThan(-5);
          expect(x + size / 2).toBeLessThan(width + 5);
          expect(y - size / 2).toBeGreaterThan(top - 6);
          expect(y + size / 2).toBeLessThan(height + 6);
        }
      }
  });
  it('leaves room to tap: the arrows are never closer than a finger', () => {
    for (const { plan } of mazeStages) {
      const at = layoutFor(390, 470, plan.size);
      const gates = gatesOf(openMaze(plan)).map((gate) => gateAt(at, gate));
      for (const [n, a] of gates.entries())
        for (const b of gates.slice(n + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(48); // prettier-ignore
    }
  });
});
