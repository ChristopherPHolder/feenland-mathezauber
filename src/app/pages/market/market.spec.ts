import { seeded } from '../../core/random';
import { heroTable } from '../../core/players/hero-words';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { GameMusic } from '../../shared/game-music';
import { Market } from './market';
import { affordable, leftAfter, MarketTurn } from './market-levels';
import { marketTranslations } from './market-messages';
import { MarketScores } from './market-scores';
import { MarketSounds } from './market-sounds';
import { RoomStore } from './market-room-store';
import { Denomination } from './market-money';
import { recordedRounds } from '../../testing/recorded-rounds';
import { MARKET_MUSIC } from './market-music';

/** Moves time on in quarter seconds, letting the page and its effects catch up at each step. */
function step(fixture: ComponentFixture<unknown>, ms: number) {
  for (let t = 0; t < ms; t += 250) {
    vi.advanceTimersByTime(Math.min(250, ms - t));
    fixture.detectChanges();
  }
}

/** The test player, Mia, did not say girl or boy. */
const en = heroTable(marketTranslations.en, { name: 'Mia', gender: null });

interface Internals {
  random: () => number;
  round: WritableSignal<{ turns: readonly MarketTurn[]; index: number; phase: string }>;
}

function setup(id: string) {
  TestBed.configureTestingModule({
    imports: [Market],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(Market);
  (fixture.componentInstance as unknown as Internals).random = seeded(5);
  fixture.detectChanges();
  return fixture;
}

const element = (fixture: ComponentFixture<Market>) => fixture.nativeElement as HTMLElement;
const internals = (fixture: ComponentFixture<Market>) =>
  fixture.componentInstance as unknown as Internals;
const current = (fixture: ComponentFixture<Market>) => {
  const round = internals(fixture).round();
  return round.turns[round.index];
};
const status = (fixture: ComponentFixture<Market>) =>
  element(fixture).querySelector('.status')!.textContent!.trim();
const points = (fixture: ComponentFixture<Market>) =>
  Number(element(fixture).querySelector('.points strong')!.textContent!.trim());

function click(fixture: ComponentFixture<Market>, selector: string) {
  const button = element(fixture).querySelector<HTMLButtonElement>(selector);
  if (!button) throw new Error(`no ${selector}`);
  button.click();
  fixture.detectChanges();
}

function start(fixture: ComponentFixture<Market>) {
  click(fixture, '.start-dock button');
}

/** Taps a purse coin of the given value onto the tray. */
function tapCoin(fixture: ComponentFixture<Market>, value: Denomination) {
  const name = en.coinAdd.replace('{value}', `€${value / 100} ${value >= 500 ? 'note' : 'coin'}`);
  const button = [
    ...element(fixture).querySelectorAll<HTMLButtonElement>('.coin-row .coin-button'),
  ].find((b) => b.getAttribute('aria-label') === name);
  if (!button) throw new Error(`no ${name}`);
  button.click();
  fixture.detectChanges();
}

/** Pays the current price with the fewest coins in the purse, biggest first. */
function payExactly(fixture: ComponentFixture<Market>) {
  const turn = current(fixture);
  let left = turn.price;
  const purse = [...turn.purse].sort((a, b) => b - a);
  for (const coin of purse) {
    if (coin <= left) {
      tapCoin(fixture, coin);
      left -= coin;
    }
  }
  click(fixture, '.pay');
}

function type(fixture: ComponentFixture<Market>, n: number) {
  for (const digit of String(n)) {
    const key = [
      ...element(fixture).querySelectorAll<HTMLButtonElement>('ui-number-pad .key'),
    ].find((b) => b.textContent!.trim() === digit)!;
    key.click();
  }
  fixture.detectChanges();
  click(fixture, 'ui-number-pad .ok');
}

function next(fixture: ComponentFixture<Market>) {
  vi.advanceTimersByTime(2700);
  fixture.detectChanges();
}

describe('The Fairy Market', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  it('checks out the chosen basket, retries arithmetic, and starts a fresh trip', () => {
    const fixture = setup('market-1');
    const root = element(fixture);
    click(fixture, '.modes .mode-card');
    click(fixture, '#errand-own');
    const checkout = root.querySelector<HTMLButtonElement>('app-market-basket .primary')!;
    expect(checkout.disabled).toBe(true);
    click(fixture, '.shelf-switch button:nth-child(3)');
    click(fixture, '#basket-kite');
    click(fixture, '#basket-dragon');
    click(fixture, '.shelf-switch button:nth-child(2)');
    click(fixture, '#basket-book');
    click(fixture, '.shelf-switch button:first-child');
    click(fixture, '#basket-apple');
    expect(checkout.disabled).toBe(true);
    expect(root.textContent).toContain(en.overBudget);
    click(fixture, '.return:last-child');
    expect(checkout.disabled).toBe(false);
    click(fixture, 'app-market-basket .primary');
    expect(root.querySelector('app-three-stage.scene')).toBeTruthy();
    expect(root.querySelectorAll('.list li')).toHaveLength(3);
    type(fixture, 49);
    expect(status(fixture)).toBe(en.totalOff);
    type(fixture, 50);
    payExactly(fixture);
    expect(current(fixture).items?.map((item) => item.good)).toEqual(['kite', 'dragon', 'book']);
    expect(status(fixture)).toBe(en.cheer2);
    expect(root.querySelector('.ask')?.textContent).toContain('€50');
    type(fixture, 0);
    expect(root.querySelector('ui-reward-burst')).toBeTruthy();
    next(fixture);
    expect(root.querySelectorAll('.receipt li')).toHaveLength(3);
    expect(root.querySelector('.receipt-total strong')?.textContent).toBe('€50');
    expect(TestBed.inject(MarketScores).best()['market-1']).toBeUndefined();
    click(fixture, '.outcome-actions .primary');
    expect(root.querySelector('app-market-basket')).toBeTruthy();
    expect(root.querySelector('.return')).toBeNull();
    click(fixture, 'app-market-basket .secondary');
    start(fixture);
    expect(root.querySelector('.hud')).toBeTruthy();
  });

  it('runs Hazel’s errand: counts on the list, a receipt with quantities and a sticker', () => {
    const fixture = setup('market-1');
    const root = element(fixture);
    click(fixture, '.modes .mode-card');
    expect(root.querySelectorAll('.errand-card')).toHaveLength(5);
    expect(root.querySelector('.sticker')).toBeNull();
    click(fixture, '#errand-bruno');
    const pay = () => root.querySelector<HTMLButtonElement>('app-market-basket .pay')!;
    const list = root.querySelector('.shopping-list')!;
    expect(list.textContent).not.toContain('€');
    expect(pay().disabled).toBe(true);
    click(fixture, '#basket-cookie');
    click(fixture, '#basket-honey');
    expect(list.querySelectorAll('.chip.done')).toHaveLength(1);
    expect(root.querySelector('#basket-cookie .count')?.textContent).toContain('×1');
    click(fixture, '#basket-cookie');
    expect(root.querySelector('#basket-cookie .count')?.textContent).toContain('×2');
    expect(list.querySelectorAll('.chip.done')).toHaveLength(2);
    expect(pay().disabled).toBe(false);
    click(fixture, '#basket-apple');
    expect(pay().disabled).toBe(true);
    expect(root.querySelector('app-market-basket [role=status]')?.textContent).toContain(
      en.errandNotOnList.replace('{good}', en.nameApple).replace('{friend}', 'Hazel'),
    );
    click(fixture, '.return:last-child');
    expect(root.querySelector('.return .many')?.textContent).toBe('2');
    click(fixture, 'app-market-basket .pay');
    const lines = [...root.querySelectorAll('.list li')].map((li) => li.textContent!);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain(`2 × ${en.nameCookie}`);
    const spoken = (
      fixture.componentInstance as unknown as { spokenAsk: () => string }
    ).spokenAsk();
    expect(spoken).toContain(`2 × ${en.nameCookie}: €3.`);
    type(fixture, 13);
    payExactly(fixture);
    type(fixture, 7);
    next(fixture);
    const receipt = [...root.querySelectorAll('.receipt li')].map((li) => li.textContent!);
    expect(receipt[0]).toContain(`2 × ${en.nameCookie}`);
    expect(receipt[0]).toContain('€6');
    expect(root.querySelector('.errand-thanks')?.textContent).toContain(
      en.errandThanks.replace('{friend}', 'Hazel'),
    );
    expect(localStorage.getItem('feenland.market-errands.v1')).toContain('bruno');
    // Both cookies come into the hero's room as their own copies.
    expect(TestBed.inject(RoomStore).owned()).toEqual(
      expect.arrayContaining(['cookie-1', 'cookie-2']),
    );
    expect(root.querySelector('.outcome .room-link')).toBeTruthy();
    click(fixture, '.outcome-actions .primary');
    expect(root.querySelector('#errand-bruno .sticker')).toBeTruthy();
  });

  it('shows the level card with the tip, the timer choice and Mia’s empty shelf', () => {
    const fixture = setup('market-1');
    const text = element(fixture).textContent!;
    expect(text).toContain(en.coinByCoin);
    expect(text).toContain(en.paceTitle);
    expect(text).toContain(en.shelfEmpty);
    expect(element(fixture).querySelectorAll('.ui-level')).toHaveLength(20);
    expect(element(fixture).querySelector('app-market-demo .caption')!.textContent).toContain(
      en.demoPay1,
    );
  });

  it('plays level 1 by paying exactly, and helps without saying how much is missing', () => {
    const fixture = setup('market-1');
    start(fixture);
    const turn = current(fixture);
    expect(element(fixture).querySelector('.price-line')!.textContent).toContain(
      `€${turn.price / 100}`,
    );
    // One coin short of nothing: a lone 1 € coin is short for every level-1 price.
    tapCoin(fixture, 100);
    click(fixture, '.pay');
    expect(status(fixture)).toBe(en.short);
    expect(status(fixture)).not.toMatch(/\d/);
    // Take it back and pay properly.
    click(fixture, '.tray .coin-button');
    payExactly(fixture);
    expect(internals(fixture).round().phase).toBe('solved');
    expect(points(fixture)).toBe(10);
    next(fixture);
    payExactly(fixture);
    expect(points(fixture)).toBe(30);
  });

  it('says when too much is on the tray', () => {
    const fixture = setup('market-1');
    start(fixture);
    for (const coin of current(fixture).purse) tapCoin(fixture, coin);
    click(fixture, '.pay');
    expect(status(fixture)).toBe(en.over);
  });

  it('never reads out the sum on the tray, only the coins', () => {
    const fixture = setup('market-1');
    start(fixture);
    tapCoin(fixture, 200);
    tapCoin(fixture, 100);
    expect(status(fixture)).toBe('On the tray: €2, €1');
  });

  it('finishes a round with a receipt, stars and new treats on the shelf', () => {
    const fixture = setup('market-1');
    start(fixture);
    for (let index = 0; index < 7; index++) {
      payExactly(fixture);
      next(fixture);
    }
    const text = element(fixture).textContent!;
    expect(text).toContain(en.perfectRound);
    expect(text).toContain(en.receipt);
    expect(element(fixture).querySelectorAll('.receipt li')).toHaveLength(7);
    expect(TestBed.inject(MarketScores).shelf().length).toBeGreaterThan(0);
    expect(text).toContain('New on Mia’s shelf');
    expect(element(fixture).querySelector('.outcome .room-link')?.getAttribute('href')).toBe(
      '/adventure/market-room?from=market-1',
    );
  });

  it('asks "enough?" on level 3 and puts the treat back when it is not', () => {
    const fixture = setup('market-3');
    start(fixture);
    for (let index = 0; index < 8; index++) {
      const turn = current(fixture);
      const wrong = affordable(turn) ? '.judge-button.no' : '.judge-button.yes';
      click(fixture, wrong);
      expect(status(fixture)).toBe(en.enoughWrong);
      click(fixture, affordable(turn) ? '.judge-button.yes' : '.judge-button.no');
      if (!affordable(turn)) expect(status(fixture)).toContain(en.cheerNo);
      next(fixture);
    }
    expect(element(fixture).textContent).toContain(en.done);
  });

  it('types what is left on level 4, with help for adding the price on', () => {
    const fixture = setup('market-4');
    start(fixture);
    const turn = current(fixture);
    const purse = turn.purse.reduce((a, b) => a + b, 0);
    type(fixture, (purse + turn.price) / 100);
    expect(status(fixture)).toBe(en.added);
    type(fixture, leftAfter(turn) / 100);
    expect(internals(fixture).round().phase).toBe('solved');
  });

  it('runs the shopping spree as "enough?" then "what is left?"', () => {
    const fixture = setup('market-5');
    start(fixture);
    for (let index = 0; index < 7; index++) {
      const turn = current(fixture);
      expect(element(fixture).querySelector('.purse-tag strong')!.textContent).toContain(
        `€${turn.purse.reduce((a, b) => a + b, 0) / 100}`,
      );
      if (affordable(turn)) {
        click(fixture, '.judge-button.yes');
        type(fixture, leftAfter(turn) / 100);
      } else click(fixture, '.judge-button.no');
      next(fixture);
    }
    expect(element(fixture).textContent).toContain(en.perfectRound);
  });

  it('adds up two treats on level 6, then pays the total', () => {
    const fixture = setup('market-6');
    start(fixture);
    const turn = current(fixture);
    expect(element(fixture).querySelectorAll('.list li')).toHaveLength(2);
    type(fixture, turn.items![0].price / 100);
    expect(status(fixture)).toBe(en.oneOnly);
    type(fixture, turn.price / 100);
    expect(status(fixture)).toContain('Right! All together');
    expect(element(fixture).querySelector('.ask')!.textContent).toContain(`€${turn.price / 100}`);
    payExactly(fixture);
    expect(internals(fixture).round().phase).toBe('solved');
  });

  it('adds up a list of three on level 7, then says what is left', () => {
    const fixture = setup('market-7');
    start(fixture);
    for (let index = 0; index < 6; index++) {
      const turn = current(fixture);
      type(fixture, turn.price / 100);
      type(fixture, leftAfter(turn) / 100);
      next(fixture);
    }
    expect(element(fixture).textContent).toContain(en.perfectRound);
  });

  it('plays the musette, then the winner’s fanfare with the round’s stars', () => {
    const rounds = recordedRounds();
    const fixture = setup('market-1');
    const music = fixture.debugElement.injector.get(GameMusic);
    const play = vi.spyOn(music, 'play');
    const win = vi.spyOn(music, 'win');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(MarketSounds), 'play');
    start(fixture);
    expect(play).toHaveBeenLastCalledWith(MARKET_MUSIC, 1);
    expect(sounds).toHaveBeenCalledWith('start');
    payExactly(fixture);
    expect(sounds).toHaveBeenCalledWith('till');
    expect(sounds).toHaveBeenCalledWith('chime', 1);
    next(fixture);
    for (let index = 1; index < 7; index++) {
      payExactly(fixture);
      next(fixture);
    }
    expect(win).toHaveBeenCalledExactlyOnceWith(3);
    expect(sounds).toHaveBeenCalledWith('best', 0, expect.any(Number));
    expect(rounds()).toEqual([{ levelId: 'market-1', stars: 3, correct: 7, mistakes: 0 }]);
  });

  it('plays a gentle "hmm" for a slip and calms the band', () => {
    const fixture = setup('market-1');
    const music = fixture.debugElement.injector.get(GameMusic);
    const intensity = vi.spyOn(music, 'intensity');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(MarketSounds), 'play');
    start(fixture);
    tapCoin(fixture, 100);
    click(fixture, '.pay');
    expect(sounds).toHaveBeenCalledWith('nope');
    expect(intensity).toHaveBeenLastCalledWith(1);
  });

  it('hurries the band as the sun sets, and rings the evening bell when it is down', () => {
    localStorage.setItem('feenland.market-pace.v1', 'fast');
    const fixture = setup('market-1');
    const hurry = vi.spyOn(fixture.debugElement.injector.get(GameMusic), 'hurry');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(MarketSounds), 'play');
    start(fixture);
    const track = () => element(fixture).querySelector('.board ui-time-track');
    expect(track()?.getAttribute('data-state')).toBe('running');
    expect(track()?.textContent).toContain('+5');
    step(fixture, 85_000);
    expect(hurry).toHaveBeenLastCalledWith(true);
    expect(sounds).not.toHaveBeenCalledWith('sunset');
    step(fixture, 15_000);
    expect(hurry).toHaveBeenLastCalledWith(false);
    expect(sounds).toHaveBeenCalledWith('sunset');
    expect(track()?.getAttribute('data-state')).toBe('over');
    // A late payment still counts; only the sunset bonus is gone, so nothing flies off the track.
    payExactly(fixture);
    expect(element(fixture).querySelector('ui-reward-burst')).not.toBeNull();
    expect(element(fixture).querySelector('ui-reward-burst')!.textContent).not.toContain(
      en.badgeSunset,
    );
    expect(track()?.getAttribute('data-state')).not.toBe('won');
  });

  it('lets the sunset bonus fly off the track, and can be told to go away', () => {
    localStorage.setItem('feenland.market-pace.v1', 'fast');
    const fixture = setup('market-1');
    start(fixture);
    const track = () => element(fixture).querySelector('.board ui-time-track');
    payExactly(fixture);
    expect(track()?.getAttribute('data-state')).toBe('won');
    next(fixture);
    expect(track()?.getAttribute('data-state')).toBe('running');
    click(fixture, 'ui-time-track button');
    expect(track()).toBeNull();
    step(fixture, 200_000);
    expect(status(fixture)).not.toBe(en.sunsetNow);
  });

  it('shows no time track without a timer', () => {
    localStorage.setItem('feenland.market-pace.v1', 'off');
    const fixture = setup('market-1');
    start(fixture);
    expect(element(fixture).querySelector('ui-time-track')).toBeNull();
  });

  it('opens the how-to film from ? and pauses the sun while it is open', () => {
    localStorage.setItem('feenland.market-pace.v1', 'fast');
    const fixture = setup('market-1');
    start(fixture);
    vi.advanceTimersByTime(5000);
    fixture.detectChanges();
    click(fixture, '.help');
    expect(element(fixture).querySelector('ui-coach-dialog')).not.toBeNull();
    const gone = () =>
      element(fixture)
        .querySelector<HTMLElement>('ui-time-track')!
        .style.getPropertyValue('--gone');
    const sun = gone();
    expect(sun).not.toBe('');
    vi.advanceTimersByTime(20000);
    fixture.detectChanges();
    expect(gone()).toBe(sun);
    click(fixture, 'ui-coach-dialog .button.primary');
    expect(element(fixture).querySelector('ui-coach-dialog')).toBeNull();
  });

  it('asks for the change from a 10 € note on level 8', () => {
    const fixture = setup('market-8');
    start(fixture);
    const turn = current(fixture);
    expect(element(fixture).querySelector('.ask')!.textContent).toContain('Mia pays with €10');
    type(fixture, 10);
    expect(status(fixture)).toBe(en.changePaid);
    type(fixture, (1000 - turn.price) / 100);
    expect(status(fixture)).toContain('Right!');
    expect(internals(fixture).round().phase).toBe('solved');
  });

  it('lets Mia count out change at the till on level 10', () => {
    const fixture = setup('market-10');
    start(fixture);
    for (let index = 0; index < 7; index++) {
      const turn = current(fixture);
      expect(element(fixture).querySelector('.till')).not.toBeNull();
      let left = turn.paid![0] - turn.price;
      for (const coin of [...turn.till!].sort((a, b) => b - a))
        if (coin <= left) {
          tapCoin(fixture, coin);
          left -= coin;
        }
      click(fixture, '.pay');
      expect(internals(fixture).round().phase).toBe('solved');
      next(fixture);
    }
    expect(element(fixture).textContent).toContain(en.perfectRound);
  });

  it('says when the change at the till is short', () => {
    const fixture = setup('market-10');
    start(fixture);
    const turn = current(fixture);
    const due = turn.paid![0] - turn.price;
    const coin = [...turn.till!].sort((a, b) => a - b).find((value) => value < due)!;
    tapCoin(fixture, coin);
    click(fixture, '.pay');
    expect(status(fixture)).toBe(en.giveShort);
  });

  it('plans a party on level 11: over budget is caught, any plan that fits is right', () => {
    const fixture = setup('market-11');
    start(fixture);
    const turn = current(fixture);
    const wants = [...element(fixture).querySelectorAll<HTMLButtonElement>('.want')];
    expect(wants).toHaveLength(3);
    wants[0].click();
    wants[1].click();
    wants[2].click();
    fixture.detectChanges();
    click(fixture, '.plan .pay');
    expect(status(fixture)).toBe(en.tooMany);
    // Take everything back: the cupcake alone always fits.
    for (const want of wants) want.click();
    fixture.detectChanges();
    click(fixture, '.plan .pay');
    expect(status(fixture)).toBe(en.planRight);
    type(fixture, (1000 - turn.price) / 100);
    expect(internals(fixture).round().phase).toBe('solved');
  });

  it('saves in the wish jar on level 12 and buys the wish on the last day', () => {
    const fixture = setup('market-12');
    start(fixture);
    expect(element(fixture).querySelector('.purse-tag')!.textContent).toContain(en.jarLabel);
    for (let day = 0; day < 5; day++) {
      const turn = current(fixture);
      type(fixture, turn.price / 100);
      expect(status(fixture)).toBe(en.goalOnly);
      type(fixture, (turn.price - turn.purse.reduce((a, b) => a + b, 0)) / 100);
      expect(status(fixture)).toContain('Pocket money!');
      next(fixture);
    }
    click(fixture, '.judge-button.yes');
    next(fixture);
    expect(element(fixture).querySelectorAll('.receipt li')).toHaveLength(1);
  });

  it('asks on level 17 what one of a pack costs', () => {
    const fixture = setup('market-17');
    start(fixture);
    const pack = current(fixture).packs![0]!;
    type(fixture, pack.price / 100);
    expect(status(fixture)).toContain('That is the price for all of them. How much is just 1 ');
    type(fixture, pack.price / 100 / pack.count);
    expect(internals(fixture).round().phase).toBe('solved');
    expect(status(fixture)).toMatch(/^Right! 1 [a-z]+ costs €\d\.$/);
  });

  it('lets the child tap the better offer on level 18', () => {
    const fixture = setup('market-18');
    start(fixture);
    const { best, packs } = current(fixture);
    const offers = () => element(fixture).querySelectorAll<HTMLButtonElement>('.offer');
    expect(offers()).toHaveLength(packs!.length);
    offers()[1 - best!]!.click();
    fixture.detectChanges();
    expect(status(fixture)).toBe(en.betterPrice);
    offers()[best!]!.click();
    fixture.detectChanges();
    expect(internals(fixture).round().phase).toBe('solved');
  });

  it('fills the list on level 19: short, too many, too dear, and as cheap as possible', () => {
    const fixture = setup('market-19');
    start(fixture);
    const { need } = current(fixture);
    const take = (at: number) => {
      element(fixture).querySelectorAll<HTMLButtonElement>('.offer')[at]!.click();
      fixture.detectChanges();
    };
    const back = (at: number) => {
      element(fixture).querySelectorAll<HTMLButtonElement>('.offer-back')[at]!.click();
      fixture.detectChanges();
    };
    const full = () => element(fixture).querySelectorAll('.place.full').length;
    take(0);
    expect(full()).toBe(1);
    click(fixture, '.pay');
    expect(status(fixture)).toBe(en.packsShort);
    for (let n = 0; n < need!; n++) take(0);
    expect(full()).toBe(need! + 1);
    expect(element(fixture).querySelectorAll('.place.extra')).toHaveLength(1);
    // The basket never gets fuller than that.
    take(0);
    expect(full()).toBe(need! + 1);
    click(fixture, '.pay');
    expect(status(fixture)).toBe(en.packsOver);
    back(0);
    click(fixture, '.pay');
    expect(status(fixture)).toMatch(/^Every place is full, but it can be cheaper\./);
    const size = current(fixture).packs![1]!.count;
    while (full()) back(0);
    for (let n = 0; n < Math.floor(need! / size); n++) take(1);
    while (full() < need!) take(0);
    click(fixture, '.pay');
    expect(internals(fixture).round().phase).toBe('solved');
  });
});
