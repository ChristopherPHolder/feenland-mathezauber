import { seeded } from '../../core/random';
import { describe, expect, it } from 'vite-plus/test';
import {
  answerPoints,
  axisTop,
  chartMistakes,
  createRound,
  crossingOrder,
  encoreQuestion,
  fromFewest,
  isMastered,
  makeQuestions,
  mixUp,
  meadowStage,
  meadowStages,
  pictureCount,
  pictureValue,
  questionHelp,
  roundStars,
  sheetValues,
  tallyGroups,
  timesPairs,
  twoStepTriples,
} from './meadow-stages';
import { meadowLevels } from './meadow-levels';

describe('meadow levels', () => {
  it('has twenty levels in four topics with stable ids, Ranger master last', () => {
    expect(meadowLevels.map((level) => Number(level.id.replace('meadow-', '')))).toEqual([
      1, 2, 13, 3, 4, 15, 14, 5, 6, 16, 7, 17, 8, 9, 18, 11, 12, 19, 20, 10,
    ]);
    expect(new Set(meadowLevels.map((level) => level.group)).size).toBe(4);
    expect(meadowStages.map((stage) => `meadow-${stage.stage}`)).toEqual(
      meadowLevels.map((level) => level.id),
    );
    expect(meadowStage('meadow-10')?.masteryStars).toBe(3);
    expect(meadowStage('meadow-21')).toBeUndefined();
    expect(meadowStage('bakery-1')).toBeUndefined();
  });

  it('names the charts of each level for the skill report', () => {
    meadowLevels.forEach((level, index) => {
      const charts = new Set(meadowStages[index].sheets.map((plan) => plan.chart));
      expect(new Set(level.skills)).toEqual(new Set(['data', ...charts]));
    });
  });

  it('plays a round as two sheets with counting and a finished sheet to read', () => {
    for (const stage of meadowStages) {
      const kinds = stage.sheets.map((sheet) => sheet.count);
      expect(kinds.at(-1)).toBe(false);
      expect(kinds[0]).toBe(true);
    }
  });

  it('gives every sheet one clear biggest and smallest number, inside the range', () => {
    const random = seeded(3);
    for (const stage of meadowStages)
      for (const plan of stage.sheets)
        for (let i = 0; i < 30; i++) {
          const values = sheetValues(plan, random);
          expect(values).toHaveLength(plan.kinds);
          const sorted = [...values].sort((a, b) => a - b);
          expect(sorted[0]).toBeLessThan(sorted[1]);
          expect(sorted.at(-1)).toBeGreaterThan(sorted.at(-2)!);
          for (const value of values) {
            expect(value).toBeGreaterThanOrEqual(plan.min);
            expect(value).toBeLessThanOrEqual(plan.max);
            expect(value % (plan.step ?? 1)).toBe(0);
          }
          if (plan.count) expect(values.reduce((a, b) => a + b)).toBeLessThanOrEqual(21);
        }
  });

  it('sends every creature across once and never four of a kind in a row', () => {
    const order = crossingOrder([5, 4, 6], seeded(9));
    expect(order.filter((k) => k === 0)).toHaveLength(5);
    expect(order.filter((k) => k === 2)).toHaveLength(6);
    expect(order).toHaveLength(15);
  });

  it('builds a round with the crossing order, the species and now and then the moon moth', () => {
    const random = seeded(1);
    let moths = 0;
    for (let i = 0; i < 60; i++) {
      const round = createRound(meadowStage('meadow-5')!, random);
      expect(round).toHaveLength(3);
      const [first, , last] = round;
      expect(new Set(first.kinds).size).toBe(first.kinds.length);
      expect(first.order).toHaveLength(first.values.reduce((a, b) => a + b));
      expect(last.order).toEqual([]);
      expect(last.moth).toBe(-1);
      if (first.moth >= 0) {
        moths++;
        expect(first.moth).toBeLessThan(first.order.length);
      }
    }
    expect(moths).toBeGreaterThan(5);
    expect(moths).toBeLessThan(40);
  });

  it('starts level 1 with frogs, snails and butterflies', () => {
    const round = createRound(meadowStages[0], seeded(4));
    expect([...round[0].kinds].sort()).toEqual(['butterfly', 'frog', 'snail']);
  });
});

