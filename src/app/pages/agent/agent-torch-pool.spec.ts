import { describe, expect, it } from 'vite-plus/test';
import { creep, flicker, TAIL, torchPool } from './agent-torch-pool';

const at = { machine: { x: 8, y: 300, w: 640, h: 200 }, perch: { x: 470, y: 299, size: 110 } };
const steps = Array.from({ length: 21 }, (_, n) => n / 20);

describe('the torch that runs down', () => {
  it('gets smaller all the time and goes out at the end', () => {
    const sizes = steps.map((gone) => torchPool(at, gone).r);
    sizes.slice(1).forEach((r, n) => expect(r).toBeLessThan(sizes[n]!));
    expect(sizes[0]).toBeGreaterThan(at.machine.w * 0.7);
    expect(sizes.at(-1)).toBe(0);
    expect(torchPool(at, 0.9).r).toBeLessThan(at.machine.w * 0.3);
  });

  it('hides the chameleon from its tail to its nose', () => {
    expect(creep(0)).toBe(TAIL);
    steps.slice(1).forEach((gone, n) => expect(creep(gone)).toBeLessThan(creep(steps[n]!)));
  });

  it('flickers only towards the end', () => {
    for (let t = 0; t < 5; t += 0.05) {
      expect(flicker(0.4, t)).toBe(0);
      expect(flicker(1, t)).toBe(0);
      expect(flicker(0.95, t)).toBeLessThan(0.8);
    }
  });
});
