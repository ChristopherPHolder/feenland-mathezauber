import { Component, computed, inject, input, output } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { DragToZone, type DropPoint } from '../../shared/drag-to-zone';
import { FactSign, PlanetArt } from './planets-art';
import { nameOf, type PlanetsMessageKey, planetsText, wishText } from './planets-messages';
import type { Body, Wish } from './planets-sky';

/** How many Earths fit side by side, short enough for a corner of a card. */
const WIDE: Readonly<Record<Body, string>> = {
  mercury: '< ½',
  venus: '≈ 1',
  earth: '1',
  mars: '½',
  jupiter: '11',
  saturn: '9',
  uranus: '4',
  neptune: '≈ 4',
  sun: '109',
};

/** The box: tap a planet and then its place, or pull it there. Here they all look equally big. */
@Component({
  selector: 'app-planets-box',
  imports: [DragToZone, PlanetArt],
  template: `
    <ul role="list" [attr.aria-label]="t('box')" [style.--n]="places()" [style.--half]="half()">
      @for (body of bodies(); track body) {
        <li>
          <button
            type="button"
            class="one"
            [attr.data-body]="body"
            [class.held]="body === held()"
            [class.calls]="calls() && !$index"
            [attr.aria-pressed]="body === held()"
            [disabled]="disabled()"
            [appDragToZone]="zone()"
            (dropped)="dropped.emit({ body, at: $event })"
            (click)="chosen.emit(body)"
          >
            <app-planet [body]="body" />
            <span class="name">{{ name(body) }}</span>
            @if (wide()) {
              <span class="wide" aria-hidden="true" [attr.data-n]="sizes[body]"></span>
            }
          </button>
        </li>
      }
    </ul>
    @if (!bodies().length) {
      <p class="empty">{{ t('boxEmpty') }}</p>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      min-width: 0;
      container-type: size;
      border-radius: var(--radius-tile);
      background: linear-gradient(#e7e3fb, #cfc8f3);
      box-shadow: inset 0 0 0 2px #8d82d6;
    }
    /* One row or two, whichever makes them bigger; there is room for one that hops. */
    ul {
      --one: min((100cqw - 16px) / var(--n) - 6px, (100cqh - 16px) / 1.3);
      --two: min((100cqw - 16px) / var(--half) - 6px, (100cqh - 22px) / 2.6);

      display: flex;
      flex-wrap: wrap;
      align-content: center;
      justify-content: center;
      gap: 4px 6px;
      height: 100%;
      box-sizing: border-box;
      margin: 0;
      padding: 5px;
      list-style: none;
    }
    .one {
      position: relative;
      display: grid;
      justify-items: center;
      box-sizing: border-box;
      width: min(108px, max(var(--one), var(--two)));
      padding: 1px 0 2px;
      border: 0;
      border-radius: 14px;
      background: none;
      color: var(--ink);
      font: inherit;
      cursor: grab;
      touch-action: none;
    }
    /* The drawing leaves room for rings and drops round the planet. */
    .one app-planet {
      width: 108%;
      margin: -5% 0 -7%;
    }
    .name {
      font-size: clamp(12px, calc(max(var(--one), var(--two)) * 0.19), 17px);
      font-weight: 600;
      line-height: 1;
      white-space: nowrap;
    }
    .wide {
      position: absolute;
      top: 0;
      right: 0;
      min-width: 22px;
      box-sizing: border-box;
      padding: 1px 5px;
      border-radius: 9px;
      background: var(--ink);
      color: #fff;
      font-size: 14px;
      font-weight: 700;
      line-height: 1.25;
    }
    .wide::before {
      content: attr(data-n);
    }
    .one.held {
      background: var(--paper);
      box-shadow: 0 0 0 3px var(--focus);
      translate: 0 -4px;
    }
    .one:focus-visible {
      outline: 4px solid var(--focus);
      outline-offset: 1px;
    }
    .one.is-drag-source {
      opacity: 0.35;
    }
    .empty {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      margin: 0;
      font-size: 18px;
      font-weight: 600;
      text-align: center;
    }
    @media (prefers-reduced-motion: no-preference) {
      .one {
        transition: translate 0.15s ease-out;
      }
      .one.calls:not(.held) {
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
    :host-context(.calm-motion) .one.calls {
      animation: none;
    }
  `,
})
export class PlanetsBox {
  private readonly i = inject(LocaleService);
  readonly bodies = input.required<readonly Body[]>();
  /** As many as there were at the start, so that nobody grows while the box empties. */
  readonly places = input.required<number>();
  readonly held = input<Body | null>(null);
  readonly calls = input(false);
  readonly disabled = input(false);
  /** The star map says how wide each of them is. */
  readonly wide = input(false);
  readonly zone = input<HTMLElement>();
  readonly chosen = output<Body>();
  readonly dropped = output<{ readonly body: Body; readonly at: DropPoint }>();
  protected readonly sizes = WIDE;
  protected readonly half = computed(() => Math.ceil(this.places() / 2));

  protected name(body: Body) {
    return nameOf(this.i.locale(), body);
  }
  protected t(key: PlanetsMessageKey) {
    return planetsText(this.i.locale(), key);
  }
}

