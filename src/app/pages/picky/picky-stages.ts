import { stagesFrom } from '../../core/level-cards';
import type { MessageKey } from '../../core/messages';
import { pick, type Random, randomInt, shuffle } from '../../core/random';
import { pickyLevels } from './picky-cards';
import {
  firstLetter,
  halvesOf,
  lettersIn,
  likes,
  type Names,
  NOTS,
  type PlainTaste,
  type Rule,
  ruleKey,
  TASTES,
  type ThingId,
  THINGS,
} from './picky-things';

/**
 * taste: find everything it likes, and then say what that is. bites: only so many things may be tried,
 * and the answers to choose from are there from the start; with two guests both of them taste every
 * bite. two: several at one table, and each thing has to be given to whoever likes it. last: enough
 * was tried, and only one thing on the table is right.
 */
export type TaskKind = 'taste' | 'bites' | 'two' | 'last';
/** Who has eaten a thing: nobody, the first, the second, both, or the third (who never shares). */
export type Eaters = 0 | 1 | 2 | 3 | 4;
/** Whether this monster is one of them. */
export const eats = (who: Eaters, monster: number): boolean => !!(who & (1 << monster));
export interface Served {
  readonly id: ThingId;
  readonly who: Eaters;
}

export interface PickyTask {
  readonly kind: TaskKind;
  /** What each monster likes: one, or two or three at one table. */
  readonly rules: readonly Rule[];
  /** For each of them, what it could be. The right one is among them. */
  readonly cards: readonly (readonly Rule[])[];
  /** What was tried before the child came. */
  readonly shown: readonly Served[];
  /** What is on the table. */
  readonly things: readonly ThingId[];
  /** bites: so many things may be tried. */
  readonly bites: number;
  /** The words count here, so they are to be seen. */
  readonly words: boolean;
  readonly names: Names;
}
export const eatersOf = (rules: readonly Rule[], id: ThingId, names: Names): Eaters =>
  rules.reduce<number>((sum, rule, n) => sum + (likes(rule, id, names) ? 1 << n : 0), 0) as Eaters;

/** The films: how a kind of level is played. */
export type PickyFilm =
  | 'taste'
  | 'not'
  | 'last'
  | 'bites'
  | 'share'
  | 'two'
  | 'three'
  | 'double'
  | 'either'
  | 'letter'
  | 'long';
/**
 * What kind of thing somebody likes: one of these, everything but one of them, two at once, one or the
 * other, a word that begins with a letter, or a word with so many letters.
 */
export type RuleKind = 'plain' | 'not' | 'double' | 'either' | 'letter' | 'long';
/** Rules about the words, so these are to be read. */
const WORDY: readonly RuleKind[] = ['letter', 'long'];

interface Part {
  readonly kind: TaskKind;
  readonly rule: RuleKind;
  readonly pool: readonly PlainTaste[];
  /** So many things on the table. */
  readonly things: number;
  /** So many answers to choose from. */
  readonly cards: number;
  readonly bites: number;
  /** So many of the liked ones have to go with a wrong answer too, so that it could have been that. */
  readonly near: number;
  /** So many at the table. */
  readonly guests: number;
}
export interface PickyStage {
  /** Its number, as in its id. It is not its place in the row of levels. */
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
  readonly film: PickyFilm;
  /** One after the other, and then from the first again. */
  readonly parts: readonly Part[];
  readonly tasks: number;
  /** Seconds for one monster on the normal pace. */
  readonly seconds: number;
}

const COLORS = ['red', 'yellow', 'green', 'blue'] as const satisfies readonly PlainTaste[];
const KINDS = [
  'wheels',
  'flies',
  'animal',
  'food',
  'water',
  'music',
  'wear',
] as const satisfies readonly PlainTaste[];
const HARD = [
  'round',
  'light',
  'cold',
  'legs',
  'music',
  'wear',
  'flies',
] as const satisfies readonly PlainTaste[];

