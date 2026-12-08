import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { GardenDemo } from './garden-demo';
import { gardenDemoTranslations } from './garden-demo-text';

describe('the garden film', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function play(alternate = false) {
    const fixture = TestBed.createComponent(GardenDemo);
    fixture.componentRef.setInput('alternate', alternate);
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

  it('has every caption in every language', () => {
    const keys = Object.keys(gardenDemoTranslations.en);
    for (const text of Object.values(gardenDemoTranslations)) {
      expect(Object.keys(text)).toEqual(keys);
      for (const line of Object.values(text)) expect(line.length).toBeGreaterThan(0);
    }
  });
});
