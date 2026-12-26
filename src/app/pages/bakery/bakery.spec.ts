import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { factKey } from '../../core/facts/fact-key';
import { FactMemory } from '../../core/facts/fact-memory';
import { ProgressService } from '../../core/progress';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { GameMusic } from '../../shared/game-music';
import { en as app } from '../../core/messages/en';
import { BAKERY_MUSIC } from './bakery-music';
import { Bakery } from './bakery';
import { type BakeryStage, Fact, factText } from './bakery-levels';
import { bakeryTranslations } from './bakery-messages';
import { startOrder } from './bakery-order';
import { BakeryScores } from './bakery-scores';
import { BakerySounds } from './bakery-sounds';
import { recordedRounds } from '../../testing/recorded-rounds';

/** Moves time on in quarter seconds, letting the page and its effects catch up at each step. */
function step(fixture: ComponentFixture<unknown>, ms: number) {
  for (let t = 0; t < ms; t += 250) {
    vi.advanceTimersByTime(Math.min(250, ms - t));
    fixture.detectChanges();
  }
}

const en = bakeryTranslations.en;

interface Internals {
  round: WritableSignal<{ orders: readonly Fact[]; order: { fact: Fact }; index: number }>;
}

const roundOf = (fixture: ComponentFixture<Bakery>) =>
  (fixture.componentInstance as unknown as Internals).round();
const points = (fixture: ComponentFixture<Bakery>) =>
  Number(el(fixture).querySelector('.points strong')!.textContent);

function setup(id: string) {
  TestBed.configureTestingModule({
    imports: [Bakery],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(Bakery);
  fixture.detectChanges();
  return fixture;
}

const el = (fixture: ComponentFixture<Bakery>) => fixture.nativeElement as HTMLElement;

function start(fixture: ComponentFixture<Bakery>) {
  el(fixture).querySelector<HTMLButtonElement>('.start-dock button')!.click();
  fixture.detectChanges();
}

/** Puts a known tray first in the round. */
function useOrder(fixture: ComponentFixture<Bakery>, fact: Fact) {
  const component = fixture.componentInstance as unknown as Internals;
  component.round.update((round) => ({
    ...round,
    orders: [fact, ...round.orders.slice(1)],
    order: { ...round.order, fact },
  }));
  fixture.detectChanges();
}

/** Puts a tray first and starts its order afresh: for trays that begin with another step. */
function restart(fixture: ComponentFixture<Bakery>, fact: Fact) {
  const component = fixture.componentInstance as unknown as Internals & {
    stage(): BakeryStage;
    beginOrder(): void;
  };
  component.round.update((round) => ({
    ...round,
    orders: [fact, ...round.orders.slice(1)],
    order: startOrder(component.stage(), fact),
  }));
  component.beginOrder();
  fixture.detectChanges();
}

function click(fixture: ComponentFixture<Bakery>, selector: string, text?: string) {
  const buttons = [...el(fixture).querySelectorAll<HTMLButtonElement>(selector)];
  const button = text ? buttons.find((b) => b.textContent!.trim() === text) : buttons[0];
  if (!button) throw new Error(`No ${selector} ${text ?? ''}`);
  button.click();
  fixture.detectChanges();
}

const status = (fixture: ComponentFixture<Bakery>) =>
  el(fixture).querySelector('.status')!.textContent!.trim();

function key(fixture: ComponentFixture<Bakery>, value: string, target?: Element) {
  (target ?? document).dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true }));
  fixture.detectChanges();
}

function typeTotal(fixture: ComponentFixture<Bakery>, total: number) {
  for (const digit of String(total)) click(fixture, '.pad-key', digit);
  click(fixture, '.pad-key.bake');
}

/** Names every piece by reading its fact off the chip. */
function namePieces(fixture: ComponentFixture<Bakery>) {
  for (let guard = 0; guard < 5; guard++) {
    const chip = el(fixture).querySelector('.piece-chip[aria-pressed="true"]:not([disabled])');
    if (!chip) return;
    const [, a, b] = /(\d+) × (\d+)/.exec(chip.textContent!)!;
    click(fixture, '.choice', String(Number(a) * Number(b)));
  }
}

