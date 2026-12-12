import { Component, computed, input } from '@angular/core';
import { LOGIN_PICTURES, LoginPicture } from '@feenland/ui';
import type { PictureSequence } from '../../core/accounts/grown-up-api';
import { accountTranslator } from './account-text';

/** A picture password, in order, each picture with its number and its name. */
@Component({
  selector: 'app-picture-row',
  imports: [LoginPicture],
  template: `<ol>
    @for (picture of named(); track $index) {
      <li>
        <ui-login-picture [picture]="picture.name" />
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
    ui-login-picture {
      width: 48px;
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
      const name = LOGIN_PICTURES[id] ?? 'star';
      return { name, label: this.t(name) };
    }),
  );
}
