import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { readLand } from './turtle-album';
import {
  firstHover,
  gullTakes,
  harvestOf,
  helpFor,
  hoverAt,
  joinsOf,
  openGame,
  rivalTakes,
  starsFor,
  take,
  turned,
} from './turtle-game';
import { animalsOn, coveredBy, placesOn, type Shell, type Tile } from './turtle-land';
import { turtleStages } from './turtle-stages';

const land = (text: string): Shell => readLand(text)!;
const WOODS: Tile = {
  id: 1,
  halves: [
    { land: 'forest', houses: 0 },
    { land: 'lake', houses: 0 },
  ],
};

describe('holding a tile over the shell', () => {
  it('hovers where the finger is, turned until it fits', () => {
    const shell = land('3x3:m0..m0.m0...');
    expect(hoverAt(shell, 1, 0)).toEqual({ at: 1, turn: 0 });
    // To the right of 4 is a field, so it turns on: down.
    expect(hoverAt(shell, 4, 0)).toEqual({ at: 4, turn: 1 });
    expect(hoverAt(shell, 0, 0)).toBe(null);
  });

  it('does something every time the turning button is pressed', () => {
    for (const stage of turtleStages) {
      const { shell } = openGame(stage, seeded(3));
      for (const place of placesOn(shell)) {
        const next = turned(shell, place);
        expect(next).not.toEqual(place);
        expect(coveredBy(shell, next)).not.toBe(null);
      }
    }
    // Only one way to lie: end to end.
    const narrow = land('3x3:..m0m0m0m0m0m0m0');
    expect(turned(narrow, { at: 0, turn: 0 })).toEqual({ at: 1, turn: 2 });
  });

  it('shows what it would join', () => {
    const shell = land('4x3:f1f0..l0..l2....');
    // The wood on its left, and the lake under its other half.
    expect(joinsOf(shell, WOODS, { at: 2, turn: 0 })).toEqual([0, 1, 7]);
    // Here the lake is out of reach.
    expect(joinsOf(shell, WOODS, { at: 5, turn: 1 })).toEqual([0, 1]);
  });

  it('always has somewhere to hover while a tile fits', () => {
    for (const stage of turtleStages) {
      const { shell } = openGame(stage, seeded(1));
      expect(coveredBy(shell, firstHover(shell, null)!)).not.toBe(null);
    }
    expect(firstHover(land('3x3:m0m0m0m0m0m0m0m0.'), null)).toBe(null);
  });
});

describe('the row of tiles', () => {
  const stage = turtleStages[0]!;
  it('brings the next one when one is laid, and leaves the others where they are', () => {
    const game = openGame(stage, seeded(2));
    const next = take(game, { tile: 1, place: placesOn(game.shell)[0]! });
    expect(next.offer).toEqual([game.offer[0], game.sea[0], game.offer[2]]);
  });
  it('is never robbed of the tile in the hand', () => {
    const game = openGame(stage, seeded(2));
    for (let seed = 0; seed < 30; seed++) {
      const { index, game: after } = gullTakes(game, 1, seeded(seed));
      expect(index).not.toBe(1);
      expect(after.offer[1]).toBe(game.offer[1]);
      expect(after.offer[index]).toBe(game.sea[0]);
    }
  });
  it('serves the neighbour too, who has a shell of its own', () => {
    const duel = turtleStages.find(({ rival }) => rival)!;
    const game = openGame(duel, seeded(4));
    const choice = rivalTakes(game, duel, seeded(4))!;
    expect(choice.game.shell).toBe(game.shell);
    expect(choice.game.rival).not.toEqual(game.rival);
    expect(choice.game.offer).toHaveLength(3);
    expect(rivalTakes(openGame(stage, seeded(4)), stage)).toBe(null);
  });
});

describe('the harvest', () => {
  // Woods of 4 with 2 houses, a lake of 3 with 1, a meadow without a house.
  const shell = land('3x3:f1f1l1f0f0l0m0m0l0');
  it('asks fields times houses, then all together', () => {
    expect(harvestOf(shell, { harvest: 'find', wishes: [] })).toEqual([
      { kind: 'region', region: { land: 'forest', fields: [0, 1, 3, 4], houses: 2 }, answer: 8 },
      { kind: 'total', parts: [3, 8], answer: 11 },
    ]);
  });
  it('only adds up on the first levels, and counts a wish that came true', () => {
    const asks = harvestOf(shell, { harvest: 'add', wishes: [{ kind: 'full' }] });
    expect(asks).toEqual([{ kind: 'total', parts: [3, 8, 10], answer: 21 }]);
    expect(asks[0]!.answer).toBe(animalsOn(shell) + 10);
  });
  it('tells slips apart without saying the number', () => {
    const [woods, total] = harvestOf(shell, { harvest: 'find', wishes: [] });
    expect(helpFor(woods!, 6)).toBe('plus');
    expect(helpFor(woods!, 4)).toBe('oneHouse');
    expect(helpFor(woods!, 10)).toBe('count');
    expect(helpFor(woods!, 12)).toBe('count');
    expect(helpFor(woods!, 9)).toBe('near');
    expect(helpFor(total!, 21)).toBe('near');
    expect(helpFor(total!, 12)).toBe('addUp');
  });
  it('gives stars for the land, or for a bigger one than the neighbour', () => {
    expect([5, 10, 20].map((worth) => starsFor(worth, [8, 15], null))).toEqual([1, 2, 3]);
    expect([5, 16, 20].map((worth) => starsFor(worth, [8, 15], 20))).toEqual([1, 2, 3]);
  });
});
