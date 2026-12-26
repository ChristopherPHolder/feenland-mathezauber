import type { WritableSignal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import type { Locale } from '../../core/messages';
import { recordedRounds } from '../../testing/recorded-rounds';
import { Calendar } from './calendar';
import type { CalendarFrame } from './calendar-frame';
import { calendarTranslations } from './calendar-messages';
import { CalendarScores } from './calendar-scores';
import { type Answer, calendarStages, type Task, weekdayAnswer } from './calendar-tasks';

const en = calendarTranslations.en;
const LEVELS = calendarStages.map(({ stage }) => stage);
const OWN_KEY = 'feenland.this-device.calendar-days.v1';

/** Moves time on in quarter seconds, letting the page and its effects catch up at each step. */
function step(fixture: ComponentFixture<unknown>, ms: number) {
  for (let t = 0; t < ms; t += 250) {
    vi.advanceTimersByTime(Math.min(250, ms - t));
    fixture.detectChanges();
  }
}
/** Angular takes a whole round of taps for an endless loop unless the browser gets a turn. */
const browserTurn = () => Promise.resolve();

interface Internals {
  round: WritableSignal<{
    tasks: readonly Task[];
    comebackOf: readonly (number | null)[];
    index: number;
    found: boolean;
    asleep: boolean;
    results: readonly boolean[];
    score: number;
    gain: number;
    streak: number;
    bestStreak: number;
    complete: boolean;
  }>;
  task(): Task;
  frame(): CalendarFrame;
  nextTap(): string | null;
  golden(): boolean;
  secondsLeft(): number;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.calendar-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [Calendar],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(Calendar);
  fixture.detectChanges();
  const page = fixture.nativeElement as HTMLElement;
  const game = fixture.componentInstance as unknown as Internals;
  const click = (selector: string, index = 0) => {
    const button = page.querySelectorAll<HTMLButtonElement>(selector)[index];
    if (!button) throw new Error(`No ${selector} ${index}`);
    button.click();
    vi.advanceTimersByTime(20);
    fixture.detectChanges();
  };
  /** Everything that can be tapped, in the order of its buttons. */
  const choices = (): Answer[] => {
    const { tap, cards, right } = game.task();
    if (tap === 'cards') return [...cards];
    const board = fixture.debugElement.query((node) => node.name === 'app-calendar-board');
    const places = board.componentInstance.places() as { answer: Answer }[];
    expect(right.every((one) => places.some(({ answer }) => answer === one))).toBe(true);
    return places.map(({ answer }) => answer);
  };
  const tap = (answer: Answer) =>
    click(game.task().tap === 'cards' ? '.cards button' : '.place', choices().indexOf(answer));
  const wrong = () => {
    const { inRow, right } = game.task();
    // Every birthday is right in its turn, so the wrong one is the last of the row.
    return inRow ? right.at(-1)! : choices().find((one) => !right.includes(one))!;
  };
  const solve = () => {
    const { all, right } = game.task();
    for (const one of all ? right : right.slice(0, 1)) tap(one);
    expect(game.round().found).toBe(true);
  };
  const goOn = () => {
    click('button.next');
    step(fixture, 250);
  };
  return {
    fixture,
    page,
    game,
    click,
    tap,
    choices,
    wrong,
    solve,
    goOn,
    start: () => {
      click('.start-dock button');
      step(fixture, 500);
    },
    text: (selector: string) =>
      page.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
  };
}

describe('The Calendar House', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('opens on the level card with the film, the pace, the house and the own days', () => {
    const { page, start, game } = setup('calendar-3');
    expect(page.querySelectorAll('.ui-level')).toHaveLength(20);
    expect(page.querySelector('.ui-level[aria-current="page"]')!.textContent!.trim()).toBe('3');
    expect(page.querySelector('app-calendar-demo')).not.toBeNull();
    expect(page.querySelectorAll('.house .window')).toHaveLength(12);
    expect(page.querySelectorAll('.ui-pace-card input')).toHaveLength(4);
    expect(page.querySelector('.own-open')).not.toBeNull();
    start();
    expect(game.frame().doze).toBe(0);
    expect(page.querySelector('ui-time-track')).toBeNull();
  });

  it.each(LEVELS)('level %i can be played to the end', async (level) => {
    const rounds = recordedRounds();
    const { start, solve, goOn, game, page } = setup(`calendar-${level}`);
    start();
    const { length } = game.round().tasks;
    for (let visitor = 0; visitor < length; visitor++) {
      solve();
      goOn();
      await browserTurn();
    }
    expect(game.round().complete).toBe(true);
    expect(rounds()).toEqual([
      { levelId: `calendar-${level}`, stars: 3, correct: length, mistakes: 0 },
    ]);
    expect(page.querySelector('app-level-winnings')).not.toBeNull();
    expect(TestBed.inject(CalendarScores).things()).toBe(length);
  });

  it('opens a wrong door, says what is there and where to look, and points at nothing', () => {
    const { fixture, start, tap, wrong, game, page, text } = setup('calendar-1');
    start();
    const missed = wrong();
    tap(missed);
    expect(game.frame().slip?.at).toBe(missed);
    expect(text('.hint')).toContain(en.hintLead);
    expect(game.nextTap()).toBeNull();
    expect(page.querySelectorAll('.place.tried')).toHaveLength(1);
    // The same door does nothing the second time.
    tap(missed);
    expect(game.round().found).toBe(false);
    step(fixture, 2000);
    expect(game.frame().slip).toBeNull();
    // The hint stays, and the board does not start to point even after a long while.
    step(fixture, 20_000);
    expect(text('.hint')).toContain(en.hintLead);
    expect(game.nextTap()).toBeNull();
    expect(game.frame().hops).toEqual([]);
  });

  it('tells a screen reader which window has lost its sign, never its month', async () => {
    const { start, solve, goOn, game, page } = setup('calendar-4');
    start();
    let asked = 0;
    for (let visitor = 0; visitor < game.round().tasks.length; visitor++) {
      const { kind, right } = game.task();
      if (kind === 'sign') {
        const windows = page.querySelector('app-calendar-board .sr-only')!.textContent!.split(', ');
        const marked = windows.filter((name) => name.includes('question mark'));
        // Every window without a sign says so in two parts: its place and what is missing.
        const n = Number(right[0]!.slice(1));
        expect(marked).toEqual(['with a question mark']);
        expect(page.querySelector('app-calendar-board .sr-only')!.textContent).toContain(
          `Window ${n}, with a question mark`,
        );
        asked++;
      }
      solve();
      goOn();
      await browserTurn();
    }
    expect(asked).toBeGreaterThan(0);
  });

  it('says what to tap until the first doors are open, and never after a slip', () => {
    const { start, tap, wrong, solve, goOn, game, text } = setup('calendar-1');
    start();
    expect(text('.status')).toBe(en.tapDoor);
    tap(wrong());
    expect(text('.status')).toBe('');
    solve();
    for (let nr = 0; nr < 4; nr++) {
      goOn();
      expect(text('.status')).toBe(game.nextTap() === 'board' ? en.tapDoor : '');
      solve();
    }
    goOn();
    expect(text('.status')).toBe('');
  });

  it('brings a missed question back as another one, and counts first tries only', async () => {
    const rounds = recordedRounds();
    const { start, tap, wrong, solve, goOn, game, page, text } = setup('calendar-10');
    start();
    const own = game.round().tasks.length;
    const first = game.task();
    tap(wrong());
    solve();
    expect(game.round().tasks).toHaveLength(own + 1);
    expect(text('.status')).toContain(en.statusBack.replace('{name} ', ''));
    let back = 0;
    while (!game.round().complete) {
      if (!game.round().found) {
        if (game.round().comebackOf[game.round().index] !== null) {
          back++;
          expect(game.task().visitor).toBe(first.visitor);
          expect(game.task().key).not.toBe(first.key);
          // The feast stays the last one.
          expect(game.round().index).toBeLessThan(game.round().tasks.length - 1);
        }
        solve();
      }
      goOn();
      await browserTurn();
    }
    expect(back).toBe(1);
    expect(rounds()).toEqual([{ levelId: 'calendar-10', stars: 3, correct: own - 1, mistakes: 1 }]);
    expect(page.querySelectorAll('.guests li')).toHaveLength(own);
    expect(page.querySelectorAll('.guests .first')).toHaveLength(own);
  });

  it('gives two second chances at most, and ends with one star when all went wrong', async () => {
    const rounds = recordedRounds();
    const { start, tap, wrong, solve, goOn, game } = setup('calendar-11');
    start();
    const own = game.round().tasks.length;
    while (!game.round().complete) {
      tap(wrong());
      solve();
      goOn();
      await browserTurn();
    }
    expect(game.round().tasks).toHaveLength(own + 2);
    expect(rounds()).toEqual([{ levelId: 'calendar-11', stars: 1, correct: 0, mistakes: own }]);
  });

  it('doubles the points with the golden key and at the feast', async () => {
    const { start, solve, goOn, game, page } = setup('calendar-2');
    start();
    const gains: number[] = [];
    while (!game.round().complete) {
      expect(!!page.querySelector('.golden-chip')).toBe(game.round().streak >= 3);
      solve();
      gains.push(game.round().gain);
      goOn();
      await browserTurn();
    }
    expect(gains.slice(0, 4)).toEqual([20, 20, 20, 40]);
    expect(gains.at(-1)).toBe(80);
  });

  it('goes on by itself once the way has been counted, but not while help is open', () => {
    const { fixture, start, solve, click, game, page } = setup('calendar-2');
    start();
    solve();
    click('.help');
    expect(page.querySelector('ui-coach-dialog app-calendar-demo')).not.toBeNull();
    step(fixture, 60_000);
    expect(game.round().index).toBe(0);
    [...page.querySelectorAll<HTMLButtonElement>('ui-coach-dialog button')]
      .find((button) => button.textContent!.includes(en.coachGo))!
      .click();
    fixture.detectChanges();
    step(fixture, 12_000);
    expect(game.round().index).toBeGreaterThan(0);
  });

  it('lets Tilo fall asleep, and that only costs the bonus', () => {
    const { fixture, start, solve, game, page, text } = setup('calendar-1', 'fast');
    start();
    expect(page.querySelector('ui-time-track')).not.toBeNull();
    step(fixture, 30_000);
    expect(game.round().asleep).toBe(true);
    expect(game.frame().doze).toBe(1);
    expect(text('.status')).toBe(en.statusAsleep);
    expect(page.querySelector('ui-time-track[data-state="over"]')).not.toBeNull();
    solve();
    expect(game.round().gain).toBe(20);
    expect(game.round().results).toEqual([true]);
    expect(game.frame().doze).toBe(0);
  });

  it('gives the bonus while he is awake, and can be told to stay up', () => {
    const { start, solve, goOn, click, game, page } = setup('calendar-1', 'normal');
    start();
    solve();
    expect(game.round().gain).toBe(35);
    goOn();
    click('ui-time-track .off');
    expect(page.querySelector('ui-time-track')).toBeNull();
    solve();
    expect(game.round().gain).toBe(20);
  });

  it('collects three windows one after the other', () => {
    const { start, solve, goOn, tap, game, text, wrong } = setup('calendar-6');
    start();
    while (game.task().kind !== 'three') {
      solve();
      goOn();
    }
    const [a, b, c] = game.task().right;
    tap(b!);
    expect(text('.status')).toBe('Yes! 2 more.');
    expect(game.frame().open).toEqual([b]);
    tap(wrong());
    expect(game.frame().open).toEqual([b]);
    tap(a!);
    expect(game.round().found).toBe(false);
    tap(c!);
    expect(game.round().found).toBe(true);
    expect(game.round().results.at(-1)).toBe(false);
  });

  it('is played with the keyboard: one stop per board, the arrows go from door to door', () => {
    const { start, page, fixture, game } = setup('calendar-2');
    start();
    const stops = () => [...page.querySelectorAll<HTMLElement>('.place[tabindex="0"]')];
    expect(stops()).toHaveLength(1);
    const { today } = game.task();
    expect(game.frame().today).toBe(weekdayAnswer(today!));
    // It starts where the child starts to count.
    const places = [...page.querySelectorAll<HTMLElement>('.place')];
    expect(places.indexOf(stops()[0]!)).toBe(today! - 1);
    stops()[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    expect(places.indexOf(stops()[0]!)).toBe(today! % 7);
  });

  it('asks about the child’s own days once they are put in, and keeps them on the device', () => {
    localStorage.setItem(
      OWN_KEY,
      JSON.stringify({ version: 1, days: [{ kind: 'birthday', month: 9, day: 28 }] }),
    );
    const { start, solve, goOn, game, text } = setup('calendar-8');
    expect(text('.own')).toContain('28 September');
    start();
    let own = 0;
    for (let index = 0; index < game.round().tasks.length; index++) {
      if (game.task().own) {
        own++;
        expect(game.task().said.date).toMatchObject({ month: 9, day: 28 });
        expect(text('.question')).toMatch(/birthday/);
      }
      solve();
      goOn();
    }
    expect(own).toBe(1);
  });

  it('takes a birthday without a year, says when it is next, and forgets it again', () => {
    const { click, page, fixture } = setup('calendar-1');
    click('.own-open');
    const [day, month] = [
      ...page.querySelectorAll<HTMLSelectElement>('app-calendar-own-days select'),
    ];
    const choose = (select: HTMLSelectElement, value: string) => {
      select.value = value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      fixture.detectChanges();
    };
    choose(day!, '29');
    choose(month!, '2');
    const saved = () => JSON.parse(localStorage.getItem(OWN_KEY) ?? '{"days":[]}').days;
    expect(saved()).toEqual([{ kind: 'birthday', month: 2, day: 29 }]);
    expect(page.querySelector('app-calendar-own-days')!.textContent).toMatch(/29\sFebruary is a/);
    expect(page.querySelector('app-calendar-own-days')!.textContent).not.toMatch(/\b20\d\d\b/);
    page.querySelector<HTMLButtonElement>('app-calendar-own-days button')!.click();
    fixture.detectChanges();
    expect(saved()).toEqual([]);
  });

  it('takes birthdays only in the order of the year, and strikes none out for good', () => {
    const { start, tap, wrong, game, page } = setup('calendar-16');
    start();
    const { right, cards, who } = game.task();
    expect(right).toHaveLength(3);
    const label = (answer: Answer) =>
      page.querySelectorAll('.cards button')[cards.indexOf(answer)]!.getAttribute('aria-label')!;
    // Each card says whose day it is.
    expect(label(cards[0]!)).toContain(en[who[0]!]);
    tap(wrong());
    expect(page.querySelector('.hint')!.textContent).toContain(en.lookRow);
    expect(label(right[2]!)).toContain(en.tried);
    tap(right[0]!);
    expect(label(right[0]!)).toContain('(1)');
    expect(page.querySelector('.rank')!.textContent).toBe('1');
    // What came too early may be tapped again.
    expect(label(right[2]!)).not.toContain(en.tried);
    expect(game.frame().open).toEqual([`m${right[0]!.split('-')[1]}`]);
    tap(right[1]!);
    tap(right[2]!);
    expect(game.round().found).toBe(true);
    expect(game.round().results).toEqual([false]);
  });

  it('does not say the weekday of a door while the names on top are gone', () => {
    const { start, solve, goOn, game, page } = setup('calendar-18');
    start();
    const spoken = () => page.querySelector('app-calendar-board .sr-only')!.textContent!;
    expect(spoken()).toContain(en.headsLost);
    expect(spoken()).not.toMatch(/day,/);
    while (game.task().kind !== 'column') {
      solve();
      goOn();
    }
    const names = () =>
      [...page.querySelectorAll('.place')].map((one) => one.getAttribute('aria-label')!);
    expect(names().every((name) => /^\d+ \w+$/.test(name))).toBe(true);
    solve();
    expect(names().some((name) => name.includes('day, '))).toBe(true);
  });

  it('describes a page without a name by its season and its doors', () => {
    const { start, solve, page, game } = setup('calendar-19');
    start();
    const spoken = () => page.querySelector('app-calendar-board .sr-only')!.textContent!;
    expect(spoken()).toMatch(/season: (spring|summer|autumn|winter)\. It has (28|30|31) doors/);
    solve();
    expect(spoken()).toContain(`${game.task().page!.year}`);
  });

  it.each<Locale>(['de', 'es', 'fr'])('speaks %s all the way through', async (locale) => {
    TestBed.inject(LocaleService);
    localStorage.setItem('feenland.locale', locale);
    TestBed.resetTestingModule();
    const { start, solve, tap, wrong, goOn, game, page } = setup('calendar-14');
    TestBed.inject(LocaleService).select(locale);
    start();
    while (!game.round().complete) {
      if (game.round().index === 1) tap(wrong());
      expect(page.textContent).not.toMatch(/\{\w+\}|undefined|NaN/);
      solve();
      expect(page.textContent).not.toMatch(/\{\w+\}|undefined|NaN/);
      goOn();
      await browserTurn();
    }
    expect(page.textContent).toContain(calendarTranslations[locale].tileVisitors);
  });
});
