import { describe, expect, it } from 'vite-plus/test';
import { enviesAfter, seatsRound } from './picnic-seats';

const BLANKET = { width: 6.4, depth: 4.2 };
const CENTRE_Z = 0.45;

describe('picnic seats', () => {
  it('seats one guest across the food, facing it', () => {
    const [seat] = seatsRound(1, CENTRE_Z);
    expect(seat.x).toBeCloseTo(0);
    expect(seat.z).toBeLessThan(CENTRE_Z - 2);
    expect(seat.facing).toBeCloseTo(0);
  });

  it('spreads guests round the food, mirrored left to right, with the near side open', () => {
    for (const count of [2, 3, 4, 6, 8, 10]) {
      const seats = seatsRound(count, CENTRE_Z);
      expect(seats).toHaveLength(count);
      seats.forEach((seat, index) => {
        const mirror = seats[count - 1 - index];
        expect(seat.x).toBeCloseTo(-mirror.x);
        expect(seat.z).toBeCloseTo(mirror.z);
        // Nobody sits between the food and the child.
        expect(seat.z).toBeLessThan(CENTRE_Z + 1);
      });
    }
  });

  it('seats every guest at the blanket, its plate in front of it and clear of the food', () => {
    for (let count = 1; count <= 10; count++)
      for (const seat of seatsRound(count, CENTRE_Z)) {
        // At the edge: a sitting guest is about 0.4 across its middle.
        expect(Math.abs(seat.x)).toBeLessThanOrEqual(BLANKET.width / 2 + 0.35);
        expect(Math.abs(seat.z)).toBeLessThanOrEqual(BLANKET.depth / 2 + 0.35);
        expect(Math.hypot(seat.x - seat.plateX, seat.z - seat.plateZ)).toBeGreaterThan(
          0.75 * seat.scale,
        );
        // A pie (radius 1.15) or a bar (3.8 long, 0.9 deep) in the middle; plates up to 0.4 wide.
        const offPie = Math.hypot(seat.plateX, seat.plateZ - CENTRE_Z) >= 1.15 + 0.4 * seat.scale;
        const offBar =
          Math.abs(seat.plateX) >= 1.9 + 0.4 * seat.scale ||
          Math.abs(seat.plateZ - CENTRE_Z) >= 0.45 + 0.4 * seat.scale;
        expect(offPie && offBar).toBe(true);
      }
  });

  it('sits closer round a pie, still with the plates clear of its cut marks', () => {
    for (let count = 1; count <= 10; count++)
      for (const seat of seatsRound(count, CENTRE_Z, true)) {
        expect(Math.hypot(seat.x - seat.plateX, seat.z - seat.plateZ)).toBeGreaterThan(
          0.7 * seat.scale,
        );
        expect(Math.hypot(seat.plateX, seat.plateZ - CENTRE_Z)).toBeGreaterThan(
          1.15 + 0.4 * seat.scale,
        );
      }
  });

  it.each([false, true])('gives neighbours room to sit (round a pie: %s)', (pie) => {
    for (let count = 2; count <= 10; count++) {
      const seats = seatsRound(count, CENTRE_Z, pie);
      for (let i = 1; i < count; i++) {
        const gap = Math.hypot(seats[i].x - seats[i - 1].x, seats[i].z - seats[i - 1].z);
        expect(gap).toBeGreaterThan(0.8 * seats[i].scale);
      }
    }
  });

  it('knows who envies whom after an uneven cut', () => {
    const friends = ['fox', 'bear', 'duck'];
    const after = (...sizes: number[]) => enviesAfter({ foods: [{ sizes }], guests: friends });
    expect(after(0.5, 0.25, 0.25)).toEqual({ from: 1, to: 0 });
    // Somebody got nothing.
    expect(after(0.5, 0.5)).toEqual({ from: 2, to: 0 });
    expect(after(1 / 3, 1 / 3, 1 / 3)).toBeNull();
    // Nobody can say who gets the fourth piece, and a whole pie is nobody's.
    expect(after(0.25, 0.25, 0.4, 0.1)).toBeNull();
    expect(after(1)).toBeNull();
  });
});
