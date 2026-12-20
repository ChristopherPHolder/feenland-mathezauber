import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { GameMusic } from '../../shared/game-music';
import { Bridge, freshCut } from './bridge';
import {
  CROSS_SECONDS,
  FALL_SECONDS,
  LANDS_SECONDS,
  SCROLL_SECONDS,
  SHOW_MISS_SECONDS,
  type BridgeFrame,
} from './bridge-frame';
import { cloudSeconds, type Task } from './bridge-levels';
import { bridgeTranslations } from './bridge-messages';
import { BridgeRuler } from './bridge-ruler';
import { BridgeScores } from './bridge-scores';
import { BridgeSounds } from './bridge-sounds';

/** Moves time on in quarter seconds, letting the page and its effects catch up at each step. */
function step(fixture: ComponentFixture<unknown>, ms: number) {
  for (let t = 0; t < ms; t += 250) {
    vi.advanceTimersByTime(Math.min(250, ms - t));
    fixture.detectChanges();
  }
}

const en = bridgeTranslations.en;
const LAND = LANDS_SECONDS * 1000 + 50;
const DROP = (SHOW_MISS_SECONDS + FALL_SECONDS) * 1000 + 50;
const SCROLL = SCROLL_SECONDS * 1000 + 50;

interface Internals {
  round: WritableSignal<{
    tasks: readonly Task[];
    index: number;
    cut: number;
    moved: boolean;
    slips: number;
    busy: boolean;
    mended: boolean;
    score: number;
  }>;
  frame(): BridgeFrame;
}

