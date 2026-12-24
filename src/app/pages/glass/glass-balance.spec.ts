import { describe, expect, it } from 'vite-plus/test';
import { outlineSolution, SEVEN_OUTLINES } from './glass-designs';
import { glassStage } from './glass-levels';
import { createCommission, piecesTask, Task } from './glass-tasks';
import { flipPose, PieceKind, Pose, shapeOf, turnPose } from './glass-shapes';

/**
 * A rough model of a seven-to-nine-year-old filling a glass-piece window, to size the levels.
 * The seconds come from watching children play the piece levels: picking a piece and finding
 * its place, each turn or flip press with a look at the result, carrying it to the spot, and a
 * bounce now and then on the pieces that look alike when turned.
 */
const CHILD = {
  /** Reading the order and looking at the outline. */
  look: 3,
  /** Choosing a piece, a little longer while the tray is full. */
  choose: 2.5,
  chooseEach: 0.3,
  /** One press of turn or flip, and looking at what it did. */
  press: 1.2,
  /** Dragging it in, or moving it with the arrows. */
  carry: 2.5,
  /** A bounce costs a hum, a hint and another try. */
  bounce: 5,
  /** How often a piece bounces once: triangles and parallelograms fool children most. */
  bounceChance: { big: 0.45, medium: 0.4, small: 0.35, para: 0.5, square: 0.1, rect: 0.25 },
  /** The reward card, then "Next window". */
  between: 4,
} as const;

/** The fewest turn and flip presses that make a piece in the tray look like it does in place. */
function presses(kind: PieceKind, from: Pose, to: Pose): number {
  const goal = JSON.stringify(shapeOf(kind, to));
  let frontier = [from];
  const seen = new Set([JSON.stringify(from)]);
  for (let steps = 0; steps < 8; steps++) {
    if (frontier.some((pose) => JSON.stringify(shapeOf(kind, pose)) === goal)) return steps;
    const next: Pose[] = [];
    for (const pose of frontier.flatMap((p) => [turnPose(p), flipPose(p)])) {
      const key = JSON.stringify(pose);
      if (seen.has(key)) continue;
      seen.add(key);
      next.push(pose);
    }
    frontier = next;
  }
  return 8;
}

/** Expected seconds for one glass-piece window. */
function windowSeconds(task: Extract<Task, { kind: 'pieces' }>): number {
  const solution = outlineSolution(task.outline);
  let seconds = CHILD.look + CHILD.between;
  solution.forEach((placement, index) => {
    const left = solution.length - index;
    seconds += CHILD.choose + CHILD.chooseEach * left + CHILD.carry;
    seconds += CHILD.press * presses(placement.kind, task.poses[index], placement.pose);
    seconds += CHILD.bounce * CHILD.bounceChance[placement.kind];
  });
  return seconds;
}

/** A repeatable random sequence. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Average expected seconds for a whole commission of piece windows. */
function averageSeconds(plan: (random: () => number) => Task[]): number {
  let total = 0;
  const runs = 40;
  for (let seed = 1; seed <= runs; seed++)
    total += plan(seeded(seed)).reduce(
      (sum, task) => sum + (task.kind === 'pieces' ? windowSeconds(task) : 0),
      0,
    );
  return total / runs;
}

describe('glass piece balance', () => {
  it('times a seven-piece window at about a minute and a half', () => {
    const one = averageSeconds((random) => [piecesTask(SEVEN_OUTLINES[0], 'any', random)]);
    expect(one).toBeGreaterThan(70);
    expect(one).toBeLessThan(110);
  });

  it('keeps the seven-piece level between three and four minutes', () => {
    const stage = glassStage('glass-8')!;
    const seconds = averageSeconds((random) => createCommission(stage, random));
    expect(seconds).toBeGreaterThanOrEqual(180);
    expect(seconds).toBeLessThanOrEqual(240);
    // Four seven-piece windows, as the level had before, ran well past four minutes.
    const four = averageSeconds((random) =>
      SEVEN_OUTLINES.slice(0, 4).map((outline) => piecesTask(outline, 'any', random)),
    );
    expect(four).toBeGreaterThan(240);
  });

  it('keeps the turn and flip levels under about four minutes', () => {
    for (const id of ['glass-6', 'glass-7']) {
      const seconds = averageSeconds((random) => createCommission(glassStage(id)!, random));
      expect(seconds).toBeGreaterThan(150);
      expect(seconds).toBeLessThan(250);
    }
  });
});
