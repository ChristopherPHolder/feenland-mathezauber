import { Component, computed, input } from '@angular/core';
import { PICTURES } from '../../core/accounts/accounts-api';
import type { PictureSequence } from '../../core/accounts/grown-up-api';
import { PICTURE_SYMBOLS } from '../../core/accounts/picture-symbols';
import { accountTranslator } from './account-text';

/** A picture password, in order, each picture with its number and its name. */
@Component({
  selector: 'app-picture-row',
  template: `<ol>
    @for (picture of named(); track $index) {
      <li>
        <span class="symbol" aria-hidden="true">{{ picture.symbol }}</span>
        <span class="name">{{ t('pictureStep', { n: $index + 1, picture: picture.label }) }}</span>
      </li>
    }
  </ol>`,
  styles: `
    ol {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: var(--space-small);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      padding: var(--space-small) 4px;
      border: 2px solid var(--parchment-deep);
      border-radius: var(--radius-chip);
      background: var(--paper);
      text-align: center;
    }
    .symbol {
      font-size: 34px;
      line-height: 1.2;
    }
    .name {
      font-size: 14px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
  `,
})
export class PictureRow {
  readonly pictures = input.required<PictureSequence>();
  protected readonly t = accountTranslator();
  protected readonly named = computed(() =>
    this.pictures().map((id) => {
      const name = PICTURES[id] ?? 'star';
      return { symbol: PICTURE_SYMBOLS[name], label: this.t(name) };
    }),
  );
}
