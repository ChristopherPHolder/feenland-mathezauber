import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { DESIGN_IDS, designOf, everydayDesign, knotColor, woolsOf } from './carpet-designs';
import { patternOf } from './carpet-frame';
import { loomOf, loomView, nearestLine, NO_WORK, type Work } from './carpet-frames';
import { cityOf, foldX, holeBox, layoutFor, pieceBox, rollBox } from './carpet-layout';
import { carpetStages } from './carpet-levels';
import { answerTo, asksOf, createRound, foldLines, type Answers, type Task } from './carpet-tasks';

/** The scene's box on real screens: phones upright and sideways, tablets, half windows, the film. */
const BOXES = [
  [366, 422],
  [351, 199],
  [366, 326],
  [520, 266],
  [330, 208],
  [744, 413],
  [1000, 333],
  [796, 637],
  [1156, 463],
  [400, 190],
] as const;
const TASKS: readonly Task[] = carpetStages.flatMap((stage) =>
  Array.from(
    { length: 40 },
    (_, n) => createRound(stage, seeded(n * 13 + stage.stage)).tasks,
  ).flat(),
);
/** Every moment of a turn: before each question, and at the end. */
function moments(task: Task): Work[] {
  const all: Work[] = [];
  let answered: Answers = {};
  for (const ask of asksOf(task)) {
    all.push({ ...NO_WORK, hold: foldLines(task).at(-1) ?? 1, answered });
    const given = answerTo(task, ask, answered) ?? (ask === 'fold' ? foldLines(task).at(-1)! : 10);
    answered = { ...answered, [ask]: given };
  }
  return [...all, { ...NO_WORK, answered, solved: true }];
}

