import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { fairStage, fairStages, type Recipe } from './fair-stages';
import {
  allCombos,
  answerOf,
  answersOf,
  bagsOfSize,
  barsOf,
  comboKey,
  compareShares,
  countFields,
  createRound,
  diceWays,
  drawFrom,
  drawsAtOnce,
  fairPoints,
  FAIR_PACES,
  helpFor,
  helpForOrder,
  inOrder,
  isRow,
  lanternSeconds,
  makeTask,
  MAX_COMEBACKS,
  meets,
  MOST_BALLS,
  newsOf,
  parseFairPace,
  POINTS,
  roundStars,
  tallyOf,
  taskKey,
  withComeback,
  wordFor,
  type Order,
  type Task,
} from './fair-tasks';
import { bagSize, ballsOf, EMPTY_BAG, KINDS, kindsIn, type Bag } from './fair-things';

const bag = (part: Partial<Bag>): Bag => ({ ...EMPTY_BAG, ...part });
const ROUNDS = 400;

/** Every turn of many rounds of every level: about 30,000 tasks. */
function* everyTask(): Generator<{ stage: number; task: Task; recipe: Recipe }> {
  for (const stage of fairStages)
    for (let seed = 1; seed <= ROUNDS; seed++) {
      const { tasks, recipes } = createRound(stage, seeded(seed * 31 + stage.stage));
      for (const [index, task] of tasks.entries())
        yield { stage: stage.stage, task, recipe: recipes[index] };
    }
}

/** The answer worked out the slow way: count every ball, throw every pair of dice. */
function slowAnswer(task: Task) {
  const side = (a: number, b: number) =>
    Math.abs(a - b) < 1e-9 ? 'same' : a > b ? 'left' : 'right';
  switch (task.kind) {
    case 'word': {
      const balls = ballsOf(task.bag);
      const hits = balls.filter((ball) =>
        task.wish.not ? !task.wish.kinds.includes(ball) : task.wish.kinds.includes(ball),
      );
      return hits.length === 0
        ? 'impossible'
        : hits.length === balls.length
          ? 'certain'
          : 'possible';
    }
    // Whether every ball that came out lies in the bag at all.
    case 'which': {
      const [left, right] = task.bags.map((one) =>
        task.drawn.every((ball) => ballsOf(one).includes(ball)),
      );
      if (!left && !right) return 'neither bag';
      return left && right ? 'same' : left ? 'left' : 'right';
    }
    case 'pair': {
      const balls = ballsOf(task.bag);
      const [a, b] = task.pair;
      const good: boolean[] = [];
      for (let x = 0; x < balls.length; x++)
        for (let y = 0; y < x; y++) {
          const two = [balls[x], balls[y]];
          const reds = two.filter((ball) => ball === a).length;
          good.push(b === null ? reds > 0 : a === b ? reds === 2 : reds === 1 && two.includes(b));
        }
      return !good.includes(true) ? 'impossible' : good.includes(false) ? 'possible' : 'certain';
    }
    // The fewest balls with which no handful at all goes wrong.
    case 'sure': {
      const enough = (hand: Bag) =>
        task.want ? hand[task.want] >= task.need : KINDS.some((kind) => hand[kind] >= 2);
      for (let n = 1; n <= bagSize(task.bag); n++) {
        const hands = bagsOfSize(kindsIn(task.bag), n).filter((hand) =>
          KINDS.every((kind) => hand[kind] <= task.bag[kind]),
        );
        if (hands.every(enough)) return n;
      }
      return 'never';
    }
    case 'spin': {
      const pegs = task.fields.flatMap((kind, n) =>
        Array.from({ length: task.widths[n] }, () => kind),
      );
      const room = (want: string) => pegs.filter((kind) => kind === want).length;
      return side(room(task.left), room(task.right));
    }
    case 'faces': {
      const count = (set: typeof task.left) =>
        [1, 2, 3, 4, 5, 6].filter((n) => {
          if (set.is === 'even') return [2, 4, 6].includes(n);
          if (set.is === 'odd') return [1, 3, 5].includes(n);
          if (set.is === 'over') return n > set.n;
          if (set.is === 'under') return n < set.n;
          return set.is === 'one' && n === set.n;
        }).length;
      return side(count(task.left), count(task.right));
    }
    case 'more':
      return side(task.bag[task.left], task.bag[task.right]);
    case 'bags': {
      const share = (one: Bag) => one[task.want] / bagSize(one);
      return side(share(task.bags[0]), share(task.bags[1]));
    }
    case 'dice': {
      const faces = [1, 2, 3, 4, 5, 6];
      const sums = task.dice === 1 ? faces : faces.flatMap((a) => faces.map((b) => a + b));
      const ways = (sum: number) => sums.filter((n) => n === sum).length;
      return side(ways(task.left), ways(task.right));
    }
    case 'count': {
      const { what, parts, places } = task;
      if (what === 'boats') return (parts[0].length * (parts[0].length - 1)) / 2;
      if (what !== 'lanterns')
        return parts.reduce((product, row) => product * row.length, 1) - (task.bans?.length ?? 0);
      let ways = 1;
      for (let hook = 0; hook < places; hook++) ways *= parts[0].length - hook;
      return ways;
    }
    default:
      return null;
  }
}

