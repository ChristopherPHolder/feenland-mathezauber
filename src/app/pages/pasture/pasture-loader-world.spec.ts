import { describe, expect, it } from 'vite-plus/test';
import { AWAY, HOP, KNOCK, LAY, layState, LOOP, PIECES, REST, TILES } from './pasture-loader-world';

const LAID = TILES.length * LAY;

describe('the loading scene of Dragon Meadows', () => {
  it('lays tile after tile', () => {
    for (let tile = 0; tile < TILES.length; tile++)
      expect(layState((tile + 0.5) * LAY)).toMatchObject({
        round: 0,
        laid: tile,
        fall: expect.closeTo(0.5, 6),
        fence: 0,
        hop: 0,
      });
  });
  it('builds the fence once the grass is down, and then the dragon comes in', () => {
    expect(layState(LAID + KNOCK * 3.5)).toMatchObject({
      laid: TILES.length,
      fence: expect.closeTo(3.5, 6),
      hop: 0,
    });
    const built = LAID + PIECES * KNOCK;
    expect(layState(built + HOP / 2)).toMatchObject({ fence: PIECES, hop: expect.closeTo(0.5, 6) });
    expect(layState(built + HOP + REST / 2)).toMatchObject({ hop: 1, away: 0 });
    expect(layState(built + HOP + REST + AWAY * 0.99).away).toBeGreaterThan(0.95);
  });
  it('starts over with the next dragon', () => {
    for (const round of [0, 1, 2, 5])
      expect(layState(round * LOOP + 0.01)).toMatchObject({ round, laid: 0, fence: 0, hop: 0 });
  });
  it('has no tile twice', () => {
    expect(new Set(TILES).size).toBe(TILES.length);
  });
});
