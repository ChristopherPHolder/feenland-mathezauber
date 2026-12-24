import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { THEATRE_CARDS, theatreLevels, TOTAL_STAGES } from './theatre-levels';
import { type Play, playOf, PLAYS } from './theatre-plays';
import {
  comebackStory,
  createRound,
  GOLDEN_STREAK,
  isMastered,
  MAX_COMEBACKS,
  parseTheatrePace,
  patienceSeconds,
  planOf,
  RANGE_TOP,
  SCENES,
  showStars,
  type Story,
  storyPoints,
  sumOf,
  theatrePosition,
  type TheatreStage,
  theatreStage,
  theatreStages,
  type Told,
  withComeback,
} from './theatre-rounds';
import { sumKey, sumValue } from './theatre-sums';

/** Shows of every level: 14 levels, 120 shows, 6 stories each. */
const SHOWS = 120;
const everyStory = (check: (story: Story, stage: TheatreStage, round: Story[]) => void) => {
  for (const stage of theatreStages) {
    const random = seeded(stage.stage * 7919);
    for (let show = 0; show < SHOWS; show++) {
      const round = createRound(stage, random);
      for (const story of round) check(story, stage, round);
    }
  }
};
const where = (story: Told) => `${story.play} ${JSON.stringify(story.numbers)}`;

/** Acts a play with plain counting, without looking at its sum: how many is the answer? */
function counted(play: Play, { a, b, c }: Told['numbers']): number {
  const pile = (n: number) => Array.from({ length: n });
  switch (play.shape) {
    case 'join':
    case 'parts':
      return [...pile(a), ...pile(b)].length;
    case 'away':
      return pile(a).slice(b).length;
    case 'extra':
      return play.base === 'join' ? [...pile(a), ...pile(b)].length : pile(a).slice(b).length;
    case 'gone':
      // `a` at first, `b` are left: everything after those went.
      return pile(a).slice(b).length;
    case 'came': {
      let more = 0;
      while (b + more < a) more++;
      return more;
    }
    case 'beforeAway': {
      // Some went until `a` were left; `b` went.
      let start = 0;
      while (start - b !== a) start++;
      return start;
    }
    case 'beforeJoin': {
      let start = 0;
      while (start + b !== a) start++;
      return start;
    }
    case 'diff':
      return Math.max(a, b) - Math.min(a, b);
    case 'more':
      // The other one has `b` more than these `a`, or these are `b` fewer.
      return a + b;
    case 'less':
      return a - b;
    case 'groups':
      return pile(a).flatMap(() => pile(b)).length;
    case 'sharing': {
      // One each, round and round, until nothing is left.
      const hands = Array.from({ length: b }, () => 0);
      for (let n = 0; n < a; n++) hands[n % b]++;
      expect(new Set(hands).size).toBe(1);
      return hands[0];
    }
    case 'pack': {
      let dishes = 0;
      for (let left = a; left > 0; left -= b) dishes++;
      return dishes;
    }
    case 'two':
      return play.steps!.reduce(
        (n, step, i) => (step === '+' ? n + [b, c!][i] : n - [b, c!][i]),
        a,
      );
  }
}

