import type { Random } from '../../core/random';
import { shuffle } from '../../core/random';
import { type Eaters, eatersOf, eats, type PickyTask, type Served } from './picky-stages';
import { likes, type Rule, ruleKey, type ThingId } from './picky-things';

export interface PickyPlay {
  readonly task: PickyTask;
  /** What is still on the table, by place. */
  readonly table: readonly (ThingId | null)[];
  /** Everything that was tried, in this order, with what came before the child. */
  readonly served: readonly Served[];
  /** So many monsters have been guessed. */
  readonly named: number;
  /** Answers that are out, by the monster they were for. */
  readonly crossed: readonly (readonly string[])[];
  /** What was wrong: things on the wrong plate, and wrong answers. */
  readonly misses: number;
  readonly wrong: number;
}
export const startPlay = (task: PickyTask): PickyPlay => ({
  task,
  table: task.things,
  served: task.shown,
  named: 0,
  crossed: task.rules.map(() => []),
  misses: 0,
  wrong: 0,
});

/** Who really eats this. */
export const whoEats = ({ task }: PickyPlay, id: ThingId): Eaters =>
  eatersOf(task.rules, id, task.names);
/** Everybody at the table: with only a few bites all of them taste each one. */
export const everybody = ({ task }: PickyPlay): Eaters => ((1 << task.rules.length) - 1) as Eaters;
export const triedNow = ({ task, served }: PickyPlay): number => served.length - task.shown.length;
export const bitesLeft = (play: PickyPlay): number => Math.max(0, play.task.bites - triedNow(play));

/** Everything is eaten that somebody wants, or there is no bite left. */
export function isFed(play: PickyPlay): boolean {
  const { task, table } = play;
  if (task.kind === 'bites') return !bitesLeft(play);
  // The one right thing says it all.
  if (task.kind === 'last') return isSolved(play);
  if (task.kind === 'two') return table.every((id) => id === null);
  return table.every((id) => id === null || !whoEats(play, id));
}
/** Whether an answer can be given now: with only a few bites always, or else after the meal. */
export const canName = (play: PickyPlay): boolean =>
  !isSolved(play) && (play.task.kind === 'bites' || isFed(play));
export const isSolved = ({ task, named }: PickyPlay): boolean => named >= task.rules.length;

/** The child gives it to somebody (`to`), and it goes to whoever really eats it. */
export function feed(
  play: PickyPlay,
  place: number,
  to: Eaters,
): { readonly play: PickyPlay; readonly served: Served; readonly right: boolean } | null {
  const id = play.table[place];
  if (!id || isFed(play)) return null;
  const served: Served = { id, who: whoEats(play, id) };
  // With only a few bites to take, a bite is a question and never wrong.
  const { kind } = play.task;
  const right = kind === 'bites' || served.who === to;
  return {
    served,
    right,
    play: {
      ...play,
      table: play.table.map((one, n) => (n === place ? null : one)),
      served: [...play.served, served],
      misses: play.misses + (right ? 0 : 1),
      named: kind === 'last' && right ? 1 : play.named,
    },
  };
}
/** What nobody wanted is seen to go to nobody, when the table is cleared. */
export function clear(play: PickyPlay): PickyPlay {
  if (play.task.kind === 'bites' || play.task.kind === 'last') return play;
  const left = play.table.flatMap((id): Served[] => (id ? [{ id, who: whoEats(play, id) }] : []));
  return { ...play, table: play.table.map(() => null), served: [...play.served, ...left] };
}

/** Whether what was tried goes with this answer, for this monster. */
const agrees = (play: PickyPlay, monster: number, rule: Rule): boolean =>
  play.served.every(({ id, who }) => likes(rule, id, play.task.names) === eats(who, monster));
/** Answers that it can still be. */
export const possible = (play: PickyPlay, monster = play.named): readonly Rule[] =>
  (play.task.cards[monster] ?? []).filter((rule) => agrees(play, monster, rule));

export interface Proof extends Served {
  /** This monster likes it, or not. */
  readonly liked: boolean;
  /** Nobody had tried it yet: the monster shows it now. */
  readonly fresh: boolean;
}
/** Something that shows that an answer is wrong: tried before, or else tried now. */
export function proofFor(play: PickyPlay, rule: Rule, monster = play.named): Proof | null {
  const { task, served, table } = play;
  const shows = (id: ThingId) =>
    likes(rule, id, task.names) !== likes(task.rules[monster]!, id, task.names);
  const liked = (who: Eaters) => eats(who, monster);
  const old = [...served].reverse().find(({ id }) => shows(id));
  if (old) return { ...old, liked: liked(old.who), fresh: false };
  const id = table.find((one): one is ThingId => !!one && shows(one));
  if (!id) return null;
  const who = whoEats(play, id);
  return { id, who, liked: liked(who), fresh: true };
}
/** An answer: right, or out, with something that shows why. */
export function name(
  play: PickyPlay,
  rule: Rule,
): { readonly play: PickyPlay; readonly right: boolean; readonly proof: Proof | null } {
  const monster = play.named;
  if (ruleKey(rule) === ruleKey(play.task.rules[monster]!))
    return { play: { ...play, named: monster + 1 }, right: true, proof: null };
  const proof = proofFor(play, rule);
  return {
    right: false,
    proof,
    play: {
      ...cross(play, rule),
      wrong: play.wrong + 1,
      served: proof?.fresh ? [...play.served, { id: proof.id, who: proof.who }] : play.served,
      table: proof?.fresh ? play.table.map((id) => (id === proof.id ? null : id)) : play.table,
    },
  };
}
const cross = (play: PickyPlay, rule: Rule): PickyPlay => ({
  ...play,
  crossed: play.crossed.map((some, n) => (n === play.named ? [...some, ruleKey(rule)] : some)),
});
export const isCrossed = ({ crossed, named }: PickyPlay, rule: Rule): boolean =>
  !!crossed[named]?.includes(ruleKey(rule));

