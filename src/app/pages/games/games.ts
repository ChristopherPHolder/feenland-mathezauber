import { NgOptimizedImage, NgTemplateOutlet, ViewportScroller } from '@angular/common';
import { afterNextRender, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import type { World } from '../../core/catalog';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { Emblem, Icon, StarRating } from '@feenland/ui';
import { CampaignStore } from '../fairy-defense/campaign';
import { TOTAL_WAVES } from '../fairy-defense/waves';
import { GameCards, GameEntry, Topic } from './game-cards';
import { GamesViewChoice } from './games-view-choice';
import { mapText } from './map/map-messages';
import { togetherText } from '../../core/together';
import { TogetherPicture } from '../../shared/together-picture';

/**
 * The games as a list: a row per game, world by world, whose levels open on a tap. The school
 * book is a shelf of its own: `/book` draws the same page with only the book (route data
 * `shelf: 'book'`), and the hub leaves the book out.
 * Sections carry the chapter id and level cards carry the level id, so older world and
 * chapter links, completion and the games themselves can land on the right spot.
 */
@Component({
  selector: 'app-games',
  imports: [
    RouterLink,
    Icon,
    NgOptimizedImage,
    NgTemplateOutlet,
    StarRating,
    Emblem,
    TogetherPicture,
  ],
  templateUrl: './games.html',
  styleUrl: './games.css',
})
export class Games {
  protected readonly i = inject(LocaleService);
  private readonly cards = inject(GameCards);
  protected readonly choice = inject(GamesViewChoice);
  protected readonly mapLabel = computed(() => mapText(this.i.locale(), 'map'));
  protected readonly togetherLabel = computed(() => togetherText(this.i.locale(), 'title'));
  protected readonly campaign = inject(CampaignStore);
  protected readonly totalWaves = TOTAL_WAVES;
  private readonly route = inject(ActivatedRoute);
  /** The games hub shows every game but the school book; the book page shows only the book. */
  protected readonly shelf: 'games' | 'book' =
    this.route.snapshot.data['shelf'] === 'book' ? 'book' : 'games';
  protected readonly games = this.shelf === 'book' ? this.cards.book : this.cards.games;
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
  /** The list, world by world, each game with what a closed row says about it. */
  protected readonly worlds = computed(() => {
    const shelves: { world: World; games: (GameEntry & { levels: number; stars: number })[] }[] =
      [];
    for (const game of this.games()) {
      const cards = game.topics.flatMap((topic) => topic.cards);
      const row = {
        ...game,
        levels: cards.length,
        stars: cards.reduce((sum, card) => sum + card.stars, 0),
      };
      const shelf = shelves.find(({ world }) => world === game.world);
      if (shelf) shelf.games.push(row);
      else shelves.push({ world: game.world, games: [row] });
    }
    return shelves;
  });
  /** Games whose levels show. Opening one leaves the others alone, so nothing jumps away. */
  protected readonly opened = signal<ReadonlySet<string>>(new Set());

  constructor() {
    // A link to a level (`/games#crocodile-3`) opens the topic that level belongs to.
    const route = this.route;
    route.fragment
      .pipe(takeUntilDestroyed())
      .subscribe((fragment) => fragment && this.reveal(fragment));
    const scroller = inject(ViewportScroller);
    // A little air above the row or card a link lands on.
    scroller.setOffset([0, 24]);
    inject(DestroyRef).onDestroy(() => scroller.setOffset([0, 0]));
    afterNextRender(() => {
      // The hub can finish loading after the router tried its anchor jump; if the page is still
      // at the top, jump now. A restored scroll position (going back) is left alone.
      const fragment = route.snapshot.fragment;
      if (fragment && scroller.getScrollPosition()[1] === 0) scroller.scrollToAnchor(fragment);
    });
  }
  /** Opens the game with this id, or the game and topic of the card with this id. */
  protected reveal(id: string) {
    for (const { chapter, topics } of this.games()) {
      const topic = topics.find((entry) => entry.cards.some((card) => card.id === id));
      if (topic) this.choose(chapter.id, topic.key);
      if (topic || chapter.id === id)
        this.opened.update((opened) => new Set([...opened, chapter.id]));
    }
  }
  protected toggle(chapterId: string) {
    this.opened.update((opened) => {
      const next = new Set(opened);
      if (!next.delete(chapterId)) next.add(chapterId);
      return next;
    });
  }
  /** A template's context is untyped. */
  protected asGame(game: GameEntry): GameEntry {
    return game;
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
}
