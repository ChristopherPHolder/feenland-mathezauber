import type { PlayerGender } from './player-storage';

/**
 * The words games use for their hero, the player (issue #514): their name and whether to say
 * "she" or "he". A nameless player (a trial) and one who did not say girl or boy are spoken to
 * directly instead ("you", "du", "tú", "tu"), so nobody is ever guessed at.
 */
export interface HeroWords {
  readonly name: string | null;
  readonly gender: PlayerGender | null;
}

/** Nobody to name: every hero line speaks to the child directly. */
export const NO_HERO: HeroWords = { name: null, gender: null };

/**
 * How a hero line is told: about a named girl or boy, about a named player who did not say
 * (only lines without a `{girl|boy}` choice), or to the child.
 */
export type HeroForm = 'girl' | 'boy' | 'named' | 'you';

/** Splits a hero line's two forms; a private-use character no message ever contains. */
const SPLIT = '\uE000';
/** A choice between the girl's and the boy's word, as in `{her|his}`. */
const CHOICE = /\{([^{}|]*)\|([^{}|]*)\}/g;

/**
 * A message about the hero, in two forms, kept as one string so message tables stay plain
 * strings:
 *
 * - `named` tells it about the player: `{name}` is their name, and `{girl word|boy word}`
 *   picks by gender, for example `'{name} pays. How much is left in {her|his} purse?'`.
 * - `you` tells it to the child: `'You pay. How much is left in your purse?'`.
 *
 * `heroText` picks the form. A named line without a `{girl|boy}` choice suits every named
 * player; one with a choice falls back to `you` when the player did not say girl or boy.
 */
export function heroLine(named: string, you: string): string {
  return `${named}${SPLIT}${you}`;
}

export function isHeroLine(text: string): boolean {
  return text.includes(SPLIT);
}

/** Which form a hero line takes for these words. */
export function heroForm(text: string, hero: HeroWords): HeroForm {
  const [named] = text.split(SPLIT);
  if (!hero.name) return 'you';
  if (hero.gender) return hero.gender;
  CHOICE.lastIndex = 0;
  return CHOICE.test(named) ? 'you' : 'named';
}

/** A message with its hero line, if it is one, told for `hero`; other text passes unchanged. */
export function heroText(text: string, hero: HeroWords): string {
  if (!isHeroLine(text)) return text;
  const [named, you] = text.split(SPLIT);
  const form = heroForm(text, hero);
  if (form === 'you') return you;
  return named
    .replace(CHOICE, (_, girl: string, boy: string) => (form === 'boy' ? boy : girl))
    .replaceAll('{name}', hero.name ?? '');
}

/** Every hero line of a message table told for `hero`, as a new table of the same shape. */
export function heroTable<T extends Readonly<Record<string, string>>>(
  table: T,
  hero: HeroWords,
): T {
  let told: Record<string, string> | null = null;
  for (const [key, text] of Object.entries(table)) {
    if (!isHeroLine(text)) continue;
    told ??= { ...table };
    told[key] = heroText(text, hero);
  }
  return (told ?? table) as T;
}

/** The `{placeholders}` of a text other than `{name}`, sorted. */
function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)]
    .map(([, key]) => key)
    .filter((key) => key !== 'name')
    .sort();
}

/**
 * What is wrong with the hero lines of a message table, for specs: an empty form, a `you` form
 * that still names or picks by gender, or two forms that fill in different values.
 */
export function heroLineProblems(table: Readonly<Record<string, string>>): string[] {
  const problems: string[] = [];
  for (const [key, text] of Object.entries(table)) {
    if (!isHeroLine(text)) continue;
    const [named, you, ...rest] = text.split(SPLIT);
    if (rest.length) problems.push(`${key}: more than two forms`);
    if (!named.trim() || !you.trim()) problems.push(`${key}: an empty form`);
    const picks = (form: string) => /\{[^{}|]*\|[^{}|]*\}/.test(form);
    if (you.includes('{name}') || picks(you)) {
      problems.push(`${key}: the you form names or picks by gender`);
    }
    if (placeholders(named).join() !== placeholders(you).join()) {
      problems.push(`${key}: the forms fill in different values`);
    }
  }
  return problems;
}
