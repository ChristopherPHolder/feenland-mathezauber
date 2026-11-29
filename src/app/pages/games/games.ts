import { NgOptimizedImage, ViewportScroller } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Chapter, findLevel, Level, levelStars, WORLD_CATALOG, World } from '../../core/catalog';
import { BookLink, chapterLinks, wallLevelOf } from '../../core/schoolbook/book-links';
import { LocaleService } from '../../core/locale';
import { bestFor, LEVEL_BESTS } from '../../core/level-bests';
import { ProgressService } from '../../core/progress';
import {
  lessonGameInfo,
  lessonGameLink,
  LessonGameInfo,
  suggestedGame,
} from '../../core/schoolbook/lesson-games';
import { Emblem, Icon, StarRating } from '@feenland/ui';
import { CampaignStore } from '../fairy-defense/campaign';
import { TOTAL_WAVES } from '../fairy-defense/waves';
import {
  levelPosition,
  levels as wallLevels,
  rulesFor,
  WallLevel,
} from '../number-wall/number-wall';
import { NumberWallStore } from '../number-wall/number-wall-store';
import { MessageKey } from '../../core/messages';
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
 * The games hub: every game and every level on one page, each one tap from playing. The school
 * book is a shelf of its own: `/book` draws the same page with only the book (route data
 * `shelf: 'book'`), and the hub leaves the book out.
 * Sections carry the chapter id and level cards carry the level id, so older world and
 * chapter links, completion and the games themselves can land on the right spot.
 */
@Component({
  selector: 'app-games',
  imports: [RouterLink, Icon, NgOptimizedImage, StarRating, Emblem],
  templateUrl: './games.html',
  styleUrl: './games.css',
})
export class Games {
  protected readonly i = inject(LocaleService);
  protected readonly p = inject(ProgressService);
  private readonly catalog = inject(WORLD_CATALOG);
  protected readonly campaign = inject(CampaignStore);
  private readonly bests = inject(LEVEL_BESTS);
  protected readonly walls = inject(NumberWallStore);
  protected readonly totalWaves = TOTAL_WAVES;
  private readonly route = inject(ActivatedRoute);
  /** The games hub shows every game but the school book; the book page shows only the book. */
  protected readonly shelf: 'games' | 'book' =
    this.route.snapshot.data['shelf'] === 'book' ? 'book' : 'games';
  protected readonly nextId = computed(() => this.p.next()?.id);
  protected readonly games = computed<readonly GameEntry[]>(() =>
    this.catalog
      .filter((world) => (world.id === 'school') === (this.shelf === 'book'))
      .flatMap((world) =>
        world.chapters.map((chapter) => ({ world, chapter, topics: this.topicsOf(chapter) })),
      ),
  );
  /** The topic each game shows; until a child picks one, the topic they are working on. */
  private readonly picked = signal<Readonly<Record<string, MessageKey>>>({});
  protected readonly selected = computed(() => {
    const picked = this.picked();
    return Object.fromEntries(
      this.games().map(({ chapter, topics }) => [
        chapter.id,
        picked[chapter.id] ?? this.currentTopic(topics),
      ]),
    ) as Readonly<Record<string, MessageKey>>;
  });
  /** The game section filling most of the screen, highlighted in the jump bar. */
  protected readonly inView = signal('');

  constructor() {
    // A link to a level (`/games#crocodile-3`) opens the topic that level belongs to.
    const route = this.route;
    route.fragment
      .pipe(takeUntilDestroyed())
      .subscribe((fragment) => fragment && this.reveal(fragment));
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    // Anchor jumps land below the sticky game chips instead of under them.
    const scroller = inject(ViewportScroller);
    scroller.setOffset(() => [
      0,
      (host.querySelector<HTMLElement>('.game-jump')?.offsetHeight ?? 0) + 12,
    ]);
    destroyRef.onDestroy(() => scroller.setOffset([0, 0]));
    afterNextRender(() => {
      // The hub can finish loading after the router tried its anchor jump; if the page is still
      // at the top, jump now. A restored scroll position (going back) is left alone.
      const fragment = route.snapshot.fragment;
      if (fragment && scroller.getScrollPosition()[1] === 0) scroller.scrollToAnchor(fragment);
    });
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            this.inView.set(entry.target.id);
            // Keep the highlighted chip visible in the sideways-scrolling row.
            const row = host.querySelector<HTMLElement>('.game-jump ul');
            const chip = row?.querySelector<HTMLElement>(`a[href$="#${entry.target.id}"]`);
            if (row && chip) row.scrollTo({ left: chip.offsetLeft - row.offsetLeft - 16 });
          }
        },
        // A section counts once it crosses the band a third of the way down the screen.
        { rootMargin: '-33% 0px -66% 0px' },
      );
      host.querySelectorAll('section.game').forEach((section) => observer.observe(section));
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }
  /** Selects the topic holding the card with this id, so a deep link lands on a visible card. */
  protected reveal(cardId: string) {
    for (const { chapter, topics } of this.games()) {
      const topic = topics.find((entry) => entry.cards.some((card) => card.id === cardId));
      if (topic) this.choose(chapter.id, topic.key);
    }
  }
  protected choose(chapterId: string, topic: MessageKey) {
    this.picked.update((picked) => ({ ...picked, [chapterId]: topic }));
  }
  /** Arrow keys move along a game's topics, Home and End jump to the ends; selection follows. */
  protected onTopicKey(event: KeyboardEvent, game: GameEntry, index: number) {
    const last = game.topics.length - 1;
    const target =
      event.key === 'ArrowRight'
        ? index === last
          ? 0
          : index + 1
        : event.key === 'ArrowLeft'
          ? index === 0
            ? last
            : index - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : -1;
    if (target < 0) return;
    event.preventDefault();
    const topic = game.topics[target]!;
    this.choose(game.chapter.id, topic.key);
    const tab = (event.currentTarget as HTMLElement).parentElement?.querySelector<HTMLElement>(
      `#${topic.id}-tab`,
    );
    tab?.focus();
    // Scroll only the row of topics, never the page.
    tab?.scrollIntoView?.({
      block: 'nearest',
      inline: 'nearest',
      container: 'nearest',
    } as ScrollIntoViewOptions);
  }
  /** The topic with the recommended level, else the first with an unplayed level. */
  private currentTopic(topics: readonly Topic[]): MessageKey {
    return (
      topics.find((topic) => topic.cards.some((card) => card.recommended)) ??
      topics.find((topic) => topic.cards.some((card) => card.stars === 0 && !card.state)) ??
      topics[0]
    )?.key as MessageKey;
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
