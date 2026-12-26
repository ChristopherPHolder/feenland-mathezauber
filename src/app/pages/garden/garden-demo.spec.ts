import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { GardenDemo, GardenDemoKind } from './garden-demo';
import { gardenDemoTranslations } from './garden-demo-text';

describe('the garden film', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // The language is remembered between tests: every test starts in English.
    TestBed.inject(LocaleService).select('en');
  });
  afterEach(() => vi.useRealTimers());

  function play(alternate = false, kind: GardenDemoKind = 'fill') {
    const fixture = TestBed.createComponent(GardenDemo);
    fixture.componentRef.setInput('alternate', alternate);
    fixture.componentRef.setInput('kind', kind);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const numbers = () =>
      [...root.querySelectorAll('.stone .number')].map((node) => node.textContent?.trim());
    const end = () => {
      vi.advanceTimersByTime(20_000);
      fixture.detectChanges();
    };
    return { fixture, root, numbers, end };
  }

  it('starts with one number and ends with the stones to the right and below written', () => {
    const film = play();
    expect(film.numbers()).toEqual(['34', '', '']);
    film.end();
    expect(film.numbers()).toEqual(['34', '35', '44']);
    expect(film.root.querySelector('.rule text')?.textContent?.trim()).toBe('+10');
    expect(film.root.querySelector('.caption')?.textContent?.trim()).toBe(
      gardenDemoTranslations.en.demoDown,
    );
  });

  it('uses other made-up numbers when the turn on screen has the usual ones', () => {
    const film = play(true);
    film.end();
    expect(film.numbers()).toEqual(['62', '63', '72']);
  });

  it('is a picture for the eyes with a labelled replay button, in German too', () => {
    TestBed.inject(LocaleService).select('de');
    const film = play();
    expect(film.root.querySelector('svg.film')?.getAttribute('aria-hidden')).toBe('true');
    film.end();
    expect(film.root.querySelector('.replay')?.getAttribute('aria-label')).toBe(
      gardenDemoTranslations.de.demoReplay,
    );
    expect(film.root.querySelector('.caption')?.textContent?.trim()).toBe(
      'Ein Stein nach unten: 10 mehr.',
    );
  });

  it('walks a way arrow by arrow and only then shows where Momo lands', () => {
    const film = play(false, 'way');
    const chips = () =>
      [...film.root.querySelectorAll('.chip text')].map((node) => node.textContent?.trim());
    expect(chips()).toEqual(['34', '→', '↓', '?']);
    expect(film.numbers()).toEqual(['34', '', '']);
    expect(film.root.querySelectorAll('.way-arrow')).toHaveLength(0);
    film.end();
    expect(film.numbers()).toEqual(['34', '35', '45']);
    expect(film.root.querySelectorAll('.way-arrow')).toHaveLength(2);
    expect(film.root.querySelector('.caption')?.textContent?.trim()).toBe(
      gardenDemoTranslations.en.wayRule,
    );
    const other = play(true, 'way');
    other.end();
    expect(other.numbers()).toEqual(['62', '63', '73']);
  });

  it('finds a stone on the garden with its rulers: a wrong tap shows its number first', () => {
    const film = play(false, 'find');
    const rulers = ['1', '2', '3', '4', '5', '6', '7', '11', '21', '31', '41', '51'];
    expect(film.numbers()).toEqual(rulers);
    expect(film.root.querySelector('.clue-number')?.textContent?.trim()).toBe('24');
    expect(film.root.querySelector('.pad')).toBeNull();
    vi.advanceTimersByTime(2000);
    film.fixture.detectChanges();
    expect(film.root.querySelector('.stone.poked .number')?.textContent?.trim()).toBe('14');
    expect(film.root.querySelector('.stone.found')).toBeNull();
    film.end();
    expect(film.root.querySelector('.stone.found .number')?.textContent?.trim()).toBe('24');
    expect(film.root.querySelector('.caption')?.textContent?.trim()).toBe(
      gardenDemoTranslations.en.findRule,
    );
    const other = play(true, 'find');
    other.end();
    expect(other.root.querySelector('.stone.found .number')?.textContent?.trim()).toBe('35');
  });

  it('walks a way back from the last arrow to the stone Momo started on', () => {
    const film = play(false, 'back');
    const chips = () =>
      [...film.root.querySelectorAll('.chip text')].map((node) => node.textContent?.trim());
    expect(chips()).toEqual(['?', '→', '↓', '45']);
    expect(film.numbers()).toEqual(['', '', '45']);
    film.end();
    expect(film.numbers()).toEqual(['34', '35', '45']);
    expect(film.root.querySelector('.caption')?.textContent?.trim()).toBe(
      gardenDemoTranslations.en.backRule,
    );
  });

  it('plays the twists on the small garden, each with two sets of numbers', () => {
    const ends: [GardenDemoKind, string, string][] = [
      ['gaps', '14,34', '26,46'],
      ['sums', '35', '46'],
      ['trail', '5,14,23,32,41', '3,14,25,36,47'],
      ['rules', '24,34,44,54', '26,36,46,56'],
    ];
    for (const [kind, usual, other] of ends)
      for (const alternate of [false, true]) {
        const film = play(alternate, kind);
        film.end();
        const found = [...film.root.querySelectorAll('.stone.found .number')].map((node) =>
          node.textContent?.trim(),
        );
        expect(found.join(), `${kind} ${alternate}`).toBe(alternate ? other : usual);
      }
  });

  it('starts over when the kind of turn changes', () => {
    const film = play(false, 'way');
    film.end();
    film.fixture.componentRef.setInput('kind', 'find');
    film.fixture.detectChanges();
    expect(film.root.querySelector('.caption')?.textContent?.trim()).toBe(
      gardenDemoTranslations.en.findLook,
    );
  });

  it('has every caption in every language', () => {
    const keys = Object.keys(gardenDemoTranslations.en);
    for (const text of Object.values(gardenDemoTranslations)) {
      expect(Object.keys(text)).toEqual(keys);
      for (const line of Object.values(text)) expect(line.length).toBeGreaterThan(0);
    }
  });
});