describe('the stories of the theatre', () => {
  it('are true: counting what happens gives the answer', () => {
    everyStory((story) => {
      expect(counted(playOf(story.play), story.numbers), where(story)).toBe(story.answer);
      expect(sumValue(story.sum), where(story)).toBe(story.answer);
    });
  });

  it('have whole answers and numbers inside the range of the level, never a 1', () => {
    everyStory((story, stage) => {
      const range = stage.programme[story.slot].range;
      const top = range === 'ten' && story.cards ? RANGE_TOP.tables : RANGE_TOP[range];
      for (const n of [...Object.values(story.numbers), story.answer]) {
        expect(Number.isInteger(n), where(story)).toBe(true);
        expect(n, where(story)).toBeGreaterThanOrEqual(2);
        expect(n, where(story)).toBeLessThanOrEqual(top);
      }
    });
  });

  it('do not have the answer standing in them already', () => {
    everyStory((story) => {
      const { a, b } = story.numbers;
      if (story.sum.ops.length === 1 && !'×÷'.includes(story.sum.ops[0]))
        expect([a, b], where(story)).not.toContain(story.answer);
    });
  });

  it('offer exactly one right sum, made of the numbers of the story', () => {
    everyStory((story, stage) => {
      const keys = story.sums.map(sumKey);
      expect(new Set(keys).size, where(story)).toBe(keys.length);
      expect(keys.filter((key) => key === sumKey(story.sum))).toHaveLength(1);
      // No other card comes to the same number, so no other one can be called right.
      expect(
        story.sums.filter((sum) => sumValue(sum) === story.answer),
        where(story),
      ).toHaveLength(1);
      expect(keys.length).toBeGreaterThanOrEqual(3);
      expect(keys.length).toBeLessThanOrEqual(4);
      const numbers = Object.values(story.numbers) as number[];
      for (const sum of story.sums) {
        for (const n of sum.nums) expect(numbers).toContain(n);
        for (const op of sum.ops) expect(stage.ops).toContain(op);
      }
    });
  });

  it('always offer the other operation on the same two numbers', () => {
    everyStory((story) => {
      if (story.sum.ops.length > 1) return;
      const others = story.sums.filter((sum) => sum.ops[0] !== story.sum.ops[0]);
      expect(others.length, where(story)).toBeGreaterThan(0);
    });
  });

  it('offer exactly one right plan', () => {
    everyStory((story) => {
      if (story.cards) return;
      expect(new Set(story.plans).size).toBe(story.plans.length);
      expect(story.plans, where(story)).toContain(story.plan);
      expect(story.plan).toBe(planOf(story.play));
    });
  });

  it('put three stories on the table for one sum, and only one of them fits', () => {
    let seen = 0;
    everyStory((story) => {
      if (!story.cards) return;
      seen++;
      expect(story.cards, where(story)).toHaveLength(3);
      expect(new Set(story.cards.map((card) => card.play)).size).toBe(3);
      const fitting = story.cards.filter((card) => sumKey(card.sum) === sumKey(story.sum));
      expect(fitting.map((card) => card.play)).toEqual([story.play]);
      for (const card of story.cards) {
        expect(counted(playOf(card.play), card.numbers), where(card)).toBe(sumValue(card.sum));
        if (card !== fitting[0]) expect(sumValue(card.sum), where(card)).not.toBe(story.answer);
      }
    });
    expect(seen).toBe(SHOWS * SCENES);
  });
});

describe('what a word in a story does not give away', () => {
  it('has stories in which "more" is minus, and stories in which "altogether" is times', () => {
    // "has 5 more than" with the smaller number unknown, and "how many more".
    expect(PLAYS.filter((play) => play.shape === 'less').length).toBeGreaterThan(1);
    expect(PLAYS.filter((play) => play.shape === 'diff').length).toBeGreaterThan(1);
    const both = theatreStage('theatre-6')!.programme.flatMap((slot) => slot.shapes);
    expect(both).toContain('more');
    expect(both).toContain('less');
    const altogether = theatreStage('theatre-10')!.programme.flatMap((slot) => slot.shapes);
    expect(altogether).toContain('groups');
    expect(altogether).toContain('parts');
  });

  it('tells two stories with the same numbers in "Plus or times?"', () => {
    const stage = theatreStage('theatre-10')!;
    const random = seeded(5);
    for (let show = 0; show < 100; show++) {
      const bySlot = [...createRound(stage, random)].sort((x, y) => x.slot - y.slot);
      for (let pair = 0; pair < SCENES; pair += 2) {
        expect(bySlot[pair].numbers).toEqual(bySlot[pair + 1].numbers);
        expect(bySlot[pair].plan).not.toBe(bySlot[pair + 1].plan);
      }
    }
  });
});

