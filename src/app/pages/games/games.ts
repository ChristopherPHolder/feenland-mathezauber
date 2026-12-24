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
 * The games hub: every game and every level on one page, each one tap from playing. The school
 * book is a shelf of its own: `/book` draws the same page with only the book (route data
 * `shelf: 'book'`), and the hub leaves the book out.
 * Sections carry the chapter id and level cards carry the level id, so older world and
 * chapter links, completion and the games themselves can land on the right spot.
 */
@Component({
  selector: 'app-games',
  imports: [RouterLink, Icon, NgOptimizedImage, StarRating, Emblem, TogetherPicture],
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
}
