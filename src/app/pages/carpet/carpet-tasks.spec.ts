import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { carpetStages, type CarpetStage } from './carpet-levels';
import {
  answerTo,
  askOf,
  asksOf,
  candleSeconds,
  carpetPoints,
  chunksFor,
  createRound,
  firstStrips,
  foldLines,
  helpFor,
  isMastered,
  isRight,
  knotsIn,
  makes,
  MAX_COMEBACKS,
  parseCarpetPace,
  roundStars,
  taskKey,
  withComeback,
  type Answers,
  type Ask,
  type Task,
} from './carpet-tasks';

const rounds = (stage: CarpetStage, count = 150) =>
  Array.from({ length: count }, (_, n) => createRound(stage, seeded(n * 97 + stage.stage)));
const every = (check: (task: Task, stage: CarpetStage) => void) => {
  for (const stage of carpetStages)
    for (const { tasks } of rounds(stage)) for (const task of tasks) check(task, stage);
};
/** Every way through a turn, with every place to fold and every number of tens. */
function ways(task: Task): Answers[] {
  const go = (answered: Answers, asks: readonly Ask[]): Answers[] => {
    const [ask, ...rest] = asks;
    if (!ask) return [answered];
    const answer = answerTo(task, ask, answered);
    const given =
      answer !== null
        ? [answer]
        : ask === 'fold'
          ? foldLines(task)
          : chunksFor(task).filter((chunk) => isRight(task, ask, answered, chunk));
    return given.flatMap((one) => go({ ...answered, [ask]: one }, rest));
  };
  return go({}, asksOf(task));
}

describe('the carpets', () => {
  it('fit the pad and the frame', () => {
    every((task, stage) => {
      const where = `${stage.stage} ${taskKey(task)}`;
      expect(knotsIn(task), where).toBeGreaterThan(9);
      expect(knotsIn(task), where).toBeLessThanOrEqual(999);
      expect(task.strips, where).toBeLessThanOrEqual(98);
      expect(task.knots, where).toBeLessThanOrEqual(task.kind === 'quarters' ? 16 : 9);
    });
  });

  it('come out right whichever way the child folds them', () => {
    every((task) => {
      const all = ways(task);
      expect(all.length).toBeGreaterThan(0);
      for (const answered of all) {
        const n = (ask: Ask) => answered[ask] ?? 0;
        if (task.kind === 'fold') {
          expect(n('left') + n('right')).toBe(n('sum'));
          expect(n('left')).toBeGreaterThan(0);
          expect(n('right')).toBeGreaterThan(0);
        }
        if (task.kind === 'quarters')
          expect(n('left') + n('right') + n('left2') + n('right2')).toBe(n('sum'));
        if (task.kind === 'nearly') expect(n('big') - task.knots).toBe(n('sum'));
        if (task.kind === 'tens') expect(n('small') * 10).toBe(n('sum'));
        if (task.kind === 'share') {
          expect(firstStrips(task, answered) + n('more')).toBe(n('sum'));
          expect(n('more') * task.knots).toBe(n('rest'));
          expect(n('more')).toBeGreaterThan(0);
          expect(n('sum')).toBe(task.strips);
        } else expect(n('sum')).toBe(knotsIn(task));
        for (const value of Object.values(answered)) {
          expect(Number.isInteger(value)).toBe(true);
          expect(value).toBeLessThanOrEqual(999);
        }
      }
    });
  });

  it('can always be folded at the ten once there are more than ten strips', () => {
    every((task) => {
      if (task.kind === 'fold' && task.strips > 10) expect(foldLines(task)).toContain(10);
      if (task.kind === 'fold') expect(foldLines(task).length).toBeGreaterThan(1);
    });
  });

  it('leave exactly one pair right, and all three different', () => {
    every((task) => {
      if (task.kind !== 'pair') return;
      expect(task.pairs!.filter((pair) => makes(pair, task))).toHaveLength(1);
      expect(new Set(task.pairs!.map((pair) => JSON.stringify(pair))).size).toBe(3);
      for (const [a, b] of task.pairs!)
        for (const one of [a, b]) expect(knotsIn(one)).toBeGreaterThan(0);
    });
  });

  it('let a carpet of whole tens keep its own level', () => {
    every((task) => {
      if (task.kind === 'fold' || task.kind === 'share') expect(task.strips % 10).not.toBe(0);
    });
  });

  it('do not come twice in a round', () => {
    for (const stage of carpetStages)
      for (const { tasks } of rounds(stage))
        expect(new Set(tasks.map(taskKey)).size).toBe(tasks.length);
  });
});