describe('questions', () => {
  it('asks from the numbers on the chart', () => {
    const questions = makeQuestions(
      ['howMany', 'most', 'least', 'pair', 'total'],
      [4, 7, 2],
      seeded(2),
    );
    const [howMany, most, least, pair, total] = questions;
    expect(howMany.answer).toBe([4, 7, 2][howMany.a]);
    expect(most).toMatchObject({ kind: 'most', answer: 1 });
    expect(least).toMatchObject({ kind: 'least', answer: 2 });
    expect(pair.answer).toBe([4, 7, 2][pair.a] + [4, 7, 2][pair.b]);
    expect(pair.a).not.toBe(pair.b);
    expect(total.answer).toBe(13);
  });

  it('asks how many more with the bigger one first', () => {
    for (let seed = 0; seed < 20; seed++) {
      const [more] = makeQuestions(['more'], [4, 7, 2], seeded(seed));
      expect(more.answer).toBeGreaterThan(0);
      expect(more.answer).toBe([4, 7, 2][more.a] - [4, 7, 2][more.b]);
    }
  });

  it('turns a question a tie can not answer into how many', () => {
    const [most, least] = makeQuestions(['most', 'least'], [5, 5, 2], seeded(1));
    expect(most.kind).toBe('howMany');
    expect(least.kind).toBe('least');
    const [more] = makeQuestions(['more'], [3, 3, 3], seeded(1));
    expect(more.kind).toBe('howMany');
  });

  it('asks how many about different categories in a sheet', () => {
    const questions = makeQuestions(['howMany', 'howMany', 'howMany'], [4, 7, 2], seeded(5));
    expect(new Set(questions.map((q) => q.a)).size).toBe(3);
  });

  it('helps without giving the answer', () => {
    const values = [6, 2, 9];
    const more = { kind: 'more' as const, a: 2, b: 1, answer: 7 };
    expect(questionHelp(more, 'bar', 11, values)).toEqual({
      key: 'helpMoreAdded',
      highlight: [2, 1],
      gap: true,
    });
    expect(questionHelp(more, 'bar', 5, values).key).toBe('helpMore');
    const howMany = { kind: 'howMany' as const, a: 0, b: -1, answer: 6 };
    expect(questionHelp(howMany, 'tally', 5, values)).toMatchObject({
      key: 'helpHowManyTally',
      highlight: [0],
    });
    expect(questionHelp(howMany, 'picture', 5, values).key).toBe('helpHowManyPicture');
    for (const kind of ['most', 'least', 'pair', 'total'] as const) {
      const help = questionHelp({ kind, a: 0, b: 1, answer: 1 }, 'bar', 3, values);
      expect(JSON.stringify(help)).not.toMatch(/answer/);
    }
  });

  it('names the classic slips on scaled charts and on how many more', () => {
    const values = [7, 6, 15];
    const ask = (a: number) => ({ kind: 'howMany' as const, a, b: -1, answer: values[a] });
    // 7 at one picture = 2 is three pictures and a half: typing 3 or 4 counts the pictures.
    expect(questionHelp(ask(0), 'picture', 3, values, 2).key).toBe('helpPictureKey');
    expect(questionHelp(ask(0), 'picture', 4, values, 2).key).toBe('helpPictureKey');
    expect(questionHelp(ask(0), 'picture', 6, values, 2).key).toBe('helpHalfPicture');
    expect(questionHelp(ask(0), 'picture', 9, values, 2).key).toBe('helpHowManyPicture');
    // 15 on an axis in fives sits three lines up.
    expect(questionHelp(ask(2), 'bar', 3, values, 5).key).toBe('helpBarScale');
    expect(questionHelp(ask(2), 'bar', 14, values, 5).key).toBe('helpHowMany');
    expect(questionHelp(ask(2), 'bar', 3, values, 1).key).toBe('helpHowMany');
    const more = { kind: 'more' as const, a: 2, b: 0, answer: 8 };
    expect(questionHelp(more, 'bar', 15, values, 5).key).toBe('helpMoreBigger');
  });

  it('asks one more question like a missed one, never the same one again', () => {
    const values = [4, 9, 6, 2];
    for (let seed = 1; seed < 30; seed++) {
      const random = seeded(seed);
      const howMany = encoreQuestion({ kind: 'howMany', a: 1, b: -1, answer: 9 }, values, random);
      expect(howMany.kind).toBe('howMany');
      expect(howMany.a).not.toBe(1);
      expect(howMany.answer).toBe(values[howMany.a]);
      const more = encoreQuestion({ kind: 'more', a: 1, b: 3, answer: 7 }, values, random);
      expect(more.kind).toBe('more');
      expect([more.a, more.b]).not.toEqual([1, 3]);
      expect(more.answer).toBe(values[more.a] - values[more.b]);
      expect(more.answer).toBeGreaterThan(0);
      const pair = encoreQuestion({ kind: 'pair', a: 0, b: 2, answer: 10 }, values, random);
      expect(new Set([pair.a, pair.b])).not.toEqual(new Set([0, 2]));
      expect(pair.answer).toBe(values[pair.a] + values[pair.b]);
      expect(encoreQuestion({ kind: 'total', a: -1, b: -1, answer: 21 }, values, random).kind).toBe(
        'pair',
      );
    }
    expect(encoreQuestion({ kind: 'most', a: 1, b: -1, answer: 1 }, values, seeded(3))).toEqual({
      kind: 'least',
      a: 3,
      b: -1,
      answer: 3,
    });
  });
});

