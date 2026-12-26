import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { cellOf, facing, freeGates, gatesOf, lookAhead, push, reach, standsAt, turnsOf, UP, walkTo } from './maze-board'; // prettier-ignore
import type { FrameBook } from './maze-frame';
import {
  arrive,
  booksOf,
  canFetch,
  goalFor,
  HARE,
  lineToPush,
  type Match,
  matchStars,
  MOLE,
  nearest,
  nextTask,
  openMatch,
  otherTurn,
  pushIn,
  solveBooks,
  starsFor,
  type Task,
  think,
  winners,
} from './maze-game';
import {
  BOOKS_OF,
  type FetchStage,
  type MatchStage,
  mazeStages,
  type Together,
} from './maze-stages';

const fetches = mazeStages.filter((one): one is FetchStage => one.kind === 'fetch');
const matches = mazeStages.filter((one): one is MatchStage => one.kind === 'match');
/** Fetches the book on the shortest way, as a clever child would. */
function solve({ maze, books, best }: Task) {
  let now = maze;
  if (books.length > 1) {
    let left = books;
    const steps = solveBooks(maze, books, best)!;
    expect(steps).toHaveLength(best);
    for (const { stand, gate, turn } of steps) {
      expect(reach(now, standsAt(now, MOLE))).toContain(stand);
      now = push(walkTo(now, MOLE, stand), gate, turn);
      for (let one = nearest(now, left); one; one = nearest(now, left)) {
        const { book, cell } = one;
        now = walkTo(now, book.who, cell);
        left = left.filter((other) => other !== book);
      }
    }
    expect(left).toEqual([]);
    return now;
  }
  const book = books[0]!.tile;
  for (const { stand, gate, turn } of lookAhead(maze, MOLE, { most: best }).get(book)!.steps)
    now = push(walkTo(now, MOLE, stand), gate, turn);
  expect(reach(now, standsAt(now, MOLE))).toContain(cellOf(now, book));
  return walkTo(now, MOLE, cellOf(now, book));
}

describe('the books of a round', () => {
  it.each(fetches)('level $stage: every book takes as many pushes as the level says', (stage) => {
    const random = seeded(stage.stage);
    for (let round = 0; round < 3; round++) {
      let before = null;
      for (const [n, best] of stage.moves.entries()) {
        const task = nextTask(stage, n, before, [1, 2, 3], random);
        if (!stage.tour) expect(task.best).toBe(best);
        expect(task.books).toHaveLength(stage.together ? BOOKS_OF[stage.together] : 1);
        const [{ tile }] = task.books as [FrameBook];
        const least = lookAhead(task.maze, MOLE, { most: task.best }).get(tile)!;
        if (!stage.together) expect(least.pushes).toBe(task.best);
        expect(nearest(task.maze, task.books)).toBe(null);
        const { cat, doors, ...plain } = task.maze;
        for (const one of task.books) expect([cat, ...(doors ?? [])]).not.toContain(one.tile);
        // The secret passage is needed, and the cat really lies in the way.
        if (doors) expect(lookAhead(plain, MOLE, { most: best }).has(tile)).toBe(false);
        if (cat !== undefined && best > 1)
          expect(lookAhead(plain, MOLE, { most: 1 }).has(tile)).toBe(true);
        expect(task.goal).toBeGreaterThan(task.best);
        if (stage.tour && before) expect(task.maze).toBe(before);
        if (stage.ride)
          expect(lookAhead(task.maze, MOLE, { most: best, stays: true }).has(tile)).toBe(false);
        before = solve(task);
      }
    }
  });
  it('has a wrong push for every right one', () => {
    const random = seeded(9);
    for (let n = 0; n < 20; n++) {
      const { maze, books } = nextTask(fetches[0]!, 0, null, [1], random);
      const [{ tile: book }] = books as [FrameBook];
      expect(winners(maze, MOLE, book)).toHaveLength(1);
    }
  });
  it('asks for different books, and for the own book of the level last', () => {
    for (const { stage } of fetches) {
      const books = booksOf(stage, 5, seeded(stage));
      expect(new Set(books).size).toBe(5);
      expect(books.at(-1)).toBe(stage);
    }
  });
  it('helps with the line and never with the end to push from', () => {
    const { maze, books } = nextTask(fetches[1]!, 0, null, [1], seeded(3));
    const [{ tile: book }] = books as [FrameBook];
    const line = lineToPush(maze, books, 1)!;
    expect(winners(maze, MOLE, book).some(({ gate }) => gate.lie === line.lie && gate.line === line.line)).toBe(true); // prettier-ignore
  });
});

describe('several books at once', () => {
  const special = (together: Together) => fetches.find((one) => one.together === together)!;
  it.each(['two', 'both'] as const)('%s: few pushes open both ways, and some only one', (kind) => {
    const random = seeded(31);
    for (let n = 0; n < 25; n++) {
      const { maze, books } = nextTask(special(kind), 0, null, [1, 2], random);
      expect(books.map(({ who }) => who)).toEqual(kind === 'both' ? [MOLE, HARE] : [MOLE, MOLE]);
      const opened = freeGates(maze).flatMap((gate) =>
        Array.from({ length: maze.spare ? turnsOf(maze.spare.open) : 1 }, (_, turn) => {
          const after = push(maze, gate, turn);
          return books.filter(({ who, tile }) => reach(after, standsAt(after, who)).includes(cellOf(after, tile))).length; // prettier-ignore
        }),
      );
      const both = opened.filter((count) => count === 2).length;
      expect(both).toBeGreaterThan(0);
      expect(both).toBeLessThanOrEqual(Math.ceil(opened.length / 5));
      expect(opened).toContain(1);
    }
  });
  it('three: two pushes will do, one never does, and the lamp finds a first line', () => {
    const random = seeded(12);
    for (let n = 0; n < 12; n++) {
      const { maze, books } = nextTask(special('three'), 0, null, [1, 2, 3], random);
      expect(solveBooks(maze, books, 1)).toBe(null);
      const steps = solveBooks(maze, books, 2)!;
      const line = lineToPush(maze, books, 2)!;
      expect([line.lie, line.line]).toEqual([steps[0]!.gate.lie, steps[0]!.gate.line]);
    }
  });
});

