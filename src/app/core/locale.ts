import { DOCUMENT } from '@angular/common';
import { computed, inject, Service, signal } from '@angular/core';
import { Locale, locales, MessageKey, translations } from './messages';
import { Hero } from './players/hero';
import { heroTable } from './players/hero-words';
export function detectLocale(languages: readonly string[]): Locale {
  return (
    languages
      .map((language) => language.toLowerCase().split('-')[0])
      .find((language): language is Locale => locales.some((locale) => locale === language)) ?? 'en'
  );
}
@Service()
export class LocaleService {
  private readonly document = inject(DOCUMENT);
  private readonly hero = inject(Hero);
  private readonly selected = signal<Locale>(this.initial());
  readonly locale = this.selected.asReadonly();
  /** The messages in the chosen language, with hero lines told about the player. */
  readonly messages = computed(() => heroTable(translations[this.locale()], this.hero.words()));
  constructor() {
    this.apply();
  }
  /** A localized message; `{name}` placeholders take `values`, with numbers formatted for the locale. */
  t(key: MessageKey, values: Record<string, string | number> = {}): string {
    return Object.entries(values).reduce(
      (text, [name, value]) =>
        text.replaceAll(`{${name}}`, typeof value === 'number' ? this.format(value) : value),
      this.messages()[key],
    );
  }
  format(value: number): string {
    return new Intl.NumberFormat(this.locale()).format(value);
  }
  select(locale: Locale) {
    this.selected.set(locale);
    this.apply();
    try {
      this.document.defaultView?.localStorage.setItem('feenland.locale', locale);
    } catch {
      /* Preference remains usable in memory. */
    }
  }
  private initial(): Locale {
    try {
      const saved = this.document.defaultView?.localStorage.getItem('feenland.locale');
      if (locales.some((locale) => locale === saved)) return saved as Locale;
    } catch {
      /* Fall back to browser language. */
    }
    return detectLocale(this.document.defaultView?.navigator.languages ?? []);
  }
  private apply() {
    this.document.documentElement.lang = this.locale();
    this.document.title = 'Feenland Mathezauber';
  }
}
