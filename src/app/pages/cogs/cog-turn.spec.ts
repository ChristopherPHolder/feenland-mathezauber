import { describe, expect, it } from 'vite-plus/test';
import { type Cog, run, teethOf } from './cog-gears';
import { alongBelt, arrowOutline, beltPath, cogOutline, phasesOf } from './cog-turn';

const FULL = Math.PI * 2;

describe('the shapes of The Music Box', () => {
  it('lets teeth meet gaps, however far it has turned', () => {
    const cogs: readonly Cog[] = [
      { x: 0, y: 0, size: 2 },
      { x: 3, y: 0, size: 1 },
      { x: 3 + 4 * Math.cos(0.4), y: 4 * Math.sin(0.4), size: 3 },
      { x: 3 + 4 * Math.cos(0.4), y: 4 * Math.sin(0.4) + 5, size: 2 },
    ];
    const now = run(cogs);
    const phases = phasesOf(cogs, now);
    for (const turned of [0, 0.3, 2, 9.1])
      for (let n = 1; n < cogs.length; n++) {
        const [a, b] = [cogs[n - 1]!, cogs[n]!];
        const angle = Math.atan2(b.y - a.y, b.x - a.x);
        const tooth = (at: number, k: number) => ((at - phases[k]! - now.turns[k]! * turned) / FULL) * teethOf(cogs[k]!.size); // prettier-ignore
        // Where one has the middle of a tooth, the other has the middle of a gap.
        const sum = tooth(angle, n - 1) + tooth(angle + Math.PI, n);
        expect(Math.abs(sum - Math.floor(sum) - 0.5), `${n} at ${turned}`).toBeLessThan(1e-6);
      }
  });

  it('gives a cog as many teeth as it says', () => {
    for (const size of [1, 2, 3] as const) expect(cogOutline(size)).toHaveLength(teethOf(size) * 4);
  });

  it('runs a belt round both drums, crossed only where it says so', () => {
    const [a, b] = [
      { x: 0, y: 0, size: 2 },
      { x: 5, y: 0, size: 1 },
    ] as const;
    const crossings = (crossed: boolean) => {
      const path = beltPath(a, b, crossed);
      // On its way between the cogs a crossed belt goes over the line that joins them.
      return path.filter(([x, y], n) => {
        const [nx, ny] = path[(n + 1) % path.length]!;
        return y * ny < 0 && Math.min(x, nx) > 0.2 && Math.max(x, nx) < 4.9;
      }).length;
    };
    expect(crossings(false)).toBe(0);
    expect(crossings(true)).toBe(2);
    // Clockwise round the first cog, seen from above (y goes down).
    const [first, next] = beltPath(a, b, false);
    expect(first![0] * next![1] - first![1] * next![0]).toBeGreaterThan(0);
    expect(alongBelt(beltPath(a, b, false), 8, 3)).toHaveLength(8);
  });

  it('points an arrow the way it goes round', () => {
    for (const way of [1, -1] as const) {
      const [first, next] = arrowOutline(way, 1, 0.2);
      const cross = first![0] * next![1] - first![1] * next![0];
      expect(Math.sign(cross)).toBe(way);
    }
  });
});
