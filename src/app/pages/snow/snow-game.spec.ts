import { describe, expect, it } from 'vite-plus/test';
import { type Random, seeded } from '../../core/random';
import {
  besides,
  cellOf,
  cellsIn,
  sizeOf,
  squaresOf,
  stepsTo,
  waysToLie,
  xOf,
  yOf,
} from './snow-field';
import {
  bestSquares,
  chances,
  clockSeconds,
  countsOf,
  edgeOf,
  foxCall,
  helpFor,
  holeAt,
  isDone,
  isSwapped,
  noseArea,
  parseSnowPace,
  partsOf,
  send,
  type SnowPlay,
  starsFor,
  startPlay,
  stepsOf,
  storm,
} from './snow-game';
import {
  openRound,
  type SnowKind,
  type SnowStage,
  snowStage,
  snowStages,
  type SnowTask,
} from './snow-stages';
import { snowLevels } from './snow-cards';

const stageOf = (stage: number): SnowStage => snowStage(`snow-${stage}`)!;
const stagesOf = (kind: SnowKind) => snowStages.filter(({ kinds }) => kinds.includes(kind));
const taskOf = (stage: number, seed = 1): SnowTask => openRound(stageOf(stage), seeded(seed))[0]!;
const empty = (play: SnowPlay) =>
  cellsIn(play.task.grid).find(
    (n) =>
      !holeAt(play, n) &&
      play.task.things.every((thing) => !squaresOf(play.task.grid, thing).includes(n)),
  )!;

describe('sending a dog', () => {
  it('digs where it was sent, right or wrong', () => {
    const task = taskOf(1);
    const start = startPlay(task);
    const wrong = send(start, empty(start));
    expect(wrong.outcome).toBe('empty');
    expect(wrong.play).toMatchObject({ misses: 1, biscuits: 0, tins: 0 });
    expect(isDone(wrong.play)).toBe(false);
    expect(send(wrong.play, wrong.play.holes[0]!.n).outcome).toBe('again');
    const right = send(wrong.play, task.goal!);
    expect(right.outcome).toBe('found');
    expect(isDone(right.play)).toBe(true);
    expect(right.play.misses).toBe(1);
  });

  it('knows the square of somebody who begins with the number', () => {
    const grid = { columns: 5, rows: 5, points: false };
    const task = { ...taskOf(2), grid, goal: cellOf(grid, 2, 3) };
    expect(isSwapped(task, cellOf(grid, 3, 2))).toBe(true);
    expect(isSwapped(task, cellOf(grid, 1, 3))).toBe(false);
  });

  it('finds something long part by part, and only empty holes cost a biscuit', () => {
    let play = startPlay(taskOf(6));
    const squares = squaresOf(play.task.grid, play.task.things[0]!);
    const outcomes = squares.map((n) => {
      const next = send(play, n);
      play = next.play;
      return next.outcome;
    });
    expect(outcomes).toEqual(['part', 'part', 'whole']);
    expect(play.biscuits).toBe(play.task.biscuits);
    expect(isDone(play)).toBe(true);
    expect(partsOf(play, 'me')).toBe(3);
  });

  it('brings a new tin when the last biscuit is gone', () => {
    let play = startPlay(taskOf(6));
    const { biscuits } = play.task;
    for (let n = 0; n < biscuits; n++) play = send(play, empty(play)).play;
    expect(play).toMatchObject({ tins: 1, biscuits, misses: biscuits });
  });

  it('a storm fills up the last empty holes, and never one with something in it', () => {
    let play = startPlay(taskOf(7));
    const [part] = squaresOf(play.task.grid, play.task.things[0]!);
    play = send(play, part!).play;
    for (let n = 0; n < 4; n++) play = send(play, empty(play)).play;
    const first = play.holes[1]!;
    expect(storm(play).holes).toEqual([play.holes[0], first]);
    const fresh = startPlay(taskOf(7));
    expect(storm(fresh)).toBe(fresh);
  });
});

