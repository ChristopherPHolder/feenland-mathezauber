import { describe, expect, it } from 'vite-plus/test';
import { LANDS } from './lands';
import {
  build,
  freshVoyage,
  goTo,
  isShipReady,
  nextLand,
  openLands,
  parseVoyage,
  sail,
  SHIP_PIECES,
  Voyage,
} from './voyage';

describe('the ship to the next land', () => {
  it('has a ship for every land but the first, each a little bigger', () => {
    expect(SHIP_PIECES).toHaveLength(LANDS.length - 1);
    expect([...SHIP_PIECES]).toEqual([...SHIP_PIECES].sort((a, b) => a - b));
  });

  it('is built from new stars, and only a finished one sails', () => {
    const almost = build(freshVoyage, SHIP_PIECES[0]! - 1);
    expect(isShipReady(almost)).toBe(false);
    expect(sail(almost)).toBe(almost);
    const ready = build(almost, 3);
    expect(isShipReady(ready)).toBe(true);
    const there = sail(ready);
    expect(there).toEqual({ version: 1, pieces: 2, open: 2, here: LANDS[1].id });
  });

  it('opens every land in turn, then needs no more pieces', () => {
    let voyage: Voyage = freshVoyage;
    for (const pieces of SHIP_PIECES) voyage = sail(build(voyage, pieces));
    expect(openLands(voyage)).toEqual(LANDS.map(({ id }) => id));
    expect(nextLand(voyage)).toBeNull();
    expect(build(voyage, 5)).toBe(voyage);
    expect(isShipReady(voyage)).toBe(false);
  });

  it('goes back to open lands only', () => {
    const voyage = sail(build(freshVoyage, SHIP_PIECES[0]!));
    expect(goTo(voyage, LANDS[0].id).here).toBe(LANDS[0].id);
    expect(goTo(voyage, LANDS[3].id)).toBe(voyage);
  });

  it('reads its own save back, and a damaged one as far as it makes sense', () => {
    const voyage = build(sail(build(freshVoyage, 30)), 4);
    expect(parseVoyage(JSON.parse(JSON.stringify(voyage)))).toEqual(voyage);
    expect(parseVoyage('nonsense')).toEqual(freshVoyage);
    expect(parseVoyage({ version: 1, pieces: -3, open: 99, here: 'moon' })).toEqual({
      ...freshVoyage,
      open: LANDS.length,
    });
  });
});