function setup(id: string) {
  TestBed.configureTestingModule({
    imports: [Bridge],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(Bridge);
  fixture.detectChanges();
  return fixture;
}

const el = (fixture: ComponentFixture<Bridge>) => fixture.nativeElement as HTMLElement;
const internals = (fixture: ComponentFixture<Bridge>) =>
  fixture.componentInstance as unknown as Internals;
const round = (fixture: ComponentFixture<Bridge>) => internals(fixture).round();
const task = (fixture: ComponentFixture<Bridge>) => round(fixture).tasks[round(fixture).index];

function start(fixture: ComponentFixture<Bridge>) {
  el(fixture).querySelector<HTMLButtonElement>('.start-dock button')!.click();
  fixture.detectChanges();
}

/** Puts a known gap up, with a fresh log. */
function useTask(fixture: ComponentFixture<Bridge>, next: Task) {
  internals(fixture).round.update((state) => ({
    ...state,
    tasks: state.tasks.map((item, index) => (index === state.index ? next : item)),
    cut: freshCut(next),
    moved: false,
    slips: 0,
  }));
  fixture.detectChanges();
}

function click(fixture: ComponentFixture<Bridge>, selector: string) {
  const button = el(fixture).querySelector<HTMLButtonElement>(selector);
  if (!button) throw new Error(`No ${selector}`);
  button.click();
  fixture.detectChanges();
}

/** Moves the cut mark with the − and + buttons, a step a tap. */
function cutTo(fixture: ComponentFixture<Bridge>, steps: number) {
  for (let taps = 0; taps < 80 && round(fixture).cut !== steps; taps++)
    click(fixture, round(fixture).cut < steps ? '.nudge.longer' : '.nudge.shorter');
  expect(round(fixture).cut).toBe(steps);
}

/** Cuts at `steps`, taps Chomp and waits for the piece to land. */
function chompAt(fixture: ComponentFixture<Bridge>, steps: number) {
  cutTo(fixture, steps);
  click(fixture, '.chomp');
  step(fixture, LAND);
}

/** Mends whatever gap is up, right first time, and goes on to the next. */
function solve(fixture: ComponentFixture<Bridge>) {
  chompAt(fixture, task(fixture).length);
}
function goOn(fixture: ComponentFixture<Bridge>) {
  click(fixture, '.after-mend .button');
  step(fixture, SCROLL);
}

const status = (fixture: ComponentFixture<Bridge>) =>
  el(fixture).querySelector('.status')!.textContent!.trim();
const hint = (fixture: ComponentFixture<Bridge>) =>
  el(fixture).querySelector('.hint')?.textContent?.trim() ?? '';
const ruler = (fixture: ComponentFixture<Bridge>, selector: string) =>
  fixture.debugElement.query(By.css(selector))?.componentInstance as BridgeRuler | undefined;

const seven: Task = {
  ruler: 'cm10',
  length: 7,
  gapAt: 2,
  placed: 0,
  tell: { kind: 'ruler', from: 0 },
  tolerance: 0,
  rule: 'read',
};
const offZero: Task = {
  ruler: 'cm15',
  length: 7,
  gapAt: 3,
  placed: 0,
  tell: { kind: 'ruler', from: 2 },
  tolerance: 0,
  rule: 'zero',
};
const fourteen: Task = {
  ruler: 'cm30',
  length: 14,
  gapAt: 5,
  placed: 0,
  tell: {
    kind: 'sign',
    parts: [
      { value: 1, unit: 'dm' },
      { value: 4, unit: 'cm' },
    ],
  },
  tolerance: 0,
  rule: 'dm',
};
const rest: Task = {
  ruler: 'cm20',
  length: 6,
  gapAt: 2,
  placed: 9,
  tell: { kind: 'rest', whole: [{ value: 15, unit: 'cm' }], piece: [{ value: 9, unit: 'cm' }] },
  tolerance: 0,
  rule: 'rest',
};
const byEye: Task = {
  ruler: 'cm15',
  length: 5,
  gapAt: 4,
  placed: 0,
  tell: { kind: 'eye' },
  tolerance: 1,
  rule: 'eye',
};

describe('Beaver Bridge', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('opens on the level card with the film, the lanterns and the timer choice, timer off', () => {
    const fixture = setup('bridge-3');
    const page = el(fixture);
    expect(page.querySelectorAll('.ui-level')).toHaveLength(11);
    expect(page.querySelector('.ui-level[aria-current="page"]')!.textContent!.trim()).toBe('3');
    expect(page.querySelector('app-bridge-demo')).not.toBeNull();
    expect(page.querySelectorAll('.lantern')).toHaveLength(11);
    expect(page.querySelectorAll('.lantern.lit')).toHaveLength(0);
    const paces = [...page.querySelectorAll<HTMLInputElement>('.ui-pace-card input')];
    expect(paces).toHaveLength(4);
    expect(paces.findIndex((input) => input.checked)).toBe(0);
    start(fixture);
    expect(el(fixture).querySelector('.cloud-chip')).toBeNull();
    expect(internals(fixture).frame().timer).toBeNull();
  });

  it('slides the cut mark, chomps and mends a gap that fits', () => {
    const fixture = setup('bridge-1');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(BridgeSounds), 'play');
    start(fixture);
    useTask(fixture, seven);
    expect(status(fixture)).toBe(en.askRuler);
    expect(ruler(fixture, '.gap-ruler')!.last()).toBe(8);
    cutTo(fixture, 7);
    expect(sounds).toHaveBeenCalledWith('slide', 0.7);
    // The cut is never written out for the eye: only a screen reader hears where the mark is.
    expect(status(fixture)).not.toMatch(/\d/);
    expect(el(fixture).querySelector('.cut-row')!.textContent).not.toMatch(/\d/);
    expect(el(fixture).querySelector('.piece-chip')).toBeNull();
    click(fixture, '.chomp');
    expect(status(fixture)).toBe(en.statusGnaw);
    expect(internals(fixture).frame()).toMatchObject({
      attempt: { piece: 7, verdict: 'fit' },
      cuts: 1,
      mended: false,
    });
    expect(el(fixture).querySelector<HTMLButtonElement>('.chomp')!.disabled).toBe(true);
    step(fixture, LAND);
    expect(status(fixture)).toBe(en.statusFitFirst);
    expect(internals(fixture).frame()).toMatchObject({ mended: true, fits: 1, mood: 'happy' });
    expect(el(fixture).querySelector('ui-reward-burst')!.textContent).toContain(en.rewardFirst);
    expect(sounds).toHaveBeenCalledWith('fit', 1);
    expect(round(fixture).score).toBe(20);
    // The gap's ruler waits while the hedgehogs cross.
    expect(el(fixture).querySelector('.gap-ruler')!.classList).toContain('is-away');
  });

  it('will not chomp a log of no length', () => {
    const fixture = setup('bridge-1');
    start(fixture);
    useTask(fixture, seven);
    cutTo(fixture, 0);
    expect(el(fixture).querySelector<HTMLButtonElement>('.chomp')!.disabled).toBe(true);
    expect(el(fixture).querySelector<HTMLButtonElement>('.nudge.shorter')!.disabled).toBe(true);
  });

  it('drops a piece that is too short or too long and names the rule, never the length', () => {
    const fixture = setup('bridge-1');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(BridgeSounds), 'play');
    start(fixture);
    useTask(fixture, seven);
    chompAt(fixture, 5);
    expect(hint(fixture)).toContain(en.helpShort);
    expect(hint(fixture)).toContain(en.helpRead);
    expect(hint(fixture)).not.toMatch(/\d/);
    expect(sounds).toHaveBeenCalledWith('oops', 0, 0);
    expect(sounds).toHaveBeenCalledWith('splash', 0, expect.any(Number));
    expect(internals(fixture).frame()).toMatchObject({
      attempt: { piece: 5, verdict: 'short' },
      misses: 1,
      mood: 'oops',
    });
    // Until the piece has dropped away the controls stay locked.
    expect(el(fixture).querySelector<HTMLButtonElement>('.nudge.longer')!.disabled).toBe(true);
    step(fixture, DROP);
    expect(internals(fixture).frame().attempt).toBeNull();
    // The mark stays where it was and the hint stays up.
    expect(round(fixture).cut).toBe(5);
    expect(hint(fixture)).toContain(en.helpShort);
    chompAt(fixture, 9);
    expect(hint(fixture)).toContain(en.helpLong);
    expect(hint(fixture)).not.toMatch(/\d/);
    expect(sounds).toHaveBeenCalledWith('knock');
    // From the second piece that did not fit: hops over the gap's steps, for the child to count.
    expect(ruler(fixture, '.gap-ruler')!.hops()).toEqual({ from: 0, to: 7 });
    step(fixture, DROP);
    chompAt(fixture, 7);
    expect(status(fixture)).toBe(en.statusFit);
    expect(round(fixture).score).toBe(10);
  });

  it('pulses the start of the gap when the far mark of an off-zero ruler was read', () => {
    const fixture = setup('bridge-4');
    start(fixture);
    useTask(fixture, offZero);
    expect(ruler(fixture, '.gap-ruler')!.pulse()).toBeNull();
    chompAt(fixture, 9);
    expect(hint(fixture)).toContain(en.helpZero);
    expect(hint(fixture)).not.toContain('7');
    expect(ruler(fixture, '.gap-ruler')!.pulse()).toBe(2);
    expect(ruler(fixture, '.gap-ruler')!.hops()).toBeNull();
    step(fixture, DROP);
    chompAt(fixture, 8);
    expect(ruler(fixture, '.gap-ruler')!.pulse()).toBeNull();
    expect(ruler(fixture, '.gap-ruler')!.hops()).toEqual({ from: 2, to: 9 });
  });

  it('shows a sign for decimetres and names the unit rule after a slip', () => {
    const fixture = setup('bridge-5');
    start(fixture);
    useTask(fixture, fourteen);
    expect(el(fixture).querySelector('.sign')!.textContent).toContain('1\u00a0dm 4\u00a0cm');
    expect(el(fixture).querySelector('.gap-ruler')).toBeNull();
    expect(internals(fixture).frame().signpost).toBe(true);
    expect(status(fixture)).toBe(en.askSign);
    chompAt(fixture, 5);
    expect(hint(fixture)).toContain(en.helpDm);
    expect(hint(fixture)).not.toContain('14');
    expect(ruler(fixture, '.log-ruler')!.flags()).toBe(true);
  });

  it('labels the piece already in the gap and asks for the rest', () => {
    const fixture = setup('bridge-8');
    start(fixture);
    useTask(fixture, rest);
    expect(el(fixture).querySelector('.sign')!.textContent).toContain('15\u00a0cm');
    expect(el(fixture).querySelector('.piece-chip')!.textContent).toContain('9\u00a0cm');
    expect(internals(fixture).frame()).toMatchObject({ placed: 9, length: 6 });
    chompAt(fixture, 15);
    expect(hint(fixture)).toContain(en.helpLong);
    expect(hint(fixture)).toContain(en.helpRest);
    expect(hint(fixture)).not.toMatch(/\d/);
  });

  it('lets a by-eye piece be a step off, then lays the ruler over the mended gap', () => {
    const fixture = setup('bridge-9');
    start(fixture);
    useTask(fixture, byEye);
    expect(el(fixture).querySelector('.gap-ruler')).toBeNull();
    expect(el(fixture).querySelector('.sign')).toBeNull();
    // The mark never starts where it would already fit.
    expect(Math.abs(round(fixture).cut - 5)).toBeGreaterThan(1);
    chompAt(fixture, 6);
    expect(status(fixture)).toBe(en.statusFitFirst);
    expect(el(fixture).querySelector('ui-reward-burst')!.textContent).not.toContain(en.exactTag);
    expect(el(fixture).querySelector('.gap-ruler')!.classList).toContain('is-reveal');
    goOn(fixture);
    useTask(fixture, byEye);
    chompAt(fixture, 5);
    expect(el(fixture).querySelector('ui-reward-burst')!.textContent).toContain(en.exactTag);
    expect(round(fixture).score).toBe(20 + 30);
  });

  it('turns Benno’s teeth golden after three first tries in a row', () => {
    const fixture = setup('bridge-2');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(BridgeSounds), 'play');
    const intensity = vi.spyOn(GameMusic.prototype, 'intensity');
    start(fixture);
    for (let gap = 0; gap < 3; gap++) {
      expect(el(fixture).querySelector('.golden-chip')).toBeNull();
      solve(fixture);
      if (gap < 2) goOn(fixture);
    }
    expect(el(fixture).querySelector('.golden-chip')!.textContent).toContain(en.golden);
    expect(sounds).toHaveBeenCalledWith('golden', 0, expect.any(Number));
    expect(internals(fixture).frame().golden).toBe(true);
    expect(intensity).toHaveBeenCalledWith(2);
    // The banner waits for the next gap, so it never covers the reward card.
    expect(el(fixture).querySelector('.banner')).toBeNull();
    click(fixture, '.after-mend .button');
    expect(el(fixture).querySelector('.banner')!.textContent).toContain(en.goldenBanner);
    step(fixture, SCROLL);
    solve(fixture);
    // 20 + 20 + 20, then the golden gap pays double.
    expect(round(fixture).score).toBe(100);
    expect(el(fixture).querySelector('ui-reward-burst')!.textContent).toContain(en.rewardGolden);
  });

  it('goes on to the next gap by itself once the hedgehogs have crossed', () => {
    const fixture = setup('bridge-1');
    start(fixture);
    solve(fixture);
    expect(round(fixture).index).toBe(0);
    step(fixture, CROSS_SECONDS * 1000 + 1700);
    expect(round(fixture).index).toBe(1);
    expect(round(fixture).mended).toBe(false);
    // The new gap's ruler waits until the bridge has rolled on.
    expect(el(fixture).querySelector('.gap-ruler')!.classList).toContain('is-away');
    step(fixture, SCROLL);
    expect(el(fixture).querySelector('.gap-ruler')!.classList).not.toContain('is-away');
  });

  it('moves the mark with the arrow keys and chomps with Enter', () => {
    const fixture = setup('bridge-1');
    start(fixture);
    useTask(fixture, seven);
    const before = round(fixture).cut;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    fixture.detectChanges();
    expect(round(fixture).cut).toBe(before + 1);
    cutTo(fixture, 7);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    fixture.detectChanges();
    expect(round(fixture).busy).toBe(true);
    step(fixture, LAND);
    expect(round(fixture).mended).toBe(true);
  });

  it('hops the cut controls first, then Chomp, then Next, and never a place on the ruler', () => {
    const fixture = setup('bridge-1');
    start(fixture);
    useTask(fixture, seven);
    const guide = () => el(fixture).querySelector('.controls')!.getAttribute('data-guide');
    expect(guide()).toBe('cut');
    expect(el(fixture).querySelector('app-bridge-cut')!.classList).toContain('is-guided');
    cutTo(fixture, 4);
    expect(guide()).toBe('chomp');
    click(fixture, '.chomp');
    expect(guide()).toBeNull();
    step(fixture, LAND);
    expect(guide()).toBeNull();
    step(fixture, DROP);
    // After a piece that did not fit, the mark has to move again before Chomp hops.
    expect(guide()).toBe('cut');
    chompAt(fixture, 7);
    expect(guide()).toBe('next');
  });

  it('runs the rain cloud, lets it rain without stopping the gap and pays for beating it', () => {
    localStorage.setItem('feenland.bridge-pace.v1', 'fast');
    const fixture = setup('bridge-1');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(BridgeSounds), 'play');
    start(fixture);
    useTask(fixture, seven);
    expect(el(fixture).querySelector('.cloud-chip')).not.toBeNull();
    expect(internals(fixture).frame().timer).toBeGreaterThan(0.9);
    solve(fixture);
    expect(el(fixture).querySelector('ui-reward-burst')!.textContent).toContain(en.inTimeBonus);
    goOn(fixture);
    useTask(fixture, seven);
    step(fixture, cloudSeconds('fast', 'read') * 1000 + 1000);
    expect(status(fixture)).toBe(en.rained);
    expect(sounds).toHaveBeenCalledWith('rain');
    expect(internals(fixture).frame().raining).toBe(true);
    solve(fixture);
    expect(el(fixture).querySelector('ui-reward-burst')!.textContent).not.toContain(en.inTimeBonus);
    // The timer can be switched off from the chip at any time.
    goOn(fixture);
    click(fixture, '.timer-off');
    expect(el(fixture).querySelector('.cloud-chip')).toBeNull();
  });

  it('mends a whole bridge, lights the lantern and shows the winnings', () => {
    const play = vi.spyOn(GameMusic.prototype, 'play');
    const win = vi.spyOn(GameMusic.prototype, 'win');
    const fixture = setup('bridge-5');
    expect(play).toHaveBeenLastCalledWith('bridge', 0);
    const sounds = vi.spyOn(fixture.debugElement.injector.get(BridgeSounds), 'play');
    start(fixture);
    expect(play).toHaveBeenLastCalledWith('bridge', 1);
    expect(sounds).toHaveBeenCalledWith('start');
    for (let gap = 0; gap < 7; gap++) {
      if (gap === 6) {
        expect(el(fixture).querySelector('.gap-count')!.textContent).toContain(en.finaleLine);
        expect(internals(fixture).frame().finale).toBe(true);
      }
      solve(fixture);
      click(fixture, '.after-mend .button');
      step(fixture, SCROLL);
    }
    const page = el(fixture);
    expect(page.querySelector('.outcome')).not.toBeNull();
    expect(page.querySelectorAll('.gap-lines li')).toHaveLength(7);
    expect(page.querySelectorAll('.gap-lines .tick.first')).toHaveLength(7);
    expect(page.querySelector('.stars')!.getAttribute('aria-label')).toBe('3 of 3 stars');
    expect(TestBed.inject(BridgeScores).lit()[4]).toBe(true);
    expect(page.querySelector('.lantern-line')!.textContent).toContain(en.lanternAdded);
    expect(page.querySelector('app-level-winnings')).not.toBeNull();
    expect(page.querySelector('.new-best')).not.toBeNull();
    expect(sounds).toHaveBeenCalledWith('finale');
    expect(win).toHaveBeenCalledExactlyOnceWith(3);
    expect(sounds).toHaveBeenCalledWith('lantern', 0, expect.any(Number));
    // Play again starts a fresh bridge.
    click(fixture, '.outcome-actions button');
    expect(round(fixture).index).toBe(0);
    expect(el(fixture).querySelector('.chomp')).not.toBeNull();
  });

  it('tells a screen reader what the gap shows', () => {
    const fixture = setup('bridge-4');
    start(fixture);
    useTask(fixture, offZero);
    const spoken = () => el(fixture).querySelector('.says .sr-only')!.textContent!;
    expect(spoken()).toContain('2\u00a0cm');
    expect(spoken()).toContain('9\u00a0cm');
    useTask(fixture, fourteen);
    expect(spoken()).toContain('1\u00a0dm 4\u00a0cm');
  });

  it('has every message in all four languages', () => {
    const keys = Object.keys(en).sort();
    for (const locale of ['de', 'es', 'fr'] as const) {
      expect(Object.keys(bridgeTranslations[locale]).sort()).toEqual(keys);
      for (const key of keys)
        expect(bridgeTranslations[locale][key as keyof typeof en]).not.toBe('');
    }
  });
});
