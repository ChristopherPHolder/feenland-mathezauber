import { Component, computed, inject, input } from '@angular/core';
import { PatternLock } from '@feenland/ui';
import type { Pattern } from '../../core/accounts/grown-up-api';
import { patternInWords } from '../../core/accounts/login-messages';
import { LocaleService } from '../../core/locale';

/**
 * A kid's pattern lock as a picture (issue #603): the line through the dots, each dot numbered
 * in order and the first one marked, so a child knows where to begin. Screen readers hear it in
 * words. Prints as it shows.
 */
@Component({
  selector: 'app-pattern-picture',
  imports: [PatternLock],
  template: `<ui-pattern-lock [display]="true" [pattern]="pattern()" [label]="words()" />`,
  styles: `
    :host {
      display: block;
      width: 100%;
      max-width: 220px;
    }
    ui-pattern-lock {
      padding: 6px;
      border: 2px solid var(--parchment-deep);
      border-radius: var(--radius-chip);
      background: var(--paper);
    }
  `,
})
export class PatternPicture {
  private readonly i = inject(LocaleService);
  readonly pattern = input.required<Pattern>();
  protected readonly words = computed(() => patternInWords(this.i.locale(), this.pattern()));
}
