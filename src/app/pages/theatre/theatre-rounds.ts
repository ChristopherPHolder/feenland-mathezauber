import { pick, randomInt, shuffle, type Random } from '../../core/random';
import { THEATRE_CARDS, type DemoKind } from './theatre-levels';
import { playOf, playsOf, type PlayId } from './theatre-plays';
import {
  type Happening,
  type Op,
  type Plan,
  type PlayShape,
  type Sum,
  sum,
  sumKey,
  sumValue,
} from './theatre-sums';

// ---- Stories -------------------------------------------------------------------------------------

/**
 * The numbers a story tells, by the name they have in its sentences. For a sum of two numbers
 * `a` and `b` stand in it in this order; `c` is the third number of a story in which two things
 * happen, and `x` is the number nobody needs. No number is ever 1, so every noun is a plural.
 */
export interface StoryNumbers {
  readonly a: number;
  readonly b: number;
  readonly c?: number;
  readonly x?: number;
}

/** A play with its numbers, and the sum that finds what nobody knows yet. */
export interface Told {
  readonly play: PlayId;
  readonly numbers: StoryNumbers;
  readonly sum: Sum;
}

export interface Story extends Told {
  readonly answer: number;
  /** What happens in it, and the plans to choose from. */
  readonly plan: Plan;
  readonly plans: readonly Plan[];
  /** The sums to choose from; exactly one is right. */
  readonly sums: readonly Sum[];
  /** "Make the story": the sum is given, and these stories are the choice. */
  readonly cards: readonly Told[] | null;
  /** Which kind of story of its level this is, for a second chance of the same kind. */
  readonly slot: number;
}

/** What happens in a play. */
export function planOf(id: PlayId): Plan {
  const play = playOf(id);
  switch (play.shape) {
    case 'join':
    case 'parts':
    case 'beforeJoin':
    case 'came':
      return 'together';
    case 'away':
    case 'gone':
    case 'beforeAway':
      return 'away';
    case 'diff':
    case 'more':
    case 'less':
      return 'compare';
    case 'groups':
      return 'groups';
    case 'sharing':
    case 'pack':
      return 'share';
    case 'extra':
      return play.base === 'join' ? 'together' : 'away';
    case 'two': {
      const [first, second] = play.steps!;
      return `${word(first)}-${word(second)}`;
    }
  }
}
const word = (op: Op) => (op === '+' ? 'together' : 'away');

/** The sum that finds the unknown part of a play. */
export function sumOf(id: PlayId, { a, b, c }: StoryNumbers): Sum {
  const play = playOf(id);
  switch (play.shape) {
    case 'join':
    case 'parts':
    case 'beforeAway':
    case 'more':
      return sum(a, '+', b);
    case 'away':
    case 'gone':
    case 'beforeJoin':
    case 'came':
    case 'diff':
    case 'less':
      return sum(a, '−', b);
    case 'groups':
      return sum(a, '×', b);
    case 'sharing':
    case 'pack':
      return sum(a, '÷', b);
    case 'extra':
      return sum(a, play.base === 'join' ? '+' : '−', b);
    case 'two':
      return { nums: [a, b, c!], ops: play.steps! };
  }
}

const told = (play: PlayId, numbers: StoryNumbers): Told => ({
  play,
  numbers,
  sum: sumOf(play, numbers),
});

/** Tells two stories apart, so a round never asks the same one twice. */
export const storyKey = (story: Told): string => `${story.play}:${sumKey(story.sum)}`;

// ---- Numbers -------------------------------------------------------------------------------------

/** How far a story's numbers go. `tables` keeps to 2, 3, 4, 5 and 10 at a time. */
export type Range = 'ten' | 'twenty' | 'hundred' | 'tables';
export const RANGE_TOP: Readonly<Record<Range, number>> = {
  ten: 10,
  twenty: 20,
  hundred: 100,
  tables: 40,
};

/** whole = q + r, all of them at least 2, the two parts different. */
interface Parts {
  readonly whole: number;
  readonly q: number;
  readonly r: number;
}

function parts(random: Random, range: Range): Parts {
  for (;;) {
    let whole: number;
    let q: number;
    switch (range) {
      case 'ten':
        whole = randomInt(random, 5, 10);
        q = randomInt(random, 2, whole - 2);
        break;
      case 'twenty':
        whole = randomInt(random, 11, 20);
        q = randomInt(random, 2, whole - 2);
        break;
      case 'hundred':
        // One of the parts is whole tens or a single digit, so a child can do it in the head.
        whole = randomInt(random, 32, 99);
        q = random() < 0.5 ? 10 * randomInt(random, 1, 5) : randomInt(random, 3, 9);
        break;
      case 'tables':
        q = randomInt(random, 2, 5);
        whole = q + pick(random, [3, 4, 5, 6, 10]);
        break;
    }
    const r: number = whole - q;
    if (r >= 2 && r !== q && (range !== 'hundred' || r > 10)) return { whole, q, r };
  }
}

