import { Component, inject, input } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { wallText } from './wall-text';

/**
 * Where the keypad is on other walls: the number the child wants at the top beside the one that
 * is there now, so the goal stays in sight and every swap can be seen to do something. The
 * status line says the same to a screen reader.
 */
@Component({
  selector: 'app-wall-wish',
  template: `
    <div class="card now">
      <span class="name">{{ text('wallOrderTop') }}</span>
      <span class="number" [class.is-right]="top() === wish()">{{ i.format(top()) }}</span>
    </div>
    <svg class="arrow" viewBox="0 0 48 24"><path d="M3 12h36M30 3l11 9-11 9" /></svg>
    <div class="card goal">
      <span class="name">{{ text('wallOrderWish') }}</span>
      <span class="number">{{ i.format(wish()) }}</span>
    </div>
  `,
  host: { 'aria-hidden': 'true' },
  styles: `
    :host {
      display: flex;
      align-items: end;
      justify-content: center;
      gap: 12px;
      min-height: 96px;
      padding: 12px;
      border-radius: var(--radius-surface);
      background: var(--paper-veil);
      color: var(--ink);
    }
    .card {
      display: grid;
      flex: 1 1 0;
      justify-items: center;
      gap: 6px;
      min-width: 0;
      max-width: 170px;
      text-align: center;
    }
    .name {
      font-size: 15px;
      font-weight: 600;
      line-height: 1.2;
    }
    .number {
      display: grid;
      place-items: center;
      width: min(100%, 118px);
      height: 60px;
      border: 3px solid var(--brick-border);
      border-radius: var(--radius-chip);
      background: linear-gradient(var(--cream), #f1e6c6);
      font-size: 34px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      line-height: 1;
    }
    .goal .number {
      border-color: var(--gold-deep);
      background: var(--gold);
    }
    .number.is-right {
      border-color: var(--brick-filled);
      background: linear-gradient(#f0fbea, #cfeec3);
    }
    .arrow {
      flex: none;
      width: 40px;
      margin-bottom: 20px;
      fill: none;
      stroke: var(--muted);
      stroke-width: 4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    @media (orientation: landscape) and (max-height: 500px) {
      :host {
        padding: 8px;
      }
      .number {
        height: 48px;
        font-size: 28px;
      }
      .arrow {
        margin-bottom: 14px;
      }
    }
  `,
})
export class WallWish {
  protected readonly i = inject(LocaleService);
  readonly wish = input.required<number>();
  readonly top = input.required<number>();
  protected text(key: 'wallOrderTop' | 'wallOrderWish') {
    return wallText(this.i, key);
  }
}