const part = (
  kind: TaskKind,
  pool: readonly PlainTaste[],
  things: number,
  cards: number,
  more: Partial<Pick<Part, 'rule' | 'bites' | 'near' | 'guests'>> = {},
): Part => ({
  kind,
  pool,
  things,
  cards,
  rule: 'plain',
  bites: 0,
  near: 0,
  guests: 1,
  ...more,
});
const stage = (film: PickyFilm, tasks: number, seconds: number, ...parts: readonly Part[]) => ({
  film,
  tasks,
  seconds,
  parts,
});

/** What happens in every level, by its number. */
const RULES = [
  // Everybody likes only one thing.
  stage('taste', 5, 30, part('taste', COLORS, 6, 3)),
  stage('taste', 5, 35, part('taste', KINDS, 7, 3)),
  stage('taste', 5, 40, part('taste', [...COLORS, ...KINDS], 8, 4, { near: 1 })),
  // It could have been something else: look closely.
  stage('taste', 5, 45, part('taste', [...COLORS, ...KINDS], 8, 4, { near: 2 })),
  stage('taste', 5, 55, part('taste', [...COLORS, ...HARD, 'fruit'], 9, 4, { near: 2 })),
  // Only a few things may be tried.
  stage('bites', 6, 30, part('bites', [...COLORS, ...KINDS], 5, 3, { bites: 2 })),
  stage('bites', 6, 40, part('bites', [...COLORS, ...KINDS], 6, 4, { bites: 2 })),
  stage('bites', 5, 60, part('bites', TASTES, 8, 6, { bites: 3 })),
  // Two at one table.
  stage('two', 3, 60, part('two', [...COLORS, ...KINDS], 6, 3, { guests: 2 })),
  stage('two', 3, 75, part('two', [...COLORS, ...KINDS], 8, 3, { guests: 2 })),
  stage('two', 3, 85, part('two', TASTES, 9, 4, { guests: 2 })),
  // The feast.
  stage('double', 4, 60, part('taste', [], 8, 4, { rule: 'double' })),
  stage('letter', 5, 60, part('taste', KINDS, 8, 4, { rule: 'letter' })),
  stage(
    'two',
    4,
    80,
    part('taste', [], 9, 4, { rule: 'double' }),
    part('two', TASTES, 9, 4, { guests: 2 }),
    part('taste', KINDS, 9, 4, { rule: 'letter' }),
    part('bites', TASTES, 8, 6, { bites: 3 }),
  ),
  // 15: everything is good, but for one kind.
  stage('not', 5, 50, part('taste', NOTS, 8, 4, { rule: 'not' })),
  // 16: no more trying. Enough lies on the plates to be sure of the one thing that is right.
  stage('last', 6, 40, part('last', TASTES, 6, 0)),
  // 17: both of them taste every bite, and each likes something else.
  stage('share', 4, 80, part('bites', [...COLORS, ...KINDS], 8, 4, { bites: 3, guests: 2 })),
  // 18: three at the table, and nobody shares.
  stage('three', 3, 95, part('two', [...COLORS, ...KINDS], 9, 3, { guests: 3 })),
  // 19: one kind or the other.
  stage('either', 4, 75, part('taste', [...COLORS, ...KINDS], 9, 4, { rule: 'either' })),
  // 20: count the letters.
  stage('long', 5, 75, part('taste', KINDS, 8, 4, { rule: 'long' })),
].map((one, index) => ({ stage: index + 1, ...one }));
/** The levels in the order they are played. */
export const pickyStages = stagesFrom<PickyStage>(pickyLevels, RULES);
export const pickyStage = (id: string | null | undefined): PickyStage | undefined =>
  pickyStages.find(({ stage }) => id === `picky-${stage}`);

// ---- What somebody can like ------------------------------------------------------------------------------

/** A word on a small card has to be short. */
const SHORT = 10;
const all = (things: readonly ThingId[], rule: Rule, names: Names, liked: boolean) =>
  things.filter((id) => likes(rule, id, names) === liked);

