import { DOCUMENT } from '@angular/common';
import { computed, inject, Service, signal } from '@angular/core';
import { loadMessages, Locale, locales, MessageKey, Messages, messagesFor } from './messages';
import { Hero } from './players/hero';
import { heroTable } from './players/hero-words';
import { isMissingChunk, reloadFresh } from './stale-build';

const KEY = 'feenland.locale';
/** What the browser tab and a search result say; index.html starts with the English one. */
const TITLES: Readonly<Record<Locale, string>> = {
  en: 'Scoluna: free maths games for children',
  de: 'Scoluna: kostenlose Mathespiele für Kinder',
  es: 'Scoluna: juegos de matemáticas gratis para niños',
  fr: 'Scoluna : jeux de maths gratuits pour enfants',
};

export function detectLocale(languages: readonly string[]): Locale {
  return (
    languages
      .map((language) => language.toLowerCase().split('-')[0])
      .find((language): language is Locale => locales.some((locale) => locale === language)) ?? 'en'
  );
}
/**
 * The language this device opens in: the one picked before, else the one of the guide that led
 * here (`?lang=de`, docs/guides.md), else the browser's.
 */
export function startLocale(view: Window | null | undefined): Locale {
  try {
    const saved = view?.localStorage.getItem(KEY);
    const known = locales.find((locale) => locale === saved);
    if (known) return known;
  } catch {
    /* Fall back to browser language. */
  }
  const asked = new URLSearchParams(view?.location.search).get('lang');
  return detectLocale([...(asked ? [asked] : []), ...(view?.navigator.languages ?? [])]);
}
@Service()
export class LocaleService {
  private readonly document = inject(DOCUMENT);
  private readonly hero = inject(Hero);
  private readonly selected = signal<Locale>(startLocale(this.document.defaultView));
  readonly locale = this.selected.asReadonly();
  private wanted = this.selected();
  /** The messages in the chosen language, with hero lines told about the player. */
  readonly messages = computed<Messages>(() => {
    const table = messagesFor(this.locale());
    if (!table)
      throw new Error(`No messages for ${this.locale()}: load them before the app starts`);
    return heroTable(table, this.hero.words());
  });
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
  /**
   * Changes the language, as soon as its messages are here. The last one picked wins. Until then,
   * and without a connection, `locale()` stays the old one, and so should what a picker shows.
   */
  select(locale: Locale) {
    this.wanted = locale;
    if (messagesFor(locale)) {
      this.use(locale);
      return;
    }
    loadMessages(locale).then(
      () => {
        if (this.wanted === locale) this.use(locale);
      },
      (error: unknown) => {
        if (this.wanted !== locale) return;
        // Offline: the app stays as it is. After a deploy: the new build opens in that language.
        if (!isMissingChunk(error) || this.document.defaultView?.navigator.onLine === false) return;
        this.remember(locale);
        reloadFresh(this.document, Date.now());
      },
    );
  }
  private use(locale: Locale) {
    this.selected.set(locale);
    this.apply();
    this.remember(locale);
  }
  private remember(locale: Locale) {
    try {
      this.document.defaultView?.localStorage.setItem(KEY, locale);
    } catch {
      /* Preference remains usable in memory. */
    }
  }
  private apply() {
    this.document.documentElement.lang = this.locale();
    this.document.title = TITLES[this.locale()];
  }
}
