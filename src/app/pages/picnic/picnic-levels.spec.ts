import { describe, expect, it } from 'vite-plus/test';
import { compareFractions, equivalent, fractionOfSet, sameFraction } from './fractions';
import {
  antSeconds,
  bigger,
  createRound,
  dealChoices,
  echo,
  nameChoices,
  MEASURES,
  NEAR_PAIRS,
  parsePicnicPace,
  picnicExample,
  picnicLevels,
  picnicStage,
  picnicStages,
  pickTask,
  revisit,
  ROUND_LENGTH,
  SHARES,
  roundStars,
  SAME_PAIRS,
  sharePoints,
  Task,
} from './picnic-levels';
import { measureChoices } from './picnic-parts';

/** A seeded random so every round in the tests is a different one, and repeatable. */
function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function check(task: Task) {
  switch (task.kind) {
    case 'cut':
      expect(task.parts).toBeGreaterThanOrEqual(2);
      expect((task.ticks ?? 12) % task.parts).toBe(0);
      // Every given cut is one of the fair ones, so they never have to go.
      for (const mark of task.preset) expect(mark % ((task.ticks ?? 12) / task.parts)).toBe(0);
      expect(task.preset.length).toBeLessThan(task.parts);
      break;
    case 'parts': {
      const { first, second, share } = task;
      expect(first.d).toBe(share.d);
      const { op } = task;
      const left = op === 'take' ? first.n - second!.n : share.d - first.n;
      expect(share.n).toBe(op === 'join' ? first.n + second!.n : left);
      expect(second?.d ?? share.d).toBe(share.d);
      expect(share.n).toBeGreaterThan(0);
      expect(share.n).toBeLessThanOrEqual(share.d);
      expect(task.choices).toHaveLength(4);
      expect(task.choices.filter((f) => equivalent(f, share))).toEqual([share]);
      expect(new Set(task.choices.map((f) => `${f.n}/${f.d}`)).size).toBe(4);
      break;
    }
    case 'measure': {
      const { total } = MEASURES[task.unit];
      const answer = (total * task.share.n) / task.share.d;
      expect(Number.isInteger(answer)).toBe(true);
      expect(task.choices.filter((n) => n === answer)).toHaveLength(1);
      expect(new Set(task.choices).size).toBe(4);
      expect(task.choices.every((n) => Number.isInteger(n) && n > 0 && n < total)).toBe(true);
      break;
    }
    case 'fair':
      expect(task.sizes.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
      break;
    case 'name':
      expect(task.choices).toHaveLength(4);
      expect(task.choices.filter((f) => sameFraction(f, task.share))).toHaveLength(1);
      for (const choice of task.choices)
        if (!sameFraction(choice, task.share)) expect(equivalent(choice, task.share)).toBe(false);
      break;
    case 'pick':
      expect(task.plates).toHaveLength(4);
      task.plates.forEach((plate, index) => {
        const equal = plate.sizes.every((size) => Math.abs(size - plate.sizes[0]) < 1e-9);
        const jam = plate.shaded.filter(Boolean).length;
        const right = equal && jam * task.share.d === task.share.n * plate.sizes.length;
        expect(right).toBe(index === task.answer);
      });
      break;
    case 'compare':
      if (!task.same) expect(compareFractions(task.left, task.right)).not.toBe(0);
      break;
    case 'deal': {
      const answer = fractionOfSet(task.share, task.total);
      expect(answer).not.toBeNull();
      expect(task.total).toBeLessThanOrEqual(60);
      expect(task.choices).toContain(task.whole ? task.total : answer);
      expect(new Set(task.choices).size).toBe(4);
      break;
    }
  }
}

describe('picnic levels', () => {
  it('has twenty levels in six topics, the master level last', () => {
    expect(picnicLevels.map((level) => level.id)).toEqual(
      [1, 2, 3, 13, 4, 5, 6, 7, 8, 14, 18, 15, 16, 19, 9, 10, 11, 17, 20, 12].map(
        (n) => `picnic-${n}`,
      ),
    );
    expect(new Set(picnicStages.map((stage) => stage.group))).toEqual(
      new Set([
        'picnicHalves',
        'picnicName',
        'picnicMore',
        'picnicTogether',
        'picnicGroups',
        'picnicMaster',
      ]),
    );
    expect(picnicStage('picnic-12')?.masteryStars).toBe(3);
    expect(picnicStage('picnic-21')).toBeUndefined();
    // A topic is one block of cards on the hub.
    const groups = picnicStages.map((stage) => stage.group);
    expect(groups.filter((group, i) => group !== groups[i - 1])).toHaveLength(6);
    expect(picnicStage('bakery-1')).toBeUndefined();
  });

  it('builds six shares and the big cake for every level, each one answerable', () => {
    for (const stage of picnicStages)
      for (let seed = 1; seed < 40; seed++) {
        const round = createRound(stage, seeded(seed * 97 + stage.stage));
        expect(round).toHaveLength(ROUND_LENGTH);
        round.forEach(check);
      }
  });

  it('measures fractions against a half, below, above and just as much', () => {
    for (let seed = 1; seed < 30; seed++) {
      const round = createRound(picnicStage('picnic-18')!, seeded(seed * 31));
      const sides = round.map((task) => {
        if (task.kind !== 'compare') throw new Error('not a comparison');
        const other = task.left.n === 1 ? task.right : task.left;
        // A single piece would give it away as a unit fraction.
        expect(other.n).toBeGreaterThan(1);
        return compareFractions(other, { n: 1, d: 2 });
      });
      expect(sides.slice(0, 3).sort((a, b) => a - b)[1]).toBe(0);
      expect(round.filter((task) => task.kind === 'compare' && task.covered)).toHaveLength(3);
    }
  });

  it('asks for the whole basket from the berries on a few plates', () => {
    for (let seed = 1; seed < 30; seed++)
      for (const task of createRound(picnicStage('picnic-20')!, seeded(seed * 53))) {
        if (task.kind !== 'deal') throw new Error('not berries');
        const given = (task.total / task.share.d) * task.share.n;
        expect(given).toBeGreaterThan(2);
        // What is already said is no answer.
        expect(task.choices).not.toContain(given);
        const again = echo(task, seeded(seed));
        expect(again).toMatchObject({ whole: true, share: task.share });
        expect(again.kind === 'deal' && again.total).not.toBe(task.total);
      }
  });

  it('leads with cutting and sharing, and names, compares and shares groups later', () => {
    const kinds = (n: number) =>
      new Set(createRound(picnicStage(`picnic-${n}`)!, seeded(n)).map((t) => t.kind));
    expect(kinds(1)).toEqual(new Set(['cut', 'fair']));
    expect(kinds(3)).toContain('cut');
    expect(kinds(4)).toEqual(new Set(['name', 'pick']));
    expect(kinds(7)).toEqual(new Set(['compare']));
    expect(kinds(9)).toEqual(new Set(['deal']));
  });

  it('halves the halves on the first quarters', () => {
    const [first] = createRound(picnicStage('picnic-2')!, seeded(3));
    expect(first).toMatchObject({ kind: 'cut', parts: 4, preset: [0, 6] });
  });

  it('keeps unit comparisons apart and offers "same" only for amounts', () => {
    for (let seed = 1; seed < 30; seed++) {
      for (const task of createRound(picnicStage('picnic-7')!, seeded(seed)))
        if (task.kind === 'compare') {
          expect(task.left.n).toBe(1);
          expect(task.right.n).toBe(1);
          expect(task.same).toBe(false);
        }
      const same = createRound(picnicStage('picnic-8')!, seeded(seed)).filter(
        (task) => task.kind === 'compare' && bigger(task) === 'same',
      );
      expect(same.length).toBeGreaterThanOrEqual(3);
    }
    for (const [a, b] of SAME_PAIRS) expect(equivalent(a, b)).toBe(true);
    for (const [a, b] of NEAR_PAIRS) expect(equivalent(a, b)).toBe(false);
  });

  it('chooses wrong names a child might give, never the same amount', () => {
    const random = seeded(5);
    const quarter = nameChoices(random, { n: 1, d: 4 });
    expect(quarter).toContainEqual({ n: 1, d: 4 });
    const half = nameChoices(random, { n: 2, d: 4 });
    expect(half.some((f) => f.n === 1 && f.d === 2)).toBe(false);
  });

  it('puts one fair plate among an unfair one, other pieces and other jam', () => {
    const task = pickTask(seeded(9), 'pie', { n: 1, d: 4 });
    check(task);
    const unequal = task.plates.filter(
      (plate) => !plate.sizes.every((size) => Math.abs(size - plate.sizes[0]) < 1e-9),
    );
    expect(unequal).toHaveLength(1);
  });

  it('offers deal answers that are real slips', () => {
    const choices = dealChoices(seeded(2), { n: 3, d: 4 }, 12);
    expect(choices).toContain(9);
    expect(choices.every((n) => n > 0 && n <= 12)).toBe(true);
  });

  it('lets the ants walk longer for cutting and big baskets, and not at all without a timer', () => {
    const cut = { kind: 'cut', food: 'pie', parts: 3, preset: [] } as const;
    const name = { kind: 'name', food: 'pie', share: { n: 1, d: 3 }, choices: [] } as const;
    expect(antSeconds('off', cut)).toBe(0);
    expect(antSeconds('normal', cut)).toBeGreaterThan(antSeconds('normal', name));
    expect(antSeconds('fast', cut)).toBeLessThan(antSeconds('relaxed', cut));
    expect(parsePicnicPace('fast')).toBe('fast');
    expect(parsePicnicPace('warp')).toBe('off');
  });

  it('doubles points for the cake and the golden spoon and gives three stars for six first tries', () => {
    expect(sharePoints({ firstTry: true, crumb: false, golden: false, cake: false })).toBe(20);
    expect(sharePoints({ firstTry: true, crumb: true, golden: true, cake: true })).toBe(95);
    expect(sharePoints({ firstTry: false, crumb: false, golden: false, cake: false })).toBe(10);
    expect(roundStars(6)).toBe(3);
    expect(roundStars(4)).toBe(2);
    expect(roundStars(3)).toBe(1);
  });

  it('brings a missed share back two shares later, like it but never word for word', () => {
    for (const stage of picnicStages)
      for (let seed = 1; seed < 12; seed++) {
        const random = seeded(seed * 31 + stage.stage);
        const tasks = createRound(stage, random);
        const { tasks: next, at } = revisit(tasks, 1, [], random);
        expect(at).toBe(3);
        expect(next).toHaveLength(ROUND_LENGTH);
        expect(next[3].kind).toBe(tasks[1].kind);
        expect(next[3]).not.toEqual(tasks[1]);
        expect(next[ROUND_LENGTH - 1]).toBe(tasks[ROUND_LENGTH - 1]);
        next.forEach(check);
      }
  });

  it('keeps the same fraction or friends in a second helping', () => {
    const random = seeded(4);
    const [cut, , fair] = createRound(picnicStage('picnic-3')!, random);
    expect(echo(cut, random)).toMatchObject({
      kind: 'cut',
      parts: (cut as { parts: number }).parts,
    });
    expect(echo(fair, random)).toMatchObject({ kind: 'fair' });
    const name = createRound(picnicStage('picnic-5')!, random)[0];
    expect(echo(name, random)).toMatchObject({
      kind: 'name',
      share: (name as { share: object }).share,
    });
    for (let seed = 1; seed < 30; seed++) {
      const compare = createRound(picnicStage('picnic-7')!, seeded(seed))[0];
      if (compare.kind !== 'compare') throw new Error('a comparison');
      const again = echo(compare, seeded(seed + 1));
      if (again.kind !== 'compare') throw new Error('a comparison');
      expect([again.left.n, again.right.n]).toEqual([1, 1]);
      expect(new Set([again.left.d, again.right.d])).not.toEqual(
        new Set([compare.left.d, compare.right.d]),
      );
    }
  });

  it('never replaces the cake or a second helping, and squeezes one in near the end', () => {
    const tasks = createRound(picnicStage('picnic-1')!, seeded(8));
    expect(revisit(tasks, SHARES - 2, [], seeded(1)).at).toBe(SHARES - 1);
    expect(revisit(tasks, SHARES - 1, [], seeded(1)).at).toBeNull();
    expect(revisit(tasks, SHARES, [], seeded(1)).at).toBeNull();
    expect(revisit(tasks, 1, [3], seeded(1)).at).toBe(2);
    expect(revisit(tasks, 3, [5, 4], seeded(1)).at).toBeNull();
  });

  it('cuts eighths on a pie with sixteen marks, from quarters, halves and nothing', () => {
    const cuts = createRound(picnicStage('picnic-13')!, seeded(6)).filter(
      (task) => task.kind === 'cut',
    );
    expect(cuts.map((task) => task.ticks)).toEqual([16, 16, 16, 16]);
    expect(cuts.map((task) => task.preset)).toEqual([[0, 4, 8, 12], [0, 8], [], []]);
    expect(cuts.every((task) => task.food === 'pie' || task.food === 'cake')).toBe(true);
    // A second helping never puts sixteen marks along a bar.
    for (const cut of cuts) expect(echo(cut, seeded(2))).toMatchObject({ food: 'pie', ticks: 16 });
  });

  it('compares pieces of the same size and the same number of pieces, never the same amount', () => {
    for (let seed = 1; seed < 40; seed++) {
      const round = createRound(picnicStage('picnic-14')!, seeded(seed));
      const same = { size: 0, count: 0 };
      for (const task of round) {
        if (task.kind !== 'compare') throw new Error('a comparison');
        expect(bigger(task)).not.toBe('same');
        if (task.left.d === task.right.d) same.size++;
        else {
          expect(task.left.n).toBe(task.right.n);
          expect(task.left.n).toBeGreaterThan(1);
          same.count++;
        }
        const again = echo(task, seeded(seed + 7));
        if (again.kind !== 'compare') throw new Error('a comparison');
        expect(again.left.d === again.right.d).toBe(task.left.d === task.right.d);
      }
      expect(same).toEqual({ size: 4, count: 3 });
    }
  });

  it('never leaves as much as was eaten, and offers adding the bottom numbers as a slip', () => {
    for (let seed = 1; seed < 40; seed++) {
      const rests = createRound(picnicStage('picnic-15')!, seeded(seed));
      for (const task of rests)
        if (task.kind === 'parts') expect(equivalent(task.first, task.share)).toBe(false);
      for (const task of createRound(picnicStage('picnic-16')!, seeded(seed)))
        if (task.kind === 'parts')
          expect(task.choices).toContainEqual({ n: task.share.n, d: task.share.d * 2 });
    }
  });

  it('offers the hour read as a hundred minutes', () => {
    for (let seed = 1; seed < 20; seed++) {
      expect(measureChoices(seeded(seed), 'hour', { n: 1, d: 4 })).toContain(25);
    }
  });

  it('words the hub example in the child’s language', () => {
    expect(picnicExample(picnicStage('picnic-9')!, 'von')).toBe('⅓ von 12 = 4');
  });
});