/** Worked out once for every language. */
function once(make: (names: Names) => readonly Rule[]) {
  const known = new WeakMap<Names, readonly Rule[]>();
  return (names: Names): readonly Rule[] => {
    const rules = known.get(names) ?? make(names);
    known.set(names, rules);
    return rules;
  };
}
/** Everything of two kinds at once that there is enough of. */
export const doubles = once((names) => {
  const two = TASTES.flatMap((one, n) => TASTES.slice(n + 1).map((other): Rule => [one, other]));
  return two.filter((rule) => {
    const good = all(THINGS, rule, names, true).length;
    // Some of each kind alone, too: otherwise one kind says it all.
    return (
      good >= 3 &&
      rule.every(
        (taste) =>
          THINGS.filter((id) => likes([taste], id, names) && likes(rule, id, names) === false)
            .length >= 2,
      )
    );
  });
});
/** Letters that enough short words begin with. */
export const letters = once((names) => {
  const words = THINGS.filter((id) => names[id].length <= SHORT);
  const count = new Map<string, number>();
  for (const id of words) {
    const letter = firstLetter(names[id]);
    count.set(letter, (count.get(letter) ?? 0) + 1);
  }
  return [...count].flatMap(([letter, n]): Rule[] => (n >= 5 ? [[`letter:${letter}`]] : []));
});
/** So long can words be that there are enough of on the table. */
export const lengths = once((names) => {
  const count = new Map<number, number>();
  for (const id of THINGS) {
    const n = lettersIn(names[id]);
    if (n && n <= SHORT) count.set(n, (count.get(n) ?? 0) + 1);
  }
  return [...count].flatMap(([n, found]): Rule[] => (found >= 5 ? [[`long:${n}`]] : []));
});
/** One kind or the other: enough of each that is not the other one, too. */
const eithers = (pool: readonly PlainTaste[], names: Names): readonly Rule[] =>
  pool.flatMap((one, n) =>
    pool.slice(n + 1).flatMap((other): Rule[] => {
      const alone = (some: PlainTaste, not: PlainTaste) =>
        THINGS.filter((id) => likes([some], id, names) && likes([not], id, names) === false).length;
      return alone(one, other) >= 4 && alone(other, one) >= 4 ? [[`either:${one}/${other}`]] : [];
    }),
  );
const rulesOf = ({ rule, pool }: Part, names: Names): readonly Rule[] => {
  switch (rule) {
    case 'double':
      return doubles(names);
    case 'either':
      return eithers(pool, names);
    case 'letter':
      return letters(names);
    case 'long':
      return lengths(names);
    case 'not':
      return pool.map((taste): Rule => [`not:${taste}`]);
    case 'plain':
      return pool.map((taste): Rule => [taste]);
  }
};

/** What else it could be: other rules of the same level, and halves of a double one. */
function wrongOnes(part: Part, right: Rule, names: Names, random: Random): readonly Rule[] {
  const rules = shuffle(
    random,
    rulesOf(part, names).filter((one) => ruleKey(one) !== ruleKey(right)),
  );
  if (part.rule === 'double') {
    const halves = right.map((taste): Rule => [taste]);
    // One more that shares a half with it.
    const near = rules.filter((one) => one.some((taste) => right.includes(taste)));
    return [...halves, ...near, ...rules];
  }
  if (part.rule === 'either') {
    const halves = halvesOf(right[0]!);
    const apart = halves.map((taste): Rule => [taste]);
    // Both at once is something else than one of them; or another one that shares a half with it.
    const near = rules.filter((one) => halvesOf(one[0]!).some((taste) => halves.includes(taste)));
    const both = all(THINGS, halves, names, true).length ? [halves] : [];
    return [...apart, ...(random() < 0.6 ? both : []), ...near];
  }
  if (part.rule === 'not') {
    // The kind itself is the opposite of it: the red line on the sign counts.
    return [[right[0]!.slice(4) as PlainTaste], ...rules];
  }
  if (part.rule === 'long') {
    const count = (rule: Rule) => Number(rule[0]!.slice(5));
    // Nearly as long: only counting helps. And one about the first letter.
    const close = [...rules].sort(
      (a, b) => Math.abs(count(a) - count(right)) - Math.abs(count(b) - count(right)),
    );
    return [...close.slice(0, 2), ...shuffle(random, letters(names))];
  }
  if (part.rule === 'letter') {
    const kinds = shuffle(random, part.pool).map((taste): Rule => [taste]);
    return [...rules.slice(0, 2), ...kinds];
  }
  if (!part.near) return rules;
  // Two that it could well be, and whatever else there is.
  const close = rules.filter((one) => together(one, right, names) >= part.near);
  return close.length < 2 ? [] : [...close.slice(0, 2), ...rules];
}
/** So many things are both. */
const together = (one: Rule, other: Rule, names: Names): number =>
  THINGS.filter((id) => likes(one, id, names) && likes(other, id, names)).length;

