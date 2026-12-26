import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { cellOf, facing, lookAhead, push, reach, standsAt, walkTo } from './maze-board';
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
  nextTask,
  openMatch,
  otherTurn,
  pushIn,
  starsFor,
  type Task,
  think,
  winners,
} from './maze-game';
import { type FetchStage, type MatchStage, mazeStages } from './maze-stages';

const fetches = mazeStages.filter((one): one is FetchStage => one.kind === 'fetch');
const matches = mazeStages.filter((one): one is MatchStage => one.kind === 'match');
/** Fetches the book on the shortest way, as a clever child would. */
function solve({ maze, book, best }: Task) {
  let now = maze;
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
        const task = nextTask(stage, n, before, 1, random);
        if (!stage.tour) expect(task.best).toBe(best);
        const least = lookAhead(task.maze, MOLE, { most: task.best }).get(task.book)!;
        expect(least.pushes).toBe(task.best);
        expect(task.goal).toBeGreaterThan(task.best);
        if (stage.tour && before) expect(task.maze).toBe(before);
        if (stage.ride)
          expect(lookAhead(task.maze, MOLE, { most: best, stays: true }).has(task.book)).toBe(
            false,
          );
        before = solve(task);
      }
    }
  });
  it('has a wrong push for every right one', () => {
    const random = seeded(9);
    for (let n = 0; n < 20; n++) {
      const { maze, book } = nextTask(fetches[0]!, 0, null, 1, random);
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
    const { maze, book } = nextTask(fetches[1]!, 0, null, 1, seeded(3));
    const line = lineToPush(maze, book, 1)!;
    expect(winners(maze, MOLE, book).some(({ gate }) => gate.lie === line.lie && gate.line === line.line)).toBe(true); // prettier-ignore
  });
});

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
  it('starts with a book for both, each a single push away', () => {
    const random = seeded(2);
    for (const stage of matches) {
      const match = openMatch(stage, random);
      for (const who of [MOLE, HARE] as const) {
        expect(canFetch(match, who)).toBe(false);
        expect(winners(match.maze, who, match.wants[who].book).length).toBeGreaterThan(0);
      }
      expect(match.wants[0].book).not.toBe(match.wants[1].book);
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
      for (let n = 0; n < 60; n++) {
        const done = play(stage, child, random);
        if (done.won[0]! > done.won[1]!) won++;
        turns += done.turns;
      }
      return { won: won / 60, turns: turns / 60 };
    };
    const table = matches.map((stage) => [
      share(stage, 0.35),
      share(stage, 0.7),
      share(stage, 0.95),
    ]);
    if (process.env['BALANCE']) console.log(JSON.stringify(table));
    for (const [guess, looks, sure] of table) {
      expect(looks!.won).toBeGreaterThan(guess!.won - 0.05);
      expect(sure!.won).toBeGreaterThan(0.5);
      expect(looks!.turns).toBeLessThan(30);
    }
    expect(table[0]![1]!.won).toBeGreaterThan(0.7);
    expect(table[3]![0]!.won).toBeLessThan(0.5);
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
