import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { TestBed } from '@angular/core/testing';
import {
  checkMore,
  EMPTY_PIGGY,
  jarFill,
  parsePiggySave,
  PiggyStore,
  pocketFor,
  STICKERS,
  visitsLeft,
  WISHES,
} from './piggy-store';
import { piggyTranslations, WISH_NAME, WISH_THE } from './market-piggy-messages';

const KEY = 'feenland.market-piggy.v1';
const euros = (n: number) => n * 100;

describe('piggy bank rules', () => {
  it('has six wishes from 20 to 60 €, cheapest first', () => {
    expect(WISHES).toHaveLength(6);
    expect(WISHES[0].price).toBe(euros(20));
    expect(WISHES.at(-1)!.price).toBe(euros(60));
    const prices = WISHES.map((wish) => wish.price);
    expect([...prices].sort((a, b) => a - b)).toEqual(prices);
  });

  it('pays one euro per star', () => {
    expect(pocketFor(1)).toBe(euros(1));
    expect(pocketFor(2)).toBe(euros(2));
    expect(pocketFor(3)).toBe(euros(3));
    expect(pocketFor(0)).toBe(euros(1));
  });

  it('counts the way to the wish in visits, never below zero', () => {
    expect(visitsLeft(euros(14), euros(40))).toBe(13);
    expect(visitsLeft(euros(15), euros(40))).toBe(13);
    expect(visitsLeft(euros(16), euros(40))).toBe(12);
    expect(visitsLeft(euros(40), euros(40))).toBe(0);
    expect(visitsLeft(euros(45), euros(40))).toBe(0);
  });

  it('fills the jar up to the wish and no further', () => {
    expect(jarFill(0, euros(20))).toBe(0);
    expect(jarFill(euros(10), euros(20))).toBe(0.5);
    expect(jarFill(euros(30), euros(20))).toBe(1);
  });

  it('tells "how much more" apart from the price and the piggy bank', () => {
    expect(checkMore(euros(14), euros(40), 26)).toBe('ok');
    expect(checkMore(euros(14), euros(40), 40)).toBe('price');
    expect(checkMore(euros(14), euros(40), 14)).toBe('saved');
    expect(checkMore(euros(14), euros(40), 25)).toBe('off');
  });
});

describe('parsePiggySave', () => {
  it('starts empty from nothing or another version', () => {
    expect(parsePiggySave(null)).toEqual(EMPTY_PIGGY);
    expect(parsePiggySave({ version: 2, saved: 500 })).toEqual(EMPTY_PIGGY);
  });

  it('keeps what is valid and drops the rest', () => {
    expect(
      parsePiggySave({
        version: 1,
        saved: 1400,
        wish: 'bike',
        book: ['unicorn', 'spaceship', 7],
        stickers: 3,
        asked: 'bike:1400',
      }),
    ).toEqual({ saved: 1400, wish: 'bike', book: ['unicorn'], stickers: 3, asked: 'bike:1400' });
    expect(
      parsePiggySave({ version: 1, saved: -5, wish: 'pony', book: 'x', stickers: 1.5 }),
    ).toEqual(EMPTY_PIGGY);
    expect(parsePiggySave({ version: 1, saved: 150 }).saved).toBe(0);
  });
});

describe('PiggyStore', () => {
  let store: PiggyStore;
  const stored = () => JSON.parse(localStorage.getItem(KEY) ?? 'null');

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    store = TestBed.inject(PiggyStore);
  });

  it('saves pocket money across visits', () => {
    store.earn(euros(3));
    store.earn(euros(2));
    expect(store.saved()).toBe(euros(5));
    expect(stored()).toMatchObject({ version: 1, saved: euros(5) });
    TestBed.resetTestingModule();
    expect(TestBed.inject(PiggyStore).saved()).toBe(euros(5));
  });

  it('spends one euro on a sticker, never more than is there', () => {
    expect(store.buySticker()).toBe(false);
    store.earn(euros(2));
    expect(store.buySticker()).toBe(true);
    expect(store.saved()).toBe(euros(1));
    expect(store.stickers()).toBe(1);
  });

  it('picks a wish and counts the visits to it', () => {
    store.pickWish('unicorn');
    store.earn(euros(14));
    expect(store.wish()?.id).toBe('unicorn');
    expect(store.visits()).toBe(3);
    expect(store.ready()).toBe(false);
    store.pickWish('bike');
    expect(store.visits()).toBe(23);
  });

  it('gives the "how much more" bonus sticker once per piggy bank', () => {
    store.pickWish('unicorn');
    store.earn(euros(14));
    expect(store.answerMore(20)).toEqual({ result: 'price', bonus: false });
    expect(store.answerMore(6)).toEqual({ result: 'ok', bonus: true });
    expect(store.stickers()).toBe(1);
    expect(store.askable()).toBe(false);
    expect(store.answerMore(6)).toEqual({ result: 'ok', bonus: false });
    expect(store.stickers()).toBe(1);
    store.earn(euros(2));
    expect(store.askable()).toBe(true);
  });

  it('unwraps the wish once the jar holds enough', () => {
    store.pickWish('unicorn');
    store.earn(euros(19));
    expect(store.unwrap()).toBeNull();
    store.earn(euros(3));
    expect(store.ready()).toBe(true);
    expect(store.unwrap()?.id).toBe('unicorn');
    expect(store.saved()).toBe(euros(2));
    expect(store.wish()).toBeNull();
    expect(store.book()).toEqual(['unicorn']);
  });
});

describe('piggy messages', () => {
  it('names every wish in every language', () => {
    for (const messages of Object.values(piggyTranslations))
      for (const wish of WISHES) {
        expect(messages[WISH_NAME[wish.id]]).toBeTruthy();
        expect(messages[WISH_THE[wish.id]]).toBeTruthy();
      }
  });

  it('never puts an amount into the help after a wrong answer', () => {
    for (const messages of Object.values(piggyTranslations))
      for (const key of ['piggyMorePrice', 'piggyMoreSaved', 'piggyMoreOff'] as const)
        expect(messages[key]).not.toMatch(/\{|\d/);
  });

  it('has a sticker for every slot of the book', () => {
    expect(new Set(STICKERS).size).toBe(STICKERS.length);
  });
});