describe("the dog's nose", () => {
  it('points to where the thing is', () => {
    const task = taskOf(5, 3);
    const { grid, goal } = task;
    const from = cellOf(grid, 3, 3);
    const { play } = send(startPlay(task), from);
    const nose = play.holes[0]!.nose!;
    expect(nose.x).toBe(Math.sign(xOf(grid, goal!) - 3));
    expect(nose.y).toBe(Math.sign(yOf(grid, goal!) - 3));
    const area = noseArea(play);
    expect(area).toContain(goal);
    expect(area).not.toContain(from);
  });

  it.each(stagesOf('nose').map(({ stage }) => stage))(
    'level %i: whoever always takes the middle keeps a biscuit',
    (stage) => {
      const { grid, biscuits } = stageOf(stage);
      for (const goal of cellsIn(grid)) {
        let play = startPlay({
          ...taskOf(stage),
          goal,
          things: [{ id: 'hat', at: goal, long: 1, up: false }],
        });
        while (!isDone(play)) {
          const area = noseArea(play);
          const middle = (of: (n: number) => number) => {
            const all = [...new Set(area.map(of))].sort((a, b) => a - b);
            return all[Math.floor((all.length - 1) / 2)]!;
          };
          play = send(
            play,
            cellOf(
              grid,
              middle((n) => xOf(grid, n)),
              middle((n) => yOf(grid, n)),
            ),
          ).play;
        }
        expect(play.misses).toBeLessThan(biscuits);
      }
    },
  );
});

describe('the barking', () => {
  it('says how many steps it is, and leaves only the squares that are as far', () => {
    const task = taskOf(16, 4);
    const { grid, goal } = task;
    const from = cellsIn(grid).find((n) => stepsTo(grid, n, goal!) === 3)!;
    const { play } = send(startPlay(task), from);
    expect(play.holes[0]).toMatchObject({ far: 3, nose: null });
    const area = noseArea(play);
    expect(area).toContain(goal);
    expect(area.every((n) => stepsTo(grid, from, n) === 3)).toBe(true);
    // The whistle shows the same squares.
    expect(helpFor(play, false).squares).toEqual(area);
  });

  it('whoever only calls squares where it can still be keeps a biscuit', () => {
    const { grid, biscuits } = stageOf(16);
    for (const goal of cellsIn(grid)) {
      let play = startPlay({
        ...taskOf(16),
        goal,
        things: [{ id: 'hat', at: goal, long: 1, up: false }],
      });
      while (!isDone(play)) {
        const area = noseArea(play);
        play = send(play, area[Math.floor(area.length / 2)]!).play;
      }
      expect(play.misses).toBeLessThan(biscuits);
    }
  });
});

describe('the numbers at the edge', () => {
  it('count the squares of every column and row, and say when all of them are found', () => {
    let play = startPlay(taskOf(18, 5));
    const { grid, things } = play.task;
    const squares = things.flatMap((thing) => squaresOf(grid, thing));
    const { columns, rows } = countsOf(play.task);
    for (const all of [columns, rows])
      expect(all.reduce((sum, n) => sum + n, 0)).toBe(squares.length);
    expect(edgeOf(play)!.rows.every(({ full }) => !full)).toBe(true);
    for (const n of squares) play = send(play, n).play;
    const edge = edgeOf(play)!;
    for (const { n, full } of [...edge.columns, ...edge.rows]) expect(full).toBe(n > 0);
    expect(edgeOf(startPlay(taskOf(9)))).toBeNull();
  });

  it('are enough to find everything with hardly an empty hole', () => {
    for (let seed = 1; seed <= 40; seed++)
      for (const task of openRound(stageOf(18), seeded(seed))) {
        let play = startPlay(task);
        while (!isDone(play)) {
          const ways = chances(play);
          // Never a square where the numbers say that nothing is left.
          const { columns, rows } = countsOf(task);
          for (const n of ways.keys())
            expect(columns[xOf(task.grid, n)]! * rows[yOf(task.grid, n)]!).toBeGreaterThan(0);
          play = send(play, bestSquares(play)[0]!).play;
        }
        expect(play.misses).toBeLessThan(task.biscuits);
      }
  });
});

