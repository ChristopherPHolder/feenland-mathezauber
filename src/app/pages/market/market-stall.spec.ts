import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { heroTable } from '../../core/players/hero-words';
import { signal, Signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Market } from './market';
import { seeded } from '../../core/random';
import { marketTranslations } from './market-messages';
import { Denomination } from './market-money';
import { MarketScores } from './market-scores';
import { MarketSounds } from './market-sounds';
import { MarketStall } from './market-stall';
import { MarketVoice } from './market-voice';
import { MarketPace } from './market-levels';
import { orderUnits, patienceSeconds, stallChange, StallDay, takings } from './market-stall-day';
import { stallTranslations } from './market-stall-messages';

/** The test player, Mia, did not say girl or boy. */
const en = heroTable(
  { ...marketTranslations.en, ...stallTranslations.en },
  { name: 'Mia', gender: null },
);

interface Internals {
  random: () => number;
  newDay(): void;
  state: Signal<{ day: StallDay; index: number; phase: string; score: number; tips: unknown[] }>;
}

/** Olli without the speech engine: records what would be said. */
function fakeVoice() {
  const said: string[] = [];
  return {
    said,
    voice: {
      available: signal(true),
      on: signal(true),
      enabled: signal(true),
      toggle: () => undefined,
      stop: () => undefined,
      say: (text: string) => said.push(text),
    },
  };
}

function setup(voice: unknown = null, pace: MarketPace = 'off') {
  TestBed.configureTestingModule({
    imports: [MarketStall],
    providers: [MarketSounds, voice ? { provide: MarketVoice, useValue: voice } : MarketVoice],
  });
  const fixture = TestBed.createComponent(MarketStall);
  fixture.componentRef.setInput('pace', pace);
  fixture.detectChanges();
  const stall = fixture.componentInstance as unknown as Internals;
  stall.random = seeded(11);
  stall.newDay();
  fixture.detectChanges();
  return fixture;
}

const element = (fixture: ComponentFixture<unknown>) => fixture.nativeElement as HTMLElement;
const internals = (fixture: ComponentFixture<MarketStall>) =>
  fixture.componentInstance as unknown as Internals;
const order = (fixture: ComponentFixture<MarketStall>) => {
  const state = internals(fixture).state();
  return state.day.orders[state.index];
};
const status = (fixture: ComponentFixture<MarketStall>) =>
  element(fixture).querySelector('.controls .status')!.textContent!.trim();
const euros = (cents: number) => `€${cents / 100}`;
const name = (good: string) => en[`name${good[0].toUpperCase()}${good.slice(1)}` as 'nameApple'];

function byLabel(fixture: ComponentFixture<unknown>, selector: string, label: string) {
  const button = [...element(fixture).querySelectorAll<HTMLButtonElement>(selector)].find(
    (b) => b.getAttribute('aria-label') === label,
  );
  if (!button) throw new Error(`no ${label}`);
  return button;
}

function click(fixture: ComponentFixture<unknown>, selector: string) {
  const button = element(fixture).querySelector<HTMLButtonElement>(selector);
  if (!button) throw new Error(`no ${selector}`);
  button.click();
  fixture.detectChanges();
}

function shelf(fixture: ComponentFixture<MarketStall>, good: string) {
  const state = internals(fixture).state();
  const label = en.stallAdd
    .replace('{good}', name(good))
    .replace('{price}', euros(state.day.prices[good as 'apple']));
  byLabel(fixture, '.ware', label).click();
  fixture.detectChanges();
}

function typeAmount(fixture: ComponentFixture<unknown>, amount: number) {
  for (const digit of String(amount)) {
    const key = [
      ...element(fixture).querySelectorAll<HTMLButtonElement>('ui-number-pad .key'),
    ].find((b) => b.textContent!.trim() === digit)!;
    key.click();
  }
  fixture.detectChanges();
  click(fixture, 'ui-number-pad .ok');
}

/** Counts out the change from the till, biggest coins first: the fewest coins. */
function giveChange(fixture: ComponentFixture<MarketStall>, amount: number) {
  let left = amount;
  for (const value of [1000, 500, 200, 200, 100, 100, 100] as Denomination[]) {
    if (value > left) continue;
    const label = en.coinAdd.replace(
      '{value}',
      `${euros(value)} ${value >= 500 ? 'note' : 'coin'}`,
    );
    byLabel(fixture, '.till .coin-button', label).click();
    fixture.detectChanges();
    left -= value;
  }
  click(fixture, '.give');
}

