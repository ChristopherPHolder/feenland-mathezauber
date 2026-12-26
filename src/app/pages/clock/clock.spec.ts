import { seeded } from '../../core/random';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { GameMusic } from '../../shared/game-music';
import { Clock } from './clock';
import { ClockItem, startDial, timeChoices, turnCandleSeconds } from './clock-levels';
import { lengthChoices } from './clock-lengths';
import { clockTranslations } from './clock-messages';
import { ClockScores } from './clock-scores';
import { at, digital, minuteOf, wrapDial } from './clock-time';
import { recordedRounds } from '../../testing/recorded-rounds';

const en = clockTranslations.en;

interface Internals {
  random: () => number;
  announce(): void;
  round: WritableSignal<{
    items: readonly ClockItem[];
    index: number;
    dial: number;
    choices: readonly number[];
  }>;
}

function setup(id: string) {
  TestBed.configureTestingModule({
    imports: [Clock],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(Clock);
  (fixture.componentInstance as unknown as Internals).random = seeded(7);
  fixture.detectChanges();
  return fixture;
}

const element = (fixture: ComponentFixture<Clock>) => fixture.nativeElement as HTMLElement;
const music = (fixture: ComponentFixture<Clock>) => fixture.debugElement.injector.get(GameMusic);
const internals = (fixture: ComponentFixture<Clock>) =>
  fixture.componentInstance as unknown as Internals;
const status = (fixture: ComponentFixture<Clock>) =>
  element(fixture).querySelector('.status')!.textContent!.trim();
const card = (fixture: ComponentFixture<Clock>) =>
  element(fixture).querySelector('.event-time')!.textContent!.trim();
const points = (fixture: ComponentFixture<Clock>) =>
  element(fixture).querySelector('.points strong')!.textContent!.trim();

function start(fixture: ComponentFixture<Clock>) {
  element(fixture).querySelector<HTMLButtonElement>('.start-dock button')!.click();
  fixture.detectChanges();
}

/** Puts a known turn on screen. */
function useItem(fixture: ComponentFixture<Clock>, patch: Partial<ClockItem>) {
  internals(fixture).round.update((round) => {
    const items = [...round.items];
    const item: ClockItem = { ...items[round.index], start: undefined, hours: undefined, ...patch };
    items[round.index] = item;
    return {
      ...round,
      items,
      dial: startDial(item),
      field: 'hours' as const,
      choices:
        item.task === 'pick'
          ? timeChoices(item, seeded(3))
          : item.ask === 'words'
            ? lengthChoices(item.length!, seeded(3))
            : [],
    };
  });
  internals(fixture).announce();
  fixture.detectChanges();
}

function press(fixture: ComponentFixture<Clock>, label: string, times = 1) {
  const button = element(fixture).querySelector<HTMLButtonElement>(`[aria-label="${label}"]`);
  if (!button) throw new Error(`no button ${label}`);
  for (let n = 0; n < times; n++) button.click();
  fixture.detectChanges();
}

function ring(fixture: ComponentFixture<Clock>) {
  element(fixture).querySelector<HTMLButtonElement>('.ring-button')!.click();
  fixture.detectChanges();
}

/** Sets the hands with the buttons: the short hand hours, then the long hand in fives. */
function setHands(fixture: ComponentFixture<Clock>, time: number) {
  const dial = wrapDial(time);
  press(fixture, en.shortOn, Math.floor(dial / 60));
  press(fixture, en.longOn.replace('{n}', '5'), (dial % 60) / 5);
}

function typeKeys(fixture: ComponentFixture<Clock>, keys: string) {
  for (const key of keys) {
    const button = [
      ...element(fixture).querySelectorAll<HTMLButtonElement>('ui-number-pad .key'),
    ].find((b) => b.textContent!.trim() === key)!;
    button.click();
  }
  fixture.detectChanges();
}

function ok(fixture: ComponentFixture<Clock>) {
  element(fixture).querySelector<HTMLButtonElement>('ui-number-pad .key.ok')!.click();
  fixture.detectChanges();
}

describe('the clock tower', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('shows the rule, the candle choice and the empty balcony on the intro', () => {
    const fixture = setup('clock-2');
    const text = element(fixture).textContent!;
    expect(text).toContain('Level 2 of 20');
    expect(text).toContain(en.half);
    expect(text).toContain(en.balconyEmpty);
    expect(element(fixture).querySelectorAll('.ui-level').length).toBe(20);
    expect(element(fixture).querySelectorAll('.ui-pace-card').length).toBe(4);
  });

  it('says how long until or how long ago, never "at 35 min"', () => {
    for (const [level, back, text] of [
      ['clock-11', false, 'It starts in 35 min.'],
      ['clock-13', true, 'It was 35 min ago.'],
    ] as const) {
      const fixture = setup(level);
      start(fixture);
      useItem(fixture, {
        task: 'until',
        show: 'digital',
        back,
        start: at(15, 40),
        time: at(16, 15),
      });
      (fixture.componentInstance as unknown as { solve(): void }).solve();
      fixture.detectChanges();
      expect(status(fixture)).toContain(text);
      TestBed.resetTestingModule();
    }
  });

  it('sets the hands with the buttons and rings a right time for points and a friend', () => {
    const fixture = setup('clock-2');
    start(fixture);
    useItem(fixture, { event: 'bakery', task: 'set', show: 'words', time: at(15, 30) });
    expect(element(fixture).querySelector('.event-time')!.textContent).toContain('Half past three');
    setHands(fixture, at(3, 30));
    expect(internals(fixture).round().dial).toBe(at(3, 30));
    ring(fixture);
    expect(status(fixture)).toContain('Ding dong! The bakery opens at half past three.');
    expect(status(fixture)).toContain('the baker mouse'.replace('the', 'The'));
    expect(points(fixture)).toBe('20');
    expect(TestBed.inject(ClockScores).friends()).toEqual(['bakery']);
  });

  it('moves the short hand along with the long hand past 12', () => {
    const fixture = setup('clock-5');
    start(fixture);
    useItem(fixture, { task: 'set', show: 'digital', time: at(4, 5) });
    press(fixture, en.shortOn, 3);
    press(fixture, en.longBack.replace('{n}', '5'));
    expect(digital(internals(fixture).round().dial)).toBe('2:55');
    press(fixture, en.longOn.replace('{n}', '5'), 2);
    expect(digital(internals(fixture).round().dial)).toBe('3:05');
  });

  it('works the hands from the keyboard', () => {
    const fixture = setup('clock-1');
    start(fixture);
    useItem(fixture, { task: 'set', show: 'digital', time: at(14, 0) });
    const hour = element(fixture).querySelector<SVGGElement>('.handle.hour')!;
    const minute = element(fixture).querySelector<SVGGElement>('.handle.minute')!;
    expect(hour.getAttribute('role')).toBe('slider');
    for (const [handle, key] of [
      [hour, 'ArrowRight'],
      [hour, 'ArrowRight'],
      [minute, 'PageUp'],
    ] as const) {
      handle.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      fixture.detectChanges();
    }
    expect(digital(internals(fixture).round().dial)).toBe('2:15');
    minute.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    fixture.detectChanges();
    expect(digital(internals(fixture).round().dial)).toBe('2:00');
    expect(hour.getAttribute('aria-valuetext')).toContain('The short hand points at the 2.');
  });

  it('says which hand to check after a wrong time, without saying the time', () => {
    const fixture = setup('clock-2');
    start(fixture);
    useItem(fixture, { task: 'set', show: 'words', time: at(15, 30) });
    setHands(fixture, at(4, 30));
    ring(fixture);
    expect(status(fixture)).toContain(en.wrongHalf);
    expect(status(fixture)).toContain(en.comeBack);
    expect(status(fixture)).not.toMatch(/3:30|three/);
    press(fixture, en.shortBack);
    press(fixture, en.longBack.replace('{n}', '5'), 6);
    ring(fixture);
    expect(status(fixture)).toBe(en.wrongMinute);
  });

  it('gives "to the hour" slips their own rule, not the half-past one', () => {
    const fixture = setup('clock-4');
    start(fixture);
    useItem(fixture, { task: 'set', show: 'words', time: at(15, 45) });
    expect(element(fixture).querySelector('.event-time')!.textContent).toContain('Quarter to four');
    setHands(fixture, at(4, 45));
    ring(fixture);
    expect(status(fixture)).toContain(en.wrongTo);
    expect(status(fixture)).not.toContain(en.wrongHalf);
    expect(status(fixture)).not.toMatch(/3:45|three/);
  });

  it('brings a missed time back before the midnight bell', () => {
    const fixture = setup('clock-1');
    start(fixture);
    const before = internals(fixture).round().items.length;
    useItem(fixture, { task: 'set', show: 'digital', time: at(9, 0) });
    ring(fixture);
    expect(internals(fixture).round().items.length).toBe(before + 1);
    expect(internals(fixture).round().items.at(-2)!.time).toBe(at(9, 0));
    expect(internals(fixture).round().items.at(-1)!.event).toBe('midnight');
  });

  it('reads the clock and picks the time from three', () => {
    const fixture = setup('clock-4');
    start(fixture);
    useItem(fixture, { task: 'pick', show: 'digital', time: at(7, 45) });
    const choices = [...element(fixture).querySelectorAll<HTMLButtonElement>('.choice')];
    expect(choices).toHaveLength(3);
    expect(status(fixture)).toContain('The short hand is between the 7 and the 8.');
    expect(status(fixture)).toContain('The long hand points at the 9.');
    choices.find((b) => b.textContent!.trim() !== '7:45')!.click();
    fixture.detectChanges();
    expect(status(fixture)).toMatch(/short hand|long hand/);
    [...element(fixture).querySelectorAll<HTMLButtonElement>('.choice')]
      .find((b) => b.textContent!.trim() === '7:45')!
      .click();
    fixture.detectChanges();
    expect(status(fixture)).toContain('Ding dong!');
    // A second try still rings, but without the first-try bonus.
    expect(points(fixture)).toBe('10');
  });

  it('types the digital time on the pad, hour then minutes', () => {
    const fixture = setup('clock-6');
    start(fixture);
    useItem(fixture, { task: 'type', show: 'digital', time: at(20, 40) });
    typeKeys(fixture, '8');
    expect(element(fixture).querySelector('.readout')!.textContent).toContain('8');
    typeKeys(fixture, '45');
    ok(fixture);
    expect(status(fixture)).toBe(`${en.readMinute} ${en.comeBack}`);
    typeKeys(fixture, '840');
    ok(fixture);
    expect(status(fixture)).toContain('Ding dong!');
  });

  it('builds the hops on the time line: full hour first, sizes typed, then added up', () => {
    const fixture = setup('clock-11');
    start(fixture);
    useItem(fixture, { task: 'until', show: 'digital', start: at(15, 40), time: at(16, 15) });
    const line = () => element(fixture).querySelector('app-clock-hop-line')!;
    expect(line().textContent).toContain('3:40');
    expect(line().textContent).toContain('4:00');
    expect(line().textContent).toContain('4:15');
    // Skipping the full hour gets the rule, not a slip.
    press(fixture, 'Hop to 4:15');
    expect(status(fixture)).toBe(en.hopFullHour);
    press(fixture, 'Hop to 4:00');
    expect(status(fixture)).toContain('How long is the hop to 4:00?');
    expect(line().querySelector('.bubble.active')!.textContent!.trim()).toBe('?');
    // While a hop waits for its size, the other stops wait too.
    expect(line().querySelector<HTMLButtonElement>('[aria-label="Hop to 4:15"]')!.disabled).toBe(
      true,
    );
    typeKeys(fixture, '25');
    expect(line().querySelector('.bubble.active')!.textContent!.trim()).toBe('25');
    ok(fixture);
    // A wrong size gets the counting rule, never the size.
    expect(status(fixture)).toContain('Count the long hand on in fives from 3:40 to 4:00.');
    expect(status(fixture)).not.toContain('20');
    typeKeys(fixture, '20');
    ok(fixture);
    expect(status(fixture)).toContain('20 minutes!');
    press(fixture, 'Hop to 4:15');
    typeKeys(fixture, '15');
    ok(fixture);
    expect(status(fixture)).toBe(en.hopsAdd);
    expect(element(fixture).querySelector('.readout')!.textContent).toContain('20 + 15 =');
    typeKeys(fixture, '30');
    ok(fixture);
    expect(status(fixture)).toContain(en.hopAdd);
    typeKeys(fixture, '35');
    ok(fixture);
    expect(status(fixture)).toContain('Ding dong!');
  });

  it('still takes the minutes straight on the pad, with the hop rule after a miss', () => {
    const fixture = setup('clock-11');
    start(fixture);
    useItem(fixture, { task: 'until', show: 'digital', start: at(15, 40), time: at(16, 15) });
    typeKeys(fixture, '75');
    ok(fixture);
    expect(status(fixture)).toContain('Start at 3:40. Hop to 4:00 first.');
    typeKeys(fixture, '35');
    ok(fixture);
    expect(status(fixture)).toContain('Ding dong!');
  });

  it('counts back on "how long ago?" from the time the clock shows', () => {
    const fixture = setup('clock-13');
    start(fixture);
    useItem(fixture, {
      task: 'until',
      show: 'digital',
      back: true,
      start: at(5, 40),
      time: at(6, 15),
    });
    expect(element(fixture).querySelector('.event-time')!.textContent).toContain(
      'It began at 5:40. Now it is 6:15.',
    );
    expect(element(fixture).querySelector('.step')!.textContent).toContain(en.stepAgo);
    press(fixture, 'Hop to 5:40');
    expect(status(fixture)).toBe(en.hopBackFullHour);
    press(fixture, 'Hop to 6:00');
    typeKeys(fixture, '10');
    ok(fixture);
    expect(status(fixture)).toContain('Count back in fives from 6:15 to 6:00.');
    typeKeys(fixture, '15');
    ok(fixture);
    press(fixture, 'Hop to 5:40');
    typeKeys(fixture, '20');
    ok(fixture);
    typeKeys(fixture, '35');
    ok(fixture);
    expect(status(fixture)).toContain('Ding dong!');
  });

  it('starts "whole hours later" with the hands on the start time', () => {
    const fixture = setup('clock-10');
    start(fixture);
    useItem(fixture, {
      task: 'set',
      show: 'digital',
      start: at(15, 30),
      hours: 2,
      time: at(17, 30),
    });
    expect(digital(internals(fixture).round().dial)).toBe('3:30');
    expect(element(fixture).querySelector('.event-time')!.textContent).toContain(
      'Starts at 3:30. 2 hours later?',
    );
    press(fixture, en.shortOn, 2);
    ring(fixture);
    expect(status(fixture)).toContain('Ding dong!');
  });

  it('turns on Golden Hour after three first tries and doubles the midnight bell', () => {
    const rounds = recordedRounds();
    const fixture = setup('clock-1');
    const intensity = vi.spyOn(music(fixture), 'intensity');
    const win = vi.spyOn(music(fixture), 'win');
    start(fixture);
    const round = () => internals(fixture).round();
    while (round().index < round().items.length - 1) {
      const item = round().items[round().index];
      useItem(fixture, {
        ...item,
        task: 'set',
        show: 'digital',
        start: undefined,
        hours: undefined,
      });
      setHands(fixture, item.time);
      ring(fixture);
      vi.advanceTimersByTime(3000);
      fixture.detectChanges();
    }
    expect(element(fixture).querySelector('.golden-chip')).not.toBeNull();
    expect(intensity).toHaveBeenLastCalledWith(2);
    const item = round().items[round().index];
    useItem(fixture, { ...item, task: 'set', show: 'digital', time: at(22, 0) });
    setHands(fixture, at(22, 0));
    ring(fixture);
    // 10 + 10 first try, doubled by Golden Hour and doubled again by the midnight bell.
    expect(element(fixture).querySelector('ui-reward-burst')!.textContent).toContain('+80 points');
    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
    const text = element(fixture).textContent!;
    expect(text).toContain(en.perfectRound);
    expect(text).toContain(en.plannerTitle);
    expect(element(fixture).querySelectorAll('.planner li')).toHaveLength(9);
    expect(rounds()).toEqual([{ levelId: 'clock-1', stars: 3, correct: 9, mistakes: 0 }]);
    expect(TestBed.inject(ClockScores).best()['clock-1']).toBeGreaterThan(0);
    expect(win).toHaveBeenCalledWith(3);
  });

  it('shows a length in words to pick from, and the pad is not on screen', () => {
    const fixture = setup('clock-15');
    start(fixture);
    useItem(fixture, { event: 'lunch', task: 'length', ask: 'words', length: 90, time: at(12) });
    expect(card(fixture)).toBe('It lasts 90 minutes.');
    expect(element(fixture).querySelector('ui-number-pad')).toBeNull();
    const choices = [...element(fixture).querySelectorAll<HTMLButtonElement>('.choice')];
    expect(choices).toHaveLength(3);
    choices.find((b) => !/an hour and a half/i.test(b.textContent!))!.click();
    fixture.detectChanges();
    expect(status(fixture)).toContain(en.wrongLength);
    choices.find((b) => /an hour and a half/i.test(b.textContent!))!.click();
    fixture.detectChanges();
    expect(status(fixture)).toContain('90 minutes are an hour and a half.');
    expect(points(fixture)).toBe('10');
  });

  it('types hours and minutes, and knows the hour of 100 minutes', () => {
    const fixture = setup('clock-15');
    start(fixture);
    useItem(fixture, { event: 'lunch', task: 'length', ask: 'hours', length: 125, time: at(12) });
    expect(card(fixture)).toBe('It lasts 125 minutes.');
    typeKeys(fixture, '125');
    ok(fixture);
    expect(status(fixture)).toContain(en.wrongHundred);
    expect(status(fixture)).not.toContain('2 h');
    typeKeys(fixture, '25');
    ok(fixture);
    expect(status(fixture)).toContain('Ding dong!');
    expect(internals(fixture).round().dial).toBe(at(2, 5));
  });

  it('types the minutes of a length in hours, and knows the hour of 100 minutes', () => {
    const fixture = setup('clock-15');
    start(fixture);
    useItem(fixture, { event: 'lunch', task: 'length', ask: 'minutes', length: 80, time: at(12) });
    expect(card(fixture)).toBe('It lasts 1 h 20 min.');
    typeKeys(fixture, '120');
    ok(fixture);
    expect(status(fixture)).toContain(en.wrongHundred);
    expect(status(fixture)).not.toContain('80');
    typeKeys(fixture, '80');
    ok(fixture);
    expect(status(fixture)).toContain('Ding dong!');
  });

  it('reads the short hand alone, and a clock in the mirror, each with its own rule', () => {
    const fixture = setup('clock-17');
    start(fixture);
    const pick = (label: string) => {
      const choices = [...element(fixture).querySelectorAll<HTMLButtonElement>('.choice')];
      choices.find((button) => button.textContent!.trim() === label)!.click();
      fixture.detectChanges();
    };
    const wrong = (right: string) =>
      [...element(fixture).querySelectorAll('.choice')]
        .map((button) => button.textContent!.trim())
        .find((label) => label !== right)!;
    useItem(fixture, { task: 'pick', show: 'digital', time: at(4, 30), lone: true });
    expect(status(fixture)).not.toContain('long hand');
    pick(wrong('4:30'));
    expect(status(fixture)).toContain(en.wrongLone);
    pick('4:30');
    expect(status(fixture)).toContain('Ding dong!');
    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
    useItem(fixture, {
      task: 'pick',
      show: 'digital',
      time: at(4, 10),
      rule: 'five',
      lone: undefined,
      mirror: true,
    });
    // What the clock says to a child who forgets the mirror.
    pick('7:50');
    expect(status(fixture)).toContain(en.wrongMirror);
    pick('4:10');
    expect(status(fixture)).toContain('Ding dong!');
  });

  it('winds back to when to start, and never says the time', () => {
    const fixture = setup('clock-19');
    start(fixture);
    const turn = { start: at(16, 15), length: 40, time: at(15, 35), before: true };
    useItem(fixture, { event: 'swim', task: 'set', show: 'digital', ...turn });
    expect(card(fixture)).toBe('At 4:15. Getting ready takes 40 minutes.');
    ring(fixture);
    expect(status(fixture)).toContain(en.wrongBefore);
    expect(status(fixture)).not.toContain('3:35');
    press(fixture, en.longBack.replace('{n}', '5'), 8);
    ring(fixture);
    expect(status(fixture)).toContain('Start at 3:35');
  });

  it('sets a slow clock on and a fast clock back', () => {
    const fixture = setup('clock-20');
    start(fixture);
    const slow = { start: at(14, 55), time: at(15, 5), off: -10 };
    useItem(fixture, { event: 'tea', task: 'set', show: 'digital', ...slow });
    expect(card(fixture)).toBe('It is 10 minutes slow.');
    press(fixture, en.longBack.replace('{n}', '5'), 2);
    ring(fixture);
    expect(status(fixture)).toContain(en.wrongSlow);
    press(fixture, en.longOn.replace('{n}', '5'), 4);
    ring(fixture);
    expect(status(fixture)).toContain('Ding dong!');
    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
    const fast = { start: at(17, 10), time: at(16, 55), off: 15 };
    useItem(fixture, { event: 'bath', task: 'set', show: 'digital', ...fast });
    expect(card(fixture)).toBe('It is 15 minutes fast.');
    ring(fixture);
    expect(status(fixture)).toContain(en.wrongFast);
  });

  it('winds the clock on to the end of an event', () => {
    const fixture = setup('clock-15');
    start(fixture);
    const time = at(16, 15);
    useItem(fixture, { event: 'swim', task: 'set', start: at(14, 30), length: 105, time });
    expect(card(fixture)).toBe('Starts at 2:30 and lasts 105 minutes.');
    ring(fixture);
    expect(status(fixture)).toContain(en.wrongEnd);
    press(fixture, en.longOn.replace('{n}', '5'), 105 / 5);
    ring(fixture);
    expect(status(fixture)).toContain('It is over at 4:15.');
  });

  it('rings when the visitors are tapped from the first to the last', () => {
    const fixture = setup('clock-16');
    start(fixture);
    const visits = [
      { friend: 'swim', time: at(15, 10), said: false },
      { friend: 'stars', time: at(19, 20), said: true },
      { friend: 'post', time: at(9, 30), said: false },
    ] as const;
    useItem(fixture, {
      event: 'stars',
      task: 'order',
      show: 'digital24',
      visits,
      time: at(19, 20),
    });
    const visitor = (index: number) =>
      element(fixture).querySelectorAll<HTMLButtonElement>('.visitor')[index]!;
    const tap = (index: number) => {
      visitor(index).click();
      fixture.detectChanges();
    };
    // The card shows Pip, not whoever comes last.
    expect(element(fixture).querySelector('.event-card')!.textContent).toContain(en.visitsName);
    expect(visitor(0).textContent).toContain('15:10');
    expect(visitor(1).textContent).toContain('7:20');
    expect(visitor(1).textContent).toContain('in the evening');
    tap(1);
    expect(status(fixture)).toContain(en.wrongVisitHour);
    expect(visitor(1).disabled).toBe(false);
    tap(2);
    expect(visitor(2).disabled).toBe(true);
    expect(visitor(2).textContent).toContain('number 1');
    expect(card(fixture)).toBe(en.visitsNext);
    tap(0);
    expect(card(fixture)).toBe(en.visitsLast);
    tap(1);
    expect(status(fixture)).toContain('Ding dong! First the bluebird');
    expect(points(fixture)).toBe('10');
  });

  it('shows the film of the turn on screen', () => {
    const film = (id: string) => {
      const fixture = setup(id);
      start(fixture);
      element(fixture).querySelector<HTMLButtonElement>('.help')!.click();
      fixture.detectChanges();
      const text = element(fixture).querySelector('ui-coach-dialog .caption')!.textContent!.trim();
      TestBed.resetTestingModule();
      return text;
    };
    expect(film('clock-11')).toBe(en.demoHopFirst);
    expect(film('clock-13')).toBe(en.demoHopBack);
    expect(film('clock-15')).toBe(en.demoLasts);
    expect(film('clock-16')).toBe(en.demoWhoFirst);
  });

  it('opens the film from ? and closes it again', () => {
    const fixture = setup('clock-1');
    const pause = vi.spyOn(music(fixture), 'pause');
    const resume = vi.spyOn(music(fixture), 'resume');
    start(fixture);
    element(fixture).querySelector<HTMLButtonElement>('.help')!.click();
    fixture.detectChanges();
    expect(pause).toHaveBeenCalled();
    const coach = element(fixture).querySelector('ui-coach-dialog')!;
    expect(coach.textContent).toContain(en.demoTitle);
    coach.querySelector<HTMLButtonElement>('.button.primary')!.click();
    fixture.detectChanges();
    expect(element(fixture).querySelector('ui-coach-dialog')).toBeNull();
    expect(resume).toHaveBeenCalled();
  });

  it('has no time track without a candle', () => {
    const fixture = setup('clock-1');
    start(fixture);
    expect(element(fixture).querySelector('ui-time-track')).toBeNull();
  });

  it('lets the candle go out without stopping the game', () => {
    localStorage.setItem('feenland.clock-pace.v1', 'fast');
    const fixture = setup('clock-1');
    const hurry = vi.spyOn(music(fixture), 'hurry');
    start(fixture);
    expect(element(fixture).querySelector('ui-time-track')).not.toBeNull();
    expect(element(fixture).querySelector('ui-time-track.is-hot')).toBeNull();
    expect(hurry).not.toHaveBeenCalledWith(true);
    // The last quarter of the candle: the track glows red, and the tune hurries. Setting the hands burns
    // a longer candle than picking.
    const seconds = turnCandleSeconds('fast', internals(fixture).round().items[0]);
    vi.advanceTimersByTime(seconds * 800);
    fixture.detectChanges();
    expect(element(fixture).querySelector('ui-time-track.is-hot')).not.toBeNull();
    expect(hurry).toHaveBeenLastCalledWith(true);
    vi.advanceTimersByTime(seconds * 200 + 1000);
    fixture.detectChanges();
    expect(status(fixture)).toBe(en.candleGone);
    expect(element(fixture).querySelector('ui-time-track[data-state="over"]')).not.toBeNull();
    expect(element(fixture).querySelector('ui-time-track.is-hot')).toBeNull();
    expect(hurry).toHaveBeenLastCalledWith(false);
    expect(minuteOf(internals(fixture).round().items[0].time)).toBe(0);
  });
});
