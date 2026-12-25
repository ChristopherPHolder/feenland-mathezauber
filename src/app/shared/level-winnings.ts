import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Emblem, WinningsAward, WinningsDialog } from '@feenland/ui';
import { adventureText } from '../core/adventure/adventure-messages';
import { AdventureStore } from '../core/adventure/adventure-store';
import { findLevel, WORLD_CATALOG } from '../core/catalog';
import { CompletionService } from '../core/completion';
import { dragonById } from '../core/dragons/dragons';
import { HatcheryStore } from '../core/dragons/hatchery-store';
import { FactMemory } from '../core/facts/fact-memory';
import { factText } from '../core/facts/fact-messages';
import { LocaleService } from '../core/locale';
import { localQuestion, questionWords } from '../core/practice';
import { ProgressService } from '../core/progress';
import { BookTrail } from '../core/schoolbook/book-trail';
import { playerText } from '../core/players/player-messages';
import { valleyCardText } from '../core/valley/valley-card';
import { TripStore } from '../core/valley/trip-store';
import { ValleyStore } from '../core/valley/valley-store';
import { VoyageStore } from '../core/valley/voyage-store';
import { Players } from '../core/players/players';

/**
 * Shows how the level went the moment a game's finish card appears: the stars won and not
 * won, and the awards (completed, mastery, the game's chapter award, facts that turned to gold).
 * Put it inside the finish
 * card, which only renders once the game has recorded its result:
 *
 *     <app-level-winnings [levelId]="levelId()" />
 *
 * It only opens for a result just recorded for that level, so a round that could not be
 * saved shows nothing rather than an older result. Closing it hands focus back to the card.
 *
 * A game played from the school book leads on instead: its button goes to the book's next card
 * (or back to the book after the chapter's last), and a second button stays on the finish card.
 * A stop of today's adventure does the same: back to the trail, or straight to the page of the
 * story its last stop found.
 */