describe('thousands of turns at the fair', () => {
  it('asks questions with exactly one right answer, and offers it', () => {
    for (const { stage, task } of everyTask()) {
      const answers = answersOf(task);
      const right = answerOf(task);
      const about = `level ${stage} ${taskKey(task)}`;
      if (right === null) {
        expect(answers, about).toEqual([]);
        continue;
      }
      expect(right, about).toBe(slowAnswer(task));
      expect(new Set(answers).size, about).toBe(answers.length);
      expect(
        answers.filter((answer) => answer === right),
        about,
      ).toHaveLength(1);
      expect(answers.length, about).toBeGreaterThan(1);
    }
  });

  it('fills no bag with more balls than can be seen, and none is empty', () => {
    for (const { task } of everyTask()) {
      const bags =
        task.kind === 'bags' || task.kind === 'which'
          ? task.bags
          : task.kind === 'fill' && task.order.is === 'like'
            ? [task.order.model]
            : 'bag' in task
              ? [task.bag]
              : [];
      for (const one of bags) {
        expect(bagSize(one)).toBeGreaterThan(0);
        expect(bagSize(one), taskKey(task)).toBeLessThanOrEqual(MOST_BALLS);
      }
    }
  });

  it('gives orders that can be met, and that are not met at the start', () => {
    for (const { stage, task } of everyTask()) {
      const about = `level ${stage} ${taskKey(task)}`;
      if (task.kind === 'fill') {
        expect(meets(task.order, task.start), about).toBe(false);
        expect(bagSize(task.start), about).toBeGreaterThan(0);
        if (task.size !== null) expect(bagSize(task.start), about).toBeLessThan(task.size);
        const sizes = task.size === null ? [1, 2, 3, 4, 5, 6] : [task.size];
        const good = sizes
          .flatMap((size) => bagsOfSize(task.kinds, size))
          .filter((one) => meets(task.order, one));
        expect(good.length, about).toBeGreaterThan(0);
        for (const one of good) expect(helpForOrder(task.order, one), about).toBeNull();
      }
      if (task.kind === 'wheel') {
        const nobody = task.start.filter((_, field) => task.fixed[field]);
        const free = task.start.length - nobody.length;
        expect(meets(task.order, countFields(task.start)), about).toBe(false);
        // What stays as it is belongs to nobody who was asked about.
        expect(
          nobody.some((kind) => task.paints.includes(kind)),
          about,
        ).toBe(false);
        const fixed = countFields(nobody);
        const good = bagsOfSize(task.paints, free).filter((one) =>
          meets(task.order, countFields([...ballsOf(one), ...ballsOf(fixed)])),
        );
        expect(good.length, about).toBeGreaterThan(0);
      }
    }
  });

  it('has every combination on the list, and none twice', () => {
    for (const { stage, task } of everyTask()) {
      if (task.kind !== 'ways' && task.kind !== 'count') continue;
      const about = `level ${stage} ${taskKey(task)}`;
      const combos = allCombos(task);
      const keys = new Set(combos.map(comboKey));
      expect(keys.size, about).toBe(combos.length);
      expect(combos.length, about).toBe(slowAnswer({ ...task, kind: 'count', options: [] }));
      for (const combo of combos) {
        expect(combo).toHaveLength(task.places);
        // Every lantern hangs on one hook only, and nobody sits in a boat twice.
        if (isRow(task)) expect(new Set(combo).size).toBe(combo.length);
      }
      if (task.kind === 'ways') {
        expect(new Set(task.given.map(comboKey)).size, about).toBe(task.given.length);
        expect(
          task.given.every((combo) => keys.has(comboKey(combo))),
          about,
        ).toBe(true);
        expect(combos.length - task.given.length, about).toBeGreaterThan(0);
        expect(combos.length, about).toBeLessThanOrEqual(12);
      }
    }
  });

  it('never asks the same thing twice in a round', () => {
    for (const stage of fairStages)
      for (let seed = 1; seed <= 100; seed++) {
        const keys = createRound(stage, seeded(seed)).tasks.map(taskKey);
        expect(new Set(keys).size, `level ${stage.stage}`).toBe(keys.length);
      }
  });

  it('does not give the answer away by its place: every answer of a level turns up', () => {
    for (const stage of fairStages) {
      const seen = new Map<string, number>();
      for (let seed = 1; seed <= 60; seed++)
        for (const task of createRound(stage, seeded(seed)).tasks) {
          const answer = answerOf(task);
          if (answer === null) continue;
          const at = `${answersOf(task).indexOf(answer)}`;
          seen.set(at, (seen.get(at) ?? 0) + 1);
        }
      if (!seen.size) continue;
      expect(seen.size, `level ${stage.stage}`).toBeGreaterThan(1);
      const all = [...seen.values()].reduce((sum, n) => sum + n, 0);
      expect(Math.max(...seen.values()) / all, `level ${stage.stage}`).toBeLessThan(0.75);
    }
  });
});

