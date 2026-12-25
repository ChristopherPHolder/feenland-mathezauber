import { Component, computed, inject, input, output } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { DragToZone, type DropPoint } from '../../shared/drag-to-zone';
import { WashSock } from './wash-art';
import type { Sock } from './wash-lines';
import { type WashMessageKey, washText } from './wash-messages';

/** The basket under the lines: tap a sock and then a line, or pull it there. */
@Component({
  selector: 'app-wash-basket',
  imports: [DragToZone, WashSock],
  template: `
    <ul role="list" [attr.aria-label]="t('basket')" [style.--n]="places()" [style.--half]="half()">
      @for (sock of socks(); track sock.id) {
        <li>
          <button
            type="button"
            class="sock"
            [attr.data-id]="sock.id"
            [class.held]="sock.id === held()"
            [class.lit]="lit().includes(sock.id)"
            [class.calls]="calls() && !$index"
            [attr.aria-pressed]="sock.id === held()"
            [attr.aria-label]="name(sock)"
            [disabled]="disabled()"
            [appDragToZone]="zone()"
            (hover)="hover.emit({ id: sock.id, at: $event })"
            (dropped)="dropped.emit({ id: sock.id, at: $event })"
            (click)="chosen.emit(sock.id)"
          >
            <app-wash-sock [hue]="sock.hue" [number]="sock.n" />
          </button>
        </li>
      }
    </ul>
    @if (down()) {
      <button type="button" class="down" (click)="take.emit()">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3v9M8 8.500L12 12.500 16 8.500M3 13h18l-2 8H5z" />
        </svg>
        {{ t('intoBasket') }}
      </button>
    } @else if (!socks().length && !disabled()) {
      <p class="empty">{{ t('basketEmpty') }}</p>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      min-width: 0;
      container-type: size;
      border-radius: var(--radius-tile);
      background:
        repeating-linear-gradient(90deg, #0000 0 14px, #b9813f55 14px 17px),
        repeating-linear-gradient(#e9bf7f 0 10px, #dcae68 10px 20px);
      box-shadow:
        inset 0 0 0 3px #a8713a,
        inset 0 8px 10px #6b441f55;
    }
    /* One row of socks or two, whichever makes them bigger; there is room for one that hops. */
    ul {
      --one: min((100cqw - 20px) / var(--n) - 4px, (100cqh - 28px) / 1.22);
      --two: min((100cqw - 20px) / var(--half) - 4px, (100cqh - 32px) / 2.44);

      display: flex;
      flex-wrap: wrap;
      align-content: center;
      justify-content: center;
      gap: 4px;
      height: 100%;
      box-sizing: border-box;
      margin: 0;
      padding: 6px;
      list-style: none;
    }
    .sock {
      display: block;
      box-sizing: border-box;
      width: min(88px, max(var(--one), var(--two)));
      padding: 2px 3px;
      border: 0;
      border-radius: 12px;
      background: none;
      cursor: grab;
      touch-action: none;
    }
    .sock.held {
      background: var(--paper);
      box-shadow: 0 0 0 3px var(--focus);
      translate: 0 -5px;
    }
    .sock.lit {
      background: #fff27a;
      box-shadow: 0 0 8px 4px #fff27a;
    }
    .sock:focus-visible {
      outline: 4px solid var(--focus);
      outline-offset: 1px;
    }
    .sock.is-drag-source {
      opacity: 0.35;
    }
    .down {
      position: absolute;
      inset: 5px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      border: 3px dashed #7a4d2c;
      border-radius: var(--radius-tile);
      background: #fff6e4f2;
      color: var(--ink);
      font: inherit;
      font-size: 17px;
      font-weight: 600;
      cursor: pointer;
    }
    .down:focus-visible {
      outline: 4px solid var(--focus);
    }
    .down svg {
      width: 28px;
      height: 28px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .empty {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      margin: 8px;
      border-radius: 10px;
      background: #fff6e4d9;
      font-weight: 600;
      text-align: center;
    }
    @media (prefers-reduced-motion: no-preference) {
      .sock {
        transition: translate 0.15s ease-out;
      }
      .sock.calls:not(.held) {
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
        transform: translateY(-9px);
      }
      86% {
        transform: translateY(-3px);
      }
    }
    :host-context(.calm-motion) .sock.calls {
      animation: none;
    }
  `,
})
export class WashBasket {
  private readonly i = inject(LocaleService);
  readonly socks = input.required<readonly Sock[]>();
  readonly held = input<number | null>(null);
  readonly lit = input<readonly number[]>([]);
  /** The first sock hops: "take me". */
  readonly calls = input(false);
  readonly disabled = input(false);
  /** Socks the basket keeps room for, so that those in it do not grow as it empties. */
  readonly room = input(1);
  protected readonly places = computed(() => Math.max(1, this.room(), this.socks().length));
  protected readonly half = computed(() => Math.ceil(this.places() / 2));
  /** A sock from a line is in the air: the whole basket takes it. */
  readonly down = input(false);
  /** Where a sock can be pulled to. */
  readonly zone = input<HTMLElement>();
  readonly chosen = output<number>();
  readonly take = output<void>();
  readonly hover = output<{ id: number; at: DropPoint | null }>();
  readonly dropped = output<{ id: number; at: DropPoint }>();

