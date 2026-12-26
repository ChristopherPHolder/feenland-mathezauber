import { Component, computed, inject, input, output } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { jamText, type JamMessageKey } from './jam-messages';

/** The buttons under the leaf: how many moves so far, take one back, start again, and the lamp. */
@Component({
  selector: 'app-jam-desk',
  template: `
    <p class="count" [class.over]="moves() > goal()">
      <span class="sr-only">{{ long() }}</span>
      <span class="part" aria-hidden="true"
        ><small>{{ t('moves') }}</small> <strong>{{ moves() }}</strong></span
      >
      <span class="part goal" aria-hidden="true"
        ><small>{{ t('goal') }}</small> <strong>{{ goal() }}</strong></span
      >
    </p>
    <button type="button" class="undo" [disabled]="disabled() || !moves()" (click)="undo.emit()">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 5L4 10l5 5M4 10h10a5.500 5.500 0 0 1 0 11h-4" />
      </svg>
      <span>{{ t('undo') }}</span>
    </button>
    <button
      type="button"
      class="restart"
      [disabled]="disabled() || (!moves() && lamp() < 2)"
      (click)="restart.emit()"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M19 12a7 7 0 1 1-2.300-5.200M19 3v5h-5" />
      </svg>
      <span>{{ t('restart') }}</span>
    </button>
    <button
      type="button"
      class="lamp"
      [class.on]="lamp() > 0"
      [disabled]="disabled() || lamp() > 1"
      [attr.aria-label]="t('lampLong')"
      (click)="help.emit()"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 15a6.500 6.500 0 1 1 8 0v2.500H8zM9.500 21h5" />
      </svg>
      <span>{{ t('lamp') }}</span>
    </button>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1.4fr) repeat(3, minmax(0, 1fr));
      gap: 8px;
    }
    .count {
      display: flex;
      align-items: center;
      justify-content: space-evenly;
      gap: 6px;
      margin: 0;
      padding: 4px 8px;
      border-radius: var(--radius-tile);
      background: var(--warm-ground);
      box-shadow: inset 0 0 0 2px var(--sun);
      text-align: center;
    }
    .part {
      display: grid;
      line-height: 1.1;
    }
    small {
      font-size: 14px;
      font-weight: 600;
    }
    strong {
      font-size: 26px;
      font-variant-numeric: tabular-nums;
    }
    .goal strong {
      color: #1f6b34;
    }
    .over strong {
      color: var(--amber-ink);
    }
    button {
      display: grid;
      justify-items: center;
      align-content: center;
      gap: 2px;
      min-width: 0;
      min-height: 62px;
      padding: 4px;
      border: 0;
      border-radius: var(--radius-tile);
      background: var(--paper);
      box-shadow:
        inset 0 0 0 2px #6fae52,
        0 3px 0 #6fae52;
      color: var(--ink);
      font: inherit;
      font-size: 15px;
      font-weight: 600;
      line-height: 1.1;
      cursor: pointer;
    }
    button span {
      max-width: 100%;
      overflow-wrap: anywhere;
    }
    button:active:not([disabled]) {
      translate: 0 2px;
      box-shadow:
        inset 0 0 0 2px #6fae52,
        0 1px 0 #6fae52;
    }
    button[disabled] {
      background: #f1efe6;
      box-shadow: inset 0 0 0 2px #d9d5c4;
      color: #6d6a60;
      cursor: default;
    }
    button:focus-visible {
      outline: 4px solid var(--focus);
      outline-offset: 2px;
    }
    svg {
      width: 26px;
      height: 26px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .lamp svg path {
      fill: #ffe680;
    }
    .lamp[disabled] svg path {
      fill: none;
    }
    .lamp.on:not([disabled]) {
      background: #fff3b8;
    }
    /* Beside the leaf the count has a line of its own over the buttons. */
    @media (orientation: landscape) {
      :host {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
      .count {
        grid-column: 1 / -1;
      }
    }
    @media (max-height: 520px) and (orientation: landscape) {
      button {
        min-height: 58px;
        font-size: 13px;
      }
    }
    @media (max-width: 520px) {
      :host {
        gap: 6px;
      }
      button {
        min-height: 58px;
        font-size: 13px;
      }
      small {
        font-size: 13px;
      }
    }
    @media (max-width: 350px) {
      :host {
        grid-template-columns: minmax(0, 1.5fr) repeat(3, minmax(0, 1fr));
        gap: 4px;
      }
      .count {
        gap: 4px;
        padding: 4px 2px;
      }
      button {
        padding: 4px 2px;
        font-size: 12px;
      }
      small {
        font-size: 12px;
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      :host([data-next='lamp']) .lamp {
        animation: hop 1.6s ease-in-out infinite;
      }
    }
    @keyframes hop {
      0%,
      60%,
      100% {
        transform: none;
      }
      72% {
        transform: translateY(-8px);
      }
      86% {
        transform: translateY(-3px);
      }
    }
    :host-context(.calm-motion):host([data-next='lamp']) .lamp {
      animation: none;
    }
  `,
  host: { '[attr.data-next]': 'guide()' },
})
export class JamDesk {
  private readonly i = inject(LocaleService);
  readonly moves = input.required<number>();
  readonly goal = input.required<number>();
  /** How often the lamp has been asked on this leaf: once shows who is in the way, twice who moves. */
  readonly lamp = input(0);
  readonly disabled = input(false);
  /** What hops to say "use me next". */
  readonly guide = input<string | null>(null);
  readonly undo = output<void>();
  readonly restart = output<void>();
  readonly help = output<void>();

  protected readonly long = computed(() =>
    this.moves() === 1
      ? this.t('movesOne', { goal: this.goal() })
      : this.t(this.moves() > this.goal() ? 'movesOver' : 'movesLong', {
          n: this.moves(),
          goal: this.goal(),
        }),
  );
  protected t(key: JamMessageKey, values: Record<string, string | number> = {}) {
    return jamText(this.i.locale(), key, values);
  }
}
