import { Component, computed, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DragonFace } from '@feenland/ui';
import { LocaleService } from '../core/locale';
import { EggIcon } from './egg-icon';
import { HatcheryStore } from '../core/dragons/hatchery-store';
import { hatcheryText } from '../core/dragons/hatchery-messages';

/** How long the "ready" bubble stays by the egg when it becomes ready during a game. */
export const BUBBLE_MS = 4500;

/**
 * The dragon egg in every game's header: it fills up and glows with new level stars, and
 * shines once it is ready to hatch, with a bubble saying so when that happens mid-game. Once every dragon has hatched, it shows the dragon growing
 * up inside a ring that fills instead, and at last the next treasure chest filling. A mixed egg in
 * the nest brings the egg back. A tap opens the hatchery at any time.
 */
@Component({
  selector: 'app-egg-chip',
  imports: [DragonFace, EggIcon, RouterLink],
  template: `<a class="chip" routerLink="/hatchery" [attr.aria-label]="label()">
      @if (dragon(); as dragon) {
        <svg class="ring" viewBox="0 0 46 46" aria-hidden="true">
          <circle cx="23" cy="23" r="21" pathLength="100" />
          <circle
            class="ring-fill"
            cx="23"
            cy="23"
            r="21"
            pathLength="100"
            [attr.stroke-dasharray]="fill() * 100 + ' 100'"
          />
        </svg>
        <ui-dragon-face [colors]="dragon" [form]="store.stage(dragon)" />
      } @else {
        <app-egg-icon [dragon]="store.egg()" [warmth]="fill()" />
      }
      @if (warming()) {
        <span class="plus" aria-hidden="true">+{{ warming() }}</span>
      }
      @if (bubble(); as text) {
        <span class="bubble" aria-hidden="true">{{ text }}</span>
      }
    </a>
    <span class="sr-only" aria-live="polite">{{ announcement() }}</span>`,
  styles: `
    :host {
      position: relative;
      display: inline-flex;
    }
    .chip {
      position: relative;
      display: grid;
      place-items: center;
      width: 46px;
      height: 46px;
      border-radius: 50%;
      background: #ffffffd9;
      box-shadow: var(--shadow-rest);
      font-size: 17px;
      text-decoration: none;
    }
    :host(.is-warming) .chip {
      animation: warm-pop 0.6s ease-out;
      box-shadow:
        0 0 0 4px #ffcf7a99,
        var(--shadow-rest);
    }
    :host(.is-ready) .chip {
      background: var(--warm-ground);
      box-shadow:
        0 0 0 3px var(--sun),
        0 0 16px #ffb35c;
      animation: ready-rock 2.4s ease-in-out infinite;
    }
    .ring {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      transform: rotate(-90deg);
      fill: none;
      stroke: #3fae5c33;
      stroke-width: 3;
    }
    .ring-fill {
      stroke: #3fae5c;
      stroke-linecap: round;
      transition: stroke-dasharray 0.6s ease;
    }
    ui-dragon-face {
      position: relative;
      font-size: 15px;
    }
    .plus {
      position: absolute;
      top: -8px;
      right: -6px;
      padding: 0 5px;
      border-radius: 10px;
      background: var(--sun);
      color: var(--ink);
      font-size: 12px;
      font-weight: 700;
      animation: plus-rise 0.8s ease-out forwards;
    }
    .bubble {
      position: absolute;
      top: calc(100% + 10px);
      right: -6px;
      z-index: 3;
      padding: 7px 14px;
      border-radius: 999px;
      background: var(--sun);
      color: var(--ink);
      font-size: 15px;
      font-weight: 700;
      white-space: nowrap;
      box-shadow: var(--shadow-rest);
      animation: bubble-pop 4.5s ease-out forwards; /* BUBBLE_MS */
    }
    .bubble::before {
      content: '';
      position: absolute;
      top: -6px;
      right: 22px;
      border: 7px solid transparent;
      border-top: 0;
      border-bottom-color: var(--sun);
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    @keyframes warm-pop {
      40% {
        transform: scale(1.18);
      }
    }
    @keyframes ready-rock {
      0%,
      70%,
      100% {
        transform: rotate(0);
      }
      78% {
        transform: rotate(-12deg);
      }
      86% {
        transform: rotate(10deg);
      }
      94% {
        transform: rotate(-5deg);
      }
    }
    @keyframes bubble-pop {
      0% {
        opacity: 0;
        transform: translateY(-8px) scale(0.6);
      }
      8% {
        opacity: 1;
        transform: translateY(0) scale(1.08);
      }
      12%,
      88% {
        opacity: 1;
        transform: none;
      }
      100% {
        opacity: 0;
      }
    }
    @keyframes plus-rise {
      to {
        transform: translateY(-14px);
        opacity: 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .chip,
      .plus,
      .bubble {
        animation: none !important;
      }
    }
  `,
  host: {
    '[class.is-warming]': 'warming()',
    '[class.is-ready]': 'waiting()',
  },
})
export class EggChip {
  protected readonly store = inject(HatcheryStore);
  private readonly i = inject(LocaleService);
  /** Something to open in the hatchery: an egg, a dragon's next form or a treasure chest. */
  protected readonly waiting = computed(() => this.store.ready() || this.store.chests() > 0);
  protected readonly fill = computed(() =>
    this.store.needed() ? this.store.progress() / this.store.needed() : 1,
  );
  /** With the book complete: the dragon growing up, or the favourite once all are grand. */
  protected readonly dragon = computed(() =>
    this.store.hatching() ? undefined : (this.store.raising() ?? this.store.favorite()),
  );
  protected readonly label = computed(() => {
    const locale = this.i.locale();
    const raising = this.store.raising();
    const name = raising ? this.store.name(raising) : '';
    const progress = this.store.chests()
      ? hatcheryText(locale, 'chestWaiting')
      : this.store.hatching()
        ? this.store.ready()
          ? hatcheryText(locale, 'eggChipReady')
          : hatcheryText(locale, 'eggChip', {
              n: this.store.progress(),
              total: this.store.needed(),
            })
        : !raising
          ? this.store.needed()
            ? hatcheryText(locale, 'chestPoints', {
                n: this.store.progress(),
                total: this.store.needed(),
              })
            : hatcheryText(locale, 'allGrandChip')
          : this.store.ready()
            ? hatcheryText(locale, 'growChipReady', { name })
            : hatcheryText(locale, 'growChip', {
                name,
                n: this.store.progress(),
                total: this.store.needed(),
              });
    return `${hatcheryText(locale, 'title')}. ${progress}`;
  });
  protected readonly warming = signal(0);
  protected readonly announcement = signal('');
  /** What the bubble by the egg says right now, or '' when it is hidden. */
  protected readonly bubble = signal('');
  private timer?: ReturnType<typeof setTimeout>;
  private bubbleTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    let seen = this.store.totalPoints();
    const wasReady = this.waiting();
    effect(() => {
      const total = this.store.totalPoints();
      const gained = total - seen;
      seen = total;
      if (gained <= 0) return;
      untracked(() => {
        this.warming.set(gained);
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.warming.set(0), 800);
      });
    });
    effect(() => {
      // Say it once, when the egg becomes ready during this game.
      if (this.waiting() && !wasReady)
        untracked(() => {
          const raising = this.store.raising();
          const locale = this.i.locale();
          const evolving = !this.store.hatching() && !!raising;
          const chest = this.store.chests() > 0;
          this.announcement.set(
            chest
              ? hatcheryText(locale, 'chestWaiting')
              : evolving
                ? hatcheryText(locale, 'growReadyAnnounce', { name: this.store.name(raising) })
                : hatcheryText(locale, 'eggReadyAnnounce'),
          );
          this.bubble.set(
            hatcheryText(locale, chest ? 'chestWaiting' : evolving ? 'growBubble' : 'homeReady'),
          );
          clearTimeout(this.bubbleTimer);
          this.bubbleTimer = setTimeout(() => this.bubble.set(''), BUBBLE_MS);
        });
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
      clearTimeout(this.bubbleTimer);
    });
  }
}
