import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  cellOf,
  DOWN,
  facing,
  gatesOf,
  LEFT,
  lineOf,
  lookAhead,
  type Maze,
  openMaze,
  push,
  reach,
  RIGHT,
  standsAt,
  turned,
  turnsOf,
  UP,
  walkTo,
  wayTo,
} from './maze-board';

/** A library drawn with lines: every sign says where its ways lead. */
const SIGNS: Readonly<Record<string, number>> = {
  '│': UP | DOWN, '─': LEFT | RIGHT, '└': UP | RIGHT, '┌': RIGHT | DOWN, '┐': DOWN | LEFT, '┘': UP | LEFT, '├': UP | RIGHT | DOWN, '┤': UP | DOWN | LEFT, '┬': LEFT | RIGHT | DOWN, '┴': LEFT | RIGHT | UP, '┼': 15,
}; // prettier-ignore
function draw(text: string, spare?: string): Maze {
  const rows = text.split('/');
  const tiles = [...rows.join('')].map((sign, id) => ({ id, open: SIGNS[sign]! }));
  const lines = rows.length === 3 ? [1] : [1, 3];
  return {
    size: rows.length,
    tiles,
    spare: spare ? { id: tiles.length, open: SIGNS[spare]! } : null,
    rows: lines,
    cols: lines,
    at: [0],
  };
}
const ids = (maze: Maze) => maze.tiles.map(({ id }) => id);

describe('the pieces of floor', () => {
  it('turn to the right', () => {
    expect(turned(UP | RIGHT, 1)).toBe(RIGHT | DOWN);
    expect(turned(LEFT | UP, 1)).toBe(UP | RIGHT);
    expect(turned(UP | DOWN, 1)).toBe(LEFT | RIGHT);
    expect(turned(UP | RIGHT | DOWN, 4)).toBe(UP | RIGHT | DOWN);
    expect([UP | DOWN, UP | RIGHT, UP | RIGHT | DOWN, 15].map(turnsOf)).toEqual([2, 4, 4, 1]);
  });
});

describe('walking', () => {
  const maze = draw('┌─┐/│└│/└─┘');
  it('needs a way on both sides of every step', () => {
    expect([...reach(maze, 0)].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 5, 6, 7, 8]);
    expect(reach(maze, 4)).toEqual([4]);
  });
  it('takes the shortest way', () => {
    expect(wayTo(maze, 0, 5)).toEqual([0, 1, 2, 5]);
    expect(wayTo(maze, 0, 0)).toEqual([0]);
    expect(wayTo(maze, 0, 4)).toBe(null);
  });
});

describe('pushing', () => {
  it('goes round when there is no loose piece', () => {
    const maze = draw('┌─┐/│└│/└─┘');
    const right = push(maze, { lie: 'row', line: 1, way: 1 });
    expect(ids(right)).toEqual([0, 1, 2, 5, 3, 4, 6, 7, 8]);
    const down = push(maze, { lie: 'col', line: 1, way: 1 });
    expect(ids(down)).toEqual([0, 7, 2, 3, 1, 5, 6, 4, 8]);
    for (const gate of gatesOf(maze)) expect(push(push(maze, gate), facing(gate))).toEqual(maze);
  });
  it('puts the loose piece in, and the last one falls out', () => {
    const maze = draw('┌─┐/│└│/└─┘', '┴');
    const after = push(maze, { lie: 'row', line: 1, way: -1 }, 1);
    expect(ids(after)).toEqual([0, 1, 2, 4, 5, 9, 6, 7, 8]);
    expect(after.tiles[5]!.open).toBe(turned(SIGNS['┴']!, 1));
    expect(after.spare).toEqual(maze.tiles[3]);
  });
  it('carries people along, and nobody falls out', () => {
    const maze = { ...draw('┌─┐/│└│/└─┘', '┴'), at: [3, 4] };
    const after = push(maze, { lie: 'row', line: 1, way: -1 });
    expect(standsAt(after, 0)).toBe(5);
    expect(standsAt(after, 1)).toBe(3);
    const round = push({ ...draw('┌─┐/│└│/└─┘'), at: [3] }, { lie: 'row', line: 1, way: -1 });
    expect(standsAt(round, 0)).toBe(5);
  });
});

describe('thinking ahead', () => {
  it('finds ways that really work, and no shorter one exists', () => {
    const random = seeded(4);
    for (let n = 0; n < 25; n++) {
      const spare = n % 2 === 1;
      const empty = openMaze({ size: spare ? 3 : 4, rows: [1], cols: spare ? [1] : [1, 2], spare }, random); // prettier-ignore
      const maze = { ...empty, at: [empty.tiles[n % 9]!.id] };
      const ahead = lookAhead(maze, 0, { most: 2 });
      const one = lookAhead(maze, 0, { most: 1 });
      for (const [id, { pushes, steps }] of ahead) {
        let now: Maze = maze;
        for (const { stand, gate, turn } of steps) {
          expect(reach(now, standsAt(now, 0))).toContain(stand);
          now = push(walkTo(now, 0, stand), gate, turn);
        }
        expect(steps).toHaveLength(pushes);
        expect(reach(now, standsAt(now, 0)), `${n}: ${id}`).toContain(cellOf(now, id));
        expect(one.has(id)).toBe(pushes < 2);
      }
      const still = lookAhead(maze, 0, { most: 2, stays: true });
      for (const [id, { pushes }] of still) expect(ahead.get(id)!.pushes).toBeLessThanOrEqual(pushes); // prettier-ignore
    }
  });
  it('goes through a line in the direction of the push', () => {
    expect(lineOf({ size: 3 }, { lie: 'col', line: 2, way: -1 })).toEqual([8, 5, 2]);
  });
});
