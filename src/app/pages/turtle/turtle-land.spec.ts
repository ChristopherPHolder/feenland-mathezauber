import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { readLand } from './turtle-album';
import {
  animalsOf,
  animalsOn,
  coveredBy,
  gainOf,
  hasWish,
  lay,
  placesOn,
  regionsOf,
  type Shell,
  tilesFrom,
  worthOf,
} from './turtle-land';
import { openShell, seaOf, turtleStages } from './turtle-stages';

const land = (text: string): Shell => readLand(text)!;

describe('the rules of the land', () => {
  it('counts fields that touch at an edge, never over a corner', () => {
    const shell = land('3x3:f1m0f0f0m0.l0f2.');
    const woods = regionsOf(shell).filter((region) => region.land === 'forest');
    expect(woods.map(({ fields }) => fields)).toEqual([[0, 3], [2], [7]]);
    expect(woods.map(animalsOf)).toEqual([2, 0, 2]);
    expect(animalsOn(shell)).toBe(4);
  });

  it('is worth every field times every house, once two woods have grown together', () => {
    const tile = {
      id: 1,
      halves: [
        { land: 'forest', houses: 0 },
        { land: 'forest', houses: 1 },
      ],
    } as const;
    const shell = land('4x3:f1..f2............'.slice(0, 4) + 'f1..f2........');
    const joined = lay(shell, tile, { at: 1, turn: 0 });
    expect(animalsOn(shell)).toBe(3);
    // Four fields and four houses.
    expect(animalsOn(joined)).toBe(16);
    expect(gainOf(shell, regionsOf(shell), tile, [1, 2])).toBe(13);
  });

  it('knows the gain of a tile without laying it, everywhere on every level', () => {
    for (const stage of turtleStages) {
      const random = seeded(stage.stage);
      let shell = openShell(stage);
      for (const tile of seaOf(stage, random)) {
        const places = placesOn(shell);
        if (!places.length) break;
        for (const place of places) {
          const covered = coveredBy(shell, place)!;
          expect(gainOf(shell, regionsOf(shell), tile, covered)).toBe(
            animalsOn(lay(shell, tile, place)) - animalsOn(shell),
          );
        }
        shell = lay(shell, tile, places[Math.floor(random() * places.length)]!);
      }
      expect(placesOn(shell), `level ${stage.stage}`).toHaveLength(0);
    }
  });

  it('never lays a tile over a stone, a field or the edge', () => {
    const shell = land('3x3:....o....');
    expect(coveredBy(shell, { at: 1, turn: 1 })).toBe(null);
    expect(coveredBy(shell, { at: 2, turn: 0 })).toBe(null);
    expect(coveredBy(shell, { at: 5, turn: 3 })).toEqual([5, 2]);
    expect(lay(shell, { id: 1, halves: [FIELD, FIELD] }, { at: 4, turn: 0 })).toBe(shell);
  });

  it('pays for wishes', () => {
    const shell = land('3x3:l1l0l0l0m0m0m0m1f1');
    const big = { kind: 'big', land: 'lake', fields: 4 } as const;
    expect(hasWish(shell, big)).toBe(true);
    expect(hasWish(shell, { ...big, fields: 5 })).toBe(false);
    expect(hasWish(shell, { kind: 'full' })).toBe(true);
    expect(hasWish(shell, { kind: 'homes', count: 3 })).toBe(true);
    expect(hasWish(shell, { kind: 'homes', count: 4 })).toBe(false);
    expect(worthOf(shell, [big, { kind: 'full' }])).toBe(animalsOn(shell) + 20);
  });

  it('only wishes for a full shell where tiles can fill it', () => {
    /** Fills the first free spot either way, and goes on from there. */
    const fills = (shell: Shell): boolean => {
      const at = shell.spots.indexOf(null);
      if (at < 0) return true;
      return ([0, 1] as const).some((turn) => {
        const next = lay(shell, { id: 1, halves: [FIELD, FIELD] }, { at, turn });
        return next !== shell && fills(next);
      });
    };
    const full = turtleStages.filter(({ wishes }) => wishes.some(({ kind }) => kind === 'full'));
    expect(full.length).toBeGreaterThan(0);
    for (const stage of full) expect(fills(openShell(stage)), `level ${stage.stage}`).toBe(true);
  });

  it('lets every landscape drift by, and never houses on both halves', () => {
    for (const { sea } of turtleStages) {
      const tiles = tilesFrom(sea, 40, seeded(5));
      const lands = new Set(tiles.flatMap(({ halves }) => halves.map((half) => half.land)));
      expect([...lands].sort()).toEqual([...sea.lands].sort());
      for (const { halves } of tiles) expect(Math.min(...halves.map((h) => h.houses))).toBe(0);
    }
  });
});
const FIELD = { land: 'meadow', houses: 0 } as const;
