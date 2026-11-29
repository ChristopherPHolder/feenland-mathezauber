import { InjectionToken } from '@angular/core';
import type { PracticeConfig } from './practice';
import { MessageKey } from './messages';
/** A message in the child's language; the games hub passes `LocaleService.t`. */
export type Translate = (key: MessageKey, values?: Record<string, string | number>) => string;

export interface Level {
  readonly practice?: PracticeConfig;
  /**
   * The worked example on the level's card in the games hub: plain text, or built from the
   * child's language when it holds words or a division sign.
   */
  readonly example?: string | ((t: Translate) => string);
  readonly description: MessageKey;
  readonly id: string;
  readonly title: MessageKey;
  readonly skills: readonly string[];
  readonly format: string;
  readonly playtest?: boolean;
  /** The topic this level belongs to inside its game, like "Adding" or "Times tables". */
  readonly group?: MessageKey;
  /** School-book lessons: the book pages they follow, like "31–32". */
  readonly pages?: string;
  /** School-book lessons: the book page their card is filed at (see `Lesson.bookPage`). */
  readonly bookPage?: number;
}
/** A chapter is one game: its levels are the game's selectable levels. */
export interface Chapter {
  readonly title: MessageKey;
  readonly description: MessageKey;
  readonly id: string;
  readonly emblem: string;
  readonly levels: readonly Level[];
}
export interface World {
  readonly id: string;
  readonly title: MessageKey;
  readonly chapters: readonly Chapter[];
  readonly description: MessageKey;
  readonly emblem: string;
  readonly color: string;
  readonly ground: string;
}
export interface Progress {
  readonly completed?: readonly string[];
  readonly stars?: Readonly<Record<string, number>>;
  readonly version: 1;
  readonly mastered: readonly string[];
  readonly chapters: readonly string[];
  readonly explored: readonly string[];
}
export const emptyProgress: Progress = { version: 1, mastered: [], chapters: [], explored: [] };
/**
 * Every level is open from the first visit. A level is `completed` once a result was
 * recorded for it; nothing is ever locked, so the only other state is `open`.
 */
export type ContentState = 'open' | 'completed';
export function levelState(level: Level, progress: Progress): ContentState {
  return progress.mastered.includes(level.id) || progress.completed?.includes(level.id)
    ? 'completed'
    : 'open';
}
/** Best stars recorded for a level, 0 when it has never been played. */
export function levelStars(level: Level, progress: Progress): number {
  return progress.stars?.[level.id] ?? 0;
}
/** The recommendation: the first unplayed level, else the first played level not yet mastered. */
export function nextLevel(catalog: readonly World[], progress: Progress): Level | undefined {
  const levels = catalog
    .flatMap((world) => world.chapters)
    .flatMap((chapter) => chapter.levels)
    .filter((level) => !level.playtest);
  return (
    levels.find((level) => levelState(level, progress) === 'open') ??
    levels.find((level) => !progress.mastered.includes(level.id))
  );
}
/** The level a game's Play button opens: its first unmastered level, else its first level. */
export function entryLevel(chapter: Chapter, progress: Progress): Level | undefined {
  return chapter.levels.find((level) => !progress.mastered.includes(level.id)) ?? chapter.levels[0];
}
export function parseProgress(value: unknown): Progress {
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1)
    return emptyProgress;
  const strings = (key: string): string[] =>
    key in value && Array.isArray((value as Record<string, unknown>)[key])
      ? [
          ...new Set(
            ((value as Record<string, unknown>)[key] as unknown[]).filter(
              (id): id is string => typeof id === 'string',
            ),
          ),
        ]
      : [];
  const rawStars = 'stars' in value ? value.stars : undefined;
  const stars =
    rawStars && typeof rawStars === 'object' && !Array.isArray(rawStars)
      ? Object.fromEntries(
          Object.entries(rawStars).filter(
            ([, score]) =>
              typeof score === 'number' && Number.isInteger(score) && score >= 0 && score <= 3,
          ),
        )
      : {};
  return {
    version: 1,
    ...('completed' in value ? { completed: strings('completed') } : {}),
    ...('stars' in value ? { stars } : {}),
    mastered: strings('mastered'),
    chapters: strings('chapters'),
    explored: strings('explored'),
  };
}

/**
 * Every world, chapter and level the app offers. The games own their level lists, so the
 * catalog is assembled above them in `app/game-catalog.ts` and provided in `app.config.ts`;
 * core reads it only through this token and never imports a game.
 */
export const WORLD_CATALOG = new InjectionToken<readonly World[]>('World catalog');
export function findLevel(catalog: readonly World[], id: string | null) {
  for (const world of catalog)
    for (const chapter of world.chapters) {
      const level = chapter.levels.find((level) => level.id === id);
      if (level) return { world, chapter, level };
    }
  return undefined;
}