@Component({
  selector: 'app-level-winnings',
  imports: [WinningsDialog, Emblem, RouterLink],
  template: `@if (open() && result(); as result) {
    <ui-winnings-dialog
      [heading]="i.t('wellDone')"
      [subheading]="subheading()"
      [won]="players.trying() && result.stars !== undefined ? 0 : (result.stars ?? null)"
      [starsLabel]="starsLabel()"
      [awards]="players.trying() ? [] : awards()"
      [goLabel]="goLabel()"
      [stayLabel]="book.onward() || stop() ? i.t('bookStay') : ''"
      (done)="goOn()"
      (stay)="close()"
    >
      @if (context(); as context) {
        <p uiWinningsGame class="game-name" [style.--world-color]="context.world.color">
          <ui-emblem [id]="context.chapter.id" [fallback]="context.chapter.emblem" />{{
            i.t(context.chapter.title)
          }}
        </p>
      }
      @if (seeds(); as n) {
        <p uiWinningsGame class="seeds">
          <span aria-hidden="true">🌱</span
          ><a routerLink="/valley">{{ valleyText(i.locale(), 'won', '+' + i.format(n)) }}</a>
        </p>
      }
      @if (home(); as name) {
        <p uiWinningsGame class="seeds">
          <span aria-hidden="true">💌</span
          ><a routerLink="/valley">{{ valleyText(i.locale(), 'back', name) }}</a>
        </p>
      }
      @if (seeds() && voyage.ready()) {
        <p uiWinningsGame class="seeds">
          <span aria-hidden="true">⛵</span
          ><a routerLink="/valley">{{ valleyText(i.locale(), 'ship') }}</a>
        </p>
      }
      @if (players.trying()) {
        <p uiWinningsGame class="not-kept">
          {{ notKept() }}
          <a routerLink="/start/new">{{ makePlayer() }}</a>
        </p>
      }
    </ui-winnings-dialog>
  }`,
  styles: `
    :host {
      display: contents;
    }
    .game-name {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      margin: 0 0 4px;
      font-size: 16px;
      font-weight: 600;
      color: var(--world-color);
    }
    .game-name ui-emblem {
      font-size: 28px;
    }
    .seeds {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      margin: 0 0 6px;
      font-size: 16px;
    }
    .seeds a {
      padding: 10px 0;
      font-weight: 600;
      color: var(--success-strong);
    }
    .not-kept {
      margin: 0 0 8px;
      padding: 10px 14px;
      border-radius: var(--radius-surface);
      background: var(--warm-ground);
      font-size: 16px;
    }
    .not-kept a {
      display: inline-block;
      margin-top: 4px;
      font-weight: 600;
      color: var(--pink-deep);
    }
  `,
})
export class LevelWinnings {
  /** The level that just ended. */
  readonly levelId = input.required<string>();
  protected readonly i = inject(LocaleService);
  private readonly completion = inject(CompletionService);
  private readonly progress = inject(ProgressService);
  private readonly catalog = inject(WORLD_CATALOG);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly router = inject(Router);
  protected readonly book = inject(BookTrail);
  /** Just trying (issue #514): the round counts for nothing, and the card says so. */
  protected readonly players = inject(Players);
  private readonly valley = inject(ValleyStore);
  protected readonly valleyText = valleyCardText;
  /** Star seeds for the Dragon Valley: one for every star the level had not given before. */
  protected readonly seeds = computed(() => (this.players.trying() ? 0 : this.valley.won()));
  private readonly trips = inject(TripStore);
  /** The flying ship to the next land: finished until the child sets sail. */
  protected readonly voyage = inject(VoyageStore);
  private readonly hatchery = inject(HatcheryStore);
  /** The dragon whose trip these stars have finished. */
  protected readonly home = computed(() => {
    const dragon =
      this.seeds() && this.trips.back() && dragonById(this.trips.out()?.dragon ?? null);
    return dragon ? this.hatchery.name(dragon) : '';
  });
  protected readonly notKept = computed(() => playerText(this.i.locale(), 'trialNotKept'));
  protected readonly makePlayer = computed(() => playerText(this.i.locale(), 'trialMakePlayer'));
  protected readonly starsLabel = computed(() => {
    const stars = this.result()?.stars;
    if (stars === undefined) return '';
    return this.players.trying() ? this.notKept() : this.i.t('starsOf', { n: stars });
  });
  protected readonly open = signal(true);
  private readonly adventure = inject(AdventureStore);
  /** One of today's stops, unless the child came here from the school book. */
  protected readonly stop = computed(
    () => !this.book.onward() && this.adventure.has(this.levelId()),
  );
  private readonly foundPage = signal(false);
  private readonly facts = inject(FactMemory);
  /** Facts whose star in the starry sky turned to gold in this round (`FactMemory`). */
  private readonly goldFacts = signal<readonly string[]>([]);
  protected readonly goLabel = computed(() =>
    this.book.onward()
      ? this.i.t(this.book.next() ? 'bookNext' : 'bookBack')
      : this.stop()
        ? adventureText(this.i.locale(), this.foundPage() ? 'openPage' : 'onward')
        : this.i.t('winningsGo'),
  );
  protected readonly result = computed(() => {
    const result = this.completion.result();
    return result?.levelId === this.levelId() ? result : null;
  });
  protected readonly context = computed(() => findLevel(this.catalog, this.levelId()));
  protected readonly subheading = computed(() => {
    const context = this.context();
    return context && context.level.title !== context.chapter.title
      ? this.i.t(context.level.title)
      : '';
  });
  protected readonly awards = computed<WinningsAward[]>(() => {
    const result = this.result();
    const context = this.context();
    if (!result) return [];
    return [
      { kind: 'completed', label: this.i.t('completedLabel') },
      ...(result.mastered ? [{ kind: 'mastery' as const, label: this.i.t('masteryEarned') }] : []),
      ...(context && this.progress.progress().chapters.includes(context.chapter.id)
        ? [{ kind: 'chapter' as const, label: this.i.t('chapterAward') }]
        : []),
      ...(this.goldFacts().length
        ? [{ kind: 'gold' as const, label: this.goldLabel(this.goldFacts()) }]
        : []),
    ];
  });

  constructor() {
    effect(() => {
      const result = this.result();
      if (!result) return;
      untracked(() => {
        if (this.adventure.finish(result.levelId)) this.foundPage.set(true);
        const gold = this.facts.takeGold();
        if (gold.length) this.goldFacts.set(gold);
      });
    });
  }

  /** Continue: on along the book or the adventure when played from there, else back to the card. */
  protected goOn() {
    const onward = this.book.onward();
    if (this.stop()) {
      void this.router.navigate(['/today'], {
        queryParams: this.foundPage() ? { page: this.adventure.pages() } : {},
      });
      return;
    }
    if (!onward) return this.close();
    void this.router.navigate([...onward.link], {
      queryParams: onward.query ?? {},
      fragment: onward.fragment,
    });
  }

  /** "Now golden: 7 × 8, 6 × 7": up to three of them, so the dialog stays small. */
  private goldLabel(keys: readonly string[]) {
    const words = questionWords((key) => this.i.t(key));
    const facts = keys
      .slice(0, 3)
      .map((key) => localQuestion(key.replace(/([+−×÷])/, ' $1 '), words))
      .join(', ');
    return factText(this.i.locale(), 'turnedGold', { facts });
  }

  protected close() {
    this.open.set(false);
    const card = this.host.nativeElement.closest<HTMLElement>('[tabindex="-1"]');
    requestAnimationFrame(() => card?.focus({ preventScroll: true }));
  }
}
