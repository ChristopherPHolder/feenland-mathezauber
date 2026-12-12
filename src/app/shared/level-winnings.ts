import { Component, computed, ElementRef, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Emblem, WinningsAward, WinningsDialog } from '@feenland/ui';
import { findLevel, WORLD_CATALOG } from '../core/catalog';
import { CompletionService } from '../core/completion';
import { LocaleService } from '../core/locale';
import { ProgressService } from '../core/progress';
import { BookTrail } from '../core/schoolbook/book-trail';
import { playerText } from '../core/players/player-messages';
import { Players } from '../core/players/players';

/**
 * Shows how the level went the moment a game's finish card appears: the stars won and not
 * won, and the awards (completed, mastery, the game's chapter award). Put it inside the finish
 * card, which only renders once the game has recorded its result:
 *
 *     <app-level-winnings [levelId]="levelId()" />
 *
 * It only opens for a result just recorded for that level, so a round that could not be
 * saved shows nothing rather than an older result. Closing it hands focus back to the card.
 *
 * A game played from the school book leads on instead: its button goes to the book's next card
 * (or back to the book after the chapter's last), and a second button stays on the finish card.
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
      [stayLabel]="book.onward() ? i.t('bookStay') : ''"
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
  protected readonly notKept = computed(() => playerText(this.i.locale(), 'trialNotKept'));
  protected readonly makePlayer = computed(() => playerText(this.i.locale(), 'trialMakePlayer'));
  protected readonly starsLabel = computed(() => {
    const stars = this.result()?.stars;
    if (stars === undefined) return '';
    return this.players.trying() ? this.notKept() : this.i.t('starsOf', { n: stars });
  });
  protected readonly open = signal(true);
  protected readonly goLabel = computed(() =>
    !this.book.onward()
      ? this.i.t('winningsGo')
      : this.book.next()
        ? this.i.t('bookNext')
        : this.i.t('bookBack'),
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
    ];
  });

  /** Continue: on to the book's next card when played from the book, else back to the card. */
  protected goOn() {
    const onward = this.book.onward();
    if (!onward) return this.close();
    void this.router.navigate([...onward.link], {
      queryParams: onward.query ?? {},
      fragment: onward.fragment,
    });
  }

  protected close() {
    this.open.set(false);
    const card = this.host.nativeElement.closest<HTMLElement>('[tabindex="-1"]');
    requestAnimationFrame(() => card?.focus({ preventScroll: true }));
  }
}
