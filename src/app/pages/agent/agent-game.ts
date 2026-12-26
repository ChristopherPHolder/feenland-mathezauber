import type { Locale } from '../../core/messages';
import { pick, type Random, randomInt, shuffle } from '../../core/random';
import { type Word, wordsIn } from '../../shared/toys/toy-words';
import {
  ALPHABET,
  isPlain,
  jumpsOf,
  letterAt,
  lock,
  type Mark,
  numberOf,
  SIGNS,
  SIZE,
  sumFor,
  unlock,
  wheelTurn,
} from './agent-code';
import type { Clue, Code, Kind } from './agent-stages';

/** A letter and the sign that stands for it in this message. */
export interface Pair {
  readonly letter: string;
  readonly sign: number;
}
/** A word of which the child knows what it means. */
export interface Known {
  readonly word: Word;
  readonly signs: readonly number[];
}
/** One message. */
export interface Task {
  readonly kind: Kind;
  readonly word: Word;
  /** The strip as it is written. */
  readonly code: readonly Mark[];
  /** What belongs into each place: a letter, or the number of a sign when a message is written. */
  readonly wanted: readonly string[];
  /** What there is to pick from. */
  readonly picks: readonly string[];
  /** The key, letter by letter; empty when there is none. */
  readonly pairs: readonly Pair[];
  readonly known: readonly Known[];
  /** Where the wheel has to stand, and where it stands at first. */
  readonly turn: number;
  readonly start: number;
  /** For a wheel with a clue: this real letter stands at that letter of the code. */
  readonly clue: { readonly real: string; readonly code: string } | null;
}

const MOST_JUMP = 14;
const FEWEST = 8;
const usesAlphabet = (code: Code): boolean => code !== 'signs';
const unique = (text: string): readonly string[] => [...new Set(text)];

/** Every word this kind of message can have in this language, as long as wished, or a little longer. */
export function wordsFor({ code, long: [from, to] }: Kind, locale: Locale): readonly Word[] {
  const fits = wordsIn(locale).filter(
    ({ text }) =>
      text.length >= from &&
      (!usesAlphabet(code) || isPlain(text)) &&
      (code !== 'jumps' || jumpsOf(text).every((by) => by && Math.abs(by) <= MOST_JUMP)),
  );
  for (let most = to; most <= 9; most++) {
    const some = fits.filter(({ text }) => text.length <= most);
    if (some.length >= FEWEST) return some;
  }
  return fits;
}
/** The known words and the hidden one: every letter of the hidden one is in a known one. */
export function crackable(
  { known = 1, long: [from, to] }: Kind,
  locale: Locale,
): readonly { readonly word: Word; readonly from: readonly Word[] }[] {
  const all = wordsIn(locale);
  const has = (text: string, word: Word) => [...word.text].every((one) => text.includes(one));
  if (known === 1)
    return all.flatMap((one) => all.filter((word) => word !== one && has(one.text, word)).map((word) => ({ word, from: [one] }))); // prettier-ignore
  const short = all.filter(({ text }) => text.length <= 6);
  return short.flatMap((one, n) =>
    short.slice(n + 1).flatMap((other) =>
      all
        .filter(
          (word) =>
            word !== one &&
            word !== other &&
            word.text.length >= from &&
            word.text.length <= to &&
            has(one.text + other.text, word) &&
            // Both are needed.
            !has(one.text, word) &&
            !has(other.text, word),
        )
        .map((word) => ({ word, from: [one, other] })),
    ),
  );
}

/** Letters to pick from: those of the word and the first of the others, in the order of the alphabet. */
function picksFor(text: string, from: readonly string[], count: number) {
  const mine = unique(text);
  const others = [...new Set(from)].filter((one) => !mine.includes(one));
  return inOrder([...mine, ...others.slice(0, Math.max(2, count - mine.length))]);
}
const inOrder = (letters: readonly string[]): readonly string[] =>
  [...letters].sort((a, b) => a.localeCompare(b, 'de'));

/** Letters that are not in the word, but near it in the alphabet: whoever is one off finds them. */
function near(random: Random, text: string): readonly string[] {
  const close = unique(text).flatMap((one) => [-1, 1].map((by) => letterAt(numberOf(one) + by)));
  return [...new Set([...shuffle(random, close), ...shuffle(random, ALPHABET)])];
}