describe('Fern’s mix-up and the two-step questions', () => {
  it('has Fern draw every chart of level 11 with one row a step off', () => {
    const stage = meadowStage('meadow-11')!;
    expect(stage.sheets.every((plan) => plan.fix)).toBe(true);
    const random = seeded(4);
    for (const plan of stage.sheets)
      for (let i = 0; i < 40; i++) {
        const values = sheetValues(plan, random);
        const top = axisTop(plan, values);
        const drawn = mixUp(values, plan, random, top);
        const wrong = chartMistakes(drawn, values);
        expect(wrong).toHaveLength(1);
        const off = Math.abs(drawn[wrong[0]] - values[wrong[0]]);
        expect(plan.scale > 1 ? [plan.scale] : [1, 2]).toContain(off);
        expect(drawn[wrong[0]]).toBeGreaterThanOrEqual(0);
        expect(drawn[wrong[0]]).toBeLessThanOrEqual(top);
      }
  });

  it('asks two-step questions on bars in 2s, 5s and 10s in level 12', () => {
    const stage = meadowStage('meadow-12')!;
    expect(stage.sheets.map((plan) => plan.scale)).toEqual([2, 5, 10]);
    expect(axisTop(stage.sheets[2])).toBe(100);
    for (const plan of stage.sheets)
      expect(plan.questions.filter((kind) => kind === 'together' || kind === 'fewer')).toHaveLength(
        2,
      );
    const random = seeded(8);
    for (const round of Array.from({ length: 20 }, () => createRound(stage, random)))
      for (const sheet of round) {
        const questions = makeQuestions(sheet.plan.questions, sheet.values, random);
        for (const question of questions.filter((q) => q.kind === 'together')) {
          const { a, b, c = -1 } = question;
          expect(new Set([a, b, c]).size).toBe(3);
          expect(c).toBeGreaterThanOrEqual(0);
          expect(question.answer).toBe(sheet.values[a] + sheet.values[b] - sheet.values[c]);
          expect(question.answer).toBeGreaterThan(0);
        }
      }
  });

  it('mixes the mix-up and the two-step questions into Ranger master', () => {
    const plans = meadowStage('meadow-10')!.sheets;
    expect(plans.some((plan) => plan.fix)).toBe(true);
    const kinds = plans.flatMap((plan) => plan.questions);
    expect(kinds).toContain('together');
    expect(kinds).toContain('fewer');
  });

  it('only pairs two creatures against a third they outnumber together', () => {
    expect(twoStepTriples([0, 0, 0])).toEqual([]);
    // 4 and 2 together are fewer than the 7, so that one is never asked.
    expect(twoStepTriples([4, 7, 2])).toEqual([
      [0, 1, 2],
      [1, 2, 0],
    ]);
    // A sloppy count can leave nothing to compare: then Fern asks how many.
    const [question] = makeQuestions(['fewer'], [0, 0, 0], seeded(1));
    expect(question.kind).toBe('howMany');
  });

  it('names the step a two-step answer missed, never its result', () => {
    const values = [30, 20, 40];
    const together = { kind: 'together' as const, a: 0, b: 1, c: 2, answer: 10 };
    // 50 is the two together: step one done.
    expect(questionHelp(together, 'bar', 50, values, 10)).toEqual({
      key: 'helpTwoStepAdded',
      highlight: [0, 1, 2],
      gap: false,
    });
    // 10 = 40 − 30 leaves out the 20.
    const fewer = { ...together, kind: 'fewer' as const, answer: 10 };
    expect(questionHelp(fewer, 'bar', 20, values, 10)).toMatchObject({
      key: 'helpTwoStepForgot',
      forgot: 0,
    });
    expect(questionHelp(together, 'bar', 70, values, 10).key).toBe('helpTwoStep');
    for (let seed = 1; seed < 20; seed++) {
      const encore = encoreQuestion(together, [30, 20, 40, 10], seeded(seed));
      expect(encore.kind).toBe('together');
      expect([encore.a, encore.b, encore.c]).not.toEqual([0, 1, 2]);
      expect(encore.answer).toBeGreaterThan(0);
    }
  });
});

