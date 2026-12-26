import { Component, computed, inject, input } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { Hint } from './number-wall';
import { mortarTimes } from './wall-text';

/** Hints with nothing to draw: the words say to look at another brick. */
export function hasPicture(hint: Hint): boolean {
  return hint.kind !== 'fillOther' && hint.kind !== 'fits';
}

/**
 * The rule as a tiny wall beside the help: which bricks go together and which one is asked for,
 * never what they make.
 */
@Component({
  selector: 'app-wall-hint',
  template: `
    @let hint = this.hint();
    <span class="hint-wall" [class.is-times]="times()" aria-hidden="true">
      @if (hint.kind === 'middle') {
        <span class="hint-row">
          @for (brick of loose(); track $index) {
            <span class="hint-brick" [class.middle]="brick"></span>
          }
        </span>
      } @else {
        <span class="hint-brick" [class.ask]="top()">{{
          top() ? '?' : hint.kind === 'broken' ? '≠' : ''
        }}</span>
        <span class="hint-row"
          ><span class="hint-brick" [class.ask]="twins()">{{ twins() ? '?' : '' }}</span
          ><span class="hint-plus">{{ sign() }}</span
          ><span class="hint-brick" [class.ask]="below() || twins()">{{
            below() || twins() ? '?' : ''
          }}</span></span
        >
      }
    </span>
  `,
  styles: `
    :host {
      flex: none;
    }
    .hint-wall {
      display: grid;
      justify-items: center;
      gap: 3px;
    }
    .hint-row {
      display: flex;
      align-items: center;
    }
    .hint-brick {
      display: grid;
      place-items: center;
      width: 26px;
      height: 20px;
      border: 2px solid var(--brick-filled);
      border-radius: 5px;
      background: #f0fbea;
      font-size: 14px;
      line-height: 1;
    }
    .hint-brick.ask {
      border: 2px dashed var(--pink);
      background: var(--paper);
      color: var(--pink);
    }
    .hint-brick.middle {
      border-color: var(--gold-deep);
      background: var(--gold);
    }
    .hint-plus {
      width: 14px;
      text-align: center;
      font-size: 16px;
      color: var(--brick-filled);
    }
  `,
})
export class WallHint {
  private readonly i = inject(LocaleService);
  readonly hint = input.required<Hint>();
  /** The brick above is asked for. */
  protected readonly top = computed(() =>
    ['add', 'tookAway', 'multiply', 'addedFactors'].includes(this.hint().kind),
  );
  protected readonly below = computed(() =>
    ['complete', 'addedInstead', 'share', 'tookFactor'].includes(this.hint().kind),
  );
  protected readonly twins = computed(() => ['twins', 'bothTwins'].includes(this.hint().kind));
  protected readonly times = computed(() =>
    ['multiply', 'share', 'addedFactors', 'tookFactor'].includes(this.hint().kind),
  );
  protected readonly sign = computed(() =>
    this.times() ? mortarTimes(this.i) : this.twins() ? '=' : '+',
  );
  /** The bottom row of a wall with loose bricks; true for those in the middle. */
  protected readonly loose = computed(() => {
    const hint = this.hint();
    const count = hint.kind === 'middle' ? hint.bricks : 0;
    return Array.from({ length: count }, (_, index) => index > 0 && index < count - 1);
  });
}
