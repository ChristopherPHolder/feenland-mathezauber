import { seeded } from '../../core/random';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { fakeAudio } from '../../core/audio/fake-audio';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { GameMusic } from '../../shared/game-music';
import { Mine } from './mine';
import { Order, Piles, RoundOrder } from './mine-math';
import { mineTranslations } from './mine-messages';
import { MineScores } from './mine-scores';
import { recordedRounds } from '../../testing/recorded-rounds';

/** Moves time on in quarter seconds, letting the page and its effects catch up at each step. */
function step(fixture: ComponentFixture<unknown>, ms: number) {
  for (let t = 0; t < ms; t += 250) {
    vi.advanceTimersByTime(Math.min(250, ms - t));
    fixture.detectChanges();
  }
}

const en = mineTranslations.en;

interface Internals {
  random: () => number;
  announceOrder(): void;
  round: WritableSignal<{
    orders: readonly RoundOrder[];
    index: number;
    cart: Piles;
    phase: string;
    help: { kind: string; place: number };
    choices: readonly number[];
  }>;
  orderState(round: unknown, index: number): unknown;
}

function setup(id: string) {
  TestBed.configureTestingModule({
    imports: [Mine],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(Mine);
  (fixture.componentInstance as unknown as Internals).random = seeded(11);
  fixture.detectChanges();
  return fixture;
}

const element = (fixture: ComponentFixture<Mine>) => fixture.nativeElement as HTMLElement;
const internals = (fixture: ComponentFixture<Mine>) =>
  fixture.componentInstance as unknown as Internals;
const status = (fixture: ComponentFixture<Mine>) =>
  element(fixture).querySelector('.status')!.textContent!.trim();
const cart = (fixture: ComponentFixture<Mine>) => internals(fixture).round().cart;
const music = (fixture: ComponentFixture<Mine>) => fixture.debugElement.injector.get(GameMusic);

function start(fixture: ComponentFixture<Mine>) {
  element(fixture).querySelector<HTMLButtonElement>('.start-dock button')!.click();
  fixture.detectChanges();
}

/** Puts a known order on the current turn and starts it fresh. */
function useOrder(fixture: ComponentFixture<Mine>, order: Order) {
  const game = internals(fixture);
  game.round.update((round) => {
    const orders = [...round.orders];
    orders[round.index] = { ...orders[round.index], ...order };
    return game.orderState({ ...round, orders }, round.index) as typeof round;
  });
  game.announceOrder();
  fixture.detectChanges();
}

function button(fixture: ComponentFixture<Mine>, text: string) {
  const found = [...element(fixture).querySelectorAll<HTMLButtonElement>('button')].find(
    (b) =>
      (b.querySelector('.regroup-words') ?? b).textContent!.trim() === text ||
      // A digit on the paper says itself first: "4: Take one from the tens".
      b.getAttribute('aria-label')?.replace(/^\d+: /, '') === text,
  );
  if (!found) throw new Error(`No button "${text}"`);
  return found;
}

function press(fixture: ComponentFixture<Mine>, text: string, times = 1) {
  for (let i = 0; i < times; i++) {
    button(fixture, text).click();
    fixture.detectChanges();
  }
}

/** Fills the cart with the number on the scroll and sends it. */
function fillCart(fixture: ComponentFixture<Mine>) {
  const { orders, index } = internals(fixture).round();
  press(fixture, en.addBars, Math.floor(orders[index]!.a / 10));
  press(fixture, en.addGems, orders[index]!.a % 10);
  press(fixture, en.send);
}

describe('Messy carts, gaps, riddles and mistakes', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts a messy cart only once every pile of ten is fused', () => {
    const fixture = setup('mine-17');
    start(fixture);
    useOrder(fixture, { kind: 'tidy', a: 245, b: 0, piles: [15, 13, 1, 0] });
    expect(cart(fixture)).toEqual([15, 13, 1, 0]);
    press(fixture, en.countCart);
    expect(status(fixture)).toBe(en.forgotFuseGems);
    press(fixture, en.fuseGems);
    press(fixture, en.fuseBars);
    press(fixture, en.countCart);
    expect(internals(fixture).round().phase).toBe('answer');
    for (const digit of '245') press(fixture, digit);
    press(fixture, en.ok);
    expect(status(fixture)).toContain('100 + 130 + 15 = 245');
  });

  it('takes the missing number, and shows the pile only after a second try', () => {
    const fixture = setup('mine-18');
    start(fixture);
    useOrder(fixture, { kind: 'missing', a: 38, b: 25 });
    press(fixture, en.addBars, 3);
    press(fixture, en.send);
    expect(status(fixture)).toContain(en.missingSlip);
    expect(internals(fixture).round().help.kind).toBe('none');
    press(fixture, en.send);
    expect(internals(fixture).round().help).toEqual({ kind: 'wobble', place: 1 });
    press(fixture, en.takeBars);
    press(fixture, en.addGems, 5);
    press(fixture, en.send);
    expect(status(fixture)).toContain('38 + 25 = 63');
    expect(element(fixture).querySelector('.unknown')!.textContent).toBe('25');
  });

  it('gives a riddle its clues in words and says which one a cart misses', () => {
    const fixture = setup('mine-19');
    start(fixture);
    useOrder(fixture, { kind: 'riddle', a: 122, b: 100 });
    expect(element(fixture).querySelector('.clue')!.textContent).toBe(`5 pieces · ${en.clue_same}`);
    press(fixture, en.send);
    expect(status(fixture)).toContain(en.riddleFence);
    press(fixture, en.addBlocks);
    press(fixture, en.addGems, 3);
    press(fixture, en.send);
    expect(status(fixture)).toContain(en.riddleCount);
    press(fixture, en.addBars);
    press(fixture, en.send);
    expect(status(fixture)).toContain(en.riddleClueSlip);
    press(fixture, en.addBars);
    press(fixture, en.takeGems);
    press(fixture, en.send);
    expect(status(fixture)).toContain('100 < 122 < 200');
  });

  it('finds the wrong digit of a finished sum and puts it right', () => {
    const fixture = setup('mine-20');
    start(fixture);
    useOrder(fixture, { kind: 'check', a: 148, b: 235, shown: 373 });
    const written = () =>
      [...element(fixture).querySelectorAll('.written .answer')].map((cell) => cell.textContent);
    expect(written()).toEqual(['3', '7', '3']);
    press(fixture, en.unitGems);
    expect(status(fixture)).toContain(en.columnFine);
    press(fixture, en.allRight);
    expect(status(fixture)).toContain(en.checkSlip);
    press(fixture, en.unitBars);
    expect(status(fixture)).toContain('148 + 235 = 383');
    expect(written()).toEqual(['3', '8', '3']);
    expect(element(fixture).querySelector('.written .carry')!.textContent).toBe('1');
  });

  it('lets a sum that is right stand', () => {
    const fixture = setup('mine-20');
    start(fixture);
    useOrder(fixture, { kind: 'check', a: 452, b: -128, shown: 324 });
    press(fixture, en.allRight);
    expect(status(fixture)).toContain('452 − 128 = 324');
  });
});