export function nextTask(
  kind: Kind,
  locale: Locale,
  used: readonly string[] = [],
  random: Random = Math.random,
): Task {
  const fresh = <T extends { readonly word: Word }>(all: readonly T[]): T => {
    const some = all.filter(({ word }) => !used.includes(word.toy));
    return pick(random, some.length ? some : all);
  };
  const blank = { kind, pairs: [], known: [], turn: 0, start: 0, clue: null } as const;
  const { way, code, picks: count = 0 } = kind;
  if (way === 'crack') {
    // First the hidden word, so that one with many partners does not come up all the time.
    const all = crackable(kind, locale);
    const { word } = fresh(shuffle(random, [...new Map(all.map((one) => [one.word, one])).values()])); // prettier-ignore
    const { from } = pick(random, all.filter((one) => one.word === word)); // prettier-ignore
    const signs = signsFor(random, from.map(({ text }) => text).join(''));
    const read = (text: string) => [...text].map((one) => signs.get(one)!);
    return {
      ...blank,
      word,
      code: read(word.text).map((sign): Mark => ({ kind: 'sign', sign })),
      wanted: [...word.text],
      picks: picksFor(
        word.text,
        [...shuffle(random, [...signs.keys()]), ...shuffle(random, ALPHABET)],
        count,
      ),
      known: from.map((one) => ({ word: one, signs: read(one.text) })),
    };
  }
  const { word } = fresh(wordsFor(kind, locale).map((one) => ({ word: one })));
  const letters = [...word.text];
  if (code === 'signs') {
    const more = shuffle(
      random,
      unique(
        wordsIn(locale)
          .map(({ text }) => text)
          .join(''),
      ),
    );
    const key = picksFor(word.text, more, count);
    const signs = signsFor(random, key.join(''));
    const pairs = key.map((letter) => ({ letter, sign: signs.get(letter)! }));
    const written = letters.map((one) => signs.get(one)!);
    return way === 'write'
      ? {
          ...blank,
          word,
          code: letters.map((letter): Mark => ({ kind: 'letter', letter })),
          wanted: written.map(String),
          picks: shuffle(random, pairs.map(({ sign }) => String(sign))), // prettier-ignore
          pairs,
        }
      : { ...blank, word, code: written.map((sign): Mark => ({ kind: 'sign', sign })), wanted: letters, picks: key, pairs }; // prettier-ignore
  }
  if (code === 'wheel') {
    const turn = randomInt(random, 2, SIZE - 2);
    const written = letters.map((letter): Mark => ({ kind: 'letter', letter: lock(letter, turn) }));
    const base = { ...blank, word, turn, code: written, wanted: letters };
    if (way === 'read') return { ...base, start: turn, picks: picksFor(word.text, near(random, word.text), count) }; // prettier-ignore
    // Not too far away, so nobody turns for ever.
    const start = wheelTurn(turn + randomInt(random, 3, 9) * (random() < 0.5 ? 1 : -1));
    return { ...base, start, picks: [], clue: clueFor(random, kind.clue ?? 'none', letters, turn) };
  }
  const jumps = jumpsOf(word.text);
  const marks = letters.map((letter, n): Mark => {
    if (code === 'corners') return { kind: 'corner', letter };
    if (code === 'sums') return sumFor(numberOf(letter), random);
    if (code === 'jumps' && n) return { kind: 'jump', by: jumps[n - 1]! };
    return { kind: 'number', n: numberOf(letter) };
  });
  return { ...blank, word, code: marks, wanted: letters, picks: picksFor(word.text, near(random, word.text), count) }; // prettier-ignore
}
/** A sign of its own for every letter. */
function signsFor(random: Random, text: string): ReadonlyMap<string, number> {
  const signs = shuffle(random, Array.from({ length: SIGNS }, (_, n) => n)); // prettier-ignore
  return new Map(unique(text).map((letter, n) => [letter, signs[n]!]));
}
function clueFor(random: Random, clue: Clue, letters: readonly string[], turn: number) {
  if (clue === 'none') return null;
  if (clue === 'first') return { real: letters[0]!, code: lock(letters[0]!, turn) };
  // A pair that is not in the message, so there is something left to read.
  const real = pick(random, ALPHABET.filter((one) => !letters.includes(one))); // prettier-ignore
  return { real, code: lock(real, turn) };
}

/** What the machine makes of the message with the wheel where it stands now. */
export const readWith = ({ code }: Pick<Task, 'code'>, turn: number): string =>
  code.map((mark) => (mark.kind === 'letter' ? unlock(mark.letter, turn) : '')).join('');

// ---- Stars, points and time ----------------------------------------------------------------------

/** One slip is allowed. */
export const CLEAN_MISSES = 1;
export const CODE_POINTS = 40;
export const CLEAN_POINTS = 20;
export const BEST_POINTS = 15;
export const TIME_POINTS = 15;

/** Three stars when every message was cracked without more than one slip. */
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const good = clean.filter(Boolean).length;
  if (good === clean.length) return 3;
  return good * 2 >= clean.length ? 2 : 1;
}

export type AgentPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** Seconds of light in the torch: something to look around, and so much for every letter. */
export const AGENT_PACES = [
  { id: 'off', label: 'paceOff', look: 0, letter: 0 },
  { id: 'relaxed', label: 'paceRelaxed', look: 20, letter: 10 },
  { id: 'normal', label: 'paceNormal', look: 12, letter: 6 },
  { id: 'fast', label: 'paceFast', look: 7, letter: 4 },
] as const satisfies readonly { id: AgentPace; label: string; look: number; letter: number }[];
export const parseAgentPace = (value: unknown): AgentPace =>
  AGENT_PACES.find(({ id }) => id === value)?.id ?? 'off';
/** Finding out a key takes longer than looking one up. */
export function lightSeconds(pace: AgentPace, { way }: Kind, letters: number): number {
  const { look, letter } = AGENT_PACES.find(({ id }) => id === pace)!;
  return Math.round((look + letter * letters) * (way === 'crack' ? 1.6 : 1));
}
