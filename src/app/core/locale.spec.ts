import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService, startLocale } from './locale';
import { isMissingChunk } from './stale-build';
import type { Locale, Messages } from './messages';

const downloads = vi.hoisted(() => ({
  here: new Set<string>(['en']),
  waiting: new Map<string, { arrive: () => void; fail: (error: Error) => void }>(),
}));
vi.mock('./messages', async (original) => {
  const real = await original<typeof import('./messages')>();
  return {
    ...real,
    messagesFor: (locale: Locale): Messages | undefined =>
      downloads.here.has(locale) ? real.messagesFor(locale) : undefined,
    loadMessages: (locale: Locale) =>
      new Promise<void>((resolve, reject) => {
        downloads.waiting.set(locale, {
          arrive: () => {
            downloads.here.add(locale);
            resolve();
          },
          fail: reject,
        });
      }),
  };
});

describe('LocaleService', () => {
  const settle = () => new Promise((done) => setTimeout(done));
  beforeEach(() => {
    localStorage.clear();
    downloads.here = new Set(['en']);
    downloads.waiting.clear();
  });
  afterEach(() => TestBed.resetTestingModule());

  it('keeps the old language on screen until the new one has arrived', async () => {
    const i = TestBed.inject(LocaleService);
    i.select('de');
    expect(i.t('loading')).toBe('Loading…');
    expect(localStorage.getItem('feenland.locale')).toBeNull();
    downloads.waiting.get('de')!.arrive();
    await settle();
    expect(i.locale()).toBe('de');
    expect(i.t('loading')).toBe('Wird geladen…');
    expect(document.documentElement.lang).toBe('de');
    expect(localStorage.getItem('feenland.locale')).toBe('de');
  });

  it('ends in the language picked last, whichever arrives last', async () => {
    const i = TestBed.inject(LocaleService);
    i.select('de');
    i.select('fr');
    downloads.waiting.get('fr')!.arrive();
    downloads.waiting.get('de')!.arrive();
    await settle();
    expect(i.locale()).toBe('fr');
  });

  it('stays as it is when a language cannot be fetched', async () => {
    const i = TestBed.inject(LocaleService);
    i.select('es');
    downloads.waiting.get('es')!.fail(new Error('no connection'));
    await settle();
    expect(i.locale()).toBe('en');
    expect(localStorage.getItem('feenland.locale')).toBeNull();
  });

  it('forgets about a language that fails after another one was picked', async () => {
    const i = TestBed.inject(LocaleService);
    i.select('de');
    i.select('en');
    const gone = new TypeError('Failed to fetch dynamically imported module: /assets/de.js');
    expect(isMissingChunk(gone)).toBe(true);
    downloads.waiting.get('de')!.fail(gone);
    await settle();
    expect(i.locale()).toBe('en');
    expect(localStorage.getItem('feenland.locale')).toBe('en');
  });

  it('starts in the saved language, else the browser’s, else English', () => {
    const view = (saved: string | null, ...languages: string[]) =>
      ({
        localStorage: { getItem: () => saved },
        navigator: { languages },
        location: { search: '' },
      }) as unknown as Window;
    expect(startLocale(view('fr', 'de-AT'))).toBe('fr');
    expect(startLocale(view('xx', 'it', 'de-AT'))).toBe('de');
    expect(startLocale(view(null, 'it'))).toBe('en');
    const blocked = {
      get localStorage(): Storage {
        throw new DOMException('blocked', 'SecurityError');
      },
      navigator: { languages: ['es-ES'] },
      location: { search: '' },
    } as unknown as Window;
    expect(startLocale(blocked)).toBe('es');
  });

  it('opens in the language of the guide that led here, unless one was picked before', () => {
    const from = (search: string, saved: string | null = null) =>
      startLocale({
        localStorage: { getItem: () => saved },
        navigator: { languages: ['en-GB'] },
        location: { search },
      } as unknown as Window);
    expect(from('?lang=de&utm_source=guide')).toBe('de');
    expect(from('?lang=de', 'fr')).toBe('fr');
    expect(from('?lang=xx')).toBe('en');
  });

  it('names the page in its language, for the tab and for search results', () => {
    downloads.here.add('de');
    localStorage.setItem('feenland.locale', 'de');
    TestBed.inject(LocaleService);
    expect(document.title).toBe('Scoluna: kostenlose Mathespiele für Kinder');
  });
});
