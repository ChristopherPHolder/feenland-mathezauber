import { french } from '../../core/french';
import type { Locale } from '../../core/messages';
import type { Told } from './theatre-rounds';
import { answerOf, type PlayId } from './theatre-plays';
import { asksDe, storiesDe } from './theatre-stories-de';
import { asksEn, storiesEn } from './theatre-stories-en';
import { asksEs, storiesEs } from './theatre-stories-es';
import { asksFr, storiesFr } from './theatre-stories-fr';

/** Every play's sentences: those that are acted, then the question, then the ending. */
export type StoryLines = Readonly<
  Record<
    PlayId,
    | readonly [string, string, string, string]
    // Stories in which two things happen, or with a number too many, have one sentence more.
    | readonly [string, string, string, string, string]
  >
>;

/** Questions that stand on cards of their own, by the play they belong to. */
export interface AskLines {
  /** Beside "how many more" and "how many together": one the story says nothing about. */
  readonly odd: Readonly<Partial<Record<PlayId, string>>>;
  /** The sentence with the missing number, the question that finds it, and two that do not. */
  readonly gaps: Readonly<Partial<Record<PlayId, readonly [string, string, string, string]>>>;
}

export const ASKS: Readonly<Record<Locale, AskLines>> = {
  en: asksEn,
  de: asksDe,
  es: asksEs,
  fr: french(asksFr),
};

export const STORIES: Readonly<Record<Locale, StoryLines>> = {
  en: storiesEn,
  de: storiesDe,
  es: storiesEs,
  fr: french(storiesFr),
};

export interface StoryText {
  /** One sentence for each thing the puppets act. */
  readonly lines: readonly string[];
  readonly question: string;
  /** What is true at the end; it names the answer, so it shows only once the child found it. */
  readonly ending: string;
}

/** A story's sentences with its numbers in them; `found` once a missing number is known. */
export function storyText(locale: Locale, story: Told, found = false): StoryText {
  const values: Readonly<Record<string, number | undefined>> = {
    ...story.numbers,
    n: answerOf(story),
  };
  const told = STORIES[locale][story.play].map((line) => filled(line, values));
  const gap = found ? ASKS[locale].gaps[story.play] : undefined;
  const lines = told.slice(0, -2);
  return {
    lines: gap ? [...lines.slice(0, -1), filled(gap[0], values)] : lines,
    question: told.at(-2)!,
    ending: told.at(-1)!,
  };
}

const filled = (line: string, values: Readonly<Record<string, number | undefined>>) =>
  line.replace(/\{([abcxn])\}/g, (_, name: string) => `${values[name]}`);
