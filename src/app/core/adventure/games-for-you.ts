import type { Chapter, Level, Progress, World } from '../catalog';
import { seeded, seedOf } from '../random';
import { type AdventureLevel, levelYear } from './level-years';
import { childYear, nextSteps } from './plan-adventure';

/** A game on Home's shelf, and the level a tap on it opens. */
export interface GameForYou {
  readonly world: World;
  readonly chapter: Chapter;
  readonly level: Level;
  /** Played before, or a game they have never tried. */
  readonly kind: 'on' | 'new';
}

export interface GamesForYouInput {
  readonly catalog: readonly World[];
  readonly progress: Progress;
  /** Levels of the last rounds, the newest first. */
  readonly played: readonly string[];
  /** The school year the child's age suggests (`ageYear`). */
  readonly start: number;
  /** Games that are on the page already, in today's adventure: they are no news. */
  readonly today: readonly string[];
  /** The day and the child: another day brings other new games. */
  readonly seed: string;
}

/** Tiles on the shelf: two columns on a phone, four on a tablet, no row half empty. */
export const SHELF = 8;
/** So many of them at most go on with a game, so that there is always something new too. */
export const GO_ON = 4;
/** Another game from a world that is on the shelf already waits behind the first from another one. */
const SAME_WORLD = 0.6;
/** How far luck moves a new game up or down the list, in school years. */
const LUCK = 0.8;

/** A new game starts at its beginning, where it explains itself, unless that is this far below. */
const TOO_EASY = 1.2;

interface Entry extends AdventureLevel {
  readonly world: World;
  readonly chapter: Chapter;
  readonly level: Level;
}

/**
 * The few games Home shows this child: the ones they played last, then new ones that fit what
 * they can do. Everything else is one tap away on the games map. Pure: the same input gives the
 * same shelf, and playing one of the games does not shuffle the others.
 */
export function gamesForYou(input: GamesForYouInput): readonly GameForYou[] {
  const { catalog, progress, start } = input;
  const stars = progress.stars ?? {};
  const completed = new Set(progress.completed ?? []);
  const entries = catalog.flatMap((world) =>
    world.chapters.flatMap((chapter) =>
      chapter.levels
        .filter((level) => !level.playtest)
        .map((level): Entry => ({
          id: level.id,
          game: chapter.id,
          year: levelYear(chapter, level),
          world,
          chapter,
          level,
        })),
    ),
  );
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const done = (entry: AdventureLevel) => completed.has(entry.id) || entry.id in stars;

  // The games played last, then those with progress from before rounds were written down.
  const last = new Map<string, Entry>();
  const remember = (entry: Entry | undefined) => {
    if (entry && !last.has(entry.game)) last.set(entry.game, entry);
  };
  for (const id of input.played) remember(byId.get(id));
  for (const id of [...completed].reverse()) remember(byId.get(id));
  for (const entry of entries) if (done(entry)) remember(entry);
  const goOn = [...last.values()].map((entry) => nextOf(entry, entries, stars, done));

  // The school book is followed page by page, and has a place of its own in the menu.
  const fresh = entries.filter(
    ({ game, world }) => !last.has(game) && !input.today.includes(game) && world.id !== 'school',
  );
  const year = childYear({ levels: entries, stars, start });
  const left = (nextSteps(fresh, () => false, year) as readonly Entry[]).map((entry) => ({
    entry,
    cost: Math.abs(entry.year - year) + LUCK * seeded(seedOf(input.seed + entry.game))(),
  }));
  const news: Entry[] = [];
  const room = SHELF - Math.min(GO_ON, goOn.length);
  // A game that was new this morning and is played now still counts for its world.
  const shown = goOn.slice(0, GO_ON);
  while (news.length < room && left.length) {
    const price = ({ entry, cost }: (typeof left)[number]) =>
      cost + SAME_WORLD * [...shown, ...news].filter(({ world }) => world === entry.world).length;
    const best = left.reduce((a, b) => (price(b) < price(a) ? b : a));
    const first = fresh.find(({ game }) => game === best.entry.game)!;
    news.push(first.year >= year - TOO_EASY ? first : best.entry);
    left.splice(left.indexOf(best), 1);
  }
  const tile = (kind: GameForYou['kind']) => (entry: Entry) => ({
    world: entry.world,
    chapter: entry.chapter,
    level: entry.level,
    kind,
  });
  return [...goOn.slice(0, SHELF - news.length).map(tile('on')), ...news.map(tile('new'))];
}

/** Where a game goes on: the same level until it went well, then the next one still open. */
function nextOf(
  last: Entry,
  entries: readonly Entry[],
  stars: Readonly<Record<string, number>>,
  done: (entry: Entry) => boolean,
): Entry {
  if ((stars[last.id] ?? 0) < 2) return last;
  const game = entries.filter((entry) => entry.game === last.game);
  const later = game.slice(game.indexOf(last) + 1);
  return (
    later.find((entry) => !done(entry)) ??
    game.find((entry) => !done(entry)) ??
    game.find((entry) => (stars[entry.id] ?? 0) < 3) ??
    last
  );
}
