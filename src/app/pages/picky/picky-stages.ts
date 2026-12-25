import { pick, type Random, randomInt, shuffle } from '../../core/random';
import {
  firstLetter,
  likes,
  type Names,
  type PlainTaste,
  type Rule,
  ruleKey,
  TASTES,
  type ThingId,
  THINGS,
} from './picky-things';

/**
 * taste: find everything it likes, and then say what that is. bites: only so many things may be tried,
 * and the answers to choose from are there from the start. two: two at one table.
 */
export type TaskKind = 'taste' | 'bites' | 'two';
/** Who has eaten a thing: nobody, the first, the second, or both. */
export type Eaters = 0 | 1 | 2 | 3;
export interface Served {
  readonly id: ThingId;
  readonly who: Eaters;
}

export interface PickyTask {
  readonly kind: TaskKind;
  /** What each monster likes: one, or two at one table. */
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
  rules.reduce<number>((sum, rule, n) => sum + (likes(rule, id, names) ? n + 1 : 0), 0) as Eaters;

/** The films: how a kind of level is played. */
export type PickyFilm = 'taste' | 'bites' | 'two' | 'double' | 'letter';
/** What kind of thing somebody likes: one of these, two at once, or a word that begins with a letter. */
export type RuleKind = 'plain' | 'double' | 'letter';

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
}
export interface PickyStage {
  readonly stage: number;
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
  more: Partial<Pick<Part, 'rule' | 'bites' | 'near'>> = {},
): Part => ({ kind, pool, things, cards, rule: 'plain', bites: 0, near: 0, ...more });
const stage = (film: PickyFilm, tasks: number, seconds: number, ...parts: readonly Part[]) => ({
  film,
  tasks,
  seconds,
  parts,
});

export const pickyStages: readonly PickyStage[] = [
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
  stage('two', 3, 60, part('two', [...COLORS, ...KINDS], 6, 3)),
  stage('two', 3, 75, part('two', [...COLORS, ...KINDS], 8, 3)),
  stage('two', 3, 85, part('two', TASTES, 9, 4)),
  // The feast.
  stage('double', 4, 60, part('taste', [], 8, 4, { rule: 'double' })),
  stage('letter', 5, 60, part('taste', KINDS, 8, 4, { rule: 'letter' })),
  stage(
    'two',
    4,
    80,
    part('taste', [], 9, 4, { rule: 'double' }),
    part('two', TASTES, 9, 4),
    part('taste', KINDS, 9, 4, { rule: 'letter' }),
    part('bites', TASTES, 8, 6, { bites: 3 }),
  ),
].map((one, index) => ({ stage: index + 1, ...one }));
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
const rulesOf = ({ rule, pool }: Part, names: Names): readonly Rule[] =>
  rule === 'double'
    ? doubles(names)
    : rule === 'letter'
      ? letters(names)
      : pool.map((taste): Rule => [taste]);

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
  const words = part.rule === 'letter';
  const things = shuffle(random, sure([right, ...wrong], words, names));
  let good = all(things, right, names, true);
  const bad = all(things, right, names, false);
  // The first ones were tried before: enough to have an idea.
  const start = part.rule === 'double' && good.length < 5 ? 1 : 2;
  const want = Math.min(good.length - start, Math.ceil(part.things / 2) - randomInt(random, 0, 1));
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

/** Whether so many bites are always enough to be sure, when each is chosen well. */
export function enough(
  cards: readonly Rule[],
  things: readonly ThingId[],
  bites: number,
  names: Names,
): boolean {
  if (cards.length <= 1) return true;
  if (!bites || cards.length > 2 ** bites) return false;
  return things.some((id) => {
    const yes = cards.filter((rule) => likes(rule, id, names));
    if (!yes.length || yes.length === cards.length) return false;
    const no = cards.filter((rule) => !yes.includes(rule));
    const left = things.filter((one) => one !== id);
    return enough(yes, left, bites - 1, names) && enough(no, left, bites - 1, names);
  });
}
function bitesTask(part: Part, names: Names, random: Random): Omit<PickyTask, 'names'> | null {
  const cards = shuffle(random, rulesOf(part, names)).slice(0, part.cards);
  const things = shuffle(random, sure(cards, false, names)).slice(0, part.things);
  if (things.length < part.things) return null;
  // Not with one bite less, and a few bites tell nothing at all.
  if (!enough(cards, things, part.bites, names)) return null;
  const splits = things.filter(
    (id) => new Set(cards.map((rule) => likes(rule, id, names))).size > 1,
  );
  if (splits.length === things.length && part.things > 5) return null;
  return {
    kind: 'bites',
    rules: [pick(random, cards)],
    cards: [cards],
    shown: [],
    things,
    bites: part.bites,
    words: false,
  };
}

function twoTask(part: Part, names: Names, random: Random): Omit<PickyTask, 'names'> | null {
  const [one, other, ...rest] = shuffle(random, rulesOf(part, names)) as [Rule, Rule, ...Rule[]];
  const rules = [one, other];
  const more = rest.slice(0, 2 * (part.cards - 1));
  const cards = [
    shuffle(random, [one, ...more.slice(0, part.cards - 1)]),
    shuffle(random, [other, ...more.slice(part.cards - 1)]),
  ];
  const things = shuffle(random, sure([...rules, ...more], false, names));
  const by = ([0, 1, 2, 3] as const).map((who) =>
    things.filter((id) => eatersOf(rules, id, names) === who),
  );
  if (by.some((group) => group.length < 2)) return null;
  // One of each was tried before; one of each is on the table for sure.
  const shown = by.map((group, who): Served => ({ id: group[0]!, who: who as Eaters }));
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

export function openTask(part: Part, names: Names, random: Random): PickyTask {
  const make = { taste: tasteTask, bites: bitesTask, two: twoTask }[part.kind];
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
