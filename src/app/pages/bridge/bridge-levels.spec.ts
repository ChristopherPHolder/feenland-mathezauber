import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  amountsFor,
  amountText,
  bridgeLevels,
  bridgePosition,
  bridgeStage,
  bridgeStages,
  cleanGaps,
  cloudSeconds,
  comebackTask,
  createRound,
  GAPS,
  isMastered,
  judge,
  MAX_COMEBACKS,
  mendPoints,
  parseBridgePace,
  POINTS,
  ROUND_LENGTH,
  roundStars,
  rulerFlag,
  rulerNumber,
  RULERS,
  slipOf,
  rulerTail,
  sameKind,
  startCut,
  stepsFor,
  taskKey,
  TOTAL_STAGES,
  UNIT_MM,
  withComeback,
  type RoundPlan,
  type Task,
} from './bridge-levels';

const ruled = (over: Partial<Task> = {}): Task => ({
  ruler: 'cm15',
  length: 7,
  gapAt: 3,
  placed: 0,
  tell: { kind: 'ruler', from: 0 },
  tolerance: 0,
  rule: 'read',
  ...over,
});

describe('bridge rulers', () => {
  it('numbers a school ruler in centimetres and the fine ruler at whole centimetres', () => {
    expect(rulerNumber(RULERS.cm10, 7)).toBe(7);
    expect(rulerNumber(RULERS.cm20fives, 7)).toBeNull();
    expect(rulerNumber(RULERS.cm20fives, 15)).toBe(15);
    expect(rulerNumber(RULERS.mm50, 30)).toBe(3);
    expect(rulerNumber(RULERS.mm50, 24)).toBeNull();
  });

  it('numbers the tape in centimetres, or starts again after each metre flag', () => {
    expect(rulerNumber(RULERS.tape, 13)).toBe(130);
    expect(rulerNumber(RULERS.tape, 10)).toBe(100);
    expect(rulerNumber(RULERS.tapeM, 13)).toBe(30);
    expect(rulerNumber(RULERS.tapeM, 10)).toBeNull();
    expect(rulerNumber(RULERS.tapeM, 0)).toBeNull();
  });

  it('flags decimetres and metres, but never the zero end', () => {
    expect(rulerFlag(RULERS.cm30, 20)).toEqual({ value: 2, unit: 'dm' });
    expect(rulerFlag(RULERS.cm30, 0)).toBeNull();
    expect(rulerFlag(RULERS.cm30, 14)).toBeNull();
    expect(rulerFlag(RULERS.tape, 10)).toEqual({ value: 1, unit: 'm' });
    expect(rulerFlag(RULERS.cm20, 10)).toBeNull();
  });

  it('turns written lengths into steps and back', () => {
    const dm = [
      { value: 1, unit: 'dm' as const },
      { value: 4, unit: 'cm' as const },
    ];
    expect(stepsFor(RULERS.cm30, dm)).toBe(14);
    expect(amountsFor(RULERS.cm30, 14, ['dm', 'cm'])).toEqual(dm);
    expect(amountsFor(RULERS.cm30, 20, ['dm', 'cm'])).toEqual([{ value: 2, unit: 'dm' }]);
    expect(amountsFor(RULERS.tape, 13, ['m', 'cm'])).toEqual([
      { value: 1, unit: 'm' },
      { value: 30, unit: 'cm' },
    ]);
    expect(amountsFor(RULERS.mm50, 24, ['cm', 'mm'])).toEqual([
      { value: 2, unit: 'cm' },
      { value: 4, unit: 'mm' },
    ]);
    expect(amountsFor(RULERS.cm15, 3, ['mm'])).toEqual([{ value: 30, unit: 'mm' }]);
    expect(stepsFor(RULERS.tape, [{ value: 130, unit: 'cm' }])).toBe(13);
    // 24 mm is between two marks of a centimetre ruler.
    expect(stepsFor(RULERS.cm15, [{ value: 24, unit: 'mm' }])).toBeNull();
    expect(UNIT_MM.m).toBe(100 * UNIT_MM.cm);
  });

  it('writes a length with its unit signs', () => {
    expect(amountText(amountsFor(RULERS.cm30, 14, ['dm', 'cm']))).toBe('1\u00a0dm 4\u00a0cm');
    expect(amountText([{ value: 30, unit: 'mm' }])).toBe('30\u00a0mm');
  });
});