/** groups × each, never the same two numbers and never more than the stage can hold. */
function lots(random: Random, eachOf: readonly number[], most: number) {
  for (;;) {
    const groups = randomInt(random, 2, 5);
    const each = pick(random, eachOf);
    if (groups !== each && groups * each <= most) return { groups, each };
  }
}

/** The numbers of a play of this shape. */
function numbersFor(random: Random, id: PlayId, range: Range): StoryNumbers {
  const play = playOf(id);
  const flip = random() < 0.5;
  switch (play.shape) {
    case 'join':
    case 'parts': {
      const { q, r } = parts(random, range);
      return flip ? { a: q, b: r } : { a: r, b: q };
    }
    case 'beforeAway': {
      // `a` are left after `b` went.
      const { q, r } = parts(random, range);
      return { a: r, b: q };
    }
    case 'more': {
      const { q, r } = parts(random, range);
      return { a: Math.max(q, r), b: Math.min(q, r) };
    }
    case 'away':
      if (range === 'tables') {
        // Numbers that could be shared too, so they do not give the sum away.
        const { groups, each } = lots(random, [3, 4, 5, 6], 20);
        return { a: groups * each, b: groups };
      }
      return minus(parts(random, range), false);
    case 'diff':
      return minus(parts(random, range), flip);
    case 'gone':
    case 'beforeJoin':
    case 'came':
    case 'less':
      return minus(parts(random, range), false);
    case 'groups': {
      const { groups, each } = lots(random, [2, 3, 4, 5, 10], 40);
      return { a: groups, b: each };
    }
    case 'sharing': {
      const { groups, each } = lots(random, [2, 3, 4, 5, 6, 10], 30);
      return { a: groups * each, b: groups };
    }
    case 'pack': {
      const { groups, each } = lots(random, [2, 3, 4, 5], 20);
      return { a: groups * each, b: each };
    }
    case 'two':
      return twoSteps(random);
    case 'extra': {
      const { whole, q, r } = parts(random, 'twenty');
      const joining = play.base === 'join';
      const top = joining ? Math.max(q, r) : whole;
      const free = Array.from({ length: Math.min(9, top - 1) - 1 }, (_, n) => n + 2).filter(
        (n) => n !== q && n !== r,
      );
      if (!free.length) return numbersFor(random, id, range);
      const x = pick(random, free);
      return joining ? { a: Math.max(q, r), b: Math.min(q, r), x } : { a: whole, b: q, x };
    }
  }
}

const minus = ({ whole, q, r }: Parts, flip: boolean): StoryNumbers => ({
  a: whole,
  b: flip ? r : q,
});

/** Three numbers for which all four ways of adding and taking away stay between 1 and 20. */
function twoSteps(random: Random): StoryNumbers {
  for (;;) {
    const a = randomInt(random, 6, 14);
    const b = randomInt(random, 2, 6);
    const c = randomInt(random, 2, 6);
    if (b === c || a - b - c < 2 || a + b + c > 20) continue;
    const results = [a + b + c, a + b - c, a - b + c, a - b - c];
    // An answer that already stands in the story could be guessed.
    if (results.some((result) => [a, b, c].includes(result))) continue;
    return { a, b, c };
  }
}

// ---- The choices ---------------------------------------------------------------------------------

/**
 * The sums to choose from. They are made from the story's own numbers and are the same set
 * whatever happens in the story, so nothing but the story tells which one is right: the other
 * signs on the same two numbers, the two numbers the wrong way round (3 − 8), and in a story
 * with a spare number the sums that use it.
 */
function sumsFor(random: Random, id: PlayId, numbers: StoryNumbers, ops: string): readonly Sum[] {
  const right = sumOf(id, numbers);
  const { a, b, c, x } = numbers;
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  let all: Sum[];
  if (c !== undefined) {
    all = (['+', '−'] as const).flatMap((first) =>
      (['+', '−'] as const).map((second) => ({ nums: [a, b, c], ops: [first, second] })),
    );
  } else if (x !== undefined) {
    all = [sum(a, '+', b), sum(a, '−', b), sum(a, '+', x), sum(a, '−', x)];
  } else {
    all = [sum(a, '+', b), sum(big, '−', small)];
    if (ops.includes('×')) all.push(sum(a, '×', b));
    if (ops.includes('÷') && big % small === 0) all.push(sum(big, '÷', small));
    if (all.length < 3) all.push(sum(small, '−', big));
  }
  const key = sumKey(right);
  const wrong = all.filter((choice) => sumKey(choice) !== key);
  return shuffle(random, [right, ...wrong]);
}

