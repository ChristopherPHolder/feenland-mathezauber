import { seeded } from '../../core/random';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { CompletionService } from '../../core/completion';
import { GameMusic } from '../../shared/game-music';
import { Garden } from './garden';
import { GardenFrame } from './garden-frame';
import { ALL_STONES } from './garden-layout';
import {
  blanks,
  familyLeft,
  GardenItem,
  gardenStage,
  litBy,
  nextBlank,
  rulerStones,
  turnSeconds,
} from './garden-math';
import { gardenTranslations } from './garden-messages';
import { GardenScores } from './garden-scores';
import { recordedRounds } from '../../testing/recorded-rounds';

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
      selected:
        next.task === 'fill'
          ? nextBlank(next, [])
          : next.task === 'way'
            ? next.route!.at(-1)!
            : null,
      typed: '',
      momo: next.task === 'find' || next.task === 'family' ? null : next.given[0],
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
    expect(text).toContain('Level 2 of 20');
    expect(text).toContain(en.columns);
    expect(text).toContain(en.jarEmpty);
    expect(element(fixture).querySelectorAll('.ui-level').length).toBe(20);
    expect(element(fixture).querySelector('.ui-level[aria-current="page"]')!.textContent).toBe('2');
    expect(element(fixture).querySelectorAll('.ui-pace-card').length).toBe(4);
    expect(element(fixture).querySelectorAll('.lantern').length).toBe(20);
    expect(element(fixture).querySelectorAll('.lantern.is-lit').length).toBe(0);
    expect(element(fixture).querySelector('app-garden-demo')).not.toBeNull();
  });

  it('falls back to the first level for an unknown id', () => {
    const fixture = setup('garden-77');
    expect(element(fixture).textContent).toContain('Level 1 of 20');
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

  it('leaves Enter to a link or button outside the garden', () => {
    const fixture = setup('garden-1');
    start(fixture);
    typeKeys(fixture, '46');
    for (const selector of ['app-game-header a', '.hud button']) {
      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      document.body.append(fixture.nativeElement);
      fixture.nativeElement.querySelector(selector).dispatchEvent(event);
      expect(event.defaultPrevented, selector).toBe(false);
    }
    expect(round(fixture).typed).toBe('46');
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
    expect(element(fixture).querySelector('ui-time-track')).toBeNull();
    expect(internals(fixture).frame().fireflies).toBe(-1);
    expect(internals(fixture).frame()).toMatchObject({ evening: null, dark: false });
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
    const prize = () => element(fixture).querySelector('ui-time-track .prize')!.textContent!.trim();
    expect(prize()).toBe('+15');
    vi.advanceTimersByTime(seconds * 400);
    fixture.detectChanges();
    expect(internals(fixture).frame().fireflies).toBe(2);
    expect(prize()).toBe('+10');
    expect(element(fixture).querySelector('ui-time-track')!.textContent).toContain(
      'Fireflies: 2 of 3 still here',
    );
    expect(hurry).not.toHaveBeenCalledWith(true);
    solve(fixture);
    expect(element(fixture).querySelector('ui-time-track[data-state="won"]')).not.toBeNull();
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
    expect(internals(fixture).frame()).toMatchObject({ evening: 0.8, dark: false });
    expect(hurry).toHaveBeenLastCalledWith(true);
    vi.advanceTimersByTime(28 * 200 + 1000);
    fixture.detectChanges();
    expect(status(fixture)).toBe(en.firefliesGone);
    expect(internals(fixture).frame().fireflies).toBe(0);
    expect(element(fixture).querySelector('ui-time-track[data-state="over"]')).not.toBeNull();
    expect(internals(fixture).frame().dark).toBe(true);
    expect(hurry).toHaveBeenLastCalledWith(false);
    solve(fixture);
    // The light comes back with the right answer.
    expect(internals(fixture).frame()).toMatchObject({ evening: 0, dark: false });
    expect(element(fixture).querySelector('ui-time-track')).toBeNull();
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
    const rounds = recordedRounds();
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
    // The two that came back are the same crosses again.
    expect(rounds()).toEqual([{ levelId: 'garden-4', stars: 1, correct: 0, mistakes: 6 }]);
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
      'Lanterns: 2 of 20 lit',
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
      '0 of 6 done',
    );
  });

  // ---- Momo's ways -------------------------------------------------------------------------

  /** 32 → → ↓ lands on 44. */
  const WAY: Partial<GardenItem> = {
    route: [32, 33, 34, 44],
    steps: ['right', 'right', 'down'],
    cells: [32, 33, 34, 44],
    given: [32],
    ground: true,
  };
  const demoKind = (fixture: ComponentFixture<Garden>) =>
    (
      fixture.debugElement.query(By.css('app-garden-demo')).componentInstance as {
        kind(): string;
      }
    ).kind();
  /** Lets the reward show and the next turn begin. */
  function moveOn(fixture: ComponentFixture<Garden>) {
    vi.advanceTimersByTime(5000);
    fixture.detectChanges();
  }

  it('shows each new level’s rule and the film of its first kind of turn', () => {
    const film = {
      'garden-2': 'fill',
      'garden-9': 'way',
      'garden-11': 'find',
      'garden-13': 'find',
      'garden-14': 'family',
      'garden-15': 'family',
      'garden-16': 'gaps',
      'garden-17': 'back',
      'garden-18': 'sums',
      'garden-19': 'trail',
      'garden-20': 'rules',
    };
    const rule = {
      'garden-9': en.ways,
      'garden-10': en.longWays,
      'garden-11': en.find,
      'garden-12': en.riddles,
      'garden-13': en.master,
      'garden-14': en.families,
      'garden-15': en.secrets,
      'garden-16': en.gaps,
      'garden-17': en.back,
      'garden-18': en.sums,
      'garden-19': en.trails,
      'garden-20': en.twoRules,
    };
    for (const [id, kind] of Object.entries(film)) {
      expect(demoKind(setup(id)), id).toBe(kind);
      TestBed.resetTestingModule();
    }
    for (const [id, text] of Object.entries(rule)) {
      expect(element(setup(id)).querySelector('.trick-card')!.textContent, id).toContain(text);
      TestBed.resetTestingModule();
    }
  });

  it('shows a way as a row of arrows and asks where Momo lands', () => {
    const fixture = setup('garden-9');
    start(fixture);
    expect(item(fixture).task).toBe('way');
    useItem(fixture, WAY);
    const line = element(fixture).querySelector('.way-line')!;
    expect(line.getAttribute('role')).toBe('img');
    expect(line.getAttribute('aria-label')).toBe('Start at 32. Right, right, down.');
    expect(line.querySelector('.way-start')!.textContent).toBe('Start at 32');
    expect([...line.querySelectorAll('.way-chip')].map((chip) => chip.textContent)).toEqual([
      '→',
      '→',
      '↓',
    ]);
    expect(line.querySelectorAll('.way-chip.is-tens')).toHaveLength(1);
    expect(element(fixture).querySelector('.ask')!.textContent).toBe(en.askWay);
    expect(element(fixture).querySelector('.turn-name')!.textContent).toBe('Way 1 of 7');
    // The landing stone is the one being written; nothing on it or in its name says 44.
    expect(round(fixture).selected).toBe(44);
    expect(targets(fixture).map((b) => Number(b.dataset['stone']))).toEqual([44]);
    expect(target(fixture, 44).getAttribute('aria-label')).toBe(en.landLabel);
    expect(target(fixture, 44).getAttribute('aria-pressed')).toBe('true');
    expect(element(fixture).querySelectorAll('.stone-shown')).toHaveLength(1);
    expect(internals(fixture).frame()).toMatchObject({
      task: 'way',
      focus: [32, 33, 34, 44],
      cells: [32, 33, 34, 44],
      shown: [32],
      selected: 44,
      momo: 32,
      route: [32, 33, 34, 44],
      arrows: true,
      poked: null,
      runs: 0,
    });
    typeKeys(fixture, '4');
    expect(internals(fixture).frame().typed).toBe('4');
    expect(element(fixture).querySelector('.field')!.textContent).toBe('4');
  });

  it('names what the arrows change after a slip, never the landing number', () => {
    const fixture = setup('garden-9');
    start(fixture);
    useItem(fixture, WAY);
    typeKeys(fixture, 35);
    ok(fixture);
    expect(status(fixture)).toBe(
      'Not quite. Follow the arrows one at a time: → is 1 more, ↓ is 10 more. ' + en.comeBackWay,
    );
    expect(status(fixture)).not.toContain('44');
    expect(internals(fixture).frame()).toMatchObject({ help: null, wobbles: 1, typed: '' });
    expect(round(fixture).items).toHaveLength(8);
    expect(round(fixture).items.at(-2)!.task).toBe('way');
    // The second slip points at the first step of the way and still keeps the number back.
    typeKeys(fixture, 45);
    ok(fixture);
    expect(internals(fixture).frame().help).toEqual({ from: 32, to: 33, link: 'right' });
    expect(status(fixture)).not.toContain('44');
    expect(round(fixture).items).toHaveLength(8);
    // Only the directions a way uses are named.
    useItem(fixture, {
      route: [71, 61, 62],
      steps: ['up', 'right'],
      cells: [71],
      given: [71],
      ground: false,
    });
    typeKeys(fixture, 99);
    ok(fixture);
    expect(status(fixture)).toContain('↑ is 10 less, → is 1 more.');
    expect(status(fixture)).not.toMatch(/←|↓|62/);
  });

  it('lets Momo run the way once the landing number is right', () => {
    const fixture = setup('garden-9');
    start(fixture);
    useItem(fixture, WAY);
    typeKeys(fixture, 44);
    ok(fixture);
    expect(round(fixture).phase).toBe('solved');
    expect(internals(fixture).frame()).toMatchObject({
      phase: 'solved',
      shown: [32, 33, 34, 44],
      momo: 44,
      runs: 1,
      solves: 1,
    });
    expect(status(fixture)).toContain('Momo lands on 44!');
    expect(element(fixture).querySelectorAll('.stone-shown')).toHaveLength(4);
    expect(element(fixture).querySelector('ui-reward-burst')!.textContent).toContain(
      en.rewardClean,
    );
    expect(points(fixture)).toBe('20');
    // The next way waits for the run: three hops of 0.3 s on top of the usual pause.
    vi.advanceTimersByTime(2600 + 800);
    fixture.detectChanges();
    expect(round(fixture).index).toBe(0);
    vi.advanceTimersByTime(200);
    fixture.detectChanges();
    expect(round(fixture).index).toBe(1);
    expect(internals(fixture).frame().lit).toEqual([32, 33, 34, 44]);
  });

  it('keeps the landing stone unmarked when a way is worked out in the head', () => {
    const fixture = setup('garden-10');
    start(fixture);
    const way = item(fixture);
    expect(way.ground).toBe(false);
    expect(way.steps!.length).toBeGreaterThanOrEqual(4);
    const frame = internals(fixture).frame();
    expect(frame).toMatchObject({
      selected: null,
      arrows: false,
      cells: [way.route![0]],
      focus: way.route,
      shown: [way.route![0]],
    });
    expect(targets(fixture)).toHaveLength(0);
    expect(element(fixture).querySelectorAll('.stone-shown')).toHaveLength(1);
    expect(element(fixture).querySelectorAll('.way-chip')).toHaveLength(way.steps!.length);
    typeKeys(fixture, way.route!.at(-1)!);
    ok(fixture);
    expect(round(fixture).phase).toBe('solved');
    expect(internals(fixture).frame().shown).toEqual(way.route);
  });

  it('asks where Momo started and walks the arrows back', () => {
    const fixture = setup('garden-17');
    start(fixture);
    useItem(fixture, {
      route: [57, 47, 37, 36],
      steps: ['right', 'down', 'down'],
      cells: [57],
      given: [57],
      ground: false,
      back: true,
    });
    const line = element(fixture).querySelector('.way-line')!;
    expect(line.getAttribute('aria-label')).toBe('Right, down, down. Landed on 57.');
    expect(line.textContent!.replace(/\s+/g, ' ').trim()).toMatch(/^\? ?→ ?↓ ?↓ ?57$/);
    expect(element(fixture).querySelector('.ask')!.textContent).toBe(en.askBack);
    typeKeys(fixture, 58);
    ok(fixture);
    expect(status(fixture)).toContain('↑ is 10 less, ← is 1 less.');
    expect(status(fixture)).not.toContain('36');
    typeKeys(fixture, 58);
    ok(fixture);
    expect(internals(fixture).frame().help).toEqual({ from: 57, to: 47, link: 'up' });
    typeKeys(fixture, 36);
    ok(fixture);
    expect(status(fixture)).toContain('Momo started at 36!');
    expect(internals(fixture).frame().momo).toBe(36);
  });

  it('names a stone with gaps by its way and counts the stones in between', () => {
    const fixture = setup('garden-16');
    start(fixture);
    useItem(fixture, { shape: 'gapSquare', cells: [34, 36, 54, 56], given: [34] });
    expect(target(fixture, 56).getAttribute('aria-label')).toBe(
      'Empty stone. From 34: right, right, down, down',
    );
    typeKeys(fixture, 35);
    ok(fixture);
    expect(status(fixture)).toContain(en.slip_gap);
  });

  it('plays a round of ways through to three stars', () => {
    const fixture = setup('garden-9');
    start(fixture);
    for (let guard = 0; guard < 40 && round(fixture).phase !== 'complete'; guard++) {
      if (round(fixture).phase === 'solved') moveOn(fixture);
      else writeRight(fixture);
    }
    expect(round(fixture).phase).toBe('complete');
    expect(element(fixture).querySelectorAll('.outcome .star.earned')).toHaveLength(3);
    expect(TestBed.inject(GardenScores).stars()['garden-9']).toBe(3);
    const frame = internals(fixture).frame();
    expect(frame.focus).toBe(ALL_STONES);
    expect([...frame.lit].sort((a, b) => a - b)).toEqual(
      [...new Set(round(fixture).items.flatMap((way) => [...way.route!]))].sort((a, b) => a - b),
    );
    expect(frame.runs).toBe(7);
  });

  // ---- Finding a stone on the whole garden ---------------------------------------------------

  const find = (target: number, extra: Partial<GardenItem['clue']> = {}): Partial<GardenItem> => ({
    clue: { kind: 'number', target, ...extra } as GardenItem['clue'],
    given: extra?.anchor === undefined ? [] : [extra.anchor],
  });
  const ask = (fixture: ComponentFixture<Garden>) =>
    element(fixture).querySelector('.ask')!.textContent;

  it('lays the whole garden out to tap, with rulers and no number pad', () => {
    const fixture = setup('garden-11');
    start(fixture);
    expect(item(fixture).task).toBe('find');
    useItem(fixture, find(47));
    const rulers = rulerStones(gardenStage('garden-11')!.find!);
    expect(rulers).toHaveLength(19);
    expect(element(fixture).querySelector('ui-number-pad')).toBeNull();
    expect(element(fixture).querySelector('.readout')).toBeNull();
    expect(element(fixture).querySelector('.tap-hint')!.textContent).toContain(en.tapHint);
    expect(ask(fixture)).toBe('Where is 47?');
    expect(element(fixture).querySelector('.turn-name')!.textContent).toBe('Riddle 1 of 10');
    expect(element(fixture).querySelector('.stones')!.getAttribute('aria-label')).toBe(
      en.findLabel,
    );
    // Every stone without a number is a button named by its place, never by its number.
    expect(targets(fixture)).toHaveLength(81);
    expect(element(fixture).querySelectorAll('.stone-shown')).toHaveLength(19);
    for (const button of targets(fixture)) {
      const stone = Number(button.dataset['stone']);
      expect(button.getAttribute('aria-label')).toBe(
        `Row ${Math.floor((stone - 1) / 10) + 1}, stone ${((stone - 1) % 10) + 1}`,
      );
      expect(button.hasAttribute('aria-pressed')).toBe(false);
    }
    expect(target(fixture, 47).getAttribute('aria-label')).toBe('Row 5, stone 7');
    // One tab stop for the whole garden.
    expect(targets(fixture).filter((button) => button.tabIndex === 0)).toHaveLength(1);
    expect(internals(fixture).frame()).toMatchObject({
      task: 'find',
      focus: ALL_STONES,
      cells: [],
      shown: rulers,
      selected: null,
      momo: null,
      route: null,
      arrows: false,
      poked: null,
    });
    expect(element(fixture).querySelector('.game')!.classList).toContain('is-tap-only');
  });

  it('shows what a wrong stone is and says what was right, never where the stone is', () => {
    const fixture = setup('garden-11');
    start(fixture);
    useItem(fixture, find(47));
    target(fixture, 37).click();
    fixture.detectChanges();
    expect(status(fixture)).toBe(
      `That is 37. The column is right: each row down is 10 more. ${en.comeBackFind}`,
    );
    expect(internals(fixture).frame()).toMatchObject({ poked: 37, wobbles: 1, momo: null });
    expect(internals(fixture).frame().shown).toContain(37);
    // The stone keeps its number and is no button any more.
    expect(target(fixture, 37)).toBeNull();
    expect(
      element(fixture).querySelector('.stone-shown[data-stone="37"]')!.getAttribute('aria-label'),
    ).toBe('Stone 37');
    expect(round(fixture).items).toHaveLength(11);
    expect(round(fixture).items.at(-2)!.clue!.kind).toBe('number');
    target(fixture, 45).click();
    fixture.detectChanges();
    expect(status(fixture)).toBe(
      'That is 45. The row is right: each stone to the right is 1 more.',
    );
    target(fixture, 58).click();
    fixture.detectChanges();
    expect(status(fixture)).toBe(`That is 58. ${en.find_findBoth}`);
    expect(internals(fixture).frame()).toMatchObject({ poked: 58, wobbles: 3 });
    expect(targets(fixture)).toHaveLength(78);
    for (const text of [en.find_findRow, en.find_findStone, en.find_findBoth, en.comeBackFind])
      expect(text).not.toMatch(/\{|47/);
    // The right stone: Momo hops there.
    target(fixture, 47).click();
    fixture.detectChanges();
    expect(round(fixture).phase).toBe('solved');
    expect(status(fixture)).toContain('Found it: 47!');
    expect(internals(fixture).frame()).toMatchObject({ momo: 47, hops: 1, poked: null });
    expect(internals(fixture).frame().shown).toEqual(expect.arrayContaining([37, 45, 58, 47]));
    expect(points(fixture)).toBe('10');
    expect(element(fixture).querySelector('.next')!.textContent).toContain(en.nextTurn);
    moveOn(fixture);
    expect(round(fixture).index).toBe(1);
    // What was lit stays lit, and the stones tapped by mistake are blank again.
    expect(internals(fixture).frame().lit).toEqual([47]);
    expect(target(fixture, 37)).not.toBeNull();
    expect(target(fixture, 47)).toBeNull();
  });

  it('puts every kind of clue into words', () => {
    const fixture = setup('garden-12');
    start(fixture);
    const clues: [Partial<GardenItem>, string][] = [
      [find(47, { kind: 'tensOnes' }), '4 tens and 7 ones'],
      [find(17, { kind: 'tensOnes' }), '1 ten and 7 ones'],
      [find(41, { kind: 'tensOnes' }), '4 tens and 1 one'],
      [find(44, { kind: 'rowsAbove', count: 3, anchor: 74 }), '3 rows above 74'],
      [find(64, { kind: 'rowsAbove', count: 1, anchor: 74 }), '1 row above 74'],
      [find(94, { kind: 'rowsBelow', count: 2, anchor: 74 }), '2 rows below 74'],
      [find(84, { kind: 'rowsBelow', count: 1, anchor: 74 }), '1 row below 74'],
      [find(41, { kind: 'after', anchor: 40 }), 'The number after 40'],
      [find(39, { kind: 'before', anchor: 40 }), 'The number before 40'],
      [find(80, { kind: 'rowEnd', count: 8 }), 'The end of row 8'],
      [find(21, { kind: 'rowStart', count: 3 }), 'The start of row 3'],
    ];
    for (const [turn, words] of clues) {
      useItem(fixture, turn);
      expect(ask(fixture)).toBe(words);
      // The number a clue leans on shows on its stone; the corners are the only rulers.
      expect(internals(fixture).frame().shown).toEqual([1, 10, 91, 100, ...turn.given!]);
      expect(target(fixture, turn.clue!.target)).not.toBeNull();
    }
  });

  it('walks over the stones with the arrow keys and leaves the digits alone', () => {
    const fixture = setup('garden-12');
    start(fixture);
    useItem(fixture, find(47));
    target(fixture, 45).focus();
    key(fixture, 'ArrowRight');
    expect(document.activeElement).toBe(target(fixture, 46));
    key(fixture, 'ArrowDown');
    expect(document.activeElement).toBe(target(fixture, 56));
    expect(targets(fixture).filter((button) => button.tabIndex === 0)).toEqual([
      target(fixture, 56),
    ]);
    // A stone that shows its number is stepped over; at the rim the focus stays.
    target(fixture, 46).click();
    fixture.detectChanges();
    target(fixture, 45).focus();
    key(fixture, 'ArrowRight');
    expect(document.activeElement).toBe(target(fixture, 47));
    target(fixture, 9).focus();
    key(fixture, 'ArrowRight');
    expect(document.activeElement).toBe(target(fixture, 9));
    key(fixture, 'ArrowUp');
    expect(document.activeElement).toBe(target(fixture, 9));
    key(fixture, '5');
    expect(round(fixture).typed).toBe('');
    expect(round(fixture).phase).toBe('play');
  });

  it('plays a round of finds through and lights every stone found', () => {
    const fixture = setup('garden-12');
    start(fixture);
    for (let guard = 0; guard < 40 && round(fixture).phase !== 'complete'; guard++) {
      if (round(fixture).phase === 'solved') moveOn(fixture);
      else {
        target(fixture, item(fixture).clue!.target).click();
        fixture.detectChanges();
      }
    }
    expect(round(fixture).phase).toBe('complete');
    expect(element(fixture).querySelectorAll('.outcome .star.earned')).toHaveLength(3);
    const lit = [...new Set(round(fixture).items.flatMap((turn) => [...litBy(turn)]))];
    expect([...internals(fixture).frame().lit].sort((a, b) => a - b)).toEqual(
      lit.sort((a, b) => a - b),
    );
    expect(TestBed.inject(GardenScores).best()['garden-12']).toBeGreaterThan(0);
  });

  // ---- Number families -----------------------------------------------------------------------

  const ones = (value: number): Partial<GardenItem> => {
    const members = Array.from({ length: 10 }, (_, row) => row * 10 + value);
    const family = { kind: 'ones' as const, value, members, start: [value] };
    return { task: 'family', shape: 'family', cells: [], given: [value], family };
  };
  const press = (fixture: ComponentFixture<Garden>, stone: number) => {
    target(fixture, stone).click();
    fixture.detectChanges();
  };
  const sign = (fixture: ComponentFixture<Garden>) =>
    element(fixture).querySelector('.family-sign')!.textContent;
  const toGo = (fixture: ComponentFixture<Garden>) =>
    element(fixture).querySelector('.to-go .field')!.textContent;

  it('lights a family stone by stone and lets Momo leap to the last one', () => {
    const fixture = setup('garden-14');
    start(fixture);
    useItem(fixture, ones(7));
    expect(ask(fixture)).toBe('All numbers with 7 ones');
    expect(sign(fixture)).toBe('▢7');
    expect(toGo(fixture)).toBe('9');
    // The 7 of the ruler row glows already: it shows what belongs.
    expect(internals(fixture).frame().lit).toEqual([7]);
    press(fixture, 17);
    expect(internals(fixture).frame().lit).toEqual([7, 17]);
    expect(status(fixture)).toBe('17 fits! 8 to go.');
    expect(internals(fixture).frame().momo).toBeNull();
    for (const stone of [97, 27, 87, 37, 77, 47, 67]) press(fixture, stone);
    expect(status(fixture)).toBe('67 fits! One to go.');
    expect(internals(fixture).frame().ribbon).toEqual([]);
    press(fixture, 57);
    const frame = internals(fixture).frame();
    expect(round(fixture).phase).toBe('solved');
    expect(frame.momo).toBe(57);
    expect(frame.ribbon).toEqual([7, 17, 27, 37, 47, 57, 67, 77, 87, 97]);
    expect(status(fixture)).toContain('All 10 found!');
    // The next family starts on a dark garden.
    moveOn(fixture);
    expect(internals(fixture).frame().lit).toEqual(item(fixture).family!.start);
  });

  it('forgives one stone next door, then says the rule and brings a family back', () => {
    const fixture = setup('garden-14');
    start(fixture);
    useItem(fixture, ones(7));
    const { length } = round(fixture).items;
    press(fixture, 18);
    expect(status(fixture)).toBe('That is 18: 1 ten and 8 ones.');
    expect(round(fixture).items).toHaveLength(length);
    expect(target(fixture, 18)).toBeNull();
    press(fixture, 46);
    expect(status(fixture)).toBe(
      `That is 46: 4 tens and 6 ones. ${en.familyHint_ones} ${en.comeBackFamily}`,
    );
    expect(round(fixture).items).toHaveLength(length + 1);
    // Nothing on the page points at a stone that is still to find.
    expect(internals(fixture).frame().help).toBeNull();
    expect(element(fixture).querySelectorAll('.stone-target.is-guided')).toHaveLength(0);
    press(fixture, 45);
    expect(round(fixture).items).toHaveLength(length + 1);
  });

  it('says on which side of the two ends a stone lies', () => {
    const fixture = setup('garden-15');
    start(fixture);
    const members = [38, 39, 40, 41, 42];
    useItem(fixture, {
      ...ones(7),
      given: [37, 43],
      family: { kind: 'between', value: 0, ends: [37, 43], members, start: [] },
    });
    expect(ask(fixture)).toBe('All numbers between 37 and 43');
    expect(internals(fixture).frame().shown).toEqual([1, 10, 91, 100, 37, 43]);
    press(fixture, 36);
    expect(status(fixture)).toBe('That is 36. It comes before 37.');
    press(fixture, 44);
    expect(status(fixture)).toContain('That is 44. It comes after 43.');
    for (const stone of members) press(fixture, stone);
    expect(round(fixture).phase).toBe('solved');
  });

  it.each(['garden-14', 'garden-15', 'garden-19', 'garden-20'])('plays %s through', (id) => {
    const rounds = recordedRounds();
    const fixture = setup(id);
    start(fixture);
    for (let guard = 0; guard < 20 && round(fixture).phase !== 'complete'; guard++) {
      if (round(fixture).phase === 'solved') moveOn(fixture);
      else for (const stone of familyLeft(item(fixture).family!)) press(fixture, stone);
    }
    expect(round(fixture).phase).toBe('complete');
    expect(rounds()).toEqual([
      { levelId: id, stars: 3, correct: gardenStage(id)!.turns, mistakes: 0 },
    ]);
  });

  // ---- The master level ----------------------------------------------------------------------

  it('deals finds, ways and cut-outs in turn and keeps the pad’s room', () => {
    const fixture = setup('garden-13');
    start(fixture);
    const game = element(fixture).querySelector('.game')!;
    expect(game.classList).toContain('is-mixed');
    expect(game.classList).not.toContain('is-tap-only');
    // A find: the pad keeps its place but is put away, the hint says to tap.
    expect(item(fixture).task).toBe('find');
    expect(game.classList).toContain('is-tap');
    expect(element(fixture).querySelector('ui-number-pad')!.classList).toContain('is-away');
    expect(element(fixture).querySelector('.tap-hint')).not.toBeNull();
    expect(targets(fixture).length).toBeGreaterThan(90);
    target(fixture, item(fixture).clue!.target).click();
    fixture.detectChanges();
    moveOn(fixture);
    // A way worked out in the head.
    expect(item(fixture).task).toBe('way');
    expect(game.classList).not.toContain('is-tap');
    expect(element(fixture).querySelector('ui-number-pad')!.classList).not.toContain('is-away');
    expect(element(fixture).querySelector('.tap-hint')).toBeNull();
    expect(element(fixture).querySelector('.way-line')).not.toBeNull();
    expect(internals(fixture).frame()).toMatchObject({
      task: 'way',
      arrows: false,
      selected: null,
    });
    writeRight(fixture);
    moveOn(fixture);
    // A big cut-out with one number.
    expect(item(fixture).task).toBe('fill');
    expect(ask(fixture)).toBe(en.ask);
    expect(element(fixture).querySelector('.way-line')).toBeNull();
    expect(targets(fixture)).toHaveLength(blanks(item(fixture)).length);
    expect(internals(fixture).frame()).toMatchObject({ task: 'fill', route: null, arrows: false });
    // And so on to the end.
    for (let guard = 0; guard < 80 && round(fixture).phase !== 'complete'; guard++) {
      if (round(fixture).phase === 'solved') moveOn(fixture);
      else if (item(fixture).task === 'find') {
        target(fixture, item(fixture).clue!.target).click();
        fixture.detectChanges();
      } else writeRight(fixture);
    }
    expect(round(fixture).phase).toBe('complete');
    expect(round(fixture).items.map((turn) => turn.task)).toEqual([
      'find',
      'way',
      'fill',
      'find',
      'way',
      'fill',
      'find',
      'way',
      'fill',
    ]);
    expect(TestBed.inject(GardenScores).stars()['garden-13']).toBe(3);
  });

  it('times a turn by its work when the fireflies are invited', () => {
    localStorage.setItem('feenland.garden-pace.v1', 'normal');
    const fixture = setup('garden-11');
    start(fixture);
    expect(internals(fixture).frame().fireflies).toBe(3);
    vi.advanceTimersByTime(turnSeconds('normal', 1) * 1000 + 200);
    fixture.detectChanges();
    expect(internals(fixture).frame().fireflies).toBe(0);
  });

  it('moves the cheer card below when it would cover the stone Momo ends on', () => {
    const low = (fixture: ComponentFixture<Garden>) =>
      element(fixture).querySelector('ui-reward-burst')!.classList.contains('is-low');
    // A stone found in the top half of the whole garden, and one in the bottom half.
    let fixture = setup('garden-11');
    start(fixture);
    useItem(fixture, find(23));
    target(fixture, 23).click();
    fixture.detectChanges();
    expect(low(fixture)).toBe(true);
    TestBed.resetTestingModule();
    fixture = setup('garden-11');
    start(fixture);
    useItem(fixture, find(84));
    target(fixture, 84).click();
    fixture.detectChanges();
    expect(low(fixture)).toBe(false);
    TestBed.resetTestingModule();
    // A way over four rows that ends at its top: 80 ↓ ← ↑ ↑ → ↑ lands on 60.
    fixture = setup('garden-10');
    start(fixture);
    useItem(fixture, {
      route: [80, 90, 89, 79, 69, 70, 60],
      steps: ['down', 'left', 'up', 'up', 'right', 'up'],
      cells: [80],
      given: [80],
      ground: false,
    });
    typeKeys(fixture, 60);
    ok(fixture);
    expect(internals(fixture).frame().momo).toBe(60);
    expect(low(fixture)).toBe(true);
    TestBed.resetTestingModule();
    // A short way stays clear of the card wherever it ends.
    fixture = setup('garden-9');
    start(fixture);
    useItem(fixture, {
      ...WAY,
      route: [44, 34, 33],
      steps: ['up', 'left'],
      cells: [44, 34, 33],
      given: [44],
    });
    typeKeys(fixture, 33);
    ok(fixture);
    expect(low(fixture)).toBe(false);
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
      for (const [name, text] of Object.entries(gardenTranslations[locale])) {
        if (/^(slip_|find_|way_|comeBack)/.test(name)) expect(text).not.toMatch(/\{/);
        // A way's slip only lists what its arrows change; a wrong stone only says what it is.
        if (name === 'waySlip') expect(text.match(/\{\w+\}/g)).toEqual(['{rules}']);
        if (name === 'findWas') expect(text.match(/\{\w+\}/g)).toEqual(['{n}']);
      }
  });
});