// ---- One table -------------------------------------------------------------------------------------------

/** Tries again and again until something comes out. */
function until<T>(make: () => T | null, what: string): T {
  for (let n = 0; n < 3000; n++) {
    const made = make();
    if (made !== null) return made;
  }
  throw new Error(`No table for ${what}`);
}
/** Things that nobody can argue about, whatever the answer is. */
const sure = (rules: readonly Rule[], words: boolean, names: Names): readonly ThingId[] =>
  THINGS.filter(
    (id) =>
      rules.every((rule) => likes(rule, id, names) !== null) &&
      (!words || names[id].length <= SHORT),
  );
/** Something here shows that the wrong answer is wrong. */
const told = (wrong: Rule, right: Rule, things: readonly ThingId[], names: Names): boolean =>
  things.some((id) => likes(wrong, id, names) !== likes(right, id, names));

function tasteTask(part: Part, names: Names, random: Random): Omit<PickyTask, 'names'> | null {
  const right = pick(random, rulesOf(part, names));
  const wrong: Rule[] = [];
  for (const one of wrongOnes(part, right, names, random)) {
    if (wrong.length === part.cards - 1) break;
    if (!wrong.some((there) => ruleKey(there) === ruleKey(one))) wrong.push(one);
  }
  if (wrong.length < part.cards - 1) return null;
  const words = WORDY.includes(part.rule);
  const things = shuffle(random, sure([right, ...wrong], words, names));
  let good = all(things, right, names, true);
  const bad = all(things, right, names, false);
  // The first ones were tried before: enough to have an idea.
  const start = part.rule === 'double' && good.length < 5 ? 1 : 2;
  // Whoever eats everything but one kind has a lot to eat.
  const many = part.rule === 'not' ? part.things - 3 : Math.ceil(part.things / 2);
  const want = Math.min(good.length - start, many - randomInt(random, 0, 1));
  if (want < 2 || bad.length < part.things - want + 1) return null;
  // What goes with a wrong answer comes to the table first.
  const like = (id: ThingId) => wrong.filter((rule) => likes(rule, id, names)).length;
  const sorted =
    part.near || part.rule !== 'plain' ? [...bad].sort((a, b) => like(b) - like(a)) : bad;
  const others = sorted.slice(0, part.things - want + 1);
  if (part.near) {
    // So many that go with each of the two close ones, before all the others.
    const close = new Set(
      wrong.slice(0, 2).flatMap((rule) => all(good, rule, names, true).slice(0, part.near)),
    );
    good = [...shuffle(random, [...close]), ...good.filter((id) => !close.has(id))];
  }
  if (part.rule === 'either') {
    // By turns something of the one kind and of the other, so that both are there from the start.
    const [one, other] = halvesOf(right[0]!).map((half) =>
      good.filter((id) => likes([half], id, names)),
    ) as [ThingId[], ThingId[]];
    const turns = one.flatMap((id, n) => [id, ...other.slice(n, n + 1)]);
    good = [...new Set([...turns, ...other])];
    const [a, b] = good as [ThingId, ThingId];
    if (likes([halvesOf(right[0]!)[1]!], a, names) || likes([halvesOf(right[0]!)[0]!], b, names))
      return null;
  }
  const [first, ...rest] = shuffle(random, others) as [ThingId, ...ThingId[]];
  const liked = good.slice(0, start + want);
  const everything = [...liked, ...others];
  if (!wrong.every((rule) => told(rule, right, everything, names))) return null;
  const could = (rule: Rule) => liked.filter((id) => likes(rule, id, names)).length;
  if (part.rule === 'plain' && wrong.filter((rule) => could(rule) >= part.near).length < 2)
    return null;
  // What it was seen to spit out must not be the last one that tells them apart.
  return {
    kind: 'taste',
    rules: [right],
    cards: [shuffle(random, [right, ...wrong])],
    shown: [...liked.slice(0, start).map((id): Served => ({ id, who: 1 })), { id: first, who: 0 }],
    things: shuffle(random, [...liked.slice(start), ...rest]),
    bites: 0,
    words,
  };
}

