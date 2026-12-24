import { Component, inject } from '@angular/core';
import { Icon } from '@feenland/ui';
import { LocaleService } from '../core/locale';
import { Locale, locales } from '../core/messages';

const NAMES: Readonly<Record<Locale, string>> = {
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
  fr: 'Français',
};

/**
 * The language, as a small pill with each language named in itself. Shown in the header of the
 * start screens (issue #514), where a child or grown-up picks it before anything else.
 */
@Component({
  selector: 'app-language-picker',
  imports: [Icon],
  template: `<label>
    <ui-icon kind="globe" />
    <span class="sr-only">{{ i.t('language') }}</span>
    <select (change)="pick($event)">
      @for (locale of locales; track locale) {
        <option [value]="locale" [selected]="locale === i.locale()" [attr.lang]="locale">
          {{ names[locale] }}
        </option>
      }
    </select>
  </label>`,
  styles: `
    label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 46px;
      padding: 0 6px 0 14px;
      border-radius: var(--radius-button);
      background: var(--paper);
      box-shadow: var(--shadow-rest);
    }
    label:focus-within {
      outline: 3px solid var(--focus);
      outline-offset: 3px;
    }
    ui-icon {
      width: 22px;
      height: 22px;
    }
    select {
      min-height: 44px;
      border: 0;
      background: transparent;
      color: var(--ink);
      font-size: 16px;
    }
    select:focus {
      outline: none;
    }
  `,
})
export class LanguagePicker {
  protected readonly i = inject(LocaleService);
  protected readonly locales = locales;
  protected readonly names = NAMES;

  protected pick(event: Event) {
    const select = event.target as HTMLSelectElement;
    const locale = locales.find((item) => item === select.value);
    if (locale) this.i.select(locale);
    // The old language until the new one has arrived; then the options follow `locale()`.
    select.value = this.i.locale();
  }
}