describe('from the flag, between the trees and over the stream', () => {
  it('counts from the flag to the square, first only right and up', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const round = openRound(stageOf(15), seeded(seed));
      expect(new Set(round.map(({ goal }) => goal)).size).toBe(round.length);
      for (const [n, task] of round.entries()) {
        const { grid, from, goal } = task;
        const [along, up] = stepsOf(task);
        expect([along!.way, up!.way].join() === 'right,up').toBe(n < 2);
        const x = xOf(grid, from!) + (along!.way === 'right' ? along!.n : -along!.n);
        const y = yOf(grid, from!) + (up!.way === 'up' ? up!.n : -up!.n);
        expect(cellOf(grid, x, y)).toBe(goal);
      }
    }
  });

  it('hides nothing under a tree, and leaves only a few places for the ladder', () => {
    for (let seed = 1; seed <= 40; seed++)
      for (const { grid, trees, things } of openRound(stageOf(17), seeded(seed))) {
        expect(new Set(trees).size).toBe(14);
        for (const thing of things)
          expect(squaresOf(grid, thing).some((n) => trees.includes(n))).toBe(false);
        const room = waysToLie(grid, 4).filter((way) => !way.some((n) => trees.includes(n)));
        expect(room.length).toBeLessThanOrEqual(9);
      }
  });

  it('has a place for the twin that nobody can doubt', () => {
    const ways = new Set<string>();
    for (let seed = 1; seed <= 60; seed++)
      for (const { grid, poles, goal, axis } of openRound(stageOf(19), seeded(seed))) {
        const { way, at } = axis!;
        ways.add(way);
        const twin = (n: number) =>
          way === 'column'
            ? cellOf(grid, 2 * at - xOf(grid, n), yOf(grid, n))
            : cellOf(grid, xOf(grid, n), 2 * at - yOf(grid, n));
        const alone = poles.filter((n) => !poles.includes(twin(n)));
        expect(alone).toHaveLength(1);
        expect(twin(alone[0]!)).toBe(goal);
        expect(poles).toHaveLength(5);
        // Every pair has a line of its own.
        const lines = [goal!, ...poles].map((n) =>
          way === 'column' ? yOf(grid, n) : xOf(grid, n),
        );
        const sorted = [...new Set(lines)].sort((a, b) => a - b);
        expect(sorted).toHaveLength(3);
        expect(sorted[1]! - sorted[0]!).toBeGreaterThan(1);
        expect(sorted[2]! - sorted[1]!).toBeGreaterThan(1);
        expect(stepsTo(grid, alone[0]!, goal!)).toBeGreaterThanOrEqual(4);
      }
    expect(ways).toEqual(new Set(['column', 'row']));
  });
});

describe('what can be known', () => {
  it('counts only ways that fit all the holes, and always holds the truth', () => {
    for (const stage of [6, 7, 17, 8, 9, 18])
      for (let seed = 1; seed <= 12; seed++) {
        let play = startPlay(taskOf(stage, seed));
        const { grid, things } = play.task;
        const truth = new Set(things.flatMap((thing) => squaresOf(grid, thing)));
        for (let n = 0; n < 60 && !isDone(play); n++) {
          const ways = chances(play);
          const left = [...truth].filter((one) => !holeAt(play, one));
          expect(left.some((one) => ways.has(one))).toBe(true);
          for (const one of ways.keys()) expect(holeAt(play, one)).toBeUndefined();
          play = send(play, bestSquares(play)[0]!).play;
        }
        expect(isDone(play)).toBe(true);
      }
  });

  it('goes on beside a part, and along the line once there are two', () => {
    const task = taskOf(9, 2);
    const { grid, things } = task;
    const ladder = squaresOf(grid, things[0]!);
    const one = send(startPlay(task), ladder[1]!).play;
    for (const n of chances(one).keys()) expect(besides(grid, ladder[1]!)).toContain(n);
    const two = send(one, ladder[2]!).play;
    const same = things[0]!.up ? xOf : yOf;
    for (const n of chances(two).keys()) expect(same(grid, n)).toBe(same(grid, ladder[1]!));
  });
});