/**
 * Whether so many bites are always enough to be sure, when each is chosen well. `cards` has what is
 * still possible for each monster at the table, and every one of them tastes every bite.
 */
export function enough(
  cards: readonly (readonly Rule[])[],
  things: readonly ThingId[],
  bites: number,
  names: Names,
): boolean {
  if (cards.every((some) => some.length <= 1)) return true;
  if (!bites || cards.some((some) => some.length > 2 ** bites)) return false;
  return things.some((id) => {
    // What is left for each of them, whatever happens.
    const parts = cards.map((some) => {
      const yes = some.filter((rule) => likes(rule, id, names));
      return [yes, some.filter((rule) => !yes.includes(rule))].filter((one) => one.length);
    });
    if (parts.every((one) => one.length < 2)) return false;
    const left = things.filter((one) => one !== id);
    return parts
      .reduce<Rule[][][]>(
        (ways, some) => ways.flatMap((way) => some.map((one) => [...way, one])),
        [[]],
      )
      .every((way) => enough(way, left, bites - 1, names));
  });
}
function bitesTask(part: Part, names: Names, random: Random): Omit<PickyTask, 'names'> | null {
  const every = shuffle(random, rulesOf(part, names));
  // With two guests some ideas can be the same for both.
  const cards = Array.from({ length: part.guests }, (_, n) =>
    (n ? shuffle(random, every) : every).slice(0, part.cards),
  );
  const things = shuffle(random, sure(cards.flat(), false, names)).slice(0, part.things);
  if (things.length < part.things) return null;
  // Not with one bite less, and a few bites tell nothing at all.
  if (!enough(cards, things, part.bites, names)) return null;
  const splits = things.filter((id) =>
    cards.some((some) => new Set(some.map((rule) => likes(rule, id, names))).size > 1),
  );
  if (splits.length === things.length && part.things > 5 && part.guests < 2) return null;
  const rules = cards.map((some) => pick(random, some));
  // Two who like the same would be one.
  if (new Set(rules.map(ruleKey)).size < rules.length) return null;
  return {
    kind: 'bites',
    rules,
    cards,
    shown: [],
    things,
    bites: part.bites,
    words: false,
  };
}

function twoTask(part: Part, names: Names, random: Random): Omit<PickyTask, 'names'> | null {
  const { guests } = part;
  const every = shuffle(random, rulesOf(part, names));
  const rules = every.slice(0, guests);
  const each = part.cards - 1;
  // With three there are not enough ideas for everybody to have only new ones.
  const more = every.slice(guests);
  const cards = rules.map((rule, n) => {
    const others = guests < 3 ? more.slice(n * each, (n + 1) * each) : shuffle(random, more);
    return shuffle(random, [rule, ...others.slice(0, each)]);
  });
  const things = shuffle(random, sure(cards.flat(), false, names));
  // Two may share, three have a plate each.
  const groups: readonly Eaters[] = guests < 3 ? [0, 1, 2, 3] : [0, 1, 2, 4];
  const by = groups.map((who) => things.filter((id) => eatersOf(rules, id, names) === who));
  if (by.some((group) => group.length < 2)) return null;
  // One of each was tried before; one of each is on the table for sure.
  const shown = by.map((group, n): Served => ({ id: group[0]!, who: groups[n]! }));
  const sureOnes = by.map((group) => group[1]!);
  const others = shuffle(
    random,
    by.flatMap((group) => group.slice(2, 5)),
  ).slice(0, part.things - 4);
  if (others.length < part.things - 4) return null;
  const table = [...sureOnes, ...others];
  const everything = [...shown.map(({ id }) => id), ...table];
  const fair = cards.every((some, n) =>
    some.every((rule) => rule === rules[n] || told(rule, rules[n]!, everything, names)),
  );
  if (!fair) return null;
  return {
    kind: 'two',
    rules,
    cards,
    shown,
    things: shuffle(random, table),
    bites: 0,
    words: false,
  };
}

