import { seeded } from '../../core/random';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { CompletionService } from '../../core/completion';
import { GameMusic } from '../../shared/game-music';
import { Garden } from './garden';
import { GardenFrame } from './garden-frame';
import { ALL_STONES } from './garden-layout';
import { blanks, GardenItem, nextBlank, turnSeconds } from './garden-math';
import { gardenTranslations } from './garden-messages';
import { GardenScores } from './garden-scores';

const en = gardenTranslations.en;

interface Internals {
  random: () => number;
  round: WritableSignal<{
    items: readonly GardenItem[];
    base: number;
    index: number;
    phase: string;
    filled: readonly number[];
    selected: number | null;
    typed: string;
    momo: number | null;
    jar: number;
    score: number;
  }>;
  frame(): GardenFrame;
}

function setup(id: string) {
  TestBed.configureTestingModule({
    imports: [Garden],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(Garden);
  (fixture.componentInstance as unknown as Internals).random = seeded(7);
  fixture.detectChanges();
  return fixture;
}

const element = (fixture: ComponentFixture<Garden>) => fixture.nativeElement as HTMLElement;
const music = (fixture: ComponentFixture<Garden>) => fixture.debugElement.injector.get(GameMusic);
const internals = (fixture: ComponentFixture<Garden>) =>
  fixture.componentInstance as unknown as Internals;
const round = (fixture: ComponentFixture<Garden>) => internals(fixture).round();
const item = (fixture: ComponentFixture<Garden>) => round(fixture).items[round(fixture).index];
const status = (fixture: ComponentFixture<Garden>) =>
  element(fixture).querySelector('.status')!.textContent!.trim();
const points = (fixture: ComponentFixture<Garden>) =>
  element(fixture).querySelector('.points strong')!.textContent!.trim();
const targets = (fixture: ComponentFixture<Garden>) => [
  ...element(fixture).querySelectorAll<HTMLButtonElement>('.stone-target'),
];
const target = (fixture: ComponentFixture<Garden>, stone: number) =>
  element(fixture).querySelector<HTMLButtonElement>(`.stone-target[data-stone="${stone}"]`)!;

function start(fixture: ComponentFixture<Garden>) {
  element(fixture).querySelector<HTMLButtonElement>('.start-dock button')!.click();
  fixture.detectChanges();
}

/** Puts a known cut-out on screen as the current turn. */
function useItem(fixture: ComponentFixture<Garden>, patch: Partial<GardenItem>) {
  internals(fixture).round.update((state) => {
    const items = [...state.items];
    const next: GardenItem = { ...items[state.index], ...patch };
    items[state.index] = next;
    return {
      ...state,
      items,
      filled: [],
      selected: nextBlank(next, []),
      typed: '',
      momo: next.given[0],
    };
  });
  fixture.detectChanges();
}

function typeKeys(fixture: ComponentFixture<Garden>, keys: string | number) {
  for (const key of String(keys)) {
    const button = [
      ...element(fixture).querySelectorAll<HTMLButtonElement>('ui-number-pad .key'),
    ].find((b) => b.textContent!.trim() === key)!;
    button.click();
  }
  fixture.detectChanges();
}

function ok(fixture: ComponentFixture<Garden>) {
  element(fixture).querySelector<HTMLButtonElement>('ui-number-pad .key.ok')!.click();
  fixture.detectChanges();
}

/** Writes the selected stone's own number: always right. */
function writeRight(fixture: ComponentFixture<Garden>) {
  typeKeys(fixture, round(fixture).selected!);
  ok(fixture);
}

/** Fills every blank stone of the current cut-out, in the order the game leads. */
function solve(fixture: ComponentFixture<Garden>) {
  while (round(fixture).phase === 'play') writeRight(fixture);
}

function key(fixture: ComponentFixture<Garden>, name: string) {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
  fixture.detectChanges();
}

const CROSS: Partial<GardenItem> = { shape: 'cross', cells: [35, 44, 45, 46, 55], given: [45] };

describe('the hundred garden', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('shows the rule, the firefly choice and the empty garden on the intro', () => {
    const fixture = setup('garden-2');
    const text = element(fixture).textContent!;
    expect(text).toContain('Level 2 of 8');
    expect(text).toContain(en.columns);
    expect(text).toContain(en.jarEmpty);
    expect(element(fixture).querySelectorAll('.level-pill').length).toBe(8);
    expect(element(fixture).querySelector('.level-pill[aria-current="page"]')!.textContent).toBe(
      '2',
    );
    expect(element(fixture).querySelectorAll('.pace-choice').length).toBe(4);
    expect(element(fixture).querySelectorAll('.lantern').length).toBe(8);
    expect(element(fixture).querySelectorAll('.lantern.is-lit').length).toBe(0);
    expect(element(fixture).querySelector('app-garden-demo')).not.toBeNull();
  });

  it('falls back to the first level for an unknown id', () => {
    const fixture = setup('garden-77');
    expect(element(fixture).textContent).toContain('Level 1 of 8');
  });

  it('lays a tap target over every blank stone and names the stones without their number', () => {
    const fixture = setup('garden-4');
    start(fixture);
    useItem(fixture, CROSS);
    expect(targets(fixture).map((b) => Number(b.dataset['stone']))).toEqual([35, 44, 46, 55]);
    const shown = element(fixture).querySelectorAll('.stone-shown');
    expect(shown).toHaveLength(1);
    expect(shown[0].getAttribute('aria-label')).toBe('Stone 45');
    expect(target(fixture, 46).getAttribute('aria-label')).toBe(
      'Empty stone, one step right of 45',
    );
    expect(target(fixture, 55).getAttribute('aria-label')).toBe('Empty stone, one step below 45');
    expect(target(fixture, 44).getAttribute('aria-label')).toBe('Empty stone, one step left of 45');
    expect(target(fixture, 35).getAttribute('aria-label')).toBe('Empty stone, one step above 45');
    // No blank stone's name, and nothing visible on the page, gives its number away.
    for (const button of targets(fixture))
      expect(button.getAttribute('aria-label')).not.toContain(button.dataset['stone']!);
    expect(element(fixture).querySelector('.controls')!.textContent).not.toMatch(/35|44|46|55/);
    // The first stone to write is the one to the right, and every target has a place.
    expect(target(fixture, 46).getAttribute('aria-pressed')).toBe('true');
    expect(target(fixture, 55).getAttribute('aria-pressed')).toBe('false');
    expect(target(fixture, 46).style.left).toMatch(/%$/);
    expect(parseFloat(target(fixture, 46).style.left)).toBeGreaterThan(
      parseFloat(target(fixture, 44).style.left),
    );
    expect(parseFloat(target(fixture, 55).style.top)).toBeGreaterThan(
      parseFloat(target(fixture, 35).style.top),
    );
  });

  it('writes a right number on the stone, hops Momo onto it and moves on', () => {
    const fixture = setup('garden-4');
    start(fixture);
    useItem(fixture, CROSS);
    expect(internals(fixture).frame().momo).toBe(45);
    expect(element(fixture).querySelector('.field')!.textContent!.trim()).toBe('?');
    typeKeys(fixture, '4');
    expect(element(fixture).querySelector('.field')!.textContent!.trim()).toBe('4');
    expect(internals(fixture).frame().typed).toBe('4');
    typeKeys(fixture, '6');
    ok(fixture);
    expect(status(fixture)).toBe(en.hopRight);
    const frame = internals(fixture).frame();
    expect(frame.shown).toEqual([45, 46]);
    expect(frame.momo).toBe(46);
    expect(frame.hops).toBe(1);
    expect(frame.selected).toBe(55);
    expect(frame.focus).toEqual([35, 44, 45, 46, 55]);
    expect(targets(fixture).map((b) => Number(b.dataset['stone']))).toEqual([35, 44, 55]);
    expect(element(fixture).querySelector('.stone-shown[data-stone="46"]')).not.toBeNull();
  });

  it('lets the child pick any blank stone, by tap or with the arrow keys', () => {
    const fixture = setup('garden-4');
    start(fixture);
    useItem(fixture, CROSS);
    typeKeys(fixture, '9');
    target(fixture, 35).click();
    fixture.detectChanges();
    expect(round(fixture).selected).toBe(35);
    // Picking another stone starts its number afresh.
    expect(round(fixture).typed).toBe('');
    key(fixture, 'ArrowDown');
    expect(round(fixture).selected).toBe(55);
    key(fixture, 'ArrowLeft');
    expect(round(fixture).selected).toBe(44);
    key(fixture, 'ArrowRight');
    expect(round(fixture).selected).toBe(46);
    // No blank stone further right: the selection stays.
    key(fixture, 'ArrowRight');
    expect(round(fixture).selected).toBe(46);
    key(fixture, '4');
    key(fixture, '7');
    key(fixture, 'Backspace');
    key(fixture, '6');
    expect(round(fixture).typed).toBe('46');
    key(fixture, 'Enter');
    expect(internals(fixture).frame().shown).toEqual([45, 46]);
  });

  it('types at most three digits and drops leading zeros', () => {
    const fixture = setup('garden-1');
    start(fixture);
    typeKeys(fixture, '0');
    typeKeys(fixture, '0');
    typeKeys(fixture, '7');
    expect(round(fixture).typed).toBe('7');
    typeKeys(fixture, '123');
    expect(round(fixture).typed).toBe('712');
    // OK with nothing typed does nothing.
    internals(fixture).round.update((state) => ({ ...state, typed: '' }));
    fixture.detectChanges();
    expect(
      element(fixture).querySelector<HTMLButtonElement>('ui-number-pad .key.ok')!.disabled,
    ).toBe(true);
  });

  it('tells a slip by the rule of the step, never by the number', () => {
    const fixture = setup('garden-4');
    start(fixture);
    useItem(fixture, CROSS);
    const said: string[] = [];
    const slip = (stone: number, typed: number) => {
      target(fixture, stone).click();
      fixture.detectChanges();
      typeKeys(fixture, typed);
      ok(fixture);
      said.push(status(fixture));
      return status(fixture);
    };
    expect(slip(46, 47)).toBe(`${en.slip_right} ${en.comeBack}`);
    expect(slip(55, 54)).toBe(en.slip_down);
    expect(slip(44, 43)).toBe(en.slip_left);
    expect(slip(35, 25)).toBe(en.slip_up);
    for (const text of said) expect(text).not.toMatch(/35|44|46|55/);
    const frame = internals(fixture).frame();
    expect(frame.wobbles).toBe(4);
    expect(frame.shown).toEqual([45]);
    expect(frame.typed).toBe('');
    // Nothing was written, no points were won.
    expect(points(fixture)).toBe('0');
  });

  it('names swapped digits, slanted steps and a stone apart from every number', () => {
    const fixture = setup('garden-7');
    start(fixture);
    useItem(fixture, { shape: 'slant3', cells: [62, 73, 84], given: [62] });
    expect(target(fixture, 73).getAttribute('aria-label')).toBe(
      'Empty stone, one step down and right of 62',
    );
    expect(target(fixture, 84).getAttribute('aria-label')).toBe(en.stone_apart);
    typeKeys(fixture, '72');
    ok(fixture);
    expect(status(fixture)).toContain(en.slip_downRight);
    typeKeys(fixture, '37');
    ok(fixture);
    expect(status(fixture)).toBe(en.slip_swapped);
    target(fixture, 84).click();
    fixture.detectChanges();
    typeKeys(fixture, '83');
    ok(fixture);
    expect(status(fixture)).toBe(en.slip_apart);
  });

  it('shows the step as an arrow from the second slip on the same stone', () => {
    const fixture = setup('garden-4');
    start(fixture);
    useItem(fixture, CROSS);
    typeKeys(fixture, '47');
    ok(fixture);
    expect(internals(fixture).frame().help).toBeNull();
    typeKeys(fixture, '48');
    ok(fixture);
    expect(internals(fixture).frame().help).toEqual({ from: 45, to: 46, link: 'right' });
    // Another stone starts without help; the right number clears it.
    target(fixture, 55).click();
    fixture.detectChanges();
    expect(internals(fixture).frame().help).toBeNull();
  });

  it('brings a missed shape back once, before the moon piece', () => {
    const fixture = setup('garden-4');
    start(fixture);
    const before = round(fixture).items.length;
    useItem(fixture, CROSS);
    typeKeys(fixture, '47');
    ok(fixture);
    typeKeys(fixture, '48');
    ok(fixture);
    const items = round(fixture).items;
    expect(items).toHaveLength(before + 1);
    expect(items.at(-2)!.shape).toBe('cross');
    expect(items.at(-2)!.finale).toBe(false);
    expect(items.at(-1)!.finale).toBe(true);
    // The repeat lies somewhere new.
    expect(items.at(-2)!.cells.some((stone) => [35, 44, 45, 46, 55].includes(stone))).toBe(false);
  });

  it('finishes a clean cut-out for 20 points, lights it and moves on by itself', () => {
    const fixture = setup('garden-4');
    start(fixture);
    useItem(fixture, CROSS);
    solve(fixture);
    expect(round(fixture).phase).toBe('solved');
    expect(status(fixture)).toBe(`${en.solved} ${en.cleanBonus}`);
    expect(points(fixture)).toBe('20');
    const burst = element(fixture).querySelector('ui-reward-burst')!;
    expect(burst.textContent).toContain(en.rewardClean);
    expect(burst.textContent).toContain('+20 points');
    expect(burst.textContent).toContain(en.badgeClean);
    const solved = internals(fixture).frame();
    expect(solved.solves).toBe(1);
    expect(solved.shown).toEqual([35, 44, 45, 46, 55]);
    expect(solved.selected).toBeNull();
    expect(targets(fixture)).toHaveLength(0);
    expect(element(fixture).querySelector('.next')).not.toBeNull();
    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
    const next = internals(fixture).frame();
    expect(next.turn).toBe(1);
    expect(next.phase).toBe('play');
    expect(next.lit).toEqual([35, 44, 45, 46, 55]);
    expect(next.momo).toBe(item(fixture).given[0]);
    expect(next.cells.some((stone) => next.lit.includes(stone))).toBe(false);
    expect(element(fixture).querySelector('ui-reward-burst')).toBeNull();
  });

  it('gives fewer points for a cut-out with a slip', () => {
    const fixture = setup('garden-4');
    start(fixture);
    useItem(fixture, CROSS);
    typeKeys(fixture, '47');
    ok(fixture);
    solve(fixture);
    expect(points(fixture)).toBe('10');
    expect(element(fixture).querySelector('ui-reward-burst')!.textContent).toContain(en.rewardDone);
  });

  it('plays without fireflies unless they are invited', () => {
    const fixture = setup('garden-1');
    start(fixture);
    expect(element(fixture).querySelector('.fly-chip')).toBeNull();
    expect(internals(fixture).frame().fireflies).toBe(-1);
    solve(fixture);
    expect(internals(fixture).frame().jar).toBe(0);
  });

  it('lets the fireflies fly on one by one and catches the ones still there', () => {
    localStorage.setItem('feenland.garden-pace.v1', 'fast');
    const fixture = setup('garden-4');
    const hurry = vi.spyOn(music(fixture), 'hurry');
    start(fixture);
    useItem(fixture, CROSS);
    const seconds = turnSeconds('fast', blanks(item(fixture)).length);
    expect(seconds).toBe(28);
    expect(internals(fixture).frame().fireflies).toBe(3);
    expect(element(fixture).querySelectorAll('.fly-dot.is-here')).toHaveLength(3);
    vi.advanceTimersByTime(seconds * 400);
    fixture.detectChanges();
    expect(internals(fixture).frame().fireflies).toBe(2);
    expect(element(fixture).querySelectorAll('.fly-dot.is-here')).toHaveLength(2);
    expect(element(fixture).querySelector('.fly-chip')!.textContent).toContain(
      'Fireflies: 2 of 3 still here',
    );
    expect(hurry).not.toHaveBeenCalledWith(true);
    solve(fixture);
    // 20 for the clean cross and 5 for each of the two fireflies.
    expect(points(fixture)).toBe('30');
    expect(status(fixture)).toContain('Fireflies caught: 2.');
    expect(internals(fixture).frame().jar).toBe(2);
    expect(internals(fixture).frame().fireflies).toBe(0);
    expect(element(fixture).querySelector('ui-reward-burst')!.textContent).toContain(
      'Fireflies +2',
    );
  });

  it('lets the last firefly leave without stopping the game', () => {
    localStorage.setItem('feenland.garden-pace.v1', 'fast');
    const fixture = setup('garden-4');
    const hurry = vi.spyOn(music(fixture), 'hurry');
    start(fixture);
    useItem(fixture, CROSS);
    vi.advanceTimersByTime(28 * 800);
    fixture.detectChanges();
    expect(internals(fixture).frame().fireflies).toBe(1);
    expect(hurry).toHaveBeenLastCalledWith(true);
    vi.advanceTimersByTime(28 * 200 + 1000);
    fixture.detectChanges();
    expect(status(fixture)).toBe(en.firefliesGone);
    expect(internals(fixture).frame().fireflies).toBe(0);
    expect(element(fixture).querySelector('.fly-chip.is-gone')).not.toBeNull();
    expect(hurry).toHaveBeenLastCalledWith(false);
    solve(fixture);
    expect(points(fixture)).toBe('20');
    expect(internals(fixture).frame().jar).toBe(0);
  });

  it('turns on moonlight after three clean cut-outs and doubles the moon piece', () => {
    const fixture = setup('garden-1');
    const intensity = vi.spyOn(music(fixture), 'intensity');
    const win = vi.spyOn(music(fixture), 'win');
    start(fixture);
    const turns = round(fixture).items.length;
    while (round(fixture).index < turns - 1) {
      solve(fixture);
      vi.advanceTimersByTime(3000);
      fixture.detectChanges();
    }
    expect(element(fixture).querySelector('.golden-chip')).not.toBeNull();
    expect(intensity).toHaveBeenLastCalledWith(2);
    expect(item(fixture).finale).toBe(true);
    expect(element(fixture).querySelector('.finale-banner')).not.toBeNull();
    expect(internals(fixture).frame().finale).toBe(true);
    solve(fixture);
    // 10 + 10 clean, doubled by moonlight and doubled again by the moon piece.
    const burst = element(fixture).querySelector('ui-reward-burst')!;
    expect(burst.textContent).toContain(en.rewardFinale);
    expect(burst.textContent).toContain('+80 points');
    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
    const text = element(fixture).textContent!;
    expect(text).toContain(en.perfectRound);
    expect(element(fixture).querySelectorAll('.outcome .star.earned')).toHaveLength(3);
    expect(win).toHaveBeenCalledWith(3);
    // Three clean at 20, then moonlight: three at 40, and the moon piece at 80.
    expect(text).toContain('260 points');
    expect(text).toContain(en.newBest);
    const scores = TestBed.inject(GardenScores);
    expect(scores.best()['garden-1']).toBe(260);
    expect(scores.stars()['garden-1']).toBe(3);
    expect(TestBed.inject(CompletionService).result()?.levelId).toBe('garden-1');
    expect(element(fixture).querySelector('app-level-winnings')).not.toBeNull();
    // The whole garden shows, every finished cut-out lit, no cut-out left to write.
    const frame = internals(fixture).frame();
    expect(frame.phase).toBe('complete');
    expect(frame.focus).toBe(ALL_STONES);
    expect(frame.cells).toEqual([]);
    expect(frame.lit).toHaveLength(
      round(fixture).items.reduce((sum, cut) => sum + cut.cells.length, 0),
    );
    expect(frame.lanterns[0]).toBe(3);
    expect(element(fixture).querySelector('.outcome a.button.primary')!.getAttribute('href')).toBe(
      '/adventure/garden-2',
    );
  });

  it('gives one star for a round of slips and still saves it', () => {
    const fixture = setup('garden-4');
    start(fixture);
    while (round(fixture).phase !== 'complete') {
      if (round(fixture).phase === 'solved') {
        vi.advanceTimersByTime(3000);
        fixture.detectChanges();
        continue;
      }
      if (!round(fixture).filled.length) {
        typeKeys(fixture, round(fixture).selected! === 100 ? 99 : round(fixture).selected! + 1);
        ok(fixture);
      }
      solve(fixture);
    }
    expect(element(fixture).querySelectorAll('.outcome .star.earned')).toHaveLength(1);
    // Six crosses and two that came back.
    expect(round(fixture).items).toHaveLength(8);
    expect(element(fixture).textContent).toContain(en.oneStar);
    expect(TestBed.inject(GardenScores).stars()['garden-4']).toBe(1);
  });

  it('shows the jar and the lanterns won on earlier visits', () => {
    localStorage.setItem(
      'feenland.hundred-garden.v1',
      JSON.stringify({
        version: 1,
        best: { 'garden-1': 180 },
        stars: { 'garden-1': 3, 'garden-2': 2 },
        fireflies: 12,
      }),
    );
    const fixture = setup('garden-1');
    const text = element(fixture).textContent!;
    expect(text).toContain('12 fireflies in the jar');
    expect(text).toContain('Best: 180 points');
    expect(element(fixture).querySelectorAll('.lantern.is-lit')).toHaveLength(2);
    expect(element(fixture).querySelectorAll('.lantern.is-gold')).toHaveLength(1);
    expect(element(fixture).querySelector('.lantern-row')!.getAttribute('aria-label')).toBe(
      'Lanterns: 2 of 8 lit',
    );
    expect(text).toContain('Level 1: golden lantern');
    expect(text).toContain('Level 3: lantern not lit yet');
  });

  it('rings the blank stones first and then the pad for the first cut-outs', () => {
    const fixture = setup('garden-4');
    start(fixture);
    useItem(fixture, CROSS);
    expect(element(fixture).querySelectorAll('.stone-target.is-guided')).toHaveLength(4);
    expect(element(fixture).querySelector('ui-number-pad.is-guided')).toBeNull();
    typeKeys(fixture, '4');
    expect(element(fixture).querySelectorAll('.stone-target.is-guided')).toHaveLength(0);
    expect(element(fixture).querySelector('ui-number-pad.is-guided')).not.toBeNull();
  });

  it('stops guiding after three cut-outs and comes back after six quiet seconds', () => {
    localStorage.setItem('feenland.garden-guided.v1', '3');
    const fixture = setup('garden-4');
    start(fixture);
    expect(element(fixture).querySelector('.is-guided')).toBeNull();
    vi.advanceTimersByTime(6100);
    fixture.detectChanges();
    expect(element(fixture).querySelector('.is-guided')).not.toBeNull();
  });

  it('opens the film from ? and holds the fireflies meanwhile', () => {
    localStorage.setItem('feenland.garden-pace.v1', 'fast');
    const fixture = setup('garden-4');
    const pause = vi.spyOn(music(fixture), 'pause');
    const resume = vi.spyOn(music(fixture), 'resume');
    start(fixture);
    useItem(fixture, CROSS);
    element(fixture).querySelector<HTMLButtonElement>('.help')!.click();
    fixture.detectChanges();
    expect(pause).toHaveBeenCalled();
    const coach = element(fixture).querySelector('ui-coach-dialog')!;
    expect(coach.textContent).toContain(en.demoTitle);
    expect(coach.querySelector('app-garden-demo')).not.toBeNull();
    vi.advanceTimersByTime(60000);
    fixture.detectChanges();
    expect(internals(fixture).frame().fireflies).toBe(3);
    coach.querySelector<HTMLButtonElement>('.button.primary')!.click();
    fixture.detectChanges();
    expect(element(fixture).querySelector('ui-coach-dialog')).toBeNull();
    expect(resume).toHaveBeenCalled();
  });

  it('keeps the live status polite and the board labelled', () => {
    const fixture = setup('garden-4');
    start(fixture);
    useItem(fixture, CROSS);
    const live = element(fixture).querySelector('.status')!;
    expect(live.getAttribute('role')).toBe('status');
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(element(fixture).querySelector('.board')!.getAttribute('aria-label')).toBe(
      en.boardLabel,
    );
    expect(element(fixture).querySelector('.stones')!.getAttribute('role')).toBe('group');
    expect(element(fixture).querySelector('.stones')!.getAttribute('aria-label')).toBe(
      en.pieceLabel,
    );
    expect(element(fixture).querySelector('canvas')!.getAttribute('aria-hidden')).toBe('true');
    expect(element(fixture).querySelector('.turn-strip')!.getAttribute('aria-label')).toBe(
      '0 of 6 cut-outs done',
    );
  });
});

describe('garden messages', () => {
  it('has every message in every language, with the same placeholders', () => {
    const keys = Object.keys(en) as (keyof typeof en)[];
    for (const locale of ['de', 'es', 'fr'] as const)
      for (const name of keys) {
        const text = gardenTranslations[locale][name];
        expect(text, `${locale}.${name}`).toBeTruthy();
        expect((text.match(/\{\w+\}/g) ?? []).sort()).toEqual(
          (en[name].match(/\{\w+\}/g) ?? []).sort(),
        );
      }
  });

  it('never puts a number into a slip rule', () => {
    for (const locale of ['en', 'de', 'es', 'fr'] as const)
      for (const [name, text] of Object.entries(gardenTranslations[locale]))
        if (name.startsWith('slip_')) expect(text).not.toMatch(/\{/);
  });
});
