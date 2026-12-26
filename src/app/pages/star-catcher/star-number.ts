import { Component, computed, inject, input } from '@angular/core';
import { StackedFraction } from '@feenland/ui';
import { fractionWords } from '../../core/fraction-words';
import { LocaleService } from '../../core/locale';

/** What a star or a button carries: a number, a sum, or a fraction with its line across. */
@Component({
  selector: 'app-star-number',
  imports: [StackedFraction],
  template: `
    @if (fraction(); as fraction) {
      <ui-fraction [numerator]="fraction.n" [denominator]="fraction.d" [label]="words()" />
    } @else {
      <span>{{ text() }}</span>
    }
  `,
})
export class StarNumber {
  private readonly i = inject(LocaleService);
  readonly text = input.required<string>();
  protected readonly fraction = computed(() => readFraction(this.text()));
  protected readonly words = computed(() => fractionWords(this.i.locale(), this.fraction()!));
}

/** "3/4" as three of four, or null for a plain number or a sum. */
export function readFraction(text: string) {
  const match = /^(\d+)\/(\d+)$/.exec(text);
  return match && { n: Number(match[1]), d: Number(match[2]) };
}
