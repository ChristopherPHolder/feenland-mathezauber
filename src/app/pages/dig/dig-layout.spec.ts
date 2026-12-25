import { describe, expect, it } from 'vite-plus/test';
import { digLayout, numberSpots, squareSpot, squareUnder } from './dig-layout';
import { cluesOf, pictureOf, PICTURES } from './dig-pictures';

/** The scene on the screens the game is played on, from a small phone to a big tablet. */
const SCREENS = [
  [320, 230],
  [320, 330],
  [366, 420],
  [390, 560],
  [500, 300],
  [330, 230],
  [744, 660],
  [660, 540],
  [780, 640],
] as const;

describe('dig-layout', () => {
  it.each(SCREENS)('keeps every wall and its numbers on a screen of %i x %i', (w, h) => {
    for (const id of PICTURES)
      for (const timed of [false, true]) {
        const picture = pictureOf(id);
        const clues = cluesOf(picture);
        const at = digLayout(w, h, clues, { timed });
        const { columns } = clues;
        expect(at.left + picture.width * at.cell).toBeLessThanOrEqual(w);
        expect(at.top + picture.height * at.cell).toBeLessThanOrEqual(at.ground);
        expect(at.ground).toBeLessThan(h);
        for (const { x, y } of numberSpots(at, clues)) {
          expect(x).toBeGreaterThan(at.cell * 0.2);
          expect(y).toBeGreaterThan((timed ? 38 : 0) + at.cell * 0.2);
        }
        for (const stand of at.stands) expect(stand.y).toBeLessThanOrEqual(h);
        picture.squares.forEach((_, n) => {
          const { x, y } = squareSpot(at, columns.length, n);
          expect(squareUnder(at, clues, x + at.cell / 2, y + at.cell / 2)).toBe(n);
        });
        expect(squareUnder(at, clues, at.left - 2, at.top + 2)).toBeNull();
      }
  });

  it('is big enough for a finger on a phone and a tablet', () => {
    const clues = cluesOf(pictureOf('meerkat'));
    expect(digLayout(390, 560, clues, { timed: true }).cell).toBeGreaterThan(34);
    expect(digLayout(660, 540, clues, { timed: true }).cell).toBeGreaterThan(34);
    expect(digLayout(744, 660, clues, { timed: true }).cell).toBeGreaterThan(44);
  });
});