describe('the questions of levels 13 to 20', () => {
  const rounds = (id: string) => {
    const random = seeded(12);
    return Array.from({ length: 40 }, () => createRound(meadowStage(id)!, random))
      .flat()
      .map((sheet) => ({
        ...sheet,
        questions: makeQuestions(sheet.plan.questions, sheet.values, random),
      }));
  };

  it('always finds the question a level is about, on every sheet', () => {
    for (const stage of meadowStages.filter(({ stage }) => stage > 12))
      for (const sheet of rounds(`meadow-${stage.stage}`))
        // A count goes by the child's own tally, so there Fern may have to ask "how many" instead.
        if (!sheet.plan.count)
          expect(sheet.questions.map((question) => question.kind)).toEqual(sheet.plan.questions);
  });

  it('puts the creatures in order and asks who lies between two others', () => {
    expect(fromFewest([7, 2, 9, 4])).toEqual([1, 3, 0, 2]);
    for (const { values, questions } of rounds('meadow-16'))
      for (const question of questions.filter((q) => q.kind === 'who')) {
        const between = values.filter(
          (value) => value > values[question.a] && value < values[question.b],
        );
        expect(between).toEqual([values[question.answer]]);
      }
  });

  it('has Fern say things that are true and things that are not', () => {
    const claims = rounds('meadow-15').flatMap(({ values, questions }) =>
      questions
        .filter((q) => q.kind === 'claim')
        .map((q) => {
          const holds = q.b < 0 ? values[q.a] === q.n : values[q.a] > values[q.b];
          expect(q.answer).toBe(holds ? 1 : 0);
          if (q.b < 0) expect(q.n).toBeGreaterThan(1);
          return q.answer;
        }),
    );
    const share = claims.filter(Boolean).length / claims.length;
    expect(share).toBeGreaterThan(0.38);
    expect(share).toBeLessThan(0.62);
  });

  it('draws its line so that some go past it and some do not', () => {
    for (const { values, questions } of rounds('meadow-18')) {
      const past = questions.filter((q) => q.kind === 'past');
      for (const question of past) {
        expect(question.answer).toBe(values.filter((value) => value > question.n!).length);
        expect(question.answer).toBeGreaterThan(0);
        expect(question.answer).toBeLessThan(values.length);
        expect(values).not.toContain(question.n);
      }
    }
  });

  it('hides one bar that the total gives away', () => {
    for (const sheet of rounds('meadow-17').filter(({ plan }) => plan.leaf)) {
      const [hidden] = sheet.questions;
      const seen = sheet.values.filter((_, i) => i !== hidden.a).reduce((a, b) => a + b);
      expect(hidden.kind).toBe('hidden');
      expect(seen + hidden.answer).toBe(hidden.n);
    }
  });

  it('asks for whole times and even shares only', () => {
    expect(timesPairs([2, 6, 5])).toEqual([[1, 0]]);
    for (const { values, questions } of rounds('meadow-19'))
      for (const question of questions.filter((q) => q.kind === 'times')) {
        expect(values[question.b] * question.answer).toBe(values[question.a]);
        expect(question.answer).toBeGreaterThan(1);
      }
    for (const { values, questions } of rounds('meadow-20'))
      for (const question of questions.filter((q) => q.kind === 'even'))
        expect(question.answer * values.length).toBe(values.reduce((a, b) => a + b));
  });

  it('gives each a hint for the way, and another one like it after a slip', () => {
    const values = [8, 4, 12, 6];
    const random = seeded(2);
    const hidden = { kind: 'hidden' as const, a: 1, b: -1, n: 30, answer: 4 };
    expect(questionHelp(hidden, 'bar', 26, values)).toMatchObject({
      key: 'helpHiddenAll',
      highlight: [0, 2, 3],
    });
    expect(questionHelp(hidden, 'bar', 5, values).key).toBe('helpHidden');
    const times = { kind: 'times' as const, a: 0, b: 1, answer: 2 };
    expect(questionHelp(times, 'bar', 4, values).key).toBe('helpTimesGap');
    expect(questionHelp(times, 'bar', 3, values).key).toBe('helpTimes');
    const [who] = makeQuestions(['who'], values, random);
    // The hint lights the two in the riddle, never the one it is about.
    expect(questionHelp(who, 'bar', 0, values).highlight).not.toContain(who.answer);
    for (const kind of ['who', 'claim', 'past', 'times'] as const)
      for (let i = 0; i < 20; i++) {
        const [missed] = makeQuestions([kind], values, random);
        const encore = encoreQuestion(missed, values, random);
        expect(encore.kind).toBe(kind);
        expect(encore).not.toEqual(missed);
      }
    const order = { kind: 'order' as const, a: -1, b: -1, answer: 1 };
    expect(['most', 'least']).toContain(encoreQuestion(order, values, random).kind);
  });
});

