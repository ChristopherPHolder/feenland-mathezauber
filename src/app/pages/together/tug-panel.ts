import { Component, computed, input, output } from '@angular/core';
import { type QuickSum, shownSum } from '../../core/facts/quick-sums';

/** A sum that was just solved, still on show with its answer. */
export interface Solved {
  readonly sum: QuickSum;
}

/**
 * One child's half of the screen: the sum and its four answers. It reacts the moment a finger
 * lands: on a tablet two children press at once, and iOS sends no click for the second finger
 * while the first one is still down.
 */
@Component({
  selector: 'app-tug-panel',
  template: `
    <p class="sum" aria-hidden="true">
      <span class="text" [class.is-long]="text().length > 11">{{ words()(text()) }}</span>
    </p>
    <div class="answers" role="group" [attr.aria-label]="spoken()">
      @for (choice of shown().choices; track $index) {
        <button
          type="button"
          [class.is-struck]="!solved() && struck().includes(choice)"
          [class.is-right]="!!solved() && choice === shown().answer"
          [class.is-hopping]="hint()"
          [attr.aria-disabled]="!open() || struck().includes(choice) ? 'true' : null"
          (pointerdown)="press($event, choice)"
          (click)="click($event, choice)"
          (contextmenu)="$event.preventDefault()"
        >
          {{ choice }}
          @if (keys()[$index]; as key) {
            <kbd aria-hidden="true">{{ key }}</kbd>
          }
        </button>
      }
    </div>
  `,
  styleUrl: './tug-panel.css',
  host: {
    '[class.is-waiting]': '!open() && !solved()',
    '[class.is-solved]': '!!solved()',
    '[style.--mine]': 'color()',
  },
})
export class TugPanel {
  readonly sum = input.required<QuickSum>();
  readonly struck = input<readonly number[]>([]);
  readonly solved = input<Solved | null>(null);
  /** Whether this side may answer now. */
  readonly open = input(true);
  /** The answers hop: "tap one of these", for the first sum only. */
  readonly hint = input(false);
  /** The dragon's colour. */
  readonly color = input.required<string>();
  /** The sum for a screen reader. */
  readonly spoken = input.required<string>();
  /** The keyboard keys of the four answers. */
  readonly keys = input<readonly string[]>([]);
  /** The signs as the child's school writes them. */
  readonly words = input<(text: string) => string>((text) => text);
  readonly choose = output<number>();

  protected readonly shown = computed(() => this.solved()?.sum ?? this.sum());
  protected readonly text = computed(() => {
    const { text, answer } = this.shown();
    const sum = shownSum(text);
    return this.solved() ? sum.replace('?', String(answer)) : sum;
  });

  protected press(event: PointerEvent, choice: number) {
    if (event.button === 0) this.choose.emit(choice);
  }

  /** A click that no finger or mouse made: the Enter key, or a screen reader. */
  protected click(event: MouseEvent, choice: number) {
    if (event.detail === 0) this.choose.emit(choice);
  }
}
