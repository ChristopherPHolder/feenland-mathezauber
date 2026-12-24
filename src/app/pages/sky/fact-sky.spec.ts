import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';
import { FactMemory } from '../../core/facts/fact-memory';
import { factTranslations } from '../../core/facts/fact-messages';
import { LocaleService } from '../../core/locale';
import { locales } from '../../core/messages';
import { FactSky } from './fact-sky';

describe('The starry sky', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });
  afterEach(() => TestBed.resetTestingModule());

  function setup() {
    const fixture = TestBed.createComponent(FactSky);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const star = (row: number, col: number) =>
      page.querySelector<HTMLButtonElement>(`[data-star="${row}-${col}"]`)!;
    return { fixture, page, star };
  }
  const gold = (text: string) => {
    const facts = TestBed.inject(FactMemory);
    facts.missed(text, new Date(2026, 0, 1));
    facts.startRound();
    for (const day of [1, 2, 5, 12]) facts.known(text, new Date(2026, 0, day));
  };

  it('opens on the sky the child has played most, at a star that is on its way', () => {
    gold('7 × 8');
    TestBed.inject(FactMemory).missed('3 × 6');
    const { page, star } = setup();
    expect(page.querySelector<HTMLInputElement>('input:checked')?.value).toBe('×');
    expect(page.querySelectorAll('button.star')).toHaveLength(81);
    expect(page.querySelectorAll('button.is-gold')).toHaveLength(2);
    expect(star(8, 7).getAttribute('aria-label')).toBe('8 × 7, golden');
    expect(page.querySelector('.sum')?.textContent).toBe('3 × 6 = ?');
  });

  it('shows the answer only once the fact is golden, and the level that practises it', () => {
    gold('7 × 8');
    const { fixture, page, star } = setup();
    star(7, 8).click();
    fixture.detectChanges();
    expect(page.querySelector('.sum')?.textContent).toBe('7 × 8 = 56');
    star(7, 9).click();
    fixture.detectChanges();
    expect(page.querySelector('.panel')?.textContent).not.toContain('63');
    expect(page.querySelector('.panel a')?.getAttribute('href')).toBe('/adventure/practice-30-37');
  });

  it('is one stop for the keyboard, with arrows from star to star', () => {
    const { fixture, page, star } = setup();
    document.body.append(page);
    expect(page.querySelectorAll('button.star[tabindex="0"]')).toHaveLength(1);
    star(1, 1).focus();
    const press = (key: string) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      document.activeElement!.dispatchEvent(event);
      fixture.detectChanges();
      return event.defaultPrevented;
    };
    press('ArrowRight');
    expect(press('ArrowDown')).toBe(true);
    expect(document.activeElement).toBe(star(2, 2));
    press('ArrowUp');
    // At the edge the page may scroll.
    expect(press('ArrowUp')).toBe(false);
    page.remove();
  });

  it('writes the signs as the child’s school does', () => {
    TestBed.inject(FactMemory).missed('56 ÷ 8');
    TestBed.inject(LocaleService).select('de');
    expect(setup().page.querySelector('.sum')?.textContent).toBe('56 : 8 = ?');
  });

  it('has every word in every language, and never calls a star wrong', () => {
    for (const locale of locales)
      for (const text of Object.values(factTranslations[locale])) {
        expect(text).toBeTruthy();
        expect(text).not.toMatch(/wrong|mistake|falsch|fehler|error|erreur|faux/i);
      }
  });
});