describe('where the cat sleeps', () => {
  it('two lines are shut, and she lies on a shelf at the back of her piece', () => {
    const random = seeded(6);
    const stage = fetches.find(({ plan }) => plan.cat)!;
    for (let n = 0; n < 40; n++) {
      const { maze } = nextTask(stage, 0, null, [1], random);
      const cell = cellOf(maze, maze.cat!);
      expect(maze.tiles[cell]!.open & UP).toBe(0);
      expect(gatesOf(maze)).toHaveLength(12);
      expect(freeGates(maze)).toHaveLength(8);
      expect(maze.at).not.toContain(maze.cat);
      for (const gate of freeGates(maze)) expect(cellOf(push(maze, gate), maze.cat!)).toBe(cell);
    }
  });
});

/** So many matches that a lucky row of them does not count. */
const GAMES = Number(process.env['GAMES'] ?? 150);
/** A child who sees a good push so often, and otherwise pushes somewhere. */
function play(stage: MatchStage, child: number, random: () => number) {
  let match: Match = openMatch(stage, random);
  let turns = 0;
  while (Math.max(...match.won.map(({ length }) => length)) < stage.need && turns++ < 400) {
    const mind = match.turn === MOLE ? { sees: child, plans: 0.7 } : stage.mind;
    const { step, to } = think(match, mind, random);
    const who = match.turn;
    match = otherTurn(arrive(pushIn(match, step.gate, step.turn), who, to, random));
  }
  return { won: match.won.map(({ length }) => length), turns };
}
describe('against the hare', () => {
  it('one book for two: nobody can walk there, but both may push their way', () => {
    const random = seeded(14);
    const stage = matches.find(({ same }) => same)!;
    let match = openMatch(stage, random);
    for (let n = 0; n < 80; n++) {
      expect(match.wants[0]).toEqual(match.wants[1]);
      const { step, to } = think(match, { sees: 1, plans: 1 }, random);
      const who = match.turn;
      const before = match.won[who].length;
      match = otherTurn(arrive(pushIn(match, step.gate, step.turn), who, to, random));
      if (match.won[who].length === before) continue;
      // Whoever has just got a book does not stand at the next one already.
      expect(canFetch(match, MOLE)).toBe(false);
      expect(canFetch(match, HARE)).toBe(false);
      if (match.won[who].length === stage.need) match = openMatch(stage, random);
    }
  });
  it('starts with a book for both, each a single push away', () => {
    const random = seeded(2);
    for (const stage of matches) {
      const match = openMatch(stage, random);
      for (const who of [MOLE, HARE] as const) {
        expect(canFetch(match, who)).toBe(false);
        expect(winners(match.maze, who, match.wants[who].book).length).toBeGreaterThan(0);
      }
      expect(match.wants[0].book === match.wants[1].book).toBe(!!stage.same);
    }
  });
  it('never pushes straight back', () => {
    const random = seeded(8);
    let match = openMatch(matches[0]!, random);
    for (let n = 0; n < 60; n++) {
      const { step, to } = think(match, { sees: 1, plans: 1 }, random);
      if (match.shut) expect(step.gate).not.toEqual(match.shut);
      match = pushIn(match, step.gate, step.turn);
      expect(match.shut).toEqual(facing(step.gate));
      expect(reach(match.maze, standsAt(match.maze, match.turn))).toContain(to);
      match = otherTurn(arrive(match, match.turn, to, random));
      expect(match.wants[0].book).not.toBe(match.wants[1].book);
    }
  });
  it('can be won by a child who looks, and lost by one who does not', () => {
    const random = seeded(5);
    const share = (stage: MatchStage, child: number) => {
      let won = 0;
      let turns = 0;
      for (let n = 0; n < GAMES; n++) {
        const done = play(stage, child, random);
        if (done.won[0]! > done.won[1]!) won++;
        turns += done.turns;
      }
      return { won: won / GAMES, turns: turns / GAMES };
    };
    const table = matches.map((stage) => [
      share(stage, 0.35),
      share(stage, 0.7),
      share(stage, 0.95),
    ]);
    if (process.env['BALANCE']) writeFileSync(process.env['BALANCE'], JSON.stringify(table.map((row, n) => [matches[n]!.stage, ...row.map(({ won, turns }) => `${won.toFixed(2)} ${turns.toFixed(0)}`)]))); // prettier-ignore
    for (const [guess, looks, sure] of table) {
      expect(looks!.won).toBeGreaterThan(guess!.won - 0.05);
      expect(sure!.won).toBeGreaterThan(0.5);
      expect(looks!.turns).toBeLessThan(30);
    }
    expect(table[0]![1]!.won).toBeGreaterThan(0.7);
    expect(table.at(-1)![0]!.won).toBeLessThan(0.5);
  });
});

describe('stars', () => {
  it('forgive one book of four', () => {
    expect(starsFor([true, true, true, false])).toBe(3);
    expect(starsFor([true, true, false])).toBe(2);
    expect(starsFor([false, false, true, false])).toBe(1);
    expect([matchStars(3, 1), matchStars(2, 3), matchStars(0, 3)]).toEqual([3, 2, 1]);
    expect([1, 2, 3].map(goalFor)).toEqual([2, 4, 6]);
  });
});