/** What the rocket still has to see, and how much fuel is left for it. */
@Component({
  selector: 'app-planets-list',
  imports: [FactSign, PlanetArt],
  template: `
    <div
      class="fuel"
      role="img"
      [class.low]="fuel() <= 2"
      [attr.aria-label]="t('fuel', { n: fuel(), total: tank() })"
    >
      <svg viewBox="0 0 24 24"><path d="M12 2q7 9 7 14a7 7 0 0 1-14 0q0-5 7-14z" /></svg>
      @for (cell of cells(); track $index) {
        <span class="cell" [class.full]="cell"></span>
      }
      <b>{{ fuel() }}</b>
    </div>
    <ul role="list" [attr.aria-label]="t('list')">
      @for (wish of wishes(); track $index) {
        <li [class.done]="done()[$index]">
          <span class="sign" aria-hidden="true">
            @switch (wish.kind) {
              @case ('fact') {
                <app-fact-sign [fact]="wish.fact" />
              }
              @case ('name') {
                <app-planet [body]="wish.planet" />
              }
              @case ('nth') {
                <b class="count" [attr.data-n]="wish.n"></b>
              }
              @case ('between') {
                <svg viewBox="0 0 32 32">
                  <circle cx="4" cy="16" r="4" fill="#8d82d6" />
                  <circle cx="28" cy="16" r="4" fill="#8d82d6" />
                  <circle
                    cx="16"
                    cy="16"
                    r="6"
                    fill="none"
                    stroke="#b3266b"
                    stroke-width="2.500"
                    stroke-dasharray="3.500 2.800"
                  />
                </svg>
              }
              @case ('next') {
                <svg viewBox="0 0 32 32">
                  <path d="M0 6A20 20 0 0 1 0 26z" fill="#ffb52e" />
                  <path
                    [attr.d]="
                      wish.way === 'out' ? 'M10 16h16M20 10l6 6-6 6' : 'M28 16H12M18 10l-6 6 6 6'
                    "
                    fill="none"
                    stroke="#b3266b"
                    stroke-width="3.500"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              }
            }
          </span>
          <span class="text">
            @if (done()[$index]) {
              <span class="sr-only">✓</span>
            }
            {{ text(wish) }}</span
          >
          @if (done()[$index]) {
            <svg class="tick" viewBox="0 0 24 24"><path d="M5 13l5 5 9-11" /></svg>
          }
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-rows: auto minmax(0, 1fr);
      gap: 7px;
      min-width: 0;
      min-height: 0;
    }
    .fuel {
      display: flex;
      align-items: center;
      gap: 3px;
      height: 26px;
      padding: 0 8px 0 4px;
      border-radius: var(--radius-pill);
      background: #211c4e;
      color: #fff;
      font-size: 17px;
      font-variant-numeric: tabular-nums;
    }
    .fuel svg {
      flex: none;
      width: 20px;
      height: 20px;
      fill: #ffb52e;
    }
    .fuel b {
      min-width: 1.3em;
      text-align: right;
    }
    .cell {
      flex: 1 1 0;
      height: 12px;
      border-radius: 3px;
      background: #544c93;
      transition: background 0.4s;
    }
    .cell.full {
      background: #ffb52e;
    }
    .low .cell.full,
    .low svg {
      background: #ff7a5c;
      fill: #ff7a5c;
    }
    .low svg {
      background: none;
    }
    ul {
      display: grid;
      align-content: stretch;
      gap: 6px;
      min-height: 0;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      align-items: center;
      gap: 9px;
      min-height: 0;
      padding: 3px 9px 3px 5px;
      border-radius: 12px;
      background: var(--paper);
      box-shadow: inset 0 0 0 2px #b9b2ea;
      font-size: 17px;
      font-weight: 600;
      line-height: 1.18;
    }
    li.done {
      background: #dff3e2;
      box-shadow: inset 0 0 0 2px #2f8a4a;
    }
    .sign {
      display: grid;
      flex: none;
      place-items: center;
      width: 32px;
    }
    .sign svg {
      width: 100%;
    }
    .count {
      display: grid;
      place-items: center;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: #b3266b;
      color: #fff;
      font-size: 19px;
    }
    .count::before {
      content: attr(data-n);
    }
    .text {
      flex: 1 1 auto;
      min-width: 0;
      hyphens: auto;
      overflow-wrap: anywhere;
    }
    .tick {
      flex: none;
      width: 24px;
      height: 24px;
      fill: none;
      stroke: #1f7a3d;
      stroke-width: 4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    /* Under a wide sky two wishes stand side by side. */
    @media (min-width: 700px) and (min-height: 521px) {
      ul {
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      }
    }
    @media (max-width: 520px) and (orientation: portrait),
      (max-height: 520px) and (orientation: landscape) {
      :host {
        gap: 5px;
      }
      ul {
        gap: 4px;
      }
      li {
        gap: 7px;
        padding: 1px 7px 1px 4px;
        font-size: 15px;
        line-height: 1.12;
      }
      .sign {
        width: 27px;
      }
      .count {
        width: 26px;
        height: 26px;
        font-size: 17px;
      }
      .fuel {
        height: 22px;
        font-size: 15px;
      }
    }
    @media (max-width: 520px) and (max-height: 640px), (max-height: 340px) {
      li {
        font-size: 13px;
        line-height: 1.08;
      }
      .sign {
        width: 22px;
      }
      .count {
        width: 21px;
        height: 21px;
        font-size: 14px;
      }
      .fuel {
        height: 18px;
      }
    }
  `,
})
export class PlanetsList {
  private readonly i = inject(LocaleService);
  readonly wishes = input.required<readonly Wish[]>();
  readonly done = input.required<readonly boolean[]>();
  readonly fuel = input.required<number>();
  readonly tank = input.required<number>();
  protected readonly cells = computed(() =>
    Array.from({ length: this.tank() }, (_, n) => n < this.fuel()),
  );

  protected text(wish: Wish) {
    return wishText(this.i.locale(), wish);
  }
  protected t(key: PlanetsMessageKey, values: Record<string, string | number> = {}) {
    return planetsText(this.i.locale(), key, values);
  }
}