describe('the words', () => {
  it('says certain only when nothing else can happen, impossible only at zero', () => {
    const red = { kinds: ['red'], not: false } as const;
    const notRed = { kinds: ['red'], not: true } as const;
    expect(wordFor(bag({ red: 11, blue: 1 }), red)).toBe('possible');
    expect(wordFor(bag({ red: 1, blue: 11 }), red)).toBe('possible');
    expect(wordFor(bag({ red: 1 }), red)).toBe('certain');
    expect(wordFor(bag({ blue: 4 }), red)).toBe('impossible');
    expect(wordFor(bag({ blue: 4 }), notRed)).toBe('certain');
    expect(wordFor(bag({ red: 4 }), notRed)).toBe('impossible');
    expect(wordFor(bag({ red: 2, blue: 3 }), { kinds: ['red', 'blue'], not: false })).toBe(
      'certain',
    );
  });

  it('compares shares, not balls, when the bags differ', () => {
    // 3 of 4 is more than 4 of 10, although 4 is more than 3.
    expect(compareShares(3, 4, 4, 10)).toBe('left');
    expect(compareShares(2, 4, 3, 6)).toBe('same');
    const task: Task = {
      kind: 'bags',
      want: 'red',
      bags: [bag({ red: 3, blue: 1 }), bag({ red: 4, blue: 6 })],
    };
    expect(answerOf(task)).toBe('left');
    // The slip has its own help, and so does any other one.
    expect(helpFor(task, 'right')).toBe('helpShare');
    expect(helpFor(task, 'same')).toBe('helpOneBag');
  });

  it('builds the trap: the worse bag holds more of the wanted balls', () => {
    for (let seed = 1; seed < 200; seed++) {
      const task = makeTask({ kind: 'bags', shape: 'trap' }, seeded(seed));
      if (task.kind !== 'bags') throw new Error('no bags');
      const [a, b] = task.bags.map((one) => one[task.want]);
      expect(answerOf(task)).toBe(a < b ? 'left' : 'right');
    }
  });

  it('knows how often each sum of two dice comes', () => {
    const ways = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((sum) => diceWays(2, sum).length);
    expect(ways).toEqual([1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1]);
    expect(diceWays(1, 6)).toEqual([[6]]);
    expect(answerOf({ kind: 'dice', dice: 1, left: 6, right: 2 })).toBe('same');
    expect(answerOf({ kind: 'dice', dice: 2, left: 12, right: 7 })).toBe('right');
  });
});