function serve(fixture: ComponentFixture<MarketStall>) {
  const current = order(fixture);
  for (const good of orderUnits(current)) shelf(fixture, good);
  expect(status(fixture)).toBe(en.stallAllThere);
  click(fixture, '.ring');
  typeAmount(fixture, current.total / 100);
  giveChange(fixture, stallChange(current));
}

describe('Shop Day', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('plays a whole day through the DOM: six customers, then the takings', () => {
    const fixture = setup();
    const day = internals(fixture).state().day;
    for (let index = 0; index < day.orders.length; index++) {
      expect(element(fixture).querySelector('.turn-name')!.textContent).toContain(
        `Customer ${index + 1} of 6`,
      );
      serve(fixture);
      expect(internals(fixture).state().phase).toBe('served');
      expect(status(fixture)).toBe(en.stallTip);
      vi.advanceTimersByTime(3000);
      fixture.detectChanges();
    }
    expect(internals(fixture).state().phase).toBe('takings');
    expect(element(fixture).querySelectorAll('.pile li').length).toBeGreaterThan(0);
    // No total is on show while the child counts.
    expect(element(fixture).querySelector('.receipt')).toBeNull();
    typeAmount(fixture, takings(day.orders) / 100);
    expect(internals(fixture).state().phase).toBe('done');
    const receipt = element(fixture).querySelector('.receipt')!;
    expect(receipt.querySelectorAll('li')).toHaveLength(6);
    expect(receipt.querySelector('.receipt-total')!.textContent).toContain(
      euros(takings(day.orders)),
    );
    expect(internals(fixture).state().tips).toHaveLength(6);
    // The day's pocket money drops into the hero's piggy bank.
    expect(element(fixture).querySelector('app-market-piggy-pocket')).not.toBeNull();
    expect(element(fixture).querySelector('.stars')!.getAttribute('aria-label')).toBe(
      '3 of 3 stars',
    );
    expect(TestBed.inject(MarketScores).best()['market-stall']).toBe(
      internals(fixture).state().score,
    );
    let left = false;
    fixture.componentInstance.leave.subscribe(() => (left = true));
    [...element(fixture).querySelectorAll<HTMLButtonElement>('.done-actions button')]
      .find((b) => b.textContent!.trim() === en.backLevels)!
      .click();
    expect(left).toBe(true);
  });

  it('shows the patience on the time track; a late customer only keeps the tip', () => {
    const fixture = setup(null, 'fast');
    const sounds = vi.spyOn(TestBed.inject(MarketSounds), 'play');
    const track = () => element(fixture).querySelector('.board ui-time-track');
    const state = () => track()?.getAttribute('data-state');
    expect(state()).toBe('running');
    expect(track()!.textContent).toContain('+€1');
    serve(fixture);
    expect(state()).toBe('won');
    expect(internals(fixture).state().tips).toHaveLength(1);
    const early = internals(fixture).state().score;
    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
    expect(state()).toBe('running');
    for (let second = 0; second < patienceSeconds('fast') + 1; second++) {
      vi.advanceTimersByTime(1000);
      fixture.detectChanges();
    }
    expect(state()).toBe('over');
    expect(status(fixture)).toBe(en.stallWaiting);
    expect(sounds).toHaveBeenCalledWith('huff');
    serve(fixture);
    expect(track()).toBeNull();
    expect(internals(fixture).state().tips).toHaveLength(1);
    // The sale itself is worth just as much.
    expect(internals(fixture).state().score).toBe(2 * early);
  });

  it('has no time track without a timer, and lets the child put it away', () => {
    const fixture = setup(null, 'relaxed');
    let off = 0;
    fixture.componentInstance.paceOff.subscribe(() => off++);
    click(fixture, 'ui-time-track button');
    expect(off).toBe(1);
    fixture.componentRef.setInput('pace', 'off');
    fixture.detectChanges();
    expect(element(fixture).querySelector('ui-time-track')).toBeNull();
    serve(fixture);
    expect(status(fixture)).toBe(en.stallTip);
  });

  it('has Olli read the order and the questions, never a total, the change or the takings', () => {
    const { said, voice } = fakeVoice();
    const fixture = setup(voice);
    const day = internals(fixture).state().day;
    const first = day.orders[0];
    expect(said.at(-1)).toContain(name(first.lines[0].good));
    const amounts = (cents: number) => new RegExp(`€${cents / 100}(?!\\d)`);
    for (let index = 0; index < day.orders.length; index++) {
      const current = order(fixture);
      const from = said.length - 1;
      click(fixture, '.say-again');
      for (const good of orderUnits(current)) shelf(fixture, good);
      click(fixture, '.ring');
      typeAmount(fixture, current.total / 100 + 1);
      typeAmount(fixture, current.total / 100);
      giveChange(fixture, stallChange(current));
      for (const line of said.slice(from)) {
        expect(line).not.toMatch(amounts(current.total));
        expect(line).not.toMatch(amounts(stallChange(current)));
      }
      vi.advanceTimersByTime(3000);
      fixture.detectChanges();
    }
    const closing = said.length - 1;
    typeAmount(fixture, takings(day.orders) / 100 + 1);
    typeAmount(fixture, takings(day.orders) / 100);
    expect(internals(fixture).state().phase).toBe('done');
    for (const line of said.slice(closing)) expect(line).not.toMatch(amounts(takings(day.orders)));
  });

  it('ticks the order off and only rings up an exact counter', () => {
    const fixture = setup();
    vi.advanceTimersByTime(3000);
    // Customer 1 wants one thing; go on to customer 2, who wants two.
    serve(fixture);
    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
    const current = order(fixture);
    const [first, second] = orderUnits(current);
    const ring = () => element(fixture).querySelector<HTMLButtonElement>('.ring')!;
    expect(ring().disabled).toBe(true);
    shelf(fixture, first);
    expect(element(fixture).querySelectorAll('.bubble li.ticked')).toHaveLength(1);
    // Something not on the order gets its own help.
    const extra = (['apple', 'cookie', 'book'] as const).find(
      (good) => !orderUnits(current).includes(good),
    )!;
    shelf(fixture, extra);
    expect(status(fixture)).toBe(en.stallNotWanted);
    expect(ring().disabled).toBe(true);
    // Put it back from the counter.
    const back = byLabel(fixture, '.on-counter', en.stallRemove.replace('{good}', name(extra)));
    back.click();
    fixture.detectChanges();
    shelf(fixture, second);
    expect(element(fixture).querySelectorAll('.bubble li.ticked')).toHaveLength(2);
    expect(ring().disabled).toBe(false);
  });

  it('names the rule after a wrong total, never the amount', () => {
    const fixture = setup();
    // Serve until the customer who wants a pair.
    for (let index = 0; index < 2; index++) {
      serve(fixture);
      vi.advanceTimersByTime(3000);
      fixture.detectChanges();
    }
    const current = order(fixture);
    expect(current.lines[0].count).toBe(2);
    for (const good of orderUnits(current)) shelf(fixture, good);
    click(fixture, '.ring');
    const price = internals(fixture).state().day.prices[current.lines[0].good];
    typeAmount(fixture, price / 100);
    expect(status(fixture)).toBe(en.stallDouble);
    expect(status(fixture)).not.toMatch(/\d/);
    // A wrong change is also only a rule.
    typeAmount(fixture, current.total / 100);
    const label = en.coinAdd.replace('{value}', '€1 coin');
    byLabel(fixture, '.till .coin-button', label).click();
    fixture.detectChanges();
    if (stallChange(current) > 100) {
      click(fixture, '.give');
      expect(status(fixture)).toBe(en.stallGiveShort);
      expect(status(fixture)).not.toMatch(/\d/);
    }
  });

  it('names counting the pieces at closing time', () => {
    const fixture = setup();
    for (let index = 0; index < 6; index++) {
      serve(fixture);
      vi.advanceTimersByTime(3000);
      fixture.detectChanges();
    }
    const pieces = element(fixture).querySelectorAll('.pile li').length;
    typeAmount(fixture, pieces);
    expect(status(fixture)).toBe(en.stallTakingsPieces);
  });
});

describe('Shop Day on the level card', () => {
  it('opens from the level card and goes back', () => {
    TestBed.configureTestingModule({
      imports: [Market],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: 'market-1' })) },
        },
      ],
    });
    const fixture = TestBed.createComponent(Market);
    fixture.detectChanges();
    const open = [...element(fixture).querySelectorAll<HTMLButtonElement>('.mode-card')].find(
      (b) => b.querySelector('.mode-title')!.textContent!.trim() === en.stallOpen,
    )!;
    open.click();
    fixture.detectChanges();
    expect(element(fixture).querySelector('app-market-stall')).not.toBeNull();
    expect(element(fixture).querySelector('.start-dock')).toBeNull();
    expect(element(fixture).querySelector('.modes')).toBeNull();
    expect(element(fixture).querySelector('app-game-header')!.textContent).toContain(en.stallOpen);
  });
});
