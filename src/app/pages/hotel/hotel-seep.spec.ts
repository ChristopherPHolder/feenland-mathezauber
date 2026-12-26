import { describe, expect, it } from 'vite-plus/test';
import { hotelLayout } from './hotel-layout';
import type { Room } from './hotel-room';
import { HAND, seepOpacity, seepRadius, seepSide } from './hotel-seep';

const ROOMS: Room[] = [
  { floor: ['bed', 'chair', 'wardrobe'] },
  { floor: ['wardrobe', 'tub', 'chest'] },
  { floor: ['table', 'wardrobe', 'chair'] },
] as Room[];
const SCREENS = [[390, 450], [768, 560], [700, 610], [430, 300]] as const; // prettier-ignore

describe('the guest who comes through the wall', () => {
  it('is nowhere without a clock, shows a hand soon and is all there at midnight', () => {
    expect(seepRadius(0)).toBe(0);
    expect(seepRadius(0.08)).toBeGreaterThan(0.8);
    const steps = [0.1, 0.3, 0.5, 0.7, 0.9, 1];
    steps.slice(1).forEach((gone, n) => {
      expect(seepRadius(gone)).toBeGreaterThan(seepRadius(steps[n]!) + 0.3);
      expect(seepOpacity(gone)).toBeGreaterThan(seepOpacity(steps[n]!));
    });
    // From the hand to the other hand, and to the tip of the tallest hat
    expect(seepRadius(1)).toBeGreaterThan(Math.hypot(1.66 - HAND.x, 0));
    expect(seepRadius(1)).toBeGreaterThan(Math.hypot(1.1 - HAND.x, -4.3 - HAND.y));
  });

  it('waits in the picture, below the time track and away from the edge', () => {
    for (const room of ROOMS)
      for (const [w, h] of SCREENS) {
        const at = hotelLayout(w, h, { room, things: 4, timed: true });
        const { x, y, size } = at.waits;
        expect(x - size * 0.41).toBeGreaterThanOrEqual(0);
        expect(x + size * 0.41).toBeLessThanOrEqual(w);
        expect(y - size).toBeGreaterThanOrEqual(at.top);
        expect(size).toBeGreaterThan(at.unit * 1.6);
        // The first hand shows on the side where no shelf is.
        expect(Math.sign(x - at.shelf.x)).toBe(-seepSide(at));
      }
  });
});