describe('the whistle', () => {
  it('lights the way to a square and never the square itself', () => {
    for (const { stage } of [...stagesOf('go'), ...stagesOf('call'), ...stagesOf('corner')])
      for (let seed = 1; seed <= 20; seed++)
        for (const task of openRound(stageOf(stage), seeded(seed))) {
          const play = startPlay(task);
          const { grid, goal } = task;
          const one = helpFor(play, false);
          const two = helpFor(play, true);
          expect(two.squares).not.toContain(goal);
          for (const n of one.squares) expect(xOf(grid, n)).toBe(xOf(grid, goal!));
          for (const n of two.squares)
            expect(xOf(grid, n) === xOf(grid, goal!) || yOf(grid, n) === yOf(grid, goal!)).toBe(
              true,
            );
          // Naming a square is the task: the help never points at its letter or its number.
          if (task.kind !== 'go') expect([two.column, two.row]).toEqual([null, null]);
          else
            expect([one.column, one.row, two.row]).toEqual([
              xOf(grid, goal!),
              null,
              yOf(grid, goal!),
            ]);
        }
  });
  it('shows from the flag and to the ice where to count, and never the place itself', () => {
    for (const { stage } of [...stagesOf('steps'), ...stagesOf('mirror')])
      for (let seed = 1; seed <= 30; seed++)
        for (const task of openRound(stageOf(stage), seeded(seed))) {
          const [one, two] = [false, true].map((more) => helpFor(startPlay(task), more));
          expect(one!.squares.length).toBeGreaterThan(0);
          expect(two!.squares.slice(0, one!.squares.length)).toEqual(one!.squares);
          expect(two!.squares).not.toContain(task.goal);
          expect(two!.squares.every((n) => n >= 0 && n < sizeOf(task.grid))).toBe(true);
          expect([two!.column, two!.row]).toEqual([null, null]);
        }
  });
  it('shows good squares in a search, from the holes alone', () => {
    const play = startPlay(taskOf(8));
    const { squares } = helpFor(play, false);
    expect(squares.length).toBeGreaterThan(0);
    expect(squares.length).toBeLessThanOrEqual(4);
  });
});

/**
 * A child of eight: it knows that the rest lies right beside a part and mostly digs there, and
 * otherwise anywhere, though rarely right beside an empty hole. It follows the barking more often
 * than not, and mostly looks at the numbers at the edge.
 */
function childCall(play: SnowPlay, random: Random): number {
  const { grid, trees, counts, kind } = play.task;
  let free = cellsIn(grid).filter((n) => !holeAt(play, n) && !trees.includes(n));
  const pick = (from: readonly number[]) => from[Math.floor(random() * from.length)]!;
  if (kind === 'bark') return pick(random() < 0.6 ? noseArea(play) : free);
  const parts = play.holes.filter(({ thing }) => thing !== null).map(({ n }) => n);
  const total = countsOf(play.task);
  const left = (n: number) =>
    Math.min(
      total.columns[xOf(grid, n)]! - parts.filter((one) => xOf(grid, one) === xOf(grid, n)).length,
      total.rows[yOf(grid, n)]! - parts.filter((one) => yOf(grid, one) === yOf(grid, n)).length,
    );
  if (counts && random() < 0.85) free = free.filter((n) => left(n) > 0);
  const open = [...chances(play).keys()].filter(
    (n) => !counts || besides(grid, n).some((one) => parts.includes(one)),
  );
  const hot = parts.length > 0 && open.length > 0 && open.length <= 4;
  if (hot && random() < 0.85) return pick(open);
  const apart = free.filter((n) => besides(grid, n).every((one) => !holeAt(play, one)));
  return pick(apart.length && random() < 0.7 ? apart : free);
}
const rounds = (stage: SnowStage, many: number) =>
  Array.from({ length: many }, (_, seed) =>
    openRound(stage, seeded(seed * 7 + stage.stage)),
  ).flat();