describe('a show', () => {
  it('has five stories and the finale, no play twice while there are others', () => {
    for (const stage of theatreStages) {
      const random = seeded(stage.stage);
      for (let show = 0; show < 60; show++) {
        const round = createRound(stage, random);
        expect(round).toHaveLength(SCENES);
        expect(round.at(-1)!.slot).toBe(SCENES - 1);
        expect(new Set(round.map((story) => story.slot)).size).toBe(SCENES);
        expect(new Set(round.map((story) => story.play)).size).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it('acts every play in some level', () => {
    const seen = new Set<string>();
    everyStory((story) => {
      seen.add(story.play);
      story.cards?.forEach((card) => seen.add(card.play));
    });
    expect(PLAYS.map((play) => play.id).filter((id) => !seen.has(id))).toEqual([]);
  });
});

describe('second chances', () => {
  const stage = theatreStage('theatre-9')!;
  const random = seeded(11);
  const show = () => {
    const stories = createRound(stage, random);
    return { stories, comebackOf: stories.map(() => null) };
  };

  it('brings the same kind of story back with another sum', () => {
    for (const level of theatreStages) {
      for (let n = 0; n < 40; n++) {
        const round = createRound(level, random);
        const missed = round[n % (SCENES - 1)];
        const again = comebackStory(level, missed, round, random);
        expect(playOf(again.play).shape).toBe(playOf(missed.play).shape);
        expect(again.slot).toBe(missed.slot);
        expect(sumKey(again.sum), where(missed)).not.toBe(sumKey(missed.sum));
        expect(counted(playOf(again.play), again.numbers)).toBe(again.answer);
      }
    }
  });

  it('puts it in just before the finale, twice at most', () => {
    let plan = withComeback(stage, show(), 0, random);
    expect(plan.stories).toHaveLength(SCENES + 1);
    expect(plan.comebackOf).toEqual([null, null, null, null, null, 0, null]);
    expect(plan.stories.at(-1)!.slot).toBe(SCENES - 1);
    // The same story does not come back a second time, and a second chance gets no other.
    expect(withComeback(stage, plan, 0, random)).toBe(plan);
    expect(withComeback(stage, plan, 5, random)).toBe(plan);
    plan = withComeback(stage, plan, 2, random);
    expect(plan.comebackOf.filter((of) => of !== null)).toEqual([0, 2]);
    expect(MAX_COMEBACKS).toBe(2);
    expect(withComeback(stage, plan, 3, random)).toBe(plan);
  });

  it('never brings the finale back', () => {
    const plan = show();
    expect(withComeback(stage, plan, SCENES - 1, random)).toBe(plan);
  });
});

describe('levels, points and patience', () => {
  it('finds each level by its id', () => {
    expect(theatreStages).toHaveLength(TOTAL_STAGES);
    expect(theatreLevels).toHaveLength(TOTAL_STAGES);
    theatreLevels.forEach((level, index) => {
      const stage = theatreStage(level.id)!;
      expect(theatrePosition(stage)).toBe(index + 1);
      expect(stage.demo).toBe(THEATRE_CARDS[index].demo);
    });
    for (const id of ['theatre-0', 'theatre-15', 'theatre-01', 'bridge-1', '', null])
      expect(theatreStage(id)).toBeUndefined();
  });

  it('gives points for solving, first tries, time, the spotlight and the finale', () => {
    const end = { firstTry: false, inTime: false, golden: false, finale: false };
    expect(storyPoints(end)).toBe(10);
    expect(storyPoints({ ...end, firstTry: true })).toBe(20);
    expect(storyPoints({ ...end, firstTry: true, golden: true })).toBe(40);
    expect(storyPoints({ ...end, firstTry: true, golden: true, finale: true })).toBe(80);
    // The bonus for the time is never doubled.
    expect(storyPoints({ firstTry: true, inTime: true, golden: true, finale: true })).toBe(95);
    expect(GOLDEN_STREAK).toBe(3);
  });

  it('gives three stars for five first tries of six, and always one', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(showStars)).toEqual([1, 1, 1, 2, 2, 3, 3]);
    expect(isMastered(theatreStage('theatre-1')!, 1)).toBe(false);
    expect(isMastered(theatreStage('theatre-1')!, 3)).toBe(true);
  });

  it('waits longer when there is more to follow, and not at all without a timer', () => {
    const plain: Told = {
      play: 'joinApples',
      numbers: { a: 4, b: 3 },
      sum: sumOf('joinApples', { a: 4, b: 3 }),
    };
    const big: Told = { ...plain, numbers: { a: 54, b: 30 } };
    expect(patienceSeconds('off', big)).toBe(0);
    expect(patienceSeconds('normal', plain)).toBe(45);
    expect(patienceSeconds('normal', big)).toBeGreaterThan(45);
    expect(patienceSeconds('fast', plain)).toBeLessThan(patienceSeconds('relaxed', plain));
    expect(parseTheatrePace('fast')).toBe('fast');
    expect(parseTheatrePace('warp')).toBe('off');
    expect(parseTheatrePace(null)).toBe('off');
  });
});