describe('answers', () => {
  const task: Task = { kind: 'fold', strips: 14, knots: 6 };
  it('takes every place to fold, and then only the right numbers', () => {
    expect(askOf(task, {})).toBe('fold');
    expect(isRight(task, 'fold', {}, 3)).toBe(true);
    expect(isRight(task, 'fold', {}, 14)).toBe(false);
    expect(isRight(task, 'left', { fold: 10 }, 60)).toBe(true);
    expect(isRight(task, 'left', { fold: 5 }, 60)).toBe(false);
    expect(askOf(task, { fold: 10, left: 60 })).toBe('right');
  });
  it('says which rule helps, and never the number', () => {
    expect(helpFor(task, 'left', { fold: 10 }, 16)).toBe('helpTen');
    expect(helpFor(task, 'right', { fold: 10 }, 20)).toBe('helpPiece');
    expect(helpFor(task, 'right', { fold: 2 }, 20)).toBe('helpBigPiece');
    expect(helpFor(task, 'sum', { fold: 10 }, 80)).toBe('helpSum');
    const long: Task = { kind: 'share', strips: 24, knots: 4 };
    expect(isRight(long, 'chunk', {}, 10)).toBe(true);
    expect(isRight(long, 'chunk', {}, 30)).toBe(false);
    expect(helpFor(long, 'chunk', {}, 30)).toBe('helpTooMany');
    expect(answerTo(long, 'rest', { chunk: 10 })).toBe(56);
    expect(helpFor(long, 'sum', { chunk: 20 }, 4)).toBe('helpWhole');
    const near: Task = { kind: 'nearly', strips: 19, knots: 6 };
    expect(helpFor(near, 'big', {}, 100)).toBe('helpTensPiece');
    expect(helpFor(near, 'sum', { big: 120 }, 119)).toBe('helpOneStrip');
  });
  it('tells a pair with the wrong strips from one with the wrong knots', () => {
    const pair: Task = {
      kind: 'pair',
      strips: 14,
      knots: 6,
      pairs: [
        [
          { strips: 10, knots: 6 },
          { strips: 4, knots: 1 },
        ],
        [
          { strips: 10, knots: 6 },
          { strips: 5, knots: 6 },
        ],
        [
          { strips: 10, knots: 6 },
          { strips: 4, knots: 6 },
        ],
      ],
    };
    expect(helpFor(pair, 'pair', {}, 0)).toBe('helpKnots');
    expect(helpFor(pair, 'pair', {}, 1)).toBe('helpStrips');
    expect(answerTo(pair, 'pair', {})).toBe(2);
  });
});

describe('a round', () => {
  it('brings a kind back once, before the last carpet, with other numbers', () => {
    for (const stage of carpetStages) {
      const random = seeded(stage.stage * 31);
      const plan = createRound(stage, random);
      const once = withComeback(plan, 0, random);
      expect(once.tasks).toHaveLength(plan.tasks.length + 1);
      const back = once.tasks[once.tasks.length - 2]!;
      expect(back.kind).toBe(plan.tasks[0]!.kind);
      if (!stage.mixed) expect(plan.tasks.map(taskKey)).not.toContain(taskKey(back));
      expect(once.tasks.at(-1)).toBe(plan.tasks.at(-1));
      expect(withComeback(once, 0, random)).toBe(once);
      expect(withComeback(once, once.tasks.length - 2, random)).toBe(once);
      expect(withComeback(plan, plan.tasks.length - 1, random)).toBe(plan);
      const twice = withComeback(once, 1, random);
      expect(twice.comebackOf.filter((of) => of !== null)).toHaveLength(MAX_COMEBACKS);
      expect(withComeback(twice, 2, random)).toBe(twice);
    }
  });
  it('pays and rates kindly', () => {
    expect(carpetPoints({ firstTry: true, inTime: true, finale: false })).toBe(35);
    expect(carpetPoints({ firstTry: false, inTime: false, finale: true })).toBe(20);
    expect([5, 4, 3, 2, 0].map((first) => roundStars(first, 5))).toEqual([3, 3, 2, 1, 1]);
    expect(isMastered(carpetStages[13]!, 2)).toBe(false);
    expect(isMastered(carpetStages[0]!, 2)).toBe(true);
  });
  it('gives more time the calmer the pace, and none is the default', () => {
    const task: Task = { kind: 'fold', strips: 14, knots: 6 };
    expect(parseCarpetPace('nonsense')).toBe('off');
    expect(candleSeconds('off', task)).toBe(0);
    expect(candleSeconds('relaxed', task)).toBeGreaterThan(candleSeconds('normal', task));
    expect(candleSeconds('normal', task)).toBeGreaterThan(candleSeconds('fast', task));
  });
});
