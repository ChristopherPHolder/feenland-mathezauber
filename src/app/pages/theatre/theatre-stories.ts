import { french } from '../../core/french';
import type { Locale } from '../../core/messages';
import type { StoryNumbers, Told } from './theatre-rounds';
import type { PlayId } from './theatre-plays';
import { storiesDe } from './theatre-stories-de';
import { storiesEn } from './theatre-stories-en';
import { storiesEs } from './theatre-stories-es';
import { storiesFr } from './theatre-stories-fr';
import { sumValue } from './theatre-sums';

/** Every play's sentences: those that are acted, then the question, then the ending. */
export type StoryLines = Readonly<
  Record<
    PlayId,
    | readonly [string, string, string, string]
    // Stories in which two things happen, or with a number too many, have one sentence more.
    | readonly [string, string, string, string, string]
  >
>;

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

/** A story's sentences with its numbers in them. */
export function storyText(locale: Locale, story: Told): StoryText {
  const values: StoryNumbers & { readonly n: number } = {
    ...story.numbers,
    n: sumValue(story.sum),
  };
  const told = STORIES[locale][story.play].map((line) =>
    line.replace(/\{([abcxn])\}/g, (_, name: keyof typeof values) => `${values[name]}`),
  );
  return { lines: told.slice(0, -2), question: told.at(-2)!, ending: told.at(-1)! };
}
