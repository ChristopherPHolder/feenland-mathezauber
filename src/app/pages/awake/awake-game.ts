import { pick, type Random } from '../../core/random';
import {
  leftAfter,
  type Question,
  questionId,
  type Resident,
  saysYes,
  worstLeft,
} from './awake-house';
import { asksOf, type AwakeStage, type MagpieMind, openSearch, type Search } from './awake-stages';

/** The searches of a round, easy ones first. */
export const openRound = (
  { searches }: AwakeStage,
  random: Random = Math.random,
): readonly Search[] => searches.map((rules) => openSearch(rules, random));

// ---- One search ----------------------------------------------------------------------------------------

export interface Reply {
  readonly question: Question;
  /** What is true, */
  readonly yes: boolean;
  /** and what is said: on an upside-down night the other word. */
  readonly says: boolean;
  /** Nobody could be sent to sleep by it. */
  readonly idle: boolean;
}
export interface Play {
  readonly search: Search;
  /** Those with a light on, by their number. */
  readonly lit: readonly number[];
  readonly asked: readonly Reply[];
  /** The last answer still has lights to be put out. */
  readonly open: boolean;
  /** So many answers came last: one, or all those to a letter. */
  readonly fresh: number;
  /** Lights somebody tried to put out who may still be the one. */
  readonly slips: number;
}
export const startOf = (search: Search): Play => ({
  search,
  lit: search.residents.map(({ id }) => id),
  asked: [],
  open: false,
  fresh: 0,
  slips: 0,
});

const residentsOf = ({ search, lit }: Play): readonly Resident[] =>
  search.residents.filter(({ id }) => lit.includes(id));
export const lastReply = ({ asked }: Play): Reply | null => asked.at(-1) ?? null;
/** The answers that came last. */
export const freshReplies = ({ asked, fresh }: Play): readonly Reply[] =>
  fresh ? asked.slice(-fresh) : [];
/** Those the last answers send to sleep and whose light is still on. */
export function sleepersOf(play: Play): readonly number[] {
  if (!play.open) return [];
  const replies = freshReplies(play);
  return residentsOf(play)
    .filter((one) => replies.some(({ question, yes }) => saysYes(one, question) !== yes))
    .map(({ id }) => id);
}
/** Yes means no with the answer that comes now, or the one that is being worked on. */
export function isUpsideDown({ search, asked, open }: Play): boolean {
  const at = asked.length - (open ? 1 : 0);
  return search.fibs === 'always' || (search.fibs === 'turns' && at % 2 === 0);
}
export const isFound = ({ lit, open }: Play): boolean => lit.length === 1 && !open;
export const replyTo = ({ asked }: Play, question: Question): Reply | undefined =>
  asked.find((one) => questionId(one.question) === questionId(question));

/** Asks into the dark. A guess at one window puts the lights out by itself. */
export function ask(play: Play, question: Question): Play {
  if (play.open || isFound(play)) return play;
  const { search } = play;
  const yes = saysYes(search.residents[search.awake]!, question);
  const stay = leftAfter(residentsOf(play), question, yes).map(({ id }) => id);
  const idle = stay.length === play.lit.length;
  const guess = question.kind === 'guess';
  return {
    ...play,
    // A guess is not answered with a word: the light itself stays on or goes out.
    asked: [...play.asked, { question, yes, says: yes !== (!guess && isUpsideDown(play)), idle }],
    lit: guess ? stay : play.lit,
    open: !idle && !guess,
    fresh: 1,
  };
}
/** Asks everything in a letter at once: the answers come together, and so do the lights to put out. */
export function sendLetter(play: Play, questions: readonly Question[]): Play {
  if (play.open || isFound(play) || !questions.length) return play;
  const lit = residentsOf(play);
  const awake = play.search.residents[play.search.awake]!;
  const replies = questions.map((question): Reply => {
    const yes = saysYes(awake, question);
    return { question, yes, says: yes, idle: leftAfter(lit, question, yes).length === lit.length };
  });
  return {
    ...play,
    asked: [...play.asked, ...replies],
    open: replies.some(({ idle }) => !idle),
    fresh: replies.length,
  };
}
/** A street of numbers in order is cut in two, and one tap darkens a whole side. */
export const isStreet = ({ dial, numbers }: Search): boolean => dial && numbers === 'inOrder';
/**
 * Puts out a light, or in a house that is cut in two all lights on that side. Whoever may still be
 * the one keeps it on: that is a slip.
 */