const COMBINED: readonly Plan[] = [
  'together-away',
  'away-together',
  'together-together',
  'away-away',
];

/** Three stories for one sum: one fits it, the others do something else with the same numbers. */
function cardsFor(random: Random, right: Told): readonly Told[] {
  const { a, b } = right.numbers;
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  const own = right.sum.ops[0]!;
  const others: Told[] = [];
  const add = (shape: PlayShape, numbers: StoryNumbers) => {
    const free = playsOf(shape).filter((id) => playOf(id).thing !== playOf(right.play).thing);
    others.push(told(pick(random, free), numbers));
  };
  const plus = shuffle(random, ['join', 'parts'] as const);
  const minus = shuffle(random, ['away', 'diff'] as const);
  if (own !== '+') add(plus[0]!, { a: big, b: small });
  if (own !== '−') add(minus[0]!, { a: big, b: small });
  if (own === '+' || own === '−') {
    if (small <= 5 && small * big <= RANGE_TOP.tables) add('groups', { a: small, b: big });
    // Too many groups for the stage: the same slip a second time, told in another way.
    else add((own === '+' ? minus : plus)[1]!, { a: big, b: small });
  }
  return shuffle(random, [right, ...shuffle(random, others).slice(0, 2)]);
}

// ---- Levels --------------------------------------------------------------------------------------

/** One kind of story in a level's programme. */
interface Slot {
  readonly shapes: readonly PlayShape[];
  readonly range: Range;
  /** The sum is given and the child picks the story for it. */
  readonly make?: boolean;
}
const slot = (range: Range, ...shapes: PlayShape[]): Slot => ({ shapes, range });
const make = (...shapes: PlayShape[]): Slot => ({ shapes, range: 'ten', make: true });

export interface TheatreStage {
  readonly stage: number;
  readonly masteryStars: 2 | 3;
  readonly demo: DemoKind;
  /** What the plan cards offer. */
  readonly plans: readonly Happening[];
  /** The signs its wrong sums use. */
  readonly ops: string;
  /** Six kinds of story; the last one is the grand finale. */
  readonly programme: readonly Slot[];
  /** Two stories in a row share their numbers, so only what happens tells them apart. */
  readonly pairs?: boolean;
}

const TA: readonly Happening[] = ['together', 'away'];
const TAC: readonly Happening[] = ['together', 'away', 'compare'];

/** Five stories and the grand finale. */
export const SCENES = 6;