describe('the frame on every screen', () => {
  it('keeps the whole carpet between the posts, over the deck and under the sign', () => {
    const smallest: Record<string, number> = {};
    for (const [width, height] of BOXES)
      for (const timed of [false, true])
        for (const task of TASKS) {
          const loom = loomOf(task);
          const at = layoutFor(width, height, loom, timed);
          const where = `${width}x${height} ${timed} ${JSON.stringify(task)}`;
          expect(at.sign.y, where).toBeGreaterThan(timed ? 40 : 8);
          expect(at.sign.y, where).toBeLessThan(at.beam + 1);
          expect(at.loom.x, where).toBeGreaterThanOrEqual(at.posts[0]);
          expect(at.loom.x + at.loom.width, where).toBeLessThanOrEqual(at.posts[1]);
          expect(at.loom.y + at.loom.height, where).toBeLessThanOrEqual(at.deck + 1);
          expect(at.lantern.x + at.unit / 2, where).toBeLessThanOrEqual(width + 1);
          // Blocks of a hundred are counted, and so is what lies one half under the other.
          if (loom.knots > 16) {
            expect(at.knot.height * 10, where).toBeGreaterThan(18);
            expect(at.knot.width * 10, where).toBeGreaterThan(34);
            continue;
          }
          const key = `${width}x${height}`;
          smallest[key] = Math.min(smallest[key] ?? 99, at.knot.height);
        }
    for (const [box, height] of Object.entries(smallest))
      expect(height, box).toBeGreaterThan(box === '330x208' || box === '400x190' ? 4 : 5);
  });

  it('lays the pieces side by side: no gap, no overlap, and together the whole carpet', () => {
    for (const [width, height] of BOXES.slice(0, 4))
      for (const task of TASKS)
        for (const work of moments(task)) {
          const view = loomView(task, work, '×');
          const at = layoutFor(width, height, view.loom);
          const knots = view.pieces
            .filter(({ spare }) => !spare)
            .reduce((sum, piece) => sum + piece.strips * piece.knots, 0);
          if (task.kind !== 'share' || work.solved)
            expect(knots).toBe(task.strips * task.knots + (task.loose ?? 0));
          const boxes = view.pieces.map((piece) => pieceBox(at, piece, view));
          boxes.forEach((one, n) => {
            expect(one.x).toBeGreaterThanOrEqual(at.posts[0]);
            expect(one.x + one.width).toBeLessThanOrEqual(at.posts[1]);
            for (const other of boxes.slice(n + 1)) {
              const across =
                Math.min(one.x + one.width, other.x + other.width) - Math.max(one.x, other.x);
              const down =
                Math.min(one.y + one.height, other.y + other.height) - Math.max(one.y, other.y);
              expect(across > 0.5 && down > 0.5).toBe(false);
            }
          });
          if (view.roll) {
            const roll = rollBox(at, view);
            expect(roll.x + roll.width).toBeLessThanOrEqual(at.posts[1]);
            for (const one of boxes) expect(roll.x).toBeGreaterThanOrEqual(one.x + one.width);
          }
          expect(view.pieces.filter(({ active }) => active).length).toBeLessThanOrEqual(1);
          if (work.solved)
            expect(view.pieces.some(({ active, spare }) => active || spare)).toBe(false);
        }
  });

  it('does not move the frame while a turn goes on', () => {
    for (const task of TASKS) {
      const all = moments(task).map((work) => JSON.stringify(loomView(task, work, '×').loom));
      expect(new Set(all).size).toBe(1);
    }
  });

  it('keeps every hole inside its carpet', () => {
    for (const [width, height] of BOXES)
      for (const task of TASKS.filter(({ kind }) => kind === 'hole')) {
        const view = loomView(task, NO_WORK, '×');
        const at = layoutFor(width, height, view.loom, true);
        const carpet = pieceBox(at, view.pieces[0]!, view);
        for (const hole of task.holes!) {
          const box = holeBox(at, hole);
          expect(box.x).toBeGreaterThan(carpet.x);
          expect(box.y).toBeGreaterThan(carpet.y);
          expect(box.x + box.width).toBeLessThan(carpet.x + carpet.width);
          expect(box.y + box.height).toBeLessThan(carpet.y + carpet.height);
        }
      }
  });

  it('hangs one half under the other with its own pattern', () => {
    const task: Task = { kind: 'swap', strips: 16, knots: 5 };
    const [left, right] = loomView(task, { ...NO_WORK, answered: { half: 8 } }, '×').pieces;
    expect([left!.c, right!.c, left!.r, right!.r]).toEqual([4, 4, 0, 5]);
    expect([patternOf(left!), patternOf(right!)]).toEqual([
      { c: 0, r: 0 },
      { c: 8, r: 0 },
    ]);
  });

  it('puts the crease where the finger is', () => {
    const task: Task = { kind: 'fold', strips: 14, knots: 6 };
    const view = loomView(task, { ...NO_WORK, hold: 10 }, '×');
    const at = layoutFor(366, 422, view.loom);
    const whole = pieceBox(
      at,
      { ...task, c: 0, r: 0, column: 0, row: 0 },
      { cut: false, pieces: view.pieces },
    );
    expect((foldX(at, 10, view) - whole.x) / whole.width).toBeCloseTo(10 / 14, 6);
    expect(nearestLine(task, 9.6)).toBe(10);
    expect(nearestLine(task, -3)).toBe(1);
    expect(nearestLine(task, 40)).toBe(13);
    expect(nearestLine({ ...task, strips: 47 }, 33)).toBe(30);
  });

  it('gives every carpet of a round a tower of its own, the last one the tallest', () => {
    for (const [width, height] of BOXES)
      for (const towers of [4, 5, 6, 8]) {
        const city = cityOf({ width, height, horizon: height / 2 }, towers);
        expect(city).toHaveLength(towers);
        city.forEach((tower, n) => {
          expect(tower.x - tower.half).toBeGreaterThanOrEqual(0);
          expect(tower.x + tower.half).toBeLessThanOrEqual(width);
          if (n) expect(tower.x - tower.half).toBeGreaterThan(city[n - 1]!.x + city[n - 1]!.half);
          if (n < towers - 1) expect(tower.tall).toBeLessThan(city.at(-1)!.tall);
        });
      }
  });
});

describe('the patterns', () => {
  it('use their own wool, more than one colour, and are all different', () => {
    const pictures = DESIGN_IDS.map((id) => {
      const colors: string[] = [];
      for (let r = 0; r < 9; r++)
        for (let c = 0; c < 15; c++) colors.push(knotColor(id, c, r, 15, 9));
      for (const color of colors) expect(woolsOf(id)).toContain(color);
      expect(new Set(colors).size, id).toBe(4);
      return colors.join();
    });
    expect(new Set(pictures).size).toBe(DESIGN_IDS.length);
  });
  it('keep the pattern of a level for its last carpet', () => {
    expect(new Set(carpetStages.map(({ stage }) => designOf(stage))).size).toBe(
      carpetStages.length,
    );
    for (let position = 1; position <= 20; position++)
      for (let turn = 0; turn < 7; turn++) {
        expect(DESIGN_IDS).toContain(everydayDesign(position, turn));
        if (turn)
          expect(everydayDesign(position, turn)).not.toBe(everydayDesign(position, turn - 1));
      }
  });
});