/** Everything a child could think of here: one kind, everything but one kind, and two kinds at once. */
const IDEAS: readonly Rule[] = [
  ...TASTES.map((taste): Rule => [taste]),
  ...TASTES.map((taste): Rule => [`not:${taste}`]),
  ...TASTES.flatMap((one, n) => TASTES.slice(n + 1).map((other): Rule => [one, other])),
];
/** The ideas that go with everything that was tried. What nobody can say for sure rules out nothing. */
export const ideasFor = (served: readonly Served[], names: Names): readonly Rule[] =>
  IDEAS.filter((rule) =>
    served.every(({ id, who }) => {
      const liked = likes(rule, id, names);
      return liked === null || liked === !!who;
    }),
  );
/**
 * Three that it ate have two things in common, and what it spat out says which of them counts. Then one
 * thing on the table is right, and whatever idea still fits, no other thing goes with it.
 */
function lastTask(part: Part, names: Names, random: Random): Omit<PickyTask, 'names'> | null {
  const [right, seeming] = shuffle(random, part.pool) as [PlainTaste, PlainTaste];
  const by = (one: boolean, other: boolean) =>
    shuffle(
      random,
      THINGS.filter(
        (id) => likes([right], id, names) === one && likes([seeming], id, names) === other,
      ),
    );
  const [both, only, tempting, neither] = [
    by(true, true),
    by(true, false),
    by(false, true),
    by(false, false),
  ];
  if (both.length < 3 || !only.length || tempting.length < 3) return null;
  const served = [
    ...both.slice(0, 3).map((id): Served => ({ id, who: 1 })),
    ...[tempting[0]!, ...neither.slice(0, 2)].map((id): Served => ({ id, who: 0 })),
  ];
  const good = only[0]!;
  const ideas = ideasFor(served, names);
  // Only what goes with none of them comes to the table: two that look right, and some others.
  const wrong = (id: ThingId) => ideas.every((rule) => likes(rule, id, names) === false);
  const close = tempting.slice(1).filter(wrong).slice(0, 2);
  const others = [...close, ...neither.slice(2).filter(wrong)].slice(0, part.things - 1);
  if (close.length < 2 || others.length < part.things - 1) return null;
  return {
    kind: 'last',
    rules: [[right]],
    cards: [[]],
    shown: shuffle(random, served),
    things: shuffle(random, [good, ...others]),
    bites: 0,
    words: false,
  };
}

export function openTask(part: Part, names: Names, random: Random): PickyTask {
  const make = { taste: tasteTask, bites: bitesTask, two: twoTask, last: lastTask }[part.kind];
  const task = until(() => make(part, names, random), `${part.kind} ${part.rule}`);
  return { ...task, names };
}
/** What there is to do in a round. Nobody likes the same as the one before. */
export function openRound(level: PickyStage, names: Names, random: Random): readonly PickyTask[] {
  const tasks: PickyTask[] = [];
  const seen = new Set<string>();
  for (let n = 0; n < level.tasks; n++) {
    const part = level.parts[n % level.parts.length]!;
    let task = openTask(part, names, random);
    for (let tries = 0; tries < 30 && seen.has(keyOf(task)); tries++)
      task = openTask(part, names, random);
    seen.add(keyOf(task));
    tasks.push(task);
  }
  return tasks;
}
const keyOf = ({ rules }: PickyTask): string => rules.map(ruleKey).sort().join(' ');
