import type { Locale } from '../../core/messages';
import { randomInt, shuffle, type Random } from '../../core/random';
import type { LengthAsk } from './clock-stages';

/**
 * How long something lasts, in minutes and in hours: 90 minutes is an hour and a half. Pure
 * rules for the Clock Tower's "Minutes to hours" level.
 */

const HOUR = 60;

/** Lengths with a name of their own: quarters of an hour up to two hours. */
export const NAMED_LENGTHS = [15, 30, 45, 60, 75, 90, 105, 120] as const;
/** Lengths that go over the hour, for splitting into hours and minutes and back again. */
const SPLIT_LENGTHS = [65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 120, 125, 130, 140, 150] as const;
/** Lengths an event lasts when the child sets the clock to its end. */
const LASTING_LENGTHS = [75, 90, 105, 120, 135, 150] as const;

export function randomLength(ask: LengthAsk | 'set', random: Random): number {
  const pool: readonly number[] =
    ask === 'words' ? NAMED_LENGTHS.slice(2) : ask === 'set' ? LASTING_LENGTHS : SPLIT_LENGTHS;
  // Whole hours need no minutes, so they are no use for "hours and minutes to minutes".
  const usable = ask === 'minutes' ? pool.filter((length) => length % HOUR) : pool;
  return usable[randomInt(random, 0, usable.length - 1)]!;
}

export function lengthParts(length: number): { readonly hours: number; readonly minutes: number } {
  return { hours: Math.floor(length / HOUR), minutes: length % HOUR };
}

const WORDS: Readonly<Record<Locale, readonly string[]>> = {
  en: [
    'a quarter of an hour',
    'half an hour',
    'three quarters of an hour',
    'one hour',
    'an hour and a quarter',
    'an hour and a half',
    'an hour and three quarters',
    'two hours',
  ],
  de: [
    'eine Viertelstunde',
    'eine halbe Stunde',
    // The soft hyphen lets a narrow button break the word.
    'eine Dreiviertel\u00ADstunde',
    'eine Stunde',
    'eineinviertel Stunden',
    'eineinhalb Stunden',
    'eindreiviertel Stunden',
    'zwei Stunden',
  ],
  es: [
    'un cuarto de hora',
    'media hora',
    'tres cuartos de hora',
    'una hora',
    'una hora y cuarto',
    'una hora y media',
    'una hora y tres cuartos',
    'dos horas',
  ],
  fr: [
    'un quart d’heure',
    'une demi-heure',
    'trois quarts d’heure',
    'une heure',
    'une heure et quart',
    'une heure et demie',
    'une heure trois quarts',
    'deux heures',
  ],
};

/** The name of a length on a quarter of an hour, up to two hours. */
export function lengthWords(locale: Locale, length: number): string {
  return WORDS[locale][NAMED_LENGTHS.indexOf(length as (typeof NAMED_LENGTHS)[number])] ?? '';
}

/** Three names to pick from: the right one and two a quarter, a half or a whole hour away. */
export function lengthChoices(length: number, random: Random): number[] {
  const near = [15, -15, 30, -30, 60, -60]
    .map((step) => length + step)
    .filter((other) => (NAMED_LENGTHS as readonly number[]).includes(other));
  return shuffle(random, [length, ...shuffle(random, near).slice(0, 2)]);
}

/**
 * - `hundred`: an hour taken for 100 minutes (1 h 20 min as 120, or 120 min as 1 h 20);
 * - `off`: anything else.
 */
export type LengthResult = 'right' | 'hundred' | 'off';

/** Minutes typed for a length shown in hours and minutes. */
export function checkMinutes(length: number, typed: number): LengthResult {
  if (typed === length) return 'right';
  const { hours, minutes } = lengthParts(length);
  return typed === hours * 100 + minutes ? 'hundred' : 'off';
}

/** Hours and minutes typed for a length shown in minutes. 60 minutes more or less is no answer. */
export function checkHours(length: number, hours: number, minutes: number): LengthResult {
  const right = lengthParts(length);
  if (hours === right.hours && minutes === right.minutes) return 'right';
  return hours * 100 + minutes === length ? 'hundred' : 'off';
}
