import { describe, expect, it } from 'vite-plus/test';
import { type Random, seeded } from '../../core/random';
import { besides, cellOf, cellsIn, sizeOf, squaresOf, xOf, yOf } from './snow-field';
import {
  bestSquares,
  chances,
  clockSeconds,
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
  storm,
} from './snow-game';
import { openRound, type SnowKind, type SnowStage, snowStages, type SnowTask } from './snow-stages';

const stagesOf = (kind: SnowKind) => snowStages.filter(({ kinds }) => kinds.includes(kind));
const taskOf = (stage: number, seed = 1): SnowTask =>
  openRound(snowStages[stage - 1]!, seeded(seed))[0]!;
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
      const { grid, biscuits } = snowStages[stage - 1]!;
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

describe('what can be known', () => {
  it('counts only ways that fit all the holes, and always holds the truth', () => {
    for (const stage of [6, 7, 8, 9])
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
        for (const task of openRound(snowStages[stage - 1]!, seeded(seed))) {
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
  it('shows good squares in a search, from the holes alone', () => {
    const play = startPlay(taskOf(8));
    const { squares } = helpFor(play, false);
    expect(squares.length).toBeGreaterThan(0);
    expect(squares.length).toBeLessThanOrEqual(4);
  });
});

/**
 * A child of eight: it knows that the rest lies right beside a part and mostly digs there, and
 * otherwise anywhere, though rarely right beside an empty hole.
 */
function childCall(play: SnowPlay, random: Random): number {
  const { grid } = play.task;
  const free = cellsIn(grid).filter((n) => !holeAt(play, n));
  const pick = (from: readonly number[]) => from[Math.floor(random() * from.length)]!;
  const open = [...chances(play).keys()];
  const hot = play.holes.some(({ thing }) => thing !== null) && open.length <= 4;
  if (hot && random() < 0.85) return pick(open);
  const apart = free.filter((n) => besides(grid, n).every((one) => !holeAt(play, one)));
  return pick(apart.length && random() < 0.7 ? apart : free);
}
const rounds = (stage: SnowStage, many: number) =>
  Array.from({ length: many }, (_, seed) =>
    openRound(stage, seeded(seed * 7 + stage.stage)),
  ).flat();

describe('the levels, played by a child of eight', () => {
  it.each(stagesOf('search').map(({ stage }) => stage))(
    'level %i: the tin mostly lasts, and not always',
    (stage) => {
      const random = seeded(stage * 31);
      const fields = rounds(snowStages[stage - 1]!, 150);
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
      const { fox } = snowStages[stage - 1]!;
      const fields = rounds(snowStages[stage - 1]!, 150);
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
      expect(share).toBeGreaterThan(stage === 10 ? 0.6 : 0.45);
      expect(share).toBeLessThan(stage === 10 ? 0.88 : 0.75);
    },
  );
});

describe('the levels of the Snow Dogs', () => {
  it.each(snowStages.map(({ stage }) => stage))(
    'level %i: a round is as the level says',
    (stage) => {
      const { kinds, grid, hidden } = snowStages[stage - 1]!;
      for (let seed = 1; seed <= 30; seed++) {
        const round = openRound(snowStages[stage - 1]!, seeded(seed));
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