  protected name({ hue, n }: Sock) {
    return this.t('sock', { color: this.t(`hue${hue}` as WashMessageKey), n });
  }
  protected t(key: WashMessageKey, values: Record<string, string | number> = {}) {
    return washText(this.i.locale(), key, values);
  }
}

/** The buttons beside the basket: take a move back, start again, and the lamp. */
@Component({
  selector: 'app-wash-tools',
  template: `
    <button type="button" class="undo" [disabled]="disabled() || !canUndo()" (click)="undo.emit()">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 5L4 10l5 5M4 10h10a5.500 5.500 0 0 1 0 11h-4" />
      </svg>
      <span>{{ t('undo') }}</span>
    </button>
    <button
      type="button"
      class="restart"
      [disabled]="disabled() || (!canUndo() && !helped())"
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
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
    }
    button {
      display: grid;
      justify-items: center;
      align-content: center;
      gap: 2px;
      min-width: 0;
      min-height: 58px;
      padding: 4px;
      border: 0;
      border-radius: var(--radius-tile);
      background: var(--paper);
      box-shadow:
        inset 0 0 0 2px #5a9fd0,
        0 3px 0 #5a9fd0;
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
        inset 0 0 0 2px #5a9fd0,
        0 1px 0 #5a9fd0;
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
    @media (max-width: 520px) {
      :host {
        gap: 6px;
      }
    }
    /* The picture beside the word: low buttons leave the lines their room. */
    @media (max-width: 520px) and (orientation: portrait),
      (max-height: 520px) and (orientation: landscape) {
      button {
        grid-auto-flow: column;
        justify-content: center;
        align-items: center;
        gap: 5px;
        min-height: 46px;
        font-size: 14px;
      }
      svg {
        width: 21px;
        height: 21px;
      }
    }
    /* Beside the lines the buttons are narrow: the word goes under the picture. */
    @media (max-height: 520px) and (orientation: landscape) {
      button {
        grid-auto-flow: row;
        gap: 1px;
        padding: 3px 1px;
        font-size: 13px;
      }
    }
    @media (max-width: 350px), (max-height: 520px) and (max-width: 700px) {
      button {
        gap: 3px;
        padding: 4px 2px;
        font-size: 12px;
      }
      svg {
        width: 18px;
        height: 18px;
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
export class WashTools {
  private readonly i = inject(LocaleService);
  readonly canUndo = input(false);
  /** The lamp has shown a whole line in this wash. */
  readonly helped = input(false);
  /** What the lamp shows now: nothing, one sock, or a whole line. */
  readonly lamp = input(0);
  readonly disabled = input(false);
  /** What hops to say "use me next". */
  readonly guide = input<string | null>(null);
  readonly undo = output<void>();
  readonly restart = output<void>();
  readonly help = output<void>();

  protected t(key: WashMessageKey) {
    return washText(this.i.locale(), key);
  }
}
