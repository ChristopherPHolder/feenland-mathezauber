import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { Locale } from '../../core/messages';
import { MotionPreference } from '../../core/motion';
import { PostDemo } from './post-demo';
import { type PostDemoKey, postDemoText, postDemoTranslations } from './post-demo-text';
import { FILM_VILLAGE, filmFrame, filmOf } from './post-films';
import { type DemoKind, POST_CARDS } from './post-levels';
import { fly, houseOf, isClosing, type Token } from './post-village';

const KINDS: readonly DemoKind[] = [
  'first',
  'lay',
  'towards',
  'gaps',
  'mend',
  'where',
  'plan',
  'names',
  'loop',
  'stops',
  'compass',
  'without',
  'rainbow',
  'pack',
  'times',
];
const LOCALES: readonly Locale[] = ['en', 'de', 'es', 'fr'];

describe('the films of the post', () => {
  it('has one for every level', () => {
    for (const card of POST_CARDS) expect(KINDS).toContain(card.demo);
  });

  it.each(KINDS)('%s: ends with the letter at the door it was meant for', (kind) => {
    const film = filmOf(kind);
    const last = film.shots.at(-1)!;
    expect(last).toMatchObject({ caption: 'capHome', landing: 'home' });
    expect(last.pose).toMatchObject(houseOf(film.village, film.to).at);
    expect(film.shots.reduce((ms, shot) => ms + shot.ms, 0)).toBeLessThan(26_000);
    for (const shot of film.shots) expect(shot.ms).toBeGreaterThanOrEqual(300);
    if (kind === 'plan') return;
    // What lies there at the end is the way that was flown.
    const route = last.tokens as readonly Token[];
    const home = houseOf(film.village, film.to).at;
    const pickups = film.stops.map((who) => houseOf(film.village, who).at);
    expect(fly(film.village, film.start, route, home, pickups, film.rules).landing).toBe('home');
    if (film.stops.length)
      expect(filmFrame(film, last).stops!.every(({ done }) => done)).toBe(true);
  });

  it.each(KINDS)('%s: lights a card for every move, never two cards on', (kind) => {
    const film = filmOf(kind);
    film.shots.forEach((shot, index) => {
      const before = film.shots[index - 1];
      if (shot.lit === null || !before || before.lit === null || shot.lit === before.lit) return;
      const { tokens } = shot;
      const loops = tokens.includes('open');
      expect(loops || shot.lit === before.lit + 1).toBe(true);
      expect(Math.abs(shot.spin - before.spin)).toBeLessThanOrEqual(1);
    });
  });

  it('lays only cards its pile has, the same ones as the level', () => {
    for (const kind of KINDS) {
      const { pile, shots } = filmOf(kind);
      for (const { tokens, finger } of shots) {
        for (const one of tokens)
          if (kind !== 'where' && one !== 'gap' && one !== 'close' && kind !== 'times')
            expect(pile).toContain(one);
        if (finger && !['fly', 'house', 'plan', 'way'].includes(finger))
          expect(pile).toContain(finger);
      }
    }
    expect(filmOf('loop').pile).toContain('open');
    expect(filmOf('times').pile.every(isClosing)).toBe(true);
    expect(filmOf('without').pile).not.toContain('right');
  });

  it('shows no answer before the finger taps it', () => {
    const film = filmOf('where');
    const first = film.shots[0]!;
    expect(filmFrame(film, first).to).toBeNull();
    expect(filmFrame(film, film.shots.at(-1)!).to).toBe('bear');
    expect(filmFrame(filmOf('names'), first).names).toBe(true);
  });

  it.each(LOCALES)('%s: has every text, with short captions', (locale) => {
    const keys = Object.keys(postDemoTranslations.en) as PostDemoKey[];
    expect(Object.keys(postDemoTranslations[locale]).sort()).toEqual([...keys].sort());
    for (const key of keys) {
      const text = postDemoText(locale, key);
      expect(text.trim(), key).not.toBe('');
      if (key.startsWith('cap')) {
        const words = text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word));
        expect(words.length, text).toBeLessThanOrEqual(10);
      }
    }
  });

  it.each(LOCALES)('%s: names the field the film is about', (locale) => {
    expect(postDemoText(locale, 'capField')).toContain('B4');
    expect(houseOf(FILM_VILLAGE, filmOf('names').to).at).toEqual({ x: 1, y: 1 });
  });
});

describe('a film on the page', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.inject(LocaleService).select('en');
    TestBed.inject(MotionPreference).set(false);
  });
  afterEach(() => {
    TestBed.inject(MotionPreference).set(false);
    vi.useRealTimers();
  });

  function show(kind: DemoKind) {
    const fixture = TestBed.createComponent(PostDemo);
    fixture.componentRef.setInput('kind', kind);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      root,
      caption: () => root.querySelector('.caption-line:not(.sizer)')?.textContent?.trim(),
      button: () => root.querySelector<HTMLButtonElement>('ui-film-controls button')!,
      wait: (ms: number) => {
        vi.advanceTimersByTime(ms);
        fixture.detectChanges();
      },
    };
  }
  const en = postDemoTranslations.en;

  it.each(KINDS)('%s: plays by itself once and rests at the open door', (kind) => {
    const film = show(kind);
    expect(film.caption()).not.toBe(en.capHome);
    const dot = () => film.root.querySelector('ui-film-controls li.on')?.textContent?.trim();
    expect(dot()).toBe('1');
    film.wait(60_000);
    expect(film.caption()).toBe(en.capHome);
    expect(dot()).toBe(String(film.root.querySelectorAll('ui-film-controls li').length));
    film.wait(60_000);
    expect(film.caption()).toBe(en.capHome);
    expect(film.button().getAttribute('aria-label')).toBe(en.demoReplay);
    expect(film.root.querySelector('.film')!.getAttribute('aria-hidden')).toBe('true');
    expect(film.root.querySelector('.sr-only')!.textContent).toMatch(/dragon|plan|house/i);
  });

  it('is a row of stills under calm motion', () => {
    TestBed.inject(MotionPreference).set(true);
    const film = show('lay');
    film.wait(60_000);
    expect(film.caption()).toBe(en.capLetter);
    expect(film.button().getAttribute('aria-label')).toBe(en.demoNext);
    for (let taps = 1; taps < filmOf('lay').shots.length; taps++) {
      film.button().click();
      film.fixture.detectChanges();
    }
    expect(film.caption()).toBe(en.capHome);
  });
});