/** The time is up: the table shakes, and everything jumps to another place. */
export function mixUp(play: PickyPlay, random: Random): PickyPlay {
  const order = shuffle(
    random,
    play.table.map((_, n) => n),
  );
  return { ...play, table: order.map((n) => play.table[n]!) };
}

// ---- Help ------------------------------------------------------------------------------------------------

/** What the little cook shows. Never the answer. */
export interface Help {
  readonly key: 'same' | 'bah' | 'not' | 'test' | 'out' | 'plates';
  /** Things that were tried and are worth a look. */
  readonly look: readonly ThingId[];
  /** Places on the table. */
  readonly places: readonly number[];
  /** An answer that is out now. */
  readonly rule: Rule | null;
}
const help = (key: Help['key'], more: Partial<Help> = {}): Help => ({
  key,
  look: [],
  places: [],
  rule: null,
  ...more,
});
export function helpFor(
  play: PickyPlay,
  more: boolean,
): { readonly help: Help; readonly play: PickyPlay } {
  const { task, table, served, named } = play;
  const { names } = task;
  const eaten = served.filter(({ who }) => eats(who, Math.min(named, task.rules.length - 1)));
  // It may have eaten nothing at all so far: then what it did not want is worth a look.
  const same = eaten.length
    ? help('same', { look: eaten.slice(0, 2).map(({ id }) => id) })
    : help('bah', { look: served.slice(0, 2).map(({ id }) => id) });
  // An answer that what was tried has ruled out, while there are others left to think about.
  const cards = task.cards[named] ?? [];
  const open = cards.filter((rule) => !isCrossed(play, rule));
  const out =
    canName(play) && open.length > 2 ? open.find((rule) => !agrees(play, named, rule)) : null;
  if (out && (more || task.kind === 'bites')) {
    const proof = proofFor(play, out)!;
    return { help: help('out', { rule: out, look: [proof.id] }), play: cross(play, out) };
  }
  if (task.kind === 'bites' && bitesLeft(play)) {
    // The one that tells most of them apart.
    const groups = task.rules.map((_, n) => (n < named ? [] : possible(play, n)));
    const halves = (id: ThingId) =>
      groups.reduce((sum, left) => {
        const yes = left.filter((rule) => likes(rule, id, names)).length;
        return sum + Math.min(yes, left.length - yes);
      }, 0);
    const best = table
      .flatMap((id, place) => (id ? [{ place, score: halves(id) }] : []))
      .sort((one, other) => other.score - one.score)[0];
    if (best?.score) return { help: help('test', { places: [best.place] }), play };
  }
  if (task.kind === 'two' && !isFed(play)) return { help: help('plates'), play };
  if ((task.kind === 'taste' || task.kind === 'last') && !isFed(play) && more) {
    const nobody = table.flatMap((id, place) => (id && !whoEats(play, id) ? [place] : []));
    if (nobody.length > 1) return { help: help('not', { places: [nobody[0]!] }), play };
  }
  return { help: same, play };
}

// ---- Points, stars and the bell ----------------------------------------------------------------------------

export const SOLVED_POINTS = 15;
export const CLEAN_POINTS = 15;
export const CLOCK_POINTS = 10;
/**
 * So many things may be tried in vain: at first nobody can know what a monster likes. Where enough was
 * tried before, everybody can.
 */
export const freeMisses = ({ kind }: Pick<PickyTask, 'kind'>): number =>
  kind === 'bites' || kind === 'last' ? 0 : 2;

export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const good = clean.filter(Boolean).length;
  if (good === clean.length) return 3;
  return good * 2 >= clean.length ? 2 : 1;
}

export type PickyPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** How much of the usual time there is before the bell rings. */
export const PICKY_PACES = [
  { id: 'off', label: 'paceOff', share: 0 },
  { id: 'relaxed', label: 'paceRelaxed', share: 1.6 },
  { id: 'normal', label: 'paceNormal', share: 1 },
  { id: 'fast', label: 'paceFast', share: 0.65 },
] as const satisfies readonly { id: PickyPace; label: string; share: number }[];
export const parsePickyPace = (value: unknown): PickyPace =>
  PICKY_PACES.find(({ id }) => id === value)?.id ?? 'off';
export const clockSeconds = (pace: PickyPace, seconds: number): number =>
  Math.round(seconds * PICKY_PACES.find(({ id }) => id === pace)!.share);