describe('the levels, played by a child of eight', () => {
  it.each([...stagesOf('bark'), ...stagesOf('search')].map(({ stage }) => stage))(
    'level %i: the tin mostly lasts, and not always',
    (stage) => {
      const random = seeded(stage * 31);
      const fields = rounds(stageOf(stage), 150);
      const clean = fields.filter((task) => {
        let play = startPlay(task);
        while (!isDone(play)) play = send(play, childCall(play, random)).play;
        return !play.tins;
      }).length;
      const share = clean / fields.length;
      expect(share).toBeGreaterThan(0.5);
      expect(share).toBeLessThan(0.93);
    },
  );

  it.each(stagesOf('match').map(({ stage }) => stage))(
    'level %i: the fox can be beaten',
    (stage) => {
      const random = seeded(stage * 13);
      const { fox } = stageOf(stage);
      const fields = rounds(stageOf(stage), 150);
      const won = fields.filter((task) => {
        let play = startPlay(task);
        let mine = true;
        while (!isDone(play)) {
          const n = mine ? childCall(play, random) : foxCall(play, fox, random);
          const next = send(play, n, mine ? 'me' : 'fox');
          play = next.play;
          if (next.outcome === 'empty') mine = !mine;
        }
        expect(partsOf(play, 'me') + partsOf(play, 'fox')).toBe(
          task.things.reduce((sum, { long }) => sum + long, 0),
        );
        return partsOf(play, 'me') > partsOf(play, 'fox');
      }).length;
      const share = won / fields.length;
      // With the numbers at the edge a child who reads them is ahead more often than not.
      expect(share).toBeGreaterThan(stage === 11 ? 0.45 : 0.6);
      expect(share).toBeLessThan(stage === 11 ? 0.75 : 0.88);
    },
  );
});

describe('the levels of the Snow Dogs', () => {
  it('has twenty of them, each with a dog of its own', () => {
    expect(snowStages.map(({ stage }) => `snow-${stage}`)).toEqual(snowLevels.map(({ id }) => id));
    expect(snowStages.map(({ stage }) => stage).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 20 }, (_, n) => n + 1),
    );
    expect(new Set(snowStages.map(({ dog }) => dog)).size).toBe(20);
  });

  it.each(snowStages.map(({ stage }) => stage))(
    'level %i: a round is as the level says',
    (stage) => {
      const { kinds, grid, hidden } = stageOf(stage);
      for (let seed = 1; seed <= 30; seed++) {
        const round = openRound(stageOf(stage), seeded(seed));
        expect(round.map(({ kind }) => kind)).toEqual(kinds);
        // On a phone eight squares side by side are as small as a finger likes them.
        expect(Math.max(grid.columns, grid.rows)).toBeLessThanOrEqual(8);
        for (const [n, task] of round.entries()) {
          if (task.goal !== null) expect(task.goal).toBeLessThan(sizeOf(grid));
          if (task.kind === 'match')
            expect(task.things.reduce((sum, { long }) => sum + long, 0) % 2).toBe(1);
          if (task.kind === 'search') expect(task.things).toHaveLength(hidden[n]!.length);
          if (task.kind === 'corner') {
            const all = [task.goal!, ...task.poles];
            expect(new Set(all).size).toBe(4);
            expect(new Set(all.map((one) => xOf(grid, one))).size).toBe(2);
            expect(new Set(all.map((one) => yOf(grid, one))).size).toBe(2);
          }
        }
      }
    },
  );

  it('gives stars for what was found alone, and time for the size of the field', () => {
    expect(starsFor([true, true])).toBe(3);
    expect(starsFor([true, false])).toBe(2);
    expect(starsFor([false, false, true])).toBe(1);
    expect(parseSnowPace('x')).toBe('off');
    expect(clockSeconds('off', taskOf(9))).toBe(0);
    expect(clockSeconds('normal', taskOf(6))).toBeLessThan(clockSeconds('normal', taskOf(9)));
    expect(clockSeconds('fast', taskOf(1))).toBeLessThan(clockSeconds('relaxed', taskOf(1)));
  });
});