describe('charts and scoring', () => {
  it('bundles tally marks in fives', () => {
    expect(tallyGroups(0)).toEqual([]);
    expect(tallyGroups(5)).toEqual([5]);
    expect(tallyGroups(12)).toEqual([5, 5, 2]);
  });

  it('draws half pictures when a picture stands for two', () => {
    expect(pictureCount(7, 2)).toEqual({ whole: 3, half: true });
    expect(pictureCount(6, 2)).toEqual({ whole: 3, half: false });
    expect(pictureCount(4, 1)).toEqual({ whole: 4, half: false });
    expect(pictureValue(3, true, 2)).toBe(7);
    expect(pictureValue(3, true, 1)).toBe(3);
  });

  it('labels the axis up to the next step of the scale', () => {
    const plan = meadowStage('meadow-7')!.sheets[2];
    expect(axisTop(plan)).toBe(40);
    expect(axisTop(meadowStage('meadow-7')!.sheets[0], [11])).toBe(12);
  });

  it('finds the bars that differ from the tally', () => {
    expect(chartMistakes([3, 5, 2], [3, 4, 2])).toEqual([1]);
    expect(chartMistakes([3, 4, 2], [3, 4, 2])).toEqual([]);
  });

  it('doubles first-try answers while the fireflies are out', () => {
    expect(answerPoints(true, false)).toBe(10);
    expect(answerPoints(true, true)).toBe(20);
    expect(answerPoints(false, true)).toBe(4);
    expect(answerPoints(true, true, true)).toBe(30);
  });

  it('gives three stars for all but one right first time', () => {
    expect(roundStars(11, 12)).toBe(3);
    expect(roundStars(9, 12)).toBe(2);
    expect(roundStars(6, 12)).toBe(1);
    expect(isMastered(meadowStage('meadow-10')!, 2)).toBe(false);
    expect(isMastered(meadowStages[0], 2)).toBe(true);
  });
});
