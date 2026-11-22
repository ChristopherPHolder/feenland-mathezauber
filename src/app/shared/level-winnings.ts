import { Component, computed, ElementRef, inject, input, signal } from '@angular/core';
import { Emblem, WinningsAward, WinningsDialog } from '@feenland/ui';
import { findLevel, WORLD_CATALOG } from '../core/catalog';
import { CompletionService } from '../core/completion';
import { LocaleService } from '../core/locale';
import { ProgressService } from '../core/progress';

/**
 * Shows how the level went the moment a game's finish card appears: the stars won and not
 * won, and the awards (completed, mastery, the game's chapter award). Put it inside the finish
 * card, which only renders once the game has recorded its result:
 *
 *     <app-level-winnings [levelId]="levelId()" />
 *
 * It only opens for a result just recorded for that level, so a round that could not be
 * saved shows nothing rather than an older result. Closing it hands focus back to the card.
 */
@Component({
  selector: 'app-level-winnings',
  imports: [WinningsDialog, Emblem],
  template: `@if (open() && result(); as result) {
    <ui-winnings-dialog
      [heading]="i.t('wellDone')"
      [subheading]="subheading()"
      [won]="result.stars ?? null"
      [starsLabel]="result.stars === undefined ? '' : i.t('starsOf', { n: result.stars })"
      [awards]="awards()"
      [goLabel]="i.t('winningsGo')"
      (done)="close()"
    >
      @if (context(); as context) {
        <p uiWinningsGame class="game-name" [style.--world-color]="context.world.color">
          <ui-emblem [id]="context.chapter.id" [fallback]="context.chapter.emblem" />{{
            i.t(context.chapter.title)
          }}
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
  protected readonly open = signal(true);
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

  protected close() {
    this.open.set(false);
    const card = this.host.nativeElement.closest<HTMLElement>('[tabindex="-1"]');
    requestAnimationFrame(() => card?.focus({ preventScroll: true }));
  }
}
