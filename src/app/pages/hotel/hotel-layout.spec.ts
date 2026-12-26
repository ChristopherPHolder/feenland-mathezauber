import { describe, expect, it } from 'vite-plus/test';
import { among, hotelLayout, onTray, spotAt, trayAt } from './hotel-layout';
import { FLOOR_PIECES, type Room, type Spot, spotsOf } from './hotel-room';

const SIZES = [
  [310, 180],
  [348, 225],
  [366, 400],
  [744, 540],
  [650, 540],
  [480, 290],
  [330, 235],
] as const;
/** Every row of three pieces there can be. */
const PIECES = [...FLOOR_PIECES, 'sofa'] as const;
const ROOMS: readonly Room[] = PIECES.flatMap((a) =>
  PIECES.flatMap((b) => PIECES.map((c) => ({ floor: [a, b, c] }))),
).filter(({ floor }) => new Set(floor).size === 3 && !(floor.includes('bed') && floor.includes('tub')) && !(floor.includes('sofa') && (floor.includes('bed') || floor.includes('tub')))); // prettier-ignore

describe('the places in the room', () => {
  it.each(SIZES)('fit into %i × %i, whatever stands there', (width, height) => {
    for (const room of ROOMS)
      for (const timed of [false, true]) {
        const at = hotelLayout(width, height, { room, things: 5, timed });
        const name = `${room.floor.join(' ')} ${timed}`;
        expect(Object.keys(at.spots).sort(), name).toEqual([...spotsOf(room)].sort());
        for (const { x, y, size } of Object.values(at.spots) as (typeof at.tray)[0][]) {
          expect(x - size / 2, name).toBeGreaterThanOrEqual(-size * 0.2);
          expect(x + size / 2, name).toBeLessThanOrEqual(width + size * 0.2);
          expect(y - size, name).toBeGreaterThanOrEqual(at.top - 2);
          expect(y, name).toBeLessThanOrEqual(at.edge + 0.01);
        }
        for (const { x, y, size } of at.tray) {
          expect(x - size / 2, name).toBeGreaterThanOrEqual(0);
          expect(x + size / 2, name).toBeLessThanOrEqual(width);
          expect(y, name).toBeLessThan(height);
        }
        // The window hangs on the wall, beside the shelf.
        const apart = Math.abs(at.window.x - at.shelf.x);
        expect(apart, name).toBeGreaterThan(at.unit * 0.8 + at.window.size * 0.35);
        expect(at.window.x, name).toBeGreaterThan(at.window.size * 0.4);
        expect(at.window.x, name).toBeLessThan(width - at.window.size * 0.4);
      }
  });

  it.each(SIZES)('a finger finds every one of them in %i × %i', (width, height) => {
    for (const room of ROOMS) {
      const at = hotelLayout(width, height, { room, things: 6, timed: false });
      for (const [spot, { x, y, size }] of Object.entries(at.spots) as [
        Spot,
        (typeof at.tray)[0],
      ][]) {
        expect(spotAt(at, x, y - size * 0.4), `${room.floor.join(' ')}: ${spot}`).toBe(spot);
        expect(onTray(at, y - size * 0.4)).toBe(false);
      }
      at.tray.forEach(({ x, y, size }, n) => {
        expect(onTray(at, y - size * 0.5)).toBe(true);
        expect(trayAt(at, x)).toBe(n);
      });
    }
  });

  it.each(SIZES)(
    'nothing is cut off at the edge when three share a place in %i × %i',
    (width, height) => {
      for (const room of ROOMS) {
        const at = hotelLayout(width, height, { room, things: 5, timed: false });
        for (const place of [at.spots['gap 0']!, at.spots['gap 3']!])
          for (const k of [0, 1, 2]) {
            const { x, size } = among(place, k, 3);
            expect(x - size / 2).toBeGreaterThanOrEqual(-size * 0.2);
            expect(x + size / 2).toBeLessThanOrEqual(width + size * 0.2);
          }
      }
    },
  );

  it('stands three things beside each other without one hiding another', () => {
    const place = { x: 100, y: 100, size: 40 };
    expect(among(place, 0, 1)).toEqual(place);
    const three = [0, 1, 2].map((k) => among(place, k, 3));
    expect(three[1]!.x).toBeCloseTo(100);
    expect(three[1]!.x - three[0]!.x).toBeGreaterThan(three[0]!.size * 0.7);
  });
});