describe('bridge verdicts', () => {
  it('fits only the exact length, and says short or long otherwise', () => {
    expect(judge(ruled(), 7)).toBe('fit');
    expect(judge(ruled(), 6)).toBe('short');
    expect(judge(ruled(), 8)).toBe('long');
  });

  it('lets a by-eye piece be one step off', () => {
    const eye = ruled({ tell: { kind: 'eye' }, tolerance: 1, rule: 'eye' });
    expect(judge(eye, 6)).toBe('fit');
    expect(judge(eye, 8)).toBe('fit');
    expect(judge(eye, 5)).toBe('short');
    expect(judge(eye, 9)).toBe('long');
  });

  it('spots the far mark read off a ruler that does not start at 0', () => {
    const off = ruled({ tell: { kind: 'ruler', from: 2 }, rule: 'zero' });
    expect(slipOf(off, 9)).toBe('endMark');
    expect(slipOf(off, 8)).toBeNull();
    expect(slipOf(off, 7)).toBeNull();
    // On a ruler laid from 0 the far mark is the answer.
    expect(slipOf(ruled(), 9)).toBeNull();
  });

  it('spots the whole gap cut when a piece already lies in it', () => {
    const rest = ruled({
      ruler: 'cm20',
      length: 6,
      placed: 9,
      tell: {
        kind: 'rest',
        whole: [{ value: 15, unit: 'cm' }],
        piece: [{ value: 9, unit: 'cm' }],
      },
      rule: 'rest',
    });
    expect(slipOf(rest, 15)).toBe('whole');
    expect(slipOf(rest, 9)).toBeNull();
    expect(slipOf(rest, 6)).toBeNull();
  });

  it('spots a sign read without its units', () => {
    const dm = ruled({
      ruler: 'cm30',
      length: 14,
      tell: {
        kind: 'sign',
        parts: [
          { value: 1, unit: 'dm' },
          { value: 4, unit: 'cm' },
        ],
      },
      rule: 'dm',
    });
    expect(slipOf(dm, 5)).toBe('unit');
    expect(slipOf(dm, 13)).toBeNull();
    const cm = ruled({
      ruler: 'mm50',
      length: 40,
      tell: { kind: 'sign', parts: [{ value: 4, unit: 'cm' }] },
      rule: 'mm',
    });
    expect(slipOf(cm, 4)).toBe('unit');
    expect(slipOf(cm, 39)).toBeNull();
  });
});

