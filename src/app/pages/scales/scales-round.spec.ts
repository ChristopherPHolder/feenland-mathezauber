import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  createRound,
  LINES,
  ROUND_LENGTH,
  sameKind,
  scalesStage,
  scalesStages,
  solvable,
  taskKey,
} from './scales-levels';
import { addSameSides, AGAIN_GAP, bringBack, feastAt, MAX_AGAIN, startPlan } from './scales-round';

const stage = (n: number) => scalesStage(`scales-${n}`)!;
const plan = (n: number, seed = 1) => startPlan(createRound(stage(n), seeded(seed)));

describe('missed lines coming back', () => {
  for (const level of scalesStages)
    it(`on level ${level.stage} bring back a fresh line of the same kind`, () => {
      for (let seed = 1; seed <= 40; seed++) {
        for (const missed of [0, 3, LINES - 1]) {
          const before = plan(level.stage, seed);
          const after = bringBack(before, level, missed, seeded(seed * 7));
          expect(after.tasks).toHaveLength(ROUND_LENGTH + 1);
          const at = Math.min(missed + 1 + AGAIN_GAP, LINES);
          expect(after.kinds[at]).toBe('again');
          const again = after.tasks[at];
          expect(solvable(again), JSON.stringify(again)).toBe(true);
          expect(sameKind(again, before.tasks[missed])).toBe(true);
          // New numbers: never a line the round already has.
          expect(new Set(after.tasks.map(taskKey)).size).toBe(after.tasks.length);
          // The feast dish stays last.
          expect(after.tasks[feastAt(after)]).toBe(before.tasks[LINES]);
        }
      }
    });

  it('brings back at most two lines, never the feast and never a line that came back', () => {
    let round = plan(3);
    expect(bringBack(round, stage(3), LINES)).toBe(round);
    round = bringBack(round, stage(3), 0, seeded(2));
    expect(round.kinds).toEqual(['line', 'line', 'line', 'again', 'line', 'line', 'line', 'line']);
    expect(bringBack(round, stage(3), 3)).toBe(round);
    round = bringBack(round, stage(3), 1, seeded(3));
    expect(round.kinds.filter((kind) => kind === 'again')).toHaveLength(MAX_AGAIN);
    expect(bringBack(round, stage(3), 2)).toBe(round);
    expect(round.kinds.at(-1)).toBe('line');
  });

  it('adds one "same on both sides" line after the slipped line, once per round', () => {
    for (const level of [7, 8, 9, 12]) {
      const before = startPlan(
        createRound(stage(level), seeded(level)).map((task, index) =>
          index === 2 ? createRound(stage(7), seeded(1))[2] : task,
        ),
      );
      const after = addSameSides(before, 2, seeded(5));
      expect(after.kinds[3]).toBe('same');
      const extra = after.tasks[3];
      expect(extra.kind === 'balance' && extra.equation).toBe(true);
      expect(solvable(extra)).toBe(true);
      expect(addSameSides(after, 4)).toBe(after);
    }
    const boxes = plan(8);
    const withBox = addSameSides(boxes, 1, seeded(4));
    expect(withBox.tasks[2].kind).toBe('missing');
    expect(withBox.tasks[2].kind === 'missing' && withBox.tasks[2].left.length).toBe(2);
    // Never once the feast is up, and only after a slip on a balance or a box.
    expect(addSameSides(boxes, LINES)).toBe(boxes);
    expect(addSameSides(plan(4), 1)).toEqual(plan(4));
  });
});

describe('the master scale', () => {
  it('serves a 2 kg dial numbered only every 1000 g to three-star players on level 6', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const feast = createRound(stage(6), seeded(seed), true)[LINES];
      expect(feast.kind === 'dial' && feast.dial).toEqual({ max: 2000, step: 200, label: 1000 });
      expect(solvable(feast)).toBe(true);
      expect(feast.kind === 'dial' && feast.amount % 1000).not.toBe(0);
    }
  });

  it('gives level 4 its own master dial and leaves other levels alone', () => {
    const feast = createRound(stage(4), seeded(3), true)[LINES];
    expect(feast.kind === 'dial' && feast.dial).toEqual({ max: 50, step: 5, label: 25 });
    expect(createRound(stage(6), seeded(3), false)[LINES]).toEqual(
      createRound(stage(6), seeded(3))[LINES],
    );
    expect(createRound(stage(3), seeded(3), true)).toEqual(createRound(stage(3), seeded(3)));
  });
});