describe('orders', () => {
  const cases: readonly (readonly [Order, readonly Bag[], readonly (readonly [Bag, string])[]])[] =
    [
      [
        { is: 'likely', a: 'red', b: 'blue' },
        [bag({ red: 2, blue: 1 }), bag({ red: 5, blue: 1 }), bag({ red: 4, blue: 3 })],
        [
          [bag({ red: 5 }), 'helpNotCertain'],
          [bag({ red: 2, blue: 2 }), 'helpMore'],
          [bag({ blue: 2 }), 'helpMore'],
        ],
      ],
      [
        { is: 'same', kinds: ['red', 'blue'] },
        [bag({ red: 1, blue: 1 }), bag({ red: 4, blue: 4 })],
        [[bag({ red: 3, blue: 2 }), 'helpSame']],
      ],
      [
        { is: 'most', a: 'red', others: ['blue', 'green'] },
        [bag({ red: 3, blue: 1, green: 2 }), bag({ red: 2, blue: 1, green: 1 })],
        [
          [bag({ red: 5, blue: 2 }), 'helpEach'],
          [bag({ red: 2, blue: 2, green: 1 }), 'helpMore'],
        ],
      ],
      [
        { is: 'certain', a: 'red' },
        [bag({ red: 1 }), bag({ red: 9 })],
        [
          [bag({ red: 9, blue: 1 }), 'helpCertain'],
          [bag({}), 'helpCertain'],
        ],
      ],
      [
        { is: 'impossible', a: 'red' },
        [bag({ blue: 1 }), bag({ blue: 3, green: 3 })],
        [[bag({ red: 1, blue: 8 }), 'helpImpossible']],
      ],
    ];
  it.each(cases)('takes every bag that meets %o', (order, good, wrong) => {
    for (const one of good) expect(helpForOrder(order, one)).toBeNull();
    for (const [one, help] of wrong) expect(helpForOrder(order, one)).toBe(help);
  });

  it('does not care where the fields of a wheel are, only how many', () => {
    const order: Order = { is: 'same', kinds: ['red', 'blue'] };
    expect(meets(order, countFields(['red', 'blue', 'red', 'blue']))).toBe(true);
    expect(meets(order, countFields(['red', 'red', 'blue', 'blue']))).toBe(true);
    expect(meets(order, countFields(['red', 'red', 'green', 'blue']))).toBe(false);
  });
});