describe('the fairy bakery', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('cuts a tray into facts the child knows, names the pieces and bakes the total', () => {
    const fixture = setup('bakery-4');
    expect(el(fixture).textContent).toContain(en.tip4);
    expect(el(fixture).querySelectorAll('.ui-level').length).toBe(20);
    const warm = vi.spyOn(TestBed.inject(HatcheryStore), 'warm');
    start(fixture);
    useOrder(fixture, { rows: 6, cols: 7 });
    expect(el(fixture).querySelector('.question')!.textContent).toContain('6 rows of 7');
    // The knife starts next to the glowing gap; move it down to row 5 with the arrows.
    const knife = el(fixture).querySelector('.knife-handle')!;
    for (let i = 0; i < 6; i++) key(fixture, 'ArrowDown', knife);
    expect(knife.getAttribute('aria-valuetext')).toBe('After row 5 of 6');
    click(fixture, '.cut-button');
    expect(status(fixture)).toContain('5 × 7 and 1 × 7');
    const labels = [...el(fixture).querySelectorAll('.piece-label')].map((l) => l.textContent);
    expect(labels).toEqual(['5 × 7', '1 × 7']);
    click(fixture, '.choice', '35');
    expect(status(fixture)).toBe('5 × 7 = 35. Yum!');
    click(fixture, '.choice', '7');
    expect(status(fixture)).toContain('Put the pieces together');
    typeTotal(fixture, 42);
    expect(status(fixture)).toBe(en.bakedFirst);
    expect(el(fixture).querySelector('.points strong')!.textContent).toBe('30');
    const card = el(fixture).querySelector('app-bakery-reward')!;
    expect(card.getAttribute('aria-hidden')).toBe('true');
    expect(card.textContent).toContain(en.trickBonus);
    expect(warm).not.toHaveBeenCalled();
    const board = TestBed.inject(BakeryScores).board();
    expect(board[5 * 10 + 6]).toBe(2);
    expect(board[6 * 10 + 5]).toBe(2);
  });

  it('accepts a cut the other way and plays the order by keyboard', () => {
    const fixture = setup('bakery-4');
    start(fixture);
    useOrder(fixture, { rows: 6, cols: 7 });
    key(fixture, 'c');
    const knife = el(fixture).querySelector('.knife-handle')!;
    expect(knife.getAttribute('aria-valuetext')).toContain('column');
    key(fixture, 'ArrowRight', knife);
    key(fixture, 'ArrowRight', knife);
    expect(knife.getAttribute('aria-valuetext')).toBe('After column 5 of 7');
    key(fixture, 'Enter', knife);
    expect(status(fixture)).toBe(en.cutWorks);
    const choices = () =>
      [...el(fixture).querySelectorAll('.choice')].map((b) => b.textContent!.trim());
    key(fixture, String(choices().indexOf('30') + 1));
    key(fixture, String(choices().indexOf('12') + 1));
    for (const d of '42') key(fixture, d);
    key(fixture, 'Enter');
    expect(status(fixture)).toBe(en.bakedFirst);
  });

  it('helps after slips without giving the answer away, and spots added factors', () => {
    const fixture = setup('bakery-4');
    start(fixture);
    useOrder(fixture, { rows: 6, cols: 7 });
    click(fixture, '.dir-button', en.rowsShort);
    const knife = el(fixture).querySelector('.knife-handle')!;
    for (let guard = 0; guard < 6 && knife.getAttribute('aria-valuenow') !== '5'; guard++) {
      [...el(fixture).querySelectorAll<HTMLButtonElement>('.nudge')][1].click();
      fixture.detectChanges();
    }
    expect(knife.getAttribute('aria-valuenow')).toBe('5');
    click(fixture, '.cut-button');
    click(fixture, '.choice', '12');
    expect(el(fixture).querySelector('.hint')!.textContent).toContain(
      '12 would be 5 cookies and 7 cookies',
    );
    namePieces(fixture);
    typeTotal(fixture, 35);
    expect(el(fixture).querySelector('.hint')!.textContent).toContain(en.onePiece);
    typeTotal(fixture, 40);
    const hint = el(fixture).querySelector('.hint')!.textContent!;
    expect(hint).toContain('You have 35 and 7');
    expect(hint).not.toContain('42');
    typeTotal(fixture, 41);
    expect(el(fixture).querySelector('app-bakery-card')).not.toBeNull();
    for (const line of el(fixture).querySelectorAll('app-bakery-card li'))
      expect(line.textContent).not.toMatch(/\b42\b/);
    typeTotal(fixture, 42);
    expect(status(fixture)).toBe(en.baked);
    expect(TestBed.inject(FactMemory).due()).toContain('6×7');
  });

  it('takes the ghost-row way on ×9', () => {
    const fixture = setup('bakery-8');
    start(fixture);
    useOrder(fixture, { rows: 9, cols: 6 });
    click(fixture, '.ghost-button');
    expect(status(fixture)).toContain('10 rows of 6');
    click(fixture, '.choice', '60');
    expect(status(fixture)).toContain('one row of 6 gone');
    typeTotal(fixture, 60);
    expect(el(fixture).querySelector('.hint')!.textContent).toContain(en.ghostFull);
    typeTotal(fixture, 54);
    expect(el(fixture).querySelector('app-bakery-reward')!.textContent).toContain(en.trickBonus);
  });

  it('fills a tray row by row for a number of cookies', () => {
    const fixture = setup('bakery-15');
    start(fixture);
    restart(fixture, { rows: 6, cols: 4 });
    expect(el(fixture).querySelector('.question')!.textContent).toContain('? × 4 = 24');
    expect(el(fixture).querySelector('.knife-handle')).toBeNull();
    const more = () => click(fixture, `.nudge[aria-label="${en.rowMore}"]`);
    for (let row = 1; row < 5; row++) more();
    click(fixture, '.bake-filled');
    const hint = el(fixture).querySelector('.hint')!.textContent!;
    expect(hint).toContain('5 rows of 4');
    expect(hint).not.toContain('6');
    more();
    click(fixture, '.bake-filled');
    expect(status(fixture)).toBe(en.baked);
    expect(el(fixture).querySelector('.question .solved')!.textContent).toBe('6 × 4 = 24');
  });

  it('takes any shape, then another one, which the child may also skip', () => {
    const fixture = setup('bakery-16');
    start(fixture);
    restart(fixture, { rows: 3, cols: 4 });
    const more = (label: string, times: number) => {
      for (let n = 0; n < times; n++) click(fixture, `.nudge[aria-label="${label}"]`);
    };
    more(en.rowMore, 1);
    more(en.colMore, 5);
    click(fixture, '.bake-filled');
    expect(status(fixture)).toBe(en.bakedFirst);
    const before = points(fixture);
    click(fixture, '.another');
    more(en.rowMore, 5);
    more(en.colMore, 1);
    click(fixture, '.bake-filled');
    // The same tray turned round is no other tray, and no slip.
    expect(el(fixture).querySelector('.bake-filled')).not.toBeNull();
    expect(points(fixture)).toBe(before);
    click(fixture, '.skip-way');
    expect(roundOf(fixture).index).toBe(1);
  });

  it('asks for the full tray, the bite and what is left', () => {
    const fixture = setup('bakery-18');
    start(fixture);
    restart(fixture, { rows: 6, cols: 7, bite: { rows: 2, cols: 3 } });
    expect(el(fixture).querySelector('.question')!.textContent).toContain('6 × 7 − 2 × 3');
    click(fixture, '.choice', '42');
    click(fixture, '.choice', '6');
    typeTotal(fixture, 42);
    expect(el(fixture).querySelector('.hint')!.textContent).toContain(en.biteFull);
    typeTotal(fixture, 36);
    expect(status(fixture)).toBe(en.baked);
    // What the mouse left says nothing about the fact 6 × 7, so that is not marked as tricky.
    expect(TestBed.inject(FactMemory).due()).not.toContain('6×7');
  });

  it('cuts a giant tray both ways into four pieces', () => {
    const fixture = setup('bakery-20');
    start(fixture);
    restart(fixture, { rows: 13, cols: 12 });
    const cutAtTen = () => {
      const knife = el(fixture).querySelector('.knife-handle')!;
      const by = knife.getAttribute('aria-orientation') === 'vertical' ? 'ArrowDown' : 'ArrowRight';
      for (let n = 0; n < 14 && knife.getAttribute('aria-valuenow') !== '10'; n++)
        key(fixture, by, knife);
      expect(knife.getAttribute('aria-valuenow')).toBe('10');
      click(fixture, '.cut-button');
    };
    cutAtTen();
    expect(el(fixture).querySelector('.piece-chip')).toBeNull();
    cutAtTen();
    const chips = [...el(fixture).querySelectorAll('.piece-chip')].map((c) =>
      c.textContent!.trim(),
    );
    expect(chips).toEqual(['10 × 10', '10 × 2', '3 × 10', '3 × 2']);
    namePieces(fixture);
    typeTotal(fixture, 156);
    expect(status(fixture)).toBe(en.bakedFirst);
    expect(
      TestBed.inject(BakeryScores)
        .board()
        .every((square) => square < 3),
    ).toBe(true);
  });

  it('pays a second-way bonus for cutting a baked tray another way', () => {
    const fixture = setup('bakery-9');
    start(fixture);
    useOrder(fixture, { rows: 7, cols: 8 });
    click(fixture, '.cut-button');
    namePieces(fixture);
    typeTotal(fixture, 56);
    const before = Number(el(fixture).querySelector('.points strong')!.textContent);
    click(fixture, '.another');
    expect(status(fixture)).toBe(en.statusCutAgain);
    click(fixture, '.dir-button', en.colsShort);
    click(fixture, '.cut-button');
    namePieces(fixture);
    expect(status(fixture)).toBe(en.secondWayDone);
    expect(Number(el(fixture).querySelector('.points strong')!.textContent)).toBe(before + 15);
    // Both ways side by side: different sums, the same tray.
    const ways = [...el(fixture).querySelectorAll('.way')].map((way) => way.textContent!.trim());
    expect(ways).toHaveLength(2);
    expect(ways[0]).not.toBe(ways[1]);
    for (const way of ways) expect(way).toMatch(/^\d+ \+ \d+ = 56$/);
    expect(el(fixture).querySelector('.question .solved')!.textContent).toBe('7 × 8 = 56');
  });

  it('finishes a second way with a ghost row without baking the tray twice', () => {
    const fixture = setup('bakery-10');
    start(fixture);
    useOrder(fixture, { rows: 9, cols: 6 });
    click(fixture, '.cut-button');
    namePieces(fixture);
    typeTotal(fixture, 54);
    const before = points(fixture);
    const bakes = roundOf(fixture).index;
    click(fixture, '.another');
    click(fixture, '.ghost-button');
    click(fixture, '.choice', '60');
    // Naming the full tray finishes the second way: the total is already known.
    expect(status(fixture)).toBe(en.secondWayDone);
    expect(el(fixture).querySelector('.pad')).toBeNull();
    expect(points(fixture)).toBe(before + 15);
    const ways = [...el(fixture).querySelectorAll('.way')].map((way) => way.textContent!.trim());
    expect(ways[1]).toBe('60 − 6 = 54');
    vi.advanceTimersByTime(6000);
    fixture.detectChanges();
    expect(roundOf(fixture).index).toBe(bakes + 1);
  });

  it('keeps the round going after slips instead of starting it over', () => {
    const fixture = setup('bakery-4');
    start(fixture);
    // Two trays in a row with a slip on the total: each saves its fact to rehearse.
    for (let order = 0; order < 2; order++) {
      const fact = roundOf(fixture).order.fact;
      click(fixture, '.cut-button');
      namePieces(fixture);
      typeTotal(fixture, fact.rows * fact.cols + 1);
      typeTotal(fixture, fact.rows * fact.cols);
      expect(TestBed.inject(FactMemory).due()).toContain(factKey(factText(fact)));
      // Saving the fact must not throw the child back to the first order.
      expect(roundOf(fixture).index).toBe(order);
      click(fixture, '.after-bake .primary');
      expect(roundOf(fixture).index).toBe(order + 1);
    }
    expect(points(fixture)).toBe(20);
  });

  it('lets the child say a tray from memory for a bonus, and hands the knife back on a slip', () => {
    const fixture = setup('bakery-4');
    start(fixture);
    useOrder(fixture, { rows: 6, cols: 7 });
    click(fixture, '.know-it');
    expect(status(fixture)).toBe(en.statusMemory);
    expect(el(fixture).querySelector('.knife-handle')).toBeNull();
    typeTotal(fixture, 13);
    // Adding the factors is named; then the knife is back to work the tray out.
    expect(el(fixture).querySelector('.hint')!.textContent).toContain('13');
    expect(el(fixture).querySelector('.knife-handle')).not.toBeNull();
    expect(el(fixture).querySelector('.know-it')).toBeNull();

    TestBed.resetTestingModule();
    localStorage.clear();
    const again = setup('bakery-4');
    start(again);
    useOrder(again, { rows: 6, cols: 7 });
    click(again, '.know-it');
    typeTotal(again, 42);
    expect(status(again)).toBe(en.bakedFirst);
    expect(points(again)).toBe(40);
    // The tray said from memory gets a star on its slot, and the fact chip fills in.
    expect(el(again).querySelectorAll('.slot.is-memory')).toHaveLength(1);
    expect(el(again).querySelector('.slots')!.getAttribute('aria-label')).toContain(
      '1 from memory',
    );
    expect(el(again).querySelector('.question .solved')!.textContent).toBe('6 × 7 = 42');
    expect(el(again).querySelector('app-bakery-reward')!.textContent).toContain(en.memoryBonus);
    expect(TestBed.inject(BakeryScores).board()[5 * 10 + 6]).toBe(2);
  });

  it('starts every master baker tray on the pad and brings back trays that needed the knife', () => {
    const fixture = setup('bakery-12');
    expect(el(fixture).textContent).toContain(en.tip12);
    start(fixture);
    useOrder(fixture, { rows: 7, cols: 8 });
    expect(status(fixture)).toBe(en.statusMemory);
    expect(el(fixture).querySelector('.pad')).not.toBeNull();
    typeTotal(fixture, 54);
    const hint = el(fixture).querySelector('.hint')!.textContent!;
    expect(hint).toContain(en.memoryMiss);
    expect(hint).not.toMatch(/\b56\b/);
    click(fixture, '.cut-button');
    namePieces(fixture);
    typeTotal(fixture, 56);
    // It comes back later in the round (two trays on, unless the round already holds it).
    const later = roundOf(fixture).orders.slice(1);
    expect(later.some((fact) => fact.rows * fact.cols === 56)).toBe(true);
    expect(TestBed.inject(FactMemory).due()).toContain('7×8');
    click(fixture, '.after-bake .primary');
    // The next tray: cutting is still allowed, but it does not clear the fact.
    click(fixture, '.button', en.cutInstead);
    expect(el(fixture).querySelector('.knife-handle')).not.toBeNull();
  });

  it('counts only trays said from memory towards the master baker stars', () => {
    const fixture = setup('bakery-12');
    start(fixture);
    for (let order = 0; order < 7; order++) {
      const fact = roundOf(fixture).order.fact;
      if (order < 4) {
        click(fixture, '.button', en.cutInstead);
        click(fixture, '.cut-button');
        namePieces(fixture);
      }
      typeTotal(fixture, fact.rows * fact.cols);
      // Cut trays wait for "another way?"; trays from memory move on by themselves.
      if (order < 4) click(fixture, '.after-bake .primary');
      else vi.advanceTimersByTime(5000);
      fixture.detectChanges();
    }
    expect(el(fixture).querySelector('.outcome')).not.toBeNull();
    expect(TestBed.inject(ProgressService).progress().stars?.['bakery-12']).toBe(1);
    expect(el(fixture).textContent).toContain(en.recallOneStar);
    expect(el(fixture).textContent).toContain(en.tileMemory);
  });

  it('turns the tray on the turnaround level for the trick bonus', () => {
    const fixture = setup('bakery-2');
    start(fixture);
    useOrder(fixture, { rows: 5, cols: 7 });
    click(fixture, '.button', en.turnButton);
    expect(el(fixture).querySelector('.question')!.textContent).toContain('7 rows of 5');
    typeTotal(fixture, 35);
    expect(el(fixture).querySelector('app-bakery-reward')!.textContent).toContain(en.trickBonus);
  });

  it('finishes seven trays, records the stars, celebrates and shows the winnings', async () => {
    const rounds = recordedRounds();
    const play = vi.spyOn(GameMusic.prototype, 'play');
    const win = vi.spyOn(GameMusic.prototype, 'win');
    const fixture = setup('bakery-1');
    // The level card plays the tune calmly; the round plays it properly.
    expect(play).toHaveBeenLastCalledWith(BAKERY_MUSIC, 0);
    const sounds = vi.spyOn(fixture.debugElement.injector.get(BakerySounds), 'play');
    start(fixture);
    expect(play).toHaveBeenLastCalledWith(BAKERY_MUSIC, 1);
    for (let order = 0; order < 7; order++) {
      const [, a, b] = /(\d+) × (\d+)/.exec(
        el(fixture).querySelector('.question strong')!.textContent!,
      )!;
      typeTotal(fixture, Number(a) * Number(b));
      vi.advanceTimersByTime(5000);
      fixture.detectChanges();
    }
    expect(el(fixture).querySelector('.outcome h2')!.textContent).toContain(en.perfectRound);
    expect(el(fixture).textContent).toContain(en.treatAdded);
    // The winner's fanfare for three stars, then the treat flies onto the board.
    expect(win).toHaveBeenCalledOnce();
    expect(win).toHaveBeenCalledWith(3);
    expect(sounds).toHaveBeenCalledWith('treat', 0, expect.any(Number));
    const progress = TestBed.inject(ProgressService).progress();
    expect(progress.stars?.['bakery-1']).toBe(3);
    expect(progress.mastered).toContain('bakery-1');
    expect(TestBed.inject(BakeryScores).best()['bakery-1']).toBeGreaterThan(0);
    expect(rounds()).toEqual([{ levelId: 'bakery-1', stars: 3, correct: 7, mistakes: 0 }]);
    const winnings = el(fixture).querySelector('.outcome ui-winnings-dialog')!;
    expect(winnings.querySelectorAll('.win-star.earned')).toHaveLength(3);
    expect(winnings.textContent).toContain(app.masteryEarned);
    click(fixture, '.outcome ui-winnings-dialog .button', app.winningsGo);
    expect(el(fixture).querySelector('ui-winnings-dialog')).toBeNull();
  });

  it('lets the cookies go crispy when the timer runs out, and the order still sells', () => {
    localStorage.setItem('feenland.bakery-pace.v1', 'fast');
    const hurry = vi.spyOn(GameMusic.prototype, 'hurry');
    const fixture = setup('bakery-1');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(BakerySounds), 'play');
    start(fixture);
    const track = () => el(fixture).querySelector<HTMLElement>('ui-time-track');
    expect(track()!.dataset['state']).toBe('running');
    step(fixture, 60_000);
    fixture.detectChanges();
    expect(status(fixture)).toBe(en.crispy);
    expect(track()!.dataset['state']).toBe('over');
    expect(el(fixture).querySelector('app-bakery-tray.is-burnt')).not.toBeNull();
    // The band hurries for the last seconds, the timer ticks, rings, and the band calms down.
    expect(hurry).toHaveBeenCalledWith(true);
    expect(hurry).toHaveBeenLastCalledWith(false);
    expect(sounds).toHaveBeenCalledWith('tick', 1);
    expect(sounds).toHaveBeenCalledWith('timer');
    const [, a, b] = /(\d+) × (\d+)/.exec(
      el(fixture).querySelector('.question strong')!.textContent!,
    )!;
    typeTotal(fixture, Number(a) * Number(b));
    expect(el(fixture).querySelector('app-bakery-reward')!.textContent).not.toContain(
      en.perfectBonus,
    );
    // The smoke is gone, and no bonus flies off for a late tray.
    expect(track()).toBeNull();
    expect(el(fixture).querySelector('app-bakery-tray.is-burnt')).toBeNull();
  });

  it('sends the bonus off for a tray in time, and shows no track without the timer', () => {
    localStorage.setItem('feenland.bakery-pace.v1', 'fast');
    const fixture = setup('bakery-1');
    start(fixture);
    const [, a, b] = /(\d+) × (\d+)/.exec(
      el(fixture).querySelector('.question strong')!.textContent!,
    )!;
    typeTotal(fixture, Number(a) * Number(b));
    const track = () => el(fixture).querySelector<HTMLElement>('ui-time-track');
    expect(track()!.dataset['state']).toBe('won');
    track()!.querySelector<HTMLButtonElement>('.off')!.click();
    fixture.detectChanges();
    expect(track()).toBeNull();
    expect(el(fixture).querySelector('.board.timed')).toBeNull();
  });

  it('shows the film on the level card with other numbers than the order', () => {
    const fixture = setup('bakery-4');
    const demo = el(fixture).querySelector('app-bakery-demo')!;
    expect(demo).not.toBeNull();
    useOrder(fixture, { rows: 6, cols: 7 });
    vi.advanceTimersByTime(20_000);
    fixture.detectChanges();
    const lines = [...demo.querySelectorAll('.line')].map((l) => l.textContent!.trim());
    expect(lines.at(-1)).toMatch(/=/);
    for (const line of lines) expect(line).not.toMatch(/\b42\b/);
  });

  it('opens the film from ? during play and holds the oven timer', () => {
    localStorage.setItem('feenland.bakery-pace.v1', 'fast');
    const pause = vi.spyOn(GameMusic.prototype, 'pause');
    const resume = vi.spyOn(GameMusic.prototype, 'resume');
    const fixture = setup('bakery-4');
    start(fixture);
    click(fixture, '.help');
    expect(el(fixture).querySelector('app-bakery-coach')).not.toBeNull();
    expect(pause).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(120_000);
    fixture.detectChanges();
    expect(status(fixture)).not.toBe(en.crispy);
    click(fixture, 'app-bakery-coach .button');
    expect(el(fixture).querySelector('app-bakery-coach')).toBeNull();
    expect(resume).toHaveBeenCalledOnce();
  });

  it('shows what to use next for the first trays, then only after a wait', () => {
    const fixture = setup('bakery-1');
    start(fixture);
    const controls = () => el(fixture).querySelector('.controls')!;
    expect(controls().getAttribute('data-guide')).toBe('pad');
    localStorage.setItem('feenland.bakery-guided.v1', '3');
    TestBed.resetTestingModule();
    const later = setup('bakery-1');
    start(later);
    const laterControls = () => (later.nativeElement as HTMLElement).querySelector('.controls')!;
    expect(laterControls().getAttribute('data-guide')).toBeNull();
    vi.advanceTimersByTime(6500);
    later.detectChanges();
    expect(laterControls().getAttribute('data-guide')).toBe('pad');
  });
});
