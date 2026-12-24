import type { MessageKey } from '../messages';
import { lessonById, lessons } from './syllabus';
import { WITHOUT_CROCODILE } from './without-crocodile';

/**
 * A school-book lesson can be played in several games, so a chapter is a mix of games and not
 * one castle battle after another. Every game asks the lesson's own questions, so it still
 * keeps to what the class has learnt by the lesson's page.
 */
export type LessonGame = 'castle' | 'race' | 'duel' | 'crocodile';

export interface LessonGameInfo {
  readonly game: LessonGame;
  /** The game's catalog chapter id, for its emblem. */
  readonly chapter: string;
  readonly title: MessageKey;
  /** The game can already play lessons. */
  readonly ready: boolean;
}

export const LESSON_GAMES: readonly LessonGameInfo[] = [
  { game: 'castle', chapter: 'friends-of-ten', title: 'fairyCastle', ready: true },
  { game: 'race', chapter: 'unicorn-race', title: 'raceChapter', ready: true },
  { game: 'duel', chapter: 'dragon-duel', title: 'duelChapter', ready: false },
  { game: 'crocodile', chapter: 'compare-crocodile', title: 'crocodileChapter', ready: true },
];

/** The game's emblem and name. */
export function lessonGameInfo(game: LessonGame): LessonGameInfo {
  return LESSON_GAMES.find((entry) => entry.game === game)!;
}

/** Where a lesson is played in a game: `/lesson/zr2-31/race`. The castle keeps `/adventure/zr2-31`. */
export function lessonGameLink(id: string, game: LessonGame): readonly string[] {
  return game === 'castle' ? ['/adventure', id] : ['/lesson', id, game];
}

/** The lesson id in a route parameter, when the route is a school-book lesson. */
export function isLessonId(id: string | null | undefined): id is string {
  return !!lessonById(id);
}

/** The games a lesson can be played in, the castle first. */
export function lessonGames(id: string): readonly LessonGameInfo[] {
  return LESSON_GAMES.filter(
    (entry) => entry.ready && (entry.game !== 'crocodile' || !WITHOUT_CROCODILE.has(id)),
  );
}

/**
 * The game a lesson's card suggests. It changes from lesson to lesson, so a chapter plays as a
 * mix: castle, race, duel, crocodile, and round again.
 */
export function suggestedGame(id: string): LessonGame {
  const games = lessonGames(id);
  const index = lessons.findIndex((lesson) => lesson.id === id);
  return games[Math.max(0, index) % games.length]?.game ?? 'castle';
}