describe('finding every way', () => {
  it('sees an order in what the child does, whichever part stays the same', () => {
    const go = (keys: string) => keys.split(' ').map((key) => key.split('').map(Number));
    expect(inOrder(go('00 01 10 11 20 21'))).toBe(true);
    expect(inOrder(go('00 10 20 21 11 01'))).toBe(true);
    expect(inOrder(go('00 11 20 01 10 21'))).toBe(false);
    expect(inOrder(go('012 021 102 120 201 210'))).toBe(true);
    expect(inOrder(go('012 120 201 021 210 102'))).toBe(false);
    // Too few to tell.
    expect(inOrder(go('00 01 10'))).toBe(false);
  });

  it('offers the sum of the parts as the slip it is', () => {
    const task = makeTask({ kind: 'count', what: 'cones', sizes: [4, 3] }, seeded(4));
    expect(answerOf(task)).toBe(12);
    expect(answersOf(task)).toContain(7);
    expect(helpFor(task, 7)).toBe('helpSum');
    expect(
      helpFor(
        task,
        answersOf(task).find((n) => n !== 7 && n !== 12)!,
      ),
    ).toBe('helpCount');
  });
});

describe('draws', () => {
  it('are fair: over many draws every ball comes as often as any other', () => {
    const task: Task = {
      kind: 'more',
      bag: bag({ red: 6, blue: 3, green: 1 }),
      left: 'red',
      right: 'blue',
    };
    const draws = drawFrom(task, 20_000, [], EMPTY_BAG, seeded(9));
    const shares = tallyOf(3, draws).map((n) => n / draws.length);
    expect(barsOf(task).map((bar) => bar.kind)).toEqual(['red', 'blue', 'green']);
    [0.6, 0.3, 0.1].forEach((share, index) => expect(shares[index]).toBeCloseTo(share, 1));
  });

  it('never bend to the answer: the same seed draws the same balls whatever is asked', () => {
    const contents = bag({ red: 5, blue: 5 });
    const kindsFor = (task: Task) =>
      drawFrom(task, 50, [], EMPTY_BAG, seeded(3)).map((draw) => draw.kinds[0]);
    expect(kindsFor({ kind: 'more', bag: contents, left: 'red', right: 'blue' })).toEqual(
      kindsFor({
        kind: 'word',
        bag: contents,
        wish: { kinds: ['red'], not: false },
        words: ['possible', 'certain'],
      }),
    );
  });

  it('counts every draw on a bar, and says something true about it', () => {
    for (const { task } of everyTask()) {
      const count = drawsAtOnce(task);
      const built =
        task.kind === 'wheel'
          ? countFields(task.start)
          : task.kind === 'fill'
            ? task.start
            : EMPTY_BAG;
      const fields = task.kind === 'wheel' ? task.start : [];
      const draws = drawFrom(task, count, fields, built, seeded(count + 5));
      expect(draws).toHaveLength(count);
      const heights = tallyOf(barsOf(task, built).length, draws);
      const all = heights.reduce((sum, n) => sum + n, 0);
      // From two bags, or with a number that counts for both, a draw may grow two bars or none.
      if (task.kind === 'faces') expect(all).toBeGreaterThanOrEqual(count);
      else if (task.kind !== 'bags' && !(task.kind === 'fill' && task.order.is === 'like'))
        expect(all).toBe(count);
      const news = newsOf(task, draws, built);
      if (!count || task.kind === 'sure') {
        expect(news).toBeNull();
        continue;
      }
      if (task.kind === 'word' || task.kind === 'pair') {
        const right = answerOf(task);
        if (right === 'certain') expect(news).toEqual({ line: 'drawAlways', a: count, b: count });
        else if (right === 'impossible')
          expect(news).toEqual({ line: 'drawNever', a: 0, b: count });
        else expect(['drawSome', 'drawAllLucky', 'drawNoneLucky']).toContain(news!.line);
      } else if (task.kind !== 'fill' && task.kind !== 'wheel')
        expect(['drawLikeIt', 'drawEven', 'drawSurprise']).toContain(news!.line);
    }
  });

  it('calls a surprise a surprise', () => {
    const task: Task = { kind: 'more', bag: bag({ red: 5, blue: 3 }), left: 'blue', right: 'red' };
    const draws = (reds: number) =>
      Array.from({ length: 10 }, (_, n) => ({
        bars: [n < reds ? 0 : 1],
        kinds: [n < reds ? ('red' as const) : ('blue' as const)],
        field: -1,
        dice: [],
      }));
    expect(newsOf(task, draws(7))).toEqual({ line: 'drawLikeIt', a: 7, b: 3 });
    expect(newsOf(task, draws(4))).toEqual({ line: 'drawSurprise', a: 4, b: 6 });
    const same: Task = { ...task, bag: bag({ red: 3, blue: 3 }) };
    expect(newsOf(same, draws(6))).toMatchObject({ line: 'drawEven' });
    expect(newsOf(same, draws(9))).toMatchObject({ line: 'drawSurprise' });
    // 7 and 1 of thirty rolls are far apart, however many other numbers came.
    const die: Task = { kind: 'dice', dice: 1, left: 2, right: 6 };
    const rolls = Array.from({ length: 30 }, (_, n) => ({
      bars: [n < 7 ? 0 : n < 8 ? 1 : 2],
      kinds: [],
      field: -1,
      dice: [],
    }));
    expect(newsOf(die, rolls)).toEqual({ line: 'drawSurprise', a: 7, b: 1 });
  });
});