describe('bridge levels', () => {
  it('lists eleven levels for the catalog', () => {
    expect(TOTAL_STAGES).toBe(11);
    expect(bridgeLevels.map((level) => level.id)).toEqual(
      Array.from({ length: 11 }, (_, index) => `bridge-${index + 1}`),
    );
    expect(bridgeLevels.every((level) => level.format === 'bridge' && !!level.group)).toBe(true);
    expect(bridgeStage('bridge-4')?.stage).toBe(4);
    expect(bridgeStage('bridge-12')).toBeUndefined();
    expect(bridgeStage('scales-1')).toBeUndefined();
    expect(bridgePosition(bridgeStages[10])).toBe(11);
  });

  it.each(bridgeStages.map((stage) => [stage.stage, stage] as const))(
    'level %i makes 300 rounds of gaps that fit their ruler and are never asked twice',
    (_, stage) => {
      const random = seeded(stage.stage * 7919);
      for (let round = 0; round < 300; round++) {
        const tasks = createRound(stage, random);
        expect(tasks).toHaveLength(ROUND_LENGTH);
        expect(new Set(tasks.map(taskKey)).size).toBe(ROUND_LENGTH);
        for (const task of tasks) {
          const ruler = RULERS[task.ruler];
          const from = task.tell.kind === 'ruler' ? task.tell.from : 0;
          expect(Number.isInteger(task.length) && task.length >= 1).toBe(true);
          expect(task.placed).toBeGreaterThanOrEqual(0);
          expect(task.gapAt).toBeGreaterThanOrEqual(0);
          // The ruler across the gap starts at its own zero, left of the gap.
          expect(task.gapAt).toBeGreaterThanOrEqual(from);
          expect(task.gapAt + task.placed + task.length).toBeLessThanOrEqual(ruler.span);
          // The far mark of an off-zero ruler is still on the log's ruler, so it can be cut.
          expect(from + task.length).toBeLessThanOrEqual(ruler.span);
          // A ruler across the gap shows past the gap's far end, or its last number is the answer.
          if (task.tell.kind === 'ruler' || task.tell.kind === 'eye')
            expect(task.gapAt + task.length + rulerTail(ruler)).toBeLessThanOrEqual(ruler.span);
          expect(judge(task, task.length)).toBe('fit');
          expect(judge(task, 0)).toBe('short');
          // The cut mark never starts on the answer.
          expect(startCut(task)).not.toBe(task.length);
          if (task.tell.kind === 'sign') expect(stepsFor(ruler, task.tell.parts)).toBe(task.length);
          if (task.tell.kind === 'rest') {
            expect(stepsFor(ruler, task.tell.whole)).toBe(task.placed + task.length);
            expect(stepsFor(ruler, task.tell.piece)).toBe(task.placed);
            expect(task.placed).toBeGreaterThan(0);
          } else expect(task.placed).toBe(0);
          expect(task.tolerance).toBe(task.tell.kind === 'eye' ? 1 : 0);
        }
      }
    },
  );

  it('keeps the first levels on a plain ruler from 0 and level 4 off zero', () => {
    const random = seeded(4);
    for (const stage of bridgeStages.slice(0, 3))
      for (const task of createRound(stage, random))
        expect(task.tell).toEqual({ kind: 'ruler', from: 0 });
    for (const task of createRound(bridgeStages[3], random))
      expect(task.tell.kind === 'ruler' && task.tell.from).toBeGreaterThan(0);
  });

  it('asks only for lengths between the numbers on the count-the-marks level', () => {
    const random = seeded(3);
    for (let round = 0; round < 50; round++)
      for (const task of createRound(bridgeStages[2], random)) {
        expect(task.ruler).toBe('cm20fives');
        expect(task.length % 5).not.toBe(0);
      }
  });

  it('makes the last gap the long one', () => {
    const random = seeded(11);
    for (const stage of bridgeStages.slice(0, 2)) {
      const tasks = createRound(stage, random);
      expect(tasks[GAPS].length).toBeGreaterThanOrEqual(
        Math.max(...tasks.slice(0, GAPS).map((task) => task.length)),
      );
    }
  });
});

