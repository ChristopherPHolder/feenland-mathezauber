import { seeded } from '../../core/random';
import { heroTable } from '../../core/players/hero-words';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Market } from './market';
import { MarketTurn } from './market-levels';
import { MarketPiggy } from './market-piggy';
import { piggyTranslations } from './market-piggy-messages';
import { PiggyStore } from './piggy-store';

/** The test player, Mia, did not say girl or boy. */
const en = heroTable(piggyTranslations.en, { name: 'Mia', gender: null });
const KEY = 'feenland.market-piggy.v1';

const seed = (save: object) =>
  localStorage.setItem(
    KEY,
    JSON.stringify({ version: 1, saved: 0, wish: null, book: [], stickers: 0, ...save }),
  );
const element = (fixture: ComponentFixture<unknown>) => fixture.nativeElement as HTMLElement;
function click(fixture: ComponentFixture<unknown>, selector: string) {
  const button = element(fixture).querySelector<HTMLButtonElement>(selector);
  if (!button) throw new Error(`no ${selector}`);
  button.click();
  fixture.detectChanges();
}
function type(fixture: ComponentFixture<unknown>, n: number) {
  for (const digit of String(n))
    [...element(fixture).querySelectorAll<HTMLButtonElement>('ui-number-pad .key')]
      .find((key) => key.textContent!.trim() === digit)!
      .click();
  fixture.detectChanges();
  click(fixture, 'ui-number-pad .ok');
}

describe('the finish card’s pocket money', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => vi.useRealTimers());

  interface Internals {
    random: () => number;
    round: () => { turns: readonly MarketTurn[]; index: number };
    play(): void;
    pay(): void;
    addCoin(index: number): void;
    advance(): void;
  }

  /** Plays level 1 with every turn right the first time. */
  function finishRound() {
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
    const market = fixture.componentInstance as unknown as Internals;
    market.random = seeded(5);
    fixture.detectChanges();
    market.play();
    for (let turn = 0; turn < market.round().turns.length;) {
      const { turns, index } = market.round();
      let left = turns[index].price;
      [...turns[index].purse]
        .map((value, at) => ({ value, at }))
        .sort((a, b) => b.value - a.value)
        .forEach(({ value, at }) => {
          if (value <= left) {
            market.addCoin(at);
            left -= value;
          }
        });
      market.pay();
      market.advance();
      turn = index + 1;
    }
    fixture.detectChanges();
    return fixture;
  }

  it('puts the round’s pocket money in the piggy bank and offers save or spend', () => {
    seed({ saved: 1400, wish: 'telescope' });
    const fixture = finishRound();
    const store = TestBed.inject(PiggyStore);
    expect(store.saved()).toBe(1700);
    const pocket = element(fixture).querySelector('app-market-piggy-pocket')!;
    expect(pocket.textContent).toContain('€3 for this round!');
    expect(pocket.textContent).toContain(en.piggySaveAll);
    expect(pocket.textContent).toContain('About 12 more visits');
    click(fixture, '.choice.spend');
    expect(store.saved()).toBe(1600);
    expect(store.stickers()).toBe(1);
    expect(pocket.querySelector('.choices')).toBeNull();
    expect(pocket.textContent).toContain(en.piggySpentDone);
  });

  it('saving it all leaves the coins in the piggy bank', () => {
    const fixture = finishRound();
    click(fixture, '.choice.save');
    expect(TestBed.inject(PiggyStore).saved()).toBe(300);
    expect(element(fixture).querySelector('app-market-piggy-pocket')!.textContent).toContain(
      en.piggyNeedWish,
    );
  });
});

describe('The hero’s piggy bank screen', () => {
  beforeEach(() => localStorage.clear());

  function setup() {
    const fixture = TestBed.createComponent(MarketPiggy);
    fixture.detectChanges();
    click(fixture, '.piggy-chip');
    return fixture;
  }

  it('opens on the wish list when there is no wish, and picking one shows the jar', () => {
    seed({ saved: 600 });
    const fixture = setup();
    expect(element(fixture).querySelectorAll('.wish-card')).toHaveLength(6);
    click(fixture, '.wish-card:first-child');
    expect(TestBed.inject(PiggyStore).wish()?.id).toBe('unicorn');
    expect(element(fixture).querySelector('.goal')!.textContent).toContain('Unicorn plush');
    expect(element(fixture).textContent).toContain('About 7 more visits');
  });

  it('helps after a wrong "how much more?" by naming the rule, never the amount', () => {
    seed({ saved: 1400, wish: 'telescope' });
    const fixture = setup();
    click(fixture, '.ask-open');
    type(fixture, 40);
    expect(element(fixture).querySelector('.status')!.textContent!.trim()).toBe(en.piggyMorePrice);
    type(fixture, 14);
    expect(element(fixture).querySelector('.status')!.textContent!.trim()).toBe(en.piggyMoreSaved);
    type(fixture, 20);
    const help = element(fixture).querySelector('.status')!.textContent!.trim();
    expect(help).toBe(en.piggyMoreOff);
    expect(help).not.toMatch(/26/);
    type(fixture, 26);
    expect(element(fixture).querySelector('.status')!.textContent!.trim()).toBe(en.piggyRight);
    expect(TestBed.inject(PiggyStore).stickers()).toBe(1);
    expect(element(fixture).querySelector('.ask-open')).toBeNull();
  });

  it('unwraps the wish into the wish book and asks for the next one', () => {
    seed({ saved: 4100, wish: 'telescope' });
    const fixture = setup();
    expect(element(fixture).textContent).toContain(en.piggyReady);
    click(fixture, '.unwrap');
    click(fixture, 'button.present');
    expect(element(fixture).querySelector('.got')!.textContent).toContain('the telescope');
    const store = TestBed.inject(PiggyStore);
    expect(store.book()).toEqual(['telescope']);
    expect(store.saved()).toBe(100);
    click(fixture, '.got + .button');
    expect(element(fixture).querySelectorAll('.wish-card')).toHaveLength(6);
  });
});