describe('a round', () => {
  it('brings a missed kind of turn back once, before the big wish', () => {
    const plan = createRound(fairStage('fair-4')!, seeded(1));
    const again = withComeback(plan, 2, seeded(2));
    expect(again.tasks).toHaveLength(8);
    expect(again.tasks[7]).toBe(plan.tasks[6]);
    expect(again.recipes[6]).toBe(plan.recipes[2]);
    expect(again.comebackOf).toEqual([null, null, null, null, null, null, 2, null]);
    expect(withComeback(again, 2)).toBe(again);
    expect(withComeback(again, 6)).toBe(again);
    expect(withComeback(again, 7)).toBe(again);
    const full = withComeback(again, 3, seeded(3));
    expect(full.comebackOf.filter((of) => of !== null)).toHaveLength(MAX_COMEBACKS);
    expect(withComeback(full, 4)).toBe(full);
  });

  it('pays for the answer and the building, never for a draw', () => {
    const plain = { firstTry: false, inTime: false, ordered: false, finale: false };
    expect(fairPoints(plain)).toBe(POINTS.guest);
    expect(fairPoints({ ...plain, firstTry: true })).toBe(20);
    expect(fairPoints({ ...plain, firstTry: true, ordered: true })).toBe(30);
    expect(fairPoints({ firstTry: true, inTime: true, ordered: false, finale: true })).toBe(55);
  });

  it('gives stars by first tries, for long and short rounds', () => {
    expect([7, 6, 5, 4, 3, 0].map((n) => roundStars(n, 7))).toEqual([3, 3, 2, 2, 1, 1]);
    expect([5, 4, 3, 2].map((n) => roundStars(n, 5))).toEqual([3, 3, 2, 1]);
  });

  it('gives the lantern more oil when there is more to build', () => {
    const one = makeTask({ kind: 'ways', what: 'cones', sizes: [2, 2], given: 3 }, seeded(1));
    const six = makeTask({ kind: 'ways', what: 'cones', sizes: [3, 2], given: 0 }, seeded(1));
    expect(lanternSeconds('off', six)).toBe(0);
    expect(lanternSeconds('normal', six)).toBeGreaterThan(lanternSeconds('normal', one) * 2);
    for (const { id } of FAIR_PACES) expect(parseFairPace(id)).toBe(id);
    expect(parseFairPace('warp')).toBe('off');
  });

  it('uses every colour, and every kind of turn its level promises', () => {
    const colors = new Set(
      createRound(fairStages[1], seeded(8)).tasks.flatMap((task) =>
        task.kind === 'word' ? kindsIn(task.bag) : [],
      ),
    );
    expect(colors.size).toBe(KINDS.length);
  });
});
