import { computed, inject, Service } from '@angular/core';
import { Chapter, findLevel, Level, levelStars, WORLD_CATALOG, World } from '../../core/catalog';
import { bestFor, LEVEL_BESTS } from '../../core/level-bests';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { BookLink, chapterLinks, wallLevelOf } from '../../core/schoolbook/book-links';
import {
  lessonGameInfo,
  lessonGameLink,
  LessonGameInfo,
  suggestedGame,
} from '../../core/schoolbook/lesson-games';
import {
  levelPosition,
  levels as wallLevels,
  rulesFor,
  WallLevel,
} from '../number-wall/number-wall';
import { NumberWallStore } from '../number-wall/number-wall-store';

/** One level as a card on the hub: everything the template shows, worked out up front. */
export interface LevelCard {
  /** The element id, which old bookmarks, games and completion link to. */
  readonly id: string;
  readonly level: Level;
  readonly link: readonly string[];
  readonly query: Readonly<Record<string, number>> | null;
  /** Position in the game's list of levels, easiest first. */
  readonly number: number;
  readonly example: string;
  readonly title: MessageKey;
  readonly help: MessageKey;
  /** Castle stages show their number range instead of a help line. */
  readonly upTo?: number;
  /** School-book lessons show their book pages instead. */
  readonly pages?: string;
  /** School-book lessons: the game the card plays, shown as its emblem. */
  readonly game?: LessonGameInfo;
  readonly stars: number;
  readonly best: number;
  readonly state: 'mastered' | 'completed' | null;
  readonly recommended: boolean;
  /** The castle's wave campaign, shown as a wide card of its own. */
  readonly hero: boolean;
  /** A school-book chapter's link to another game's level: that game, named on the card. */
  readonly otherGame?: Chapter;
}
/** A topic inside a game, like "Adding" or "Times tables", with its levels in order. */
export interface Topic {
  readonly key: MessageKey;
  /** Element id prefix for the tab and its panel. */
  readonly id: string;
  readonly cards: readonly LevelCard[];
  /** Other games' levels that practise this school-book chapter's pages, after its lessons. */
  readonly stars: number;
  readonly maxStars: number;
}
/** One section per game, in catalog order, with the world it belongs to. */
export interface GameEntry {
  readonly world: World;
  readonly chapter: Chapter;
  readonly topics: readonly Topic[];
}
/**
 * Every game with its topics and level cards, with the player's stars and bests worked in. The
 * games map and the games list both draw these, so they can never disagree.
 */
@Service()
export class GameCards {
  private readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  private readonly catalog = inject(WORLD_CATALOG);
  private readonly bests = inject(LEVEL_BESTS);
  private readonly walls = inject(NumberWallStore);
  private readonly nextId = computed(() => this.p.next()?.id);
  /** Every game but the school book. */
  readonly games = computed(() => this.entries(false));
  /** The school book on its own. */
  readonly book = computed(() => this.entries(true));

  private entries(book: boolean): readonly GameEntry[] {
    return this.catalog
      .filter((world) => (world.id === 'school') === book)
      .flatMap((world) =>
        world.chapters.map((chapter) => ({ world, chapter, topics: this.topicsOf(chapter) })),
      );
  }