describe('second chances at the bridge', () => {
  const planOf = (tasks: readonly Task[]): RoundPlan => ({
    tasks,
    comebackOf: tasks.map(() => null),
  });

  it.each(bridgeStages.map((stage) => [stage.stage, stage] as const))(
    'level %i brings a missed gap back as the same kind of gap with another length',
    (_, stage) => {
      const random = seeded(stage.stage * 104729);
      for (let round = 0; round < 60; round++) {
        const tasks = createRound(stage, random);
        for (let index = 0; index < GAPS; index++) {
          const missed = tasks[index];
          const back = comebackTask(stage, missed, index, tasks, random);
          const ruler = RULERS[back.ruler];
          const from = back.tell.kind === 'ruler' ? back.tell.from : 0;
          expect(sameKind(back, missed)).toBe(true);
          expect(back.length).not.toBe(missed.length);
          expect(back.gapAt).toBeGreaterThanOrEqual(from);
          expect(back.gapAt + back.placed + back.length).toBeLessThanOrEqual(ruler.span);
          expect(judge(back, back.length)).toBe('fit');
          expect(judge(back, startCut(back))).not.toBe('fit');
        }
      }
    },
  );

  it('prefers a gap the round has not asked yet', () => {
    const stage = bridgeStages[1];
    const random = seeded(21);
    for (let round = 0; round < 100; round++) {
      const tasks = createRound(stage, random);
      const back = comebackTask(stage, tasks[2], 2, tasks, random);
      expect(tasks.map(taskKey)).not.toContain(taskKey(back));
    }
  });

  it('tells kinds of gap apart by ruler, rule and how the width is told', () => {
    const plain = ruled();
    expect(sameKind(plain, ruled({ length: 4, gapAt: 5 }))).toBe(true);
    expect(sameKind(plain, ruled({ ruler: 'cm20' }))).toBe(false);
    expect(sameKind(plain, ruled({ rule: 'marks' }))).toBe(false);
    expect(sameKind(plain, ruled({ tell: { kind: 'ruler', from: 2 } }))).toBe(false);
    expect(sameKind(plain, ruled({ tell: { kind: 'eye' } }))).toBe(false);
  });

  it('puts a second chance before the long last gap, twice at most', () => {
    const stage = bridgeStages[3];
    const random = seeded(8);
    const first = planOf(createRound(stage, random));
    const lodge = first.tasks[GAPS];
    const second = withComeback(stage, first, 1, random);
    expect(second.tasks).toHaveLength(ROUND_LENGTH + 1);
    expect(second.tasks.slice(0, GAPS)).toEqual(first.tasks.slice(0, GAPS));
    expect(second.tasks[GAPS + 1]).toBe(lodge);
    expect(second.comebackOf).toEqual([null, null, null, null, null, null, 1, null]);
    expect(sameKind(second.tasks[GAPS], first.tasks[1])).toBe(true);
    // The same gap never comes back twice.
    expect(withComeback(stage, second, 1, random)).toBe(second);
    const third = withComeback(stage, second, 4, random);
    expect(third.comebackOf).toEqual([null, null, null, null, null, null, 1, 4, null]);
    expect(third.tasks[GAPS + 2]).toBe(lodge);
    expect(third.comebackOf.filter((of) => of !== null)).toHaveLength(MAX_COMEBACKS);
    // No third second chance, none for a second chance itself and none for the last gap.
    expect(withComeback(stage, third, 5, random)).toBe(third);
    expect(withComeback(stage, second, GAPS, random)).toBe(second);
    expect(withComeback(stage, first, GAPS, random)).toBe(first);
  });

  it('counts a gap as clean at the first try or when its second chance is won', () => {
    const none = [null, null, null, null, null, null, null];
    const all = [true, true, true, true, true, true, true];
    expect(cleanGaps(all, none)).toBe(7);
    expect(cleanGaps([true, false, true, true, false, true, true], none)).toBe(5);
    const two = [null, null, null, null, null, null, 1, 4, null];
    // Both won back: seven clean gaps, nine mended.
    expect(cleanGaps([true, false, true, true, false, true, true, true, true], two)).toBe(7);
    // The second chance at gap 5 needed two cuts again.
    expect(cleanGaps([true, false, true, true, false, true, true, false, true], two)).toBe(6);
    // Midway through a round, only what is mended counts.
    expect(cleanGaps([true, false], two)).toBe(1);
    expect(
      roundStars(cleanGaps([true, false, true, true, false, true, true, true, true], two)),
    ).toBe(3);
  });

  it('never starts the cut mark where it would fit', () => {
    const eye = ruled({ tell: { kind: 'eye' }, tolerance: 1, rule: 'eye' });
    for (let length = 1; length <= 14; length++) {
      const task = { ...eye, length };
      expect(judge(task, startCut(task))).not.toBe('fit');
    }
    expect(startCut(ruled({ length: 8 }))).toBe(9);
    expect(startCut(ruled({ length: 3 }))).toBe(8);
  });
});

describe('bridge points and stars', () => {
  it('pays for the gap, a first try, an exact by-eye cut and beating the rain', () => {
    const plain = { firstTry: false, exact: false, inTime: false, golden: false, finale: false };
    expect(mendPoints(plain)).toBe(POINTS.gap);
    expect(mendPoints({ ...plain, firstTry: true })).toBe(POINTS.gap + POINTS.firstTry);
    expect(mendPoints({ ...plain, firstTry: true, exact: true })).toBe(30);
    expect(mendPoints({ ...plain, firstTry: true, golden: true })).toBe(40);
    expect(mendPoints({ ...plain, firstTry: true, golden: true, finale: true })).toBe(80);
    // The rain bonus is never doubled.
    expect(mendPoints({ ...plain, firstTry: true, finale: true, inTime: true })).toBe(55);
  });

  it('gives three stars for six first tries and two for four', () => {
    expect(roundStars(7)).toBe(3);
    expect(roundStars(6)).toBe(3);
    expect(roundStars(5)).toBe(2);
    expect(roundStars(4)).toBe(2);
    expect(roundStars(3)).toBe(1);
    expect(isMastered(bridgeStages[0], 2)).toBe(true);
    expect(isMastered(bridgeStages[10], 2)).toBe(false);
  });

  it('has no timer unless one is chosen, and gives fine marks more time', () => {
    expect(parseBridgePace(null)).toBe('off');
    expect(parseBridgePace('fast')).toBe('fast');
    expect(cloudSeconds('off', 'read')).toBe(0);
    expect(cloudSeconds('normal', 'mm')).toBeGreaterThan(cloudSeconds('normal', 'read'));
    expect(cloudSeconds('fast', 'zero')).toBeLessThan(cloudSeconds('relaxed', 'zero'));
  });
});
