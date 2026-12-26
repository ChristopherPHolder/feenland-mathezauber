import { NgOptimizedImage } from '@angular/common';
import { Component, computed, inject, input, output } from '@angular/core';
import { Icon } from '@feenland/ui';
import { LocaleService } from '../../../core/locale';
import { gameText, GameMessageKey } from '../game-messages';
import { TOTAL_WAVES } from '../waves';
@Component({
  selector: 'app-wave-path',
  imports: [Icon, NgOptimizedImage],
  template: `<h2 id="wave-path-title">{{ t('chooseWave') }}</h2>
    <p class="wave-status">
      {{ t('savedWaves', { n: completed().length }) }}
      <span class="star-total"
        ><svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="star" /></svg
        >{{ t('starTotal', { n: starTotal() }) }}</span
      >
    </p>
    <ol class="wave-path" aria-labelledby="wave-path-title">
      @for (wave of waves; track wave) {
        <li
          [style.--wide]="place(wave, 10)"
          [style.--narrow]="place(wave, 5)"
          [attr.data-wide]="leadsTo(wave, 10)"
          [attr.data-narrow]="leadsTo(wave, 5)"
          [class.walked]="done().has(wave)"
        >
          <button
            type="button"
            [class.done]="done().has(wave)"
            [class.boss]="wave % 5 === 0"
            [class.next]="wave === next()"
            [attr.aria-label]="
              t(done().has(wave) ? 'completedWave' : 'waveButton', { n: wave }) +
              (wave % 5 === 0 ? ' · ' + t('bossWave') : '') +
              (wave === next() ? ' · ' + t('nextUp') : '') +
              (starsFor(wave) ? ' · ' + t('starsLabel', { n: starsFor(wave) }) : '')
            "
            (click)="selectWave.emit(wave)"
          >
            <span>{{ wave }}</span>
            @if (starsFor(wave); as earned) {
              <span class="tile-stars" aria-hidden="true">
                @for (slot of slots; track slot) {
                  <svg viewBox="0 0 24 24" [class.earned]="slot <= earned">
                    <path [attr.d]="star" />
                  </svg>
                }
              </span>
            } @else if (done().has(wave)) {
              <ui-icon kind="check" />
            }
          </button>
          <!-- The king of the battle guards every fifth wave until it is won. -->
          @if (wave % 5 === 0 && !done().has(wave)) {
            <img
              class="guard"
              ngSrc="/images/fairy-defense/boss.webp"
              width="630"
              height="720"
              alt=""
            />
          }
        </li>
      }
    </ol>`,
  styles: `
    :host {
      display: block;
      background: #fffdf5;
      padding: 20px 28px;
    }
    h2 {
      font-size: 22px;
      line-height: 1.3;
      margin: 0;
    }
    .wave-status {
      font-size: 14px;
      color: #4c6079;
      margin: 4px 0 0;
    }
    /* A road across the meadow, from the first wave to the last: back and forth, row by row. */
    .wave-path {
      display: grid;
      grid-template-columns: repeat(10, minmax(0, 1fr));
      gap: 22px 0;
      margin: 14px 0 0;
      padding: 26px 14px 18px;
      border-radius: 22px;
      background:
        radial-gradient(circle at 12% 20%, #a4dc8a 0 9%, #a4dc8a00 9.4%),
        radial-gradient(circle at 88% 78%, #a4dc8a 0 8%, #a4dc8a00 8.4%),
        radial-gradient(circle at 55% 48%, #a4dc8a 0 6%, #a4dc8a00 6.4%), #8fce78;
      list-style: none;
    }
    li {
      position: relative;
      display: grid;
      grid-area: var(--wide);
      place-items: center;
    }
    /* The stretch of road to the next stone. */
    li::before {
      content: '';
      position: absolute;
      top: calc(50% - 13px);
      left: 50%;
      width: 100%;
      height: 26px;
      border-block: 4px solid #c99b57;
      background: #f3d9a4;
    }
    li.walked::before {
      border-color: #d99a1c;
      background: #ffd95e;
    }
    li[data-wide='left']::before {
      left: -50%;
    }
    li[data-wide='down']::before {
      top: 50%;
      left: calc(50% - 13px);
      width: 26px;
      height: calc(100% + 22px);
      border-block: 0;
      border-inline: 4px solid #c99b57;
    }
    li.walked[data-wide='down']::before {
      border-color: #d99a1c;
    }
    li[data-wide='end']::before {
      content: none;
    }
    .wave-path button {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1px;
      width: 66px;
      height: 66px;
      padding: 0;
      border: 4px solid #8a7a5c;
      border-radius: 50%;
      background: #fff9e9;
      box-shadow:
        0 5px 0 #6d5f45,
        0 9px 10px #1c4a2a55;
      color: #172555;
      font-size: 22px;
      font-weight: 600;
      line-height: 1.1;
      cursor: pointer;
    }
    .wave-path button:active {
      transform: translateY(4px);
      box-shadow: 0 1px 0 #6d5f45;
    }
    .guard {
      position: absolute;
      top: -26px;
      right: calc(50% - 54px);
      z-index: 2;
      width: 42px;
      height: auto;
      pointer-events: none;
    }
    .wave-path button:hover {
      background: #fff1cb;
    }
    .wave-path ui-icon {
      width: 18px;
      height: 18px;
    }
    .wave-status {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 14px;
    }
    .star-total {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-weight: 600;
      color: #6b3d00;
    }
    .star-total svg {
      width: 18px;
      height: 18px;
      fill: #f4b622;
      stroke: #8a5300;
      stroke-width: 1.5;
    }
    .tile-stars {
      display: flex;
      gap: 1px;
    }
    .tile-stars svg {
      width: 16px;
      height: 16px;
      fill: #fffdf5;
      stroke: #75857a;
      stroke-width: 1.5;
      stroke-linejoin: round;
    }
    .tile-stars .earned {
      fill: #f4b622;
      stroke: #8a5300;
    }
    .wave-path .boss {
      width: 76px;
      height: 76px;
      border-color: #87502c;
      font-size: 26px;
    }
    .wave-path .done {
      border-color: #28604b;
      background: #dfefe3;
    }
    /* The wave Play starts wears the app pink, like the current level in every other game. */
    .wave-path .next {
      border-color: var(--paper);
      background: var(--pink);
      color: var(--paper);
      stroke: var(--paper);
    }
    .wave-path .next:hover {
      background: var(--pink-hover);
    }
    @media (prefers-reduced-motion: no-preference) {
      .wave-path .next {
        animation: beckon 1.1s ease-in-out infinite alternate;
      }
    }
    @keyframes beckon {
      to {
        transform: translateY(-5px) scale(1.06);
      }
    }
    :host-context(.calm-motion) .next {
      animation: none;
    }
    @media (max-width: 700px) {
      :host {
        padding: 16px;
      }
      .wave-path {
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 16px 0;
        padding-inline: 4px;
      }
      li {
        grid-area: var(--narrow);
      }
      li[data-narrow]::before {
        content: '';
        top: calc(50% - 11px);
        left: 50%;
        width: 100%;
        height: 22px;
        border-inline: 0;
        border-block: 4px solid #c99b57;
      }
      li.walked[data-narrow]::before {
        border-color: #d99a1c;
      }
      li[data-narrow='left']::before {
        left: -50%;
      }
      li[data-narrow='down']::before {
        top: 50%;
        left: calc(50% - 11px);
        width: 22px;
        height: calc(100% + 16px);
        border-block: 0;
        border-inline: 4px solid #c99b57;
      }
      li.walked[data-narrow='down']::before {
        border-color: #d99a1c;
      }
      li[data-narrow='end']::before {
        content: none;
      }
      .wave-path button {
        width: 54px;
        height: 54px;
        font-size: 19px;
      }
      .wave-path .boss {
        width: 60px;
        height: 60px;
        font-size: 21px;
      }
      .tile-stars svg {
        width: 13px;
        height: 13px;
      }
    }
  `,
})
export class WavePathComponent {
  /** Wave numbers that already have a saved result. */
  readonly completed = input<readonly number[]>([]);
  /** The wave the child is expected to play next; highlighted, never gated. */
  readonly next = input(1);
  /** Best stars per wave; waves saved before stars existed have none and keep their check. */
  readonly stars = input<ReadonlyMap<number, number>>(new Map());
  readonly starTotal = input(0);
  readonly selectWave = output<number>();
  protected readonly slots = [1, 2, 3];
  protected readonly star =
    'm12 2 2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 16.8l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8Z';
  protected starsFor(wave: number) {
    return this.stars().get(wave) ?? 0;
  }
  protected readonly waves = Array.from({ length: TOTAL_WAVES }, (_, i) => i + 1);
  protected readonly done = computed(() => new Set(this.completed()));
  /** The road runs right, then back left, row by row. */
  protected place(wave: number, perRow: number) {
    const along = (wave - 1) % perRow;
    const row = Math.floor((wave - 1) / perRow);
    return `${row + 1} / ${row % 2 ? perRow - along : along + 1}`;
  }
  protected leadsTo(wave: number, perRow: number) {
    if (wave === TOTAL_WAVES) return 'end';
    if (wave % perRow === 0) return 'down';
    return Math.floor((wave - 1) / perRow) % 2 ? 'left' : 'right';
  }
  private readonly i = inject(LocaleService);
  protected t(key: GameMessageKey, values: Record<string, number> = {}) {
    return gameText(this.i.locale(), key, values);
  }
}