  private topicsOf(chapter: Chapter): readonly Topic[] {
    const cards =
      chapter.levels[0]?.format === 'number-wall'
        ? this.wallCards(chapter.levels[0])
        : chapter.levels.map((level, index) => this.card(level, index));
    const topics: { key: MessageKey; cards: LevelCard[] }[] = [];
    for (const card of cards) {
      const key = card.level.group ?? chapter.title;
      const topic = topics.find((entry) => entry.key === key);
      if (topic) topic.cards.push(card);
      else topics.push({ key, cards: [card] });
    }
    return topics.map((topic) => {
      // A school-book chapter is one list in book order: its lessons and the other games'
      // levels for the same pages side by side, each card showing its game.
      const cards = [...topic.cards, ...this.linkCards(topic.key)].sort(
        (a, b) => bookPage(a) - bookPage(b),
      );
      return {
        ...topic,
        cards,
        id: `${chapter.id}-${topic.key}`,
        stars: cards.reduce((sum, card) => sum + card.stars, 0),
        maxStars: cards.length * 3,
      };
    });
  }
  private card(level: Level, index: number): LevelCard {
    const progress = this.p.progress();
    const mastered = progress.mastered.includes(level.id);
    return {
      id: level.id,
      level,
      link: level.pages
        ? lessonGameLink(level.id, suggestedGame(level.id))
        : ['/adventure', level.id],
      ...(level.pages ? { game: lessonGameInfo(suggestedGame(level.id)) } : {}),
      query: null,
      number: level.practice?.stage ?? index + 1,
      example: (this.example(level) ?? '').replaceAll('×', this.i.t('timesSign')),
      title: level.title,
      help: level.description,
      ...(level.pages
        ? { pages: level.pages }
        : level.practice
          ? { upTo: level.practice.max }
          : {}),
      stars: levelStars(level, progress),
      best: bestFor(this.bests, level.id),
      state: mastered ? 'mastered' : progress.completed?.includes(level.id) ? 'completed' : null,
      recommended: level.id === this.nextId(),
      hero: level.format === 'fairy-defense',
    };
  }
  /**
   * A school-book chapter's links to other games, as those levels' own cards: same link, stars
   * and best score. The element id differs, so `/games#clock-1` still lands in the clock tower,
   * and a link is never the recommendation (that stays on the game's own card).
   */
  private linkCards(topic: MessageKey): LevelCard[] {
    const chapter = /^zrChapter(\d+)$/.exec(topic);
    if (!chapter) return [];
    return chapterLinks(Number(chapter[1])).flatMap((link) => {
      const card = this.linkedCard(link);
      return card ? [card] : [];
    });
  }
  private linkedCard(link: BookLink): LevelCard | undefined {
    const wall = wallLevelOf(link.levelId);
    const found = findLevel(this.catalog, wall === undefined ? link.levelId : 'number-wall');
    if (!found) return undefined;
    const card =
      wall === undefined
        ? this.card(found.level, found.chapter.levels.indexOf(found.level))
        : this.wallCards(found.level).find((entry) => entry.query?.['level'] === wall);
    return (
      card && {
        ...card,
        id: `zr2-link-${link.levelId}`,
        pages: link.pages,
        recommended: false,
        hero: false,
        otherGame: found.chapter,
      }
    );
  }
  /** Magic walls is one catalog level holding its own list; each wall level gets a card. */
  private wallCards(wall: Level): LevelCard[] {
    const suggested = wallLevels.find((level) => !this.walls.hasStar(level)) ?? wallLevels[0];
    return wallLevels.map((level) => ({
      // Level 1 keeps the catalog id, so older links to the walls still land on a card.
      id: level === 1 ? wall.id : `${wall.id}-${level}`,
      level: { ...wall, group: rulesFor(level).group },
      link: ['/adventure', wall.id],
      query: { level },
      number: levelPosition(level),
      example: '',
      title: this.wallTitle(level),
      help: this.wallHelp(level),
      stars: this.walls.rating(level),
      best: 0,
      state: this.walls.rating(level) === 3 ? 'mastered' : null,
      recommended: wall.id === this.nextId() && level === suggested,
      hero: false,
    }));
  }
  /** The worked example a level shows on its card, when the game defines one. */
  private example(level: Level): string {
    const example = level.example;
    return typeof example === 'function'
      ? example((key, values) => this.i.t(key, values))
      : (example ?? '');
  }
  private wallTitle(level: WallLevel): MessageKey {
    return `wallLevel${level}` as MessageKey;
  }
  private wallHelp(level: WallLevel): MessageKey {
    return `wallLevel${level}Help` as MessageKey;
  }
}

/**
 * Where a card goes in its school-book chapter: a lesson where the book files it (after its
 * practice levels), another game's level at its first page ("46, 156" → 46). Cards without
 * pages keep their place.
 */
function bookPage(card: LevelCard): number {
  if (!card.otherGame && card.level.bookPage) return card.level.bookPage;
  return card.pages ? Number.parseInt(card.pages, 10) : 0;
}
