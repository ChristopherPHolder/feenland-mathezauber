import type { Locale } from '../../core/messages';
import type { CalendarDate, Month, Season, Weekday } from './calendar-dates';

/**
 * How each language writes weekdays, months, seasons, dates and "the 3rd". All in this one place.
 *
 * German has the Austrian "Jänner", like the class's book. Weekdays and months are lower case in
 * Spanish and French and upper case in German and English. Dates are "17 March", "17. März",
 * "17 de marzo" and "17 mars", with "1er" for the first in French.
 */
interface Names {
  readonly weekdays: readonly string[];
  /** The heads over the columns of a month's page. */
  readonly short: readonly string[];
  readonly months: readonly string[];
  readonly seasons: Readonly<Record<Season, string>>;
  /** 1st to 12th, as they stand before "month" or a weekday (all masculine where that counts). */
  readonly nth: readonly string[];
}

const NAMES: Readonly<Record<Locale, Names>> = {
  en: {
    weekdays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    short: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    months: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ],
    seasons: { spring: 'spring', summer: 'summer', autumn: 'autumn', winter: 'winter' },
    nth: ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'],
  },
  de: {
    weekdays: ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'],
    short: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
    months: [
      'Jänner',
      'Februar',
      'März',
      'April',
      'Mai',
      'Juni',
      'Juli',
      'August',
      'September',
      'Oktober',
      'November',
      'Dezember',
    ],
    seasons: { spring: 'Frühling', summer: 'Sommer', autumn: 'Herbst', winter: 'Winter' },
    nth: ['1.', '2.', '3.', '4.', '5.', '6.', '7.', '8.', '9.', '10.', '11.', '12.'],
  },
  es: {
    weekdays: ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'],
    short: ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'],
    months: [
      'enero',
      'febrero',
      'marzo',
      'abril',
      'mayo',
      'junio',
      'julio',
      'agosto',
      'septiembre',
      'octubre',
      'noviembre',
      'diciembre',
    ],
    seasons: { spring: 'primavera', summer: 'verano', autumn: 'otoño', winter: 'invierno' },
    nth: [
      'primer',
      'segundo',
      'tercer',
      'cuarto',
      'quinto',
      'sexto',
      'séptimo',
      'octavo',
      'noveno',
      'décimo',
      'undécimo',
      'duodécimo',
    ],
  },
  fr: {
    weekdays: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'],
    short: ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'],
    months: [
      'janvier',
      'février',
      'mars',
      'avril',
      'mai',
      'juin',
      'juillet',
      'août',
      'septembre',
      'octobre',
      'novembre',
      'décembre',
    ],
    seasons: { spring: 'printemps', summer: 'été', autumn: 'automne', winter: 'hiver' },
    nth: ['1er', '2e', '3e', '4e', '5e', '6e', '7e', '8e', '9e', '10e', '11e', '12e'],
  },
};

export const weekdayName = (locale: Locale, weekday: Weekday): string =>
  NAMES[locale].weekdays[weekday - 1]!;
export const shortWeekday = (locale: Locale, weekday: Weekday): string =>
  NAMES[locale].short[weekday - 1]!;
export const monthName = (locale: Locale, month: Month): string => NAMES[locale].months[month - 1]!;
export const seasonName = (locale: Locale, season: Season): string => NAMES[locale].seasons[season];
export const nthName = (locale: Locale, nth: number): string => NAMES[locale].nth[nth - 1]!;

/**
 * A season with its article, as it stands after "after" and "before": "nach dem Herbst",
 * "tras el otoño", "après l’automne".
 */
const THE_SEASON: Readonly<Record<Locale, Readonly<Record<Season, string>>>> = {
  en: NAMES.en.seasons,
  de: {
    spring: 'dem Frühling',
    summer: 'dem Sommer',
    autumn: 'dem Herbst',
    winter: 'dem Winter',
  },
  es: { spring: 'la primavera', summer: 'el verano', autumn: 'el otoño', winter: 'el invierno' },
  fr: { spring: 'le printemps', summer: 'l’été', autumn: 'l’automne', winter: 'l’hiver' },
};
export const theSeason = (locale: Locale, season: Season): string => THE_SEASON[locale][season];

type DayAndMonth = Pick<CalendarDate, 'month' | 'day'>;

/** "17 March", "17. März", "17 de marzo", "17 mars". Also a date that is in no calendar. */
export function dateName(locale: Locale, { month, day }: DayAndMonth): string {
  const name = monthName(locale, month);
  switch (locale) {
    case 'de':
      return `${day}. ${name}`;
    case 'es':
      return `${day} de ${name}`;
    case 'fr':
      return `${day === 1 ? '1er' : day} ${name}`;
    default:
      return `${day} ${name}`;
  }
}

/** A date in numbers, the day first: "5/11", and "5. 11." in German. */
export const digitsName = (locale: Locale, { month, day }: DayAndMonth): string =>
  locale === 'de' ? `${day}.\u00a0${month}.` : `${day}/${month}`;

/** "Wednesday, 17 March": what a door says that has just been opened. */
export function fullDate(locale: Locale, date: DayAndMonth, weekday: Weekday): string {
  const name = weekdayName(locale, weekday);
  return `${name}${locale === 'fr' ? '' : ','} ${dateName(locale, date)}`;
}

/** The sign over a month's page: "March 2027", "marzo de 2027". */
export function pageName(locale: Locale, { year, month }: Pick<CalendarDate, 'year' | 'month'>) {
  return `${monthName(locale, month)}${locale === 'es' ? ' de' : ''} ${year}`;
}

/** Keeps the number and the word of a date or an amount on one line: "17 March", "3-mal". */
export const whole = (text: string) =>
  text.replace(/(\d\.?) (?=\p{L})/gu, '$1\u00a0').replace(/(\d-)(?=\p{L})/gu, '$1\u2060');