describe('The Gem Mine', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  it('names each fuse button in words and shows its pieces: ten gems, one bar', () => {
    const fixture = setup('mine-7');
    start(fixture);
    const buttons = [...element(fixture).querySelectorAll('.regroup.fuse')];
    expect(buttons.map((b) => b.querySelector('.regroup-words')!.textContent!.trim())).toEqual([
      en.fuseBars,
      en.fuseGems,
    ]);
    for (const button of buttons) {
      const picture = button.querySelector('.regroup-picture')!;
      expect(picture.getAttribute('aria-hidden')).toBe('true');
      expect(picture.querySelectorAll('app-mine-piece').length).toBe(2);
    }
  });

  it('opens on the level card with the film, the lantern choice and the treasure room', () => {
    const fixture = setup('mine-5');
    const host = element(fixture);
    expect(host.querySelectorAll('.ui-level')).toHaveLength(20);
    expect(host.querySelector('.ui-level[aria-current="page"]')!.textContent!.trim()).toBe('7');
    expect(host.querySelector('app-mine-demo')).not.toBeNull();
    expect(host.querySelectorAll('.ui-pace-card')).toHaveLength(4);
    expect(host.querySelectorAll('.room-slot')).toHaveLength(12);
    start(fixture);
    expect(host.querySelectorAll('.order-slot')).toHaveLength(7);
    expect(host.querySelector('app-mine-scene')).not.toBeNull();
  });

  it('builds a number from the bins and sends it', () => {
    const fixture = setup('mine-2');
    start(fixture);
    useOrder(fixture, { kind: 'build', a: 243, b: 0 });
    expect(status(fixture)).toContain('Build 243');
    press(fixture, en.addBlocks, 2);
    press(fixture, en.addBars, 4);
    press(fixture, en.addGems, 3);
    expect(cart(fixture)).toEqual([3, 4, 2, 0]);
    press(fixture, en.send);
    expect(internals(fixture).round().phase).toBe('sent');
    expect(status(fixture)).toContain('Sent!');
    expect(element(fixture).querySelector('ui-reward-burst')).not.toBeNull();
    expect(element(fixture).querySelector('.points strong')!.textContent!.trim()).toBe('20');
  });

  it('bumps a wrong cart back and points at the pile, never at a count', () => {
    const fixture = setup('mine-2');
    start(fixture);
    useOrder(fixture, { kind: 'build', a: 243, b: 0 });
    press(fixture, en.addBlocks, 2);
    press(fixture, en.addBars, 3);
    press(fixture, en.addGems, 3);
    press(fixture, en.send);
    expect(status(fixture)).toBe(`${en.bumped} ${en.lookBars}`);
    expect(status(fixture)).not.toMatch(/\d/);
    expect(element(fixture).querySelector('.pile.is-wobble[data-place="1"]')).not.toBeNull();
    expect(internals(fixture).round().phase).toBe('work');
  });

  it('pours two carts and waits for the child to fuse, never fusing on its own', () => {
    const fixture = setup('mine-5');
    start(fixture);
    useOrder(fixture, { kind: 'add', a: 38, b: 5 });
    press(fixture, en.pourGems);
    expect(cart(fixture)).toEqual([13, 3, 0, 0]);
    vi.advanceTimersByTime(20000);
    fixture.detectChanges();
    expect(cart(fixture)).toEqual([13, 3, 0, 0]);
    press(fixture, en.countCart);
    expect(status(fixture)).toBe(en.forgotFuseGems);
    expect(element(fixture).querySelector('.regroup.is-shimmer')).not.toBeNull();
    press(fixture, en.fuseGems);
    expect(cart(fixture)).toEqual([3, 4, 0, 0]);
    press(fixture, en.countCart);
    expect(internals(fixture).round().phase).toBe('answer');
    press(fixture, '43');
    expect(internals(fixture).round().phase).toBe('sent');
    expect(status(fixture)).toContain('38 + 5 = 43');
  });

  it('writes the sum as a column that follows the fuse and keeps the answer row empty', () => {
    const fixture = setup('mine-5');
    start(fixture);
    useOrder(fixture, { kind: 'add', a: 38, b: 5 });
    const sheet = () => element(fixture).querySelector('app-mine-column')!;
    const texts = (selector: string) =>
      [...sheet().querySelectorAll(selector)].map((cell) => cell.textContent!.trim());
    expect(texts('.digit')).toEqual(['3', '8', '', '5']);
    expect(texts('.carry')).toEqual([]);
    press(fixture, en.pourGems);
    expect(texts('.carry')).toEqual([]);
    press(fixture, en.fuseGems);
    expect(texts('.carry')).toEqual(['1']);
    press(fixture, en.countCart);
    expect(texts('.answer')).toEqual(['', '']);
    press(fixture, '43');
    expect(texts('.answer')).toEqual(['4', '3']);
    expect(sheet().querySelector('.answer.solved')).not.toBeNull();
  });

  it('crosses out the cracked digit in the written column', () => {
    const fixture = setup('mine-8');
    start(fixture);
    useOrder(fixture, { kind: 'sub', a: 42, b: 7 });
    const sheet = () => element(fixture).querySelector('app-mine-column')!;
    expect(sheet().querySelector('.crossed')).toBeNull();
    press(fixture, en.crackBars);
    expect([...sheet().querySelectorAll('.new')].map((c) => c.textContent!.trim())).toEqual([
      '3',
      '12',
    ]);
    expect(sheet().querySelectorAll('.crossed')).toHaveLength(2);
  });

  it('says a fuse needs ten when the pile is short', () => {
    const fixture = setup('mine-5');
    start(fixture);
    useOrder(fixture, { kind: 'add', a: 38, b: 5 });
    press(fixture, en.fuseGems);
    expect(status(fixture)).toBe(en.notTenGems);
    expect(cart(fixture)).toEqual([8, 3, 0, 0]);
  });

  it('cracks a bar when the gems run short, only when the child taps it', () => {
    const fixture = setup('mine-8');
    start(fixture);
    useOrder(fixture, { kind: 'sub', a: 42, b: 7 });
    press(fixture, 'Pay 7 gems');
    expect(status(fixture)).toBe(en.shortGems);
    expect(cart(fixture)).toEqual([2, 4, 0, 0]);
    press(fixture, en.crackBars);
    expect(cart(fixture)).toEqual([12, 3, 0, 0]);
    press(fixture, 'Pay 7 gems');
    expect(cart(fixture)).toEqual([5, 3, 0, 0]);
    expect(internals(fixture).round().phase).toBe('answer');
    press(fixture, '45');
    expect(status(fixture)).toBe(en.noCrack);
    press(fixture, '35');
    expect(internals(fixture).round().phase).toBe('sent');
  });

  it('cracks through a zero: a block first, then a bar, and types the answer', () => {
    const fixture = setup('mine-10');
    start(fixture);
    useOrder(fixture, { kind: 'sub', a: 403, b: 128 });
    press(fixture, en.crackBars);
    expect(status(fixture)).toBe(en.crackEmptyBars);
    press(fixture, en.crackBlocks);
    expect(cart(fixture)).toEqual([3, 10, 3, 0]);
    press(fixture, en.crackBars);
    expect(cart(fixture)).toEqual([13, 9, 3, 0]);
    press(fixture, 'Pay 8 gems');
    press(fixture, 'Pay 2 bars');
    press(fixture, 'Pay 1 block');
    expect(cart(fixture)).toEqual([5, 7, 2, 0]);
    expect(internals(fixture).round().phase).toBe('answer');
    for (const digit of ['2', '7', '5']) press(fixture, digit);
    press(fixture, en.ok);
    expect(internals(fixture).round().phase).toBe('sent');
  });

  it('refuses a crack that is not needed', () => {
    const fixture = setup('mine-8');
    start(fixture);
    useOrder(fixture, { kind: 'sub', a: 48, b: 7 });
    press(fixture, en.crackBars);
    expect(status(fixture)).toBe(en.crackEnough);
    expect(cart(fixture)).toEqual([8, 4, 0, 0]);
  });

  it('rolls a number to the nearer of four shelves, with the rule as the only hint', () => {
    const fixture = setup('mine-11');
    start(fixture);
    useOrder(fixture, { kind: 'round', a: 347, b: 10 });
    const shelves = [...element(fixture).querySelectorAll('.shelf-button')].map((b) =>
      b.textContent!.trim(),
    );
    expect(shelves).toEqual(['320', '330', '340', '350']);
    press(fixture, '320');
    expect(status(fixture)).toBe(`${en.bumped} ${en.roundFar}`);
    press(fixture, '340');
    expect(status(fixture)).toBe(`${en.bumped} ${en.roundTen}`);
    // A slip never takes a shelf away, so the halo can't end up on the answer alone.
    expect(element(fixture).querySelectorAll('.shelf-button:not([disabled])')).toHaveLength(4);
    press(fixture, '350');
    expect(internals(fixture).round().phase).toBe('sent');
  });

  it('fuses 999 + 1 all the way into a giant crystal, one tap at a time', () => {
    const fixture = setup('mine-13');
    start(fixture);
    useOrder(fixture, { kind: 'add', a: 999, b: 1 });
    // The giant crystal never fuses, so its pad stays out and three pads keep their room.
    expect(element(fixture).querySelectorAll('.pile')).toHaveLength(3);
    press(fixture, en.pourGems);
    expect(cart(fixture)).toEqual([10, 9, 9, 0]);
    press(fixture, en.fuseGems);
    press(fixture, en.countCart);
    expect(status(fixture)).toBe(en.forgotFuseBars);
    press(fixture, en.fuseBars);
    press(fixture, en.countCart);
    expect(status(fixture)).toBe(en.forgotFuseBlocks);
    press(fixture, en.fuseBlocks);
    expect(cart(fixture)).toEqual([0, 0, 0, 1]);
    press(fixture, en.countCart);
    expect(status(fixture)).toBe(en.askCount4);
    for (const digit of ['1', '0', '0', '0']) press(fixture, digit);
    press(fixture, en.ok);
    expect(internals(fixture).round().phase).toBe('sent');
  });

  it('cracks the giant crystal for 1000 − 1, asking about each pile above', () => {
    const fixture = setup('mine-13');
    start(fixture);
    useOrder(fixture, { kind: 'sub', a: 1000, b: 1 });
    press(fixture, 'Pay 1 gem');
    expect(status(fixture)).toBe(en.shortGems);
    press(fixture, en.crackBars);
    expect(status(fixture)).toBe(en.crackEmptyBars);
    press(fixture, en.crackBlocks);
    expect(status(fixture)).toBe(en.crackEmptyBlocksUp);
    press(fixture, en.crackCrystals);
    press(fixture, en.crackBlocks);
    press(fixture, en.crackBars);
    expect(cart(fixture)).toEqual([10, 9, 9, 0]);
    press(fixture, 'Pay 1 gem');
    for (const digit of ['9', '9', '9']) press(fixture, digit);
    press(fixture, en.ok);
    expect(internals(fixture).round().phase).toBe('sent');
  });

  const written = (fixture: ComponentFixture<Mine>) =>
    [...element(fixture).querySelectorAll('app-mine-sheet .answer')]
      .map((cell) => cell.textContent!.trim())
      .join('');

  it('adds on paper: each digit under its column, and the ten goes up by hand', () => {
    const fixture = setup('mine-14');
    start(fixture);
    useOrder(fixture, { kind: 'add', a: 148, b: 235 });
    expect(status(fixture)).toContain('148 + 235');
    // The 1 of 13 belongs above the tens, and the other digit is written first or after it.
    press(fixture, '1');
    expect(status(fixture)).toBe(en.onesOnly);
    press(fixture, '3');
    expect(written(fixture)).toBe('3');
    expect(status(fixture)).toBe(en.wroteDigit);
    press(fixture, '7');
    expect(status(fixture)).toBe(en.carryFirst);
    // Asking for the ten never says which column it goes above.
    expect(element(fixture).querySelector('app-mine-sheet .is-shimmer')).toBeNull();
    press(fixture, en.carryBlocks);
    expect(status(fixture)).toBe(en.noTen);
    press(fixture, en.carryBars);
    press(fixture, '7');
    expect(status(fixture)).toBe(en.forgotCarry);
    press(fixture, '8');
    press(fixture, '3');
    expect(written(fixture)).toBe('383');
    expect(internals(fixture).round().phase).toBe('sent');
    expect(status(fixture)).toContain('148 + 235 = 383');
  });

  it('takes away on paper, a digit to the left giving ten, also through a zero', () => {
    const fixture = setup('mine-15');
    start(fixture);
    useOrder(fixture, { kind: 'sub', a: 403, b: 128 });
    press(fixture, '5');
    expect(status(fixture)).toBe(en.shortGems);
    expect(written(fixture)).toBe('');
    press(fixture, en.paperCrackBars);
    expect(status(fixture)).toBe(en.crackEmptyBars);
    press(fixture, en.paperCrackBlocks);
    press(fixture, en.paperCrackBars);
    expect(cart(fixture)).toEqual([13, 9, 3, 0]);
    for (const digit of ['5', '7', '2']) press(fixture, digit);
    expect(written(fixture)).toBe('275');
    expect(internals(fixture).round().phase).toBe('sent');
  });

  it('lifts the cloth from the column being worked on for a moment only', () => {
    const fixture = setup('mine-14');
    start(fixture);
    useOrder(fixture, { kind: 'add', a: 148, b: 235 });
    const gems = () => element(fixture).querySelectorAll('app-mine-scene .gem').length;
    expect(gems()).toBe(0);
    press(fixture, en.peek);
    expect(gems()).toBe(13);
    expect(element(fixture).querySelectorAll('app-mine-scene .bar')).toHaveLength(0);
    step(fixture, 6000);
    expect(gems()).toBe(0);
  });

  it('takes the digits of the paper sum from the keyboard', () => {
    const fixture = setup('mine-14');
    start(fixture);
    useOrder(fixture, { kind: 'add', a: 152, b: 236 });
    for (const key of ['8', '8', '3']) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key }));
      fixture.detectChanges();
    }
    expect(internals(fixture).round().phase).toBe('sent');
  });

  it('puts four numbers in line and never points at the next one', () => {
    const fixture = setup('mine-16');
    start(fixture);
    useOrder(fixture, { kind: 'line', a: 463, b: -1, numbers: [406, 463, 436, 460] });
    expect(status(fixture)).toContain('biggest first');
    press(fixture, '460');
    expect(status(fixture)).toBe(`${en.bumped} ${en.lineSlip}`);
    // The cart shows the number just tapped, so its blocks and bars can be compared.
    expect(cart(fixture)).toEqual([0, 6, 4, 0]);
    expect(element(fixture).querySelectorAll('.shelf-button:not([disabled])')).toHaveLength(4);
    for (const n of ['463', '460', '436', '406']) press(fixture, n);
    expect(internals(fixture).round().phase).toBe('sent');
    expect(status(fixture)).toContain('463 > 460 > 436 > 406');
  });

  it('brings a missed order back once before the royal order', () => {
    const fixture = setup('mine-2');
    start(fixture);
    useOrder(fixture, { kind: 'build', a: 111, b: 0 });
    press(fixture, en.send);
    press(fixture, en.addBlocks);
    press(fixture, en.addBars);
    press(fixture, en.addGems);
    press(fixture, en.send);
    const orders = internals(fixture).round().orders;
    expect(orders).toHaveLength(8);
    // It comes back for the same treasure with new numbers, so the answer can't be remembered.
    expect(orders[6]).toMatchObject({
      kind: 'build',
      comeback: true,
      treasure: orders[0].treasure,
    });
    expect(orders[6].a).not.toBe(111);
    expect(orders[7].royal).toBe(true);
    expect(status(fixture)).toContain(en.comesBack);
  });

  it('plays a whole shift to the order book, the stars and new treasures', () => {
    const rounds = recordedRounds();
    const fixture = setup('mine-1');
    const hatchery = TestBed.inject(HatcheryStore);
    const warm = vi.spyOn(hatchery, 'warm');
    const win = vi.spyOn(music(fixture), 'win');
    start(fixture);
    for (let order = 0; order < 7; order++) {
      const round = internals(fixture).round();
      const want = round.orders[round.index].a;
      press(fixture, en.addBars, Math.floor(want / 10));
      press(fixture, en.addGems, want % 10);
      press(fixture, en.send);
      vi.advanceTimersByTime(3000);
      fixture.detectChanges();
    }
    expect(warm).toHaveBeenCalledExactlyOnceWith(15);
    const host = element(fixture);
    expect(host.querySelector('.outcome h2')!.textContent!.trim()).toBe(en.perfectRound);
    expect(host.querySelectorAll('.star.earned')).toHaveLength(3);
    expect(host.querySelectorAll('.book-list li')).toHaveLength(7);
    expect(host.querySelector('.treasure-line')!.textContent).toContain('Crown');
    expect(TestBed.inject(MineScores).made()).toBe(7);
    expect(win).toHaveBeenCalledWith(3);
    expect(rounds()).toEqual([{ levelId: 'mine-1', stars: 3, correct: 7, mistakes: 0 }]);
  });

  it('starts the mother lode after three first tries', () => {
    const fixture = setup('mine-1');
    const intensity = vi.spyOn(music(fixture), 'intensity');
    start(fixture);
    for (let order = 0; order < 3; order++) {
      const round = internals(fixture).round();
      const want = round.orders[round.index].a;
      press(fixture, en.addBars, Math.floor(want / 10));
      press(fixture, en.addGems, want % 10);
      press(fixture, en.send);
      if (order < 2) {
        vi.advanceTimersByTime(3000);
        fixture.detectChanges();
      }
    }
    expect(status(fixture)).toContain(en.lodeStart);
    expect(intensity).toHaveBeenLastCalledWith(2);
    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
    expect(element(fixture).querySelector('.lode-chip')).not.toBeNull();
  });

  it('burns the lantern down, stays dark by crystal light and lights up again without the bonus', () => {
    localStorage.setItem('feenland.mine-pace.v1', 'fast');
    const fixture = setup('mine-1');
    const hurry = vi.spyOn(music(fixture), 'hurry');
    start(fixture);
    const track = () => element(fixture).querySelector<HTMLElement>('ui-time-track');
    expect(track()!.dataset['state']).toBe('running');
    // The oil lasts as long as the order takes on Fast: about 15 s for a first-level build.
    step(fixture, 30000);
    fixture.detectChanges();
    expect(status(fixture)).toBe(en.lanternOut);
    expect(hurry).toHaveBeenCalledWith(true);
    expect(hurry).toHaveBeenLastCalledWith(false);
    fixture.detectChanges();
    expect(track()!.dataset['state']).toBe('over');
    expect(element(fixture).querySelector('app-mine-scene.is-out')).not.toBeNull();
    // Nothing lights it again but the finished order, and that one has lost the bonus.
    step(fixture, 5000);
    expect(track()!.dataset['state']).toBe('over');
    fillCart(fixture);
    expect(internals(fixture).round().phase).toBe('sent');
    expect(track()).toBeNull();
    expect(element(fixture).querySelector('app-mine-scene.is-out')).toBeNull();
    expect(element(fixture).querySelector('ui-reward-burst')!.textContent).not.toContain(
      en.badgeLantern,
    );
  });

  it('sends the bonus off with a cart sent in time, and shows no track without a lantern', () => {
    localStorage.setItem('feenland.mine-pace.v1', 'fast');
    const fixture = setup('mine-1');
    start(fixture);
    fillCart(fixture);
    const track = () => element(fixture).querySelector<HTMLElement>('ui-time-track');
    expect(track()!.dataset['state']).toBe('won');
    track()!.querySelector<HTMLButtonElement>('.off')!.click();
    fixture.detectChanges();
    expect(track()).toBeNull();
    expect(element(fixture).querySelector('.board.timed')).toBeNull();
  });

  it('opens the how-to film from ? with other numbers when the order matches the film', () => {
    const fixture = setup('mine-5');
    start(fixture);
    useOrder(fixture, { kind: 'add', a: 26, b: 7 });
    press(fixture, en.help);
    const film = element(fixture).querySelector('ui-coach-dialog app-mine-demo');
    expect(film).not.toBeNull();
    expect(film!.textContent).toContain('18 + 5');
    press(fixture, en.coachGo);
    expect(element(fixture).querySelector('ui-coach-dialog')).toBeNull();
  });

  it('plays its sounds and the mine tune on the one shared audio context', async () => {
    const audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    try {
      const fixture = setup('mine-1');
      start(fixture);
      press(fixture, en.addGems);
      for (let n = 0; n < 5; n++) await Promise.resolve();
      expect(audio.contexts).toHaveLength(1);
      expect(audio.started().length).toBeGreaterThan(20);
      fixture.destroy();
      expect(audio.contexts[0].state).toBe('running');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