export function putOut(play: Play, id: number): Play {
  if (!play.open || !play.lit.includes(id)) return play;
  const sleepers = sleepersOf(play);
  if (!sleepers.includes(id)) return { ...play, slips: play.slips + 1 };
  const gone = isStreet(play.search) ? sleepers : [id];
  return {
    ...play,
    lit: play.lit.filter((one) => !gone.includes(one)),
    open: sleepers.length > gone.length,
  };
}
/** How many of those with a light on would say yes, and how many no. */
export function splitOf(play: Play, question: Question): readonly [yes: number, no: number] {
  const all = residentsOf(play);
  const yes = all.filter((one) => saysYes(one, question)).length;
  return [yes, all.length - yes];
}
/** A slip or two happen to everybody; guessing one's way through does not count as clever. */
export const FREE_SLIPS = 2;
export const isClever = ({ asked, slips, search }: Play): boolean =>
  asked.length <= search.goal && slips <= FREE_SLIPS;

// ---- The magpie ------------------------------------------------------------------------------------------

/** What the magpie asks next about its own window: the better its mind, the better it halves. */
export function magpieAsks(
  lit: readonly Resident[],
  questions: readonly Question[],
  mind: MagpieMind,
  random: Random = Math.random,
): Question | null {
  const useful = questions
    .filter((question) => worstLeft(lit, question) < lit.length)
    .sort((a, b) => worstLeft(lit, a) - worstLeft(lit, b));
  if (!useful.length) return null;
  // Which part of the questions, best first, it picks from.
  const [from, to] = { dozy: [0.6, 1], careful: [0.2, 0.8], clever: [0, 0.4] }[mind];
  const last = Math.max(1, Math.ceil(useful.length * to!));
  return pick(random, useful.slice(Math.min(last - 1, Math.floor(useful.length * from!)), last));
}
/** How often the magpie nods off and forgets to ask. */
const NAPS: Readonly<Record<MagpieMind, number>> = { dozy: 0.4, careful: 0.18, clever: 0 };
/** The lights that are left on the magpie's list after its next question. */
export function magpieStep(
  search: Search,
  lit: readonly number[],
  random: Random = Math.random,
): readonly number[] {
  const { residents, magpie, magpieSeeks } = search;
  if (!magpie || lit.length <= 1 || random() < NAPS[magpie]) return lit;
  const left = residents.filter(({ id }) => lit.includes(id));
  const question = magpieAsks(left, asksOf(search), magpie, random);
  if (!question) return lit;
  const yes = saysYes(residents[magpieSeeks]!, question);
  return leftAfter(left, question, yes).map(({ id }) => id);
}

// ---- Stars, points and time ----------------------------------------------------------------------

export const FOUND_POINTS = 20;
/** With no more questions than a clever head needs. */
export const CLEVER_POINTS = 20;
/** Without a slip and without the lamp. */
export const NEAT_POINTS = 10;
export const SUN_POINTS = 15;
export const RACE_POINTS = 15;

/** Three stars when every search was clever, two when at least half of them were. */
export function starsFor(clever: readonly boolean[]): 1 | 2 | 3 {
  const good = clever.filter(Boolean).length;
  if (good === clever.length) return 3;
  return good * 2 >= clever.length ? 2 : 1;
}

export type AwakePace = 'off' | 'relaxed' | 'normal' | 'fast';
/** Seconds until the sun is up: to look around, for every question, and for every light to put out. */
export const AWAKE_PACES = [
  { id: 'off', label: 'paceOff', look: 0, ask: 0, light: 0 },
  { id: 'relaxed', label: 'paceRelaxed', look: 20, ask: 16, light: 3 },
  { id: 'normal', label: 'paceNormal', look: 14, ask: 11, light: 2 },
  { id: 'fast', label: 'paceFast', look: 9, ask: 7, light: 1.3 },
] as const satisfies readonly {
  id: AwakePace;
  label: string;
  look: number;
  ask: number;
  light: number;
}[];
export const parseAwakePace = (value: unknown): AwakePace =>
  AWAKE_PACES.find(({ id }) => id === value)?.id ?? 'off';
export function nightSeconds(pace: AwakePace, goal: number, windows: number, street: boolean) {
  const { look, ask: each, light } = AWAKE_PACES.find(({ id }) => id === pace)!;
  return Math.round(look + each * goal + (street ? 0 : light * windows));
}