const PROGRAMMES: readonly Omit<TheatreStage, 'stage' | 'demo' | 'masteryStars'>[] = [
  {
    plans: TA,
    ops: '+−',
    programme: [
      slot('ten', 'join'),
      slot('ten', 'parts'),
      slot('ten', 'away'),
      slot('ten', 'join'),
      slot('ten', 'away'),
      slot('ten', 'join', 'parts'),
    ],
  },
  {
    plans: TA,
    ops: '+−',
    programme: [
      slot('ten', 'away'),
      slot('ten', 'gone'),
      slot('ten', 'join', 'parts'),
      slot('ten', 'away'),
      slot('ten', 'join', 'parts'),
      slot('ten', 'away'),
    ],
  },
  {
    plans: TA,
    ops: '+−',
    programme: [
      slot('twenty', 'join'),
      slot('twenty', 'away'),
      slot('twenty', 'parts'),
      slot('twenty', 'gone'),
      slot('twenty', 'away'),
      slot('twenty', 'join', 'away'),
    ],
  },
  {
    plans: TA,
    ops: '+−',
    programme: [
      slot('ten', 'beforeAway'),
      slot('ten', 'beforeJoin'),
      slot('twenty', 'beforeAway'),
      slot('ten', 'came'),
      slot('twenty', 'beforeJoin'),
      slot('twenty', 'beforeAway'),
    ],
  },
  {
    plans: TAC,
    ops: '+−',
    programme: [
      slot('ten', 'diff'),
      slot('ten', 'diff'),
      slot('ten', 'join', 'parts'),
      slot('ten', 'diff'),
      slot('ten', 'away'),
      slot('ten', 'diff'),
    ],
  },
  {
    plans: TAC,
    ops: '+−',
    programme: [
      slot('twenty', 'diff'),
      slot('twenty', 'more'),
      slot('twenty', 'less'),
      slot('twenty', 'more'),
      slot('twenty', 'less'),
      slot('twenty', 'diff', 'less'),
    ],
  },
  {
    plans: TAC,
    ops: '+−',
    programme: [
      slot('hundred', 'diff'),
      slot('hundred', 'more'),
      slot('hundred', 'less'),
      slot('hundred', 'away', 'join'),
      slot('hundred', 'diff'),
      slot('hundred', 'more', 'less'),
    ],
  },
  {
    plans: ['together', 'away', 'groups'],
    ops: '+−×',
    programme: [
      slot('tables', 'groups'),
      slot('tables', 'groups'),
      slot('tables', 'parts', 'join'),
      slot('tables', 'groups'),
      slot('tables', 'away'),
      slot('tables', 'groups'),
    ],
  },
  {
    plans: ['away', 'groups', 'share'],
    ops: '+−×÷',
    programme: [
      slot('tables', 'sharing'),
      slot('tables', 'pack'),
      slot('tables', 'away'),
      slot('tables', 'sharing'),
      slot('tables', 'groups'),
      slot('tables', 'pack', 'sharing'),
    ],
  },
  {
    plans: ['together', 'compare', 'groups'],
    ops: '+−×',
    pairs: true,
    programme: [
      slot('tables', 'groups'),
      slot('tables', 'parts'),
      slot('tables', 'groups'),
      slot('tables', 'join'),
      slot('tables', 'parts', 'join'),
      slot('tables', 'groups'),
    ],
  },
  {
    plans: TA,
    ops: '+−',
    programme: Array.from({ length: SCENES }, () => slot('twenty', 'two')),
  },
  {
    plans: TAC,
    ops: '+−',
    programme: Array.from({ length: SCENES }, () => slot('twenty', 'extra')),
  },
  {
    plans: [],
    ops: '+−×÷',
    programme: [
      make('join', 'parts'),
      make('away', 'diff'),
      make('groups'),
      make('sharing', 'pack'),
      make('diff', 'less'),
      make('groups', 'sharing'),
    ],
  },
  {
    plans: ['together', 'away', 'compare', 'groups', 'share'],
    ops: '+−×÷',
    programme: [
      slot('hundred', 'join', 'away'),
      slot('twenty', 'beforeAway', 'beforeJoin', 'came'),
      slot('hundred', 'more', 'less'),
      slot('tables', 'groups'),
      slot('tables', 'sharing', 'pack'),
      slot('twenty', 'two', 'extra'),
    ],
  },
];

export const theatreStages: readonly TheatreStage[] = THEATRE_CARDS.map((card, index) => ({
  ...PROGRAMMES[index]!,
  stage: index + 1,
  demo: card.demo,
  masteryStars: card.masteryStars ?? 2,
}));

export function theatreStage(id: string | null | undefined): TheatreStage | undefined {
  const match = /^theatre-([1-9]\d*)$/.exec(id ?? '');
  return match ? theatreStages.find((stage) => stage.stage === Number(match[1])) : undefined;
}

export function theatrePosition(stage: TheatreStage): number {
  return theatreStages.indexOf(stage) + 1;
}

// ---- A show --------------------------------------------------------------------------------------

/** Dresses a told story up with its choices. */
function staged(random: Random, stage: TheatreStage, index: number, story: Told): Story {
  const { make: making } = stage.programme[index]!;
  const plan = planOf(story.play);
  return {
    ...story,
    answer: sumValue(story.sum),
    plan,
    plans: plan.includes('-') ? COMBINED : stage.plans,
    sums: sumsFor(random, story.play, story.numbers, stage.ops),
    cards: making ? cardsFor(random, story) : null,
    slot: index,
  };
}

/** One story for a place in the programme, with a play that is still free if there is one. */
function tellStory(
  random: Random,
  stage: TheatreStage,
  index: number,
  used: ReadonlySet<PlayId>,
  numbers?: StoryNumbers,
): Told {
  const { shapes, range, make: making } = stage.programme[index]!;
  const all = playsOf(pick(random, shapes));
  const free = all.filter((id) => !used.has(id));
  const play = pick(random, free.length ? free : all);
  if (numbers) return told(play, numbers);
  for (;;) {
    const made = numbersFor(random, play, range);
    // Pictures on the story cards stay small enough to take in at a glance.
    if (!making || Math.max(made.a, made.b) <= 12) return told(play, made);
  }
}

/** Five stories in any order and the grand finale, no play twice while there are others. */
export function createRound(stage: TheatreStage, random: Random = Math.random): Story[] {
  const used = new Set<PlayId>();
  const stories: Story[] = [];
  let shared: StoryNumbers | undefined;
  for (let index = 0; index < stage.programme.length; index++) {
    if (stage.pairs && index % 2 === 0) {
      const { groups, each } = lots(random, [3, 4, 5, 6, 10], 30);
      shared = { a: groups, b: each };
    }
    const story = tellStory(random, stage, index, used, shared);
    used.add(story.play);
    stories.push(staged(random, stage, index, story));
  }
  return [...shuffle(random, stories.slice(0, -1)), stories.at(-1)!];
}

// ---- Second chances ------------------------------------------------------------------------------

/** A show takes at most this many missed stories back for a second chance. */
export const MAX_COMEBACKS = 2;

export interface ShowPlan {
  readonly stories: readonly Story[];
  /** For each story: null, or the place of the story this one is the second chance for. */
  readonly comebackOf: readonly (number | null)[];
}

/** Another story of the same kind, with other numbers and, if there is one, another play. */
export function comebackStory(
  stage: TheatreStage,
  missed: Story,
  taken: readonly Story[],
  random: Random = Math.random,
): Story {
  const used = new Set(taken.map((story) => story.play));
  const { shape } = playOf(missed.play);
  const twin = { ...stage, programme: [...stage.programme] };
  twin.programme[missed.slot] = { ...stage.programme[missed.slot]!, shapes: [shape] };
  let story = tellStory(random, twin, missed.slot, used);
  for (let tries = 0; tries < 60 && sumKey(story.sum) === sumKey(missed.sum); tries++)
    story = tellStory(random, twin, missed.slot, used);
  return staged(random, stage, missed.slot, story);
}

/**
 * The show after story `index` took more than one try: a second chance goes in just before the
 * finale. The finale, a second chance itself and a story past the limit get none.
 */
export function withComeback(
  stage: TheatreStage,
  plan: ShowPlan,
  index: number,
  random: Random = Math.random,
): ShowPlan {
  const last = plan.stories.length - 1;
  const comebacks = plan.comebackOf.filter((of) => of !== null).length;
  if (
    index < 0 ||
    index >= last ||
    plan.comebackOf[index] !== null ||
    plan.comebackOf.includes(index) ||
    comebacks >= MAX_COMEBACKS
  )
    return plan;
  const story = comebackStory(stage, plan.stories[index]!, plan.stories, random);
  return {
    stories: [...plan.stories.slice(0, last), story, plan.stories[last]!],
    comebackOf: [...plan.comebackOf.slice(0, last), index, plan.comebackOf[last]!],
  };
}

// ---- The audience's patience, points and stars -----------------------------------------------------

/** Seconds until the audience gets restless, once a story has been acted. */
export const THEATRE_PACES = [
  { id: 'off', label: 'paceOff', base: 0 },
  { id: 'relaxed', label: 'paceRelaxed', base: 70 },
  { id: 'normal', label: 'paceNormal', base: 45 },
  { id: 'fast', label: 'paceFast', base: 28 },
] as const;
export type TheatrePace = (typeof THEATRE_PACES)[number]['id'];

/** Two things to follow, a spare number and big numbers take longer. */
export function patienceSeconds(pace: TheatrePace, story: Told): number {
  const base = THEATRE_PACES.find((item) => item.id === pace)?.base ?? 0;
  const { c, x, a } = story.numbers;
  return Math.round(base * (c !== undefined || x !== undefined || a > 20 ? 1.25 : 1));
}

export function parseTheatrePace(value: unknown): TheatrePace {
  return THEATRE_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

/** Three stories right first time in a row: the golden spotlight, and points double. */
export const GOLDEN_STREAK = 3;

export const POINTS = { story: 10, firstTry: 10, inTime: 15 } as const;

export interface Curtain {
  /** Plan, sum and answer all right first time. */
  readonly firstTry: boolean;
  readonly inTime: boolean;
  readonly golden: boolean;
  readonly finale: boolean;
}

/** Points for a story: the golden spotlight and the finale double it, not the patience bonus. */
export function storyPoints(end: Curtain): number {
  const story =
    (POINTS.story + (end.firstTry ? POINTS.firstTry : 0)) *
    (end.finale ? 2 : 1) *
    (end.golden ? 2 : 1);
  return story + (end.inTime ? POINTS.inTime : 0);
}

/**
 * Three stars when all but one of the six stories were right first time, two for three of them.
 * A second chance won stands in for the story it came back for.
 */
export function showStars(firstTries: number): 1 | 2 | 3 {
  return firstTries >= SCENES - 1 ? 3 : firstTries >= 3 ? 2 : 1;
}

export function isMastered(stage: TheatreStage, stars: number): boolean {
  return stars >= stage.masteryStars;
}
