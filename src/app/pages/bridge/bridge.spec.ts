import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { GameMusic } from '../../shared/game-music';
import { Bridge } from './bridge';
import {
  CROSS_SECONDS,
  FALL_SECONDS,
  LANDS_SECONDS,
  SCROLL_SECONDS,
  SHOW_MISS_SECONDS,
  type BridgeFrame,
} from './bridge-frame';
import { cloudSeconds, GAPS, ROUND_LENGTH, startCut, type Task } from './bridge-levels';
import { bridgeTranslations } from './bridge-messages';
import { BridgeRuler } from './bridge-ruler';
import { BridgeScores } from './bridge-scores';
import { BridgeSounds } from './bridge-sounds';
import { recordedRounds } from '../../testing/recorded-rounds';
import { BRIDGE_MUSIC } from './bridge-music';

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
    comebackOf: readonly (number | null)[];
    results: readonly boolean[];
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
    cut: startCut(next),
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
function press(fixture: ComponentFixture<Bridge>, key: string) {
  document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  fixture.detectChanges();
}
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
const whichLog: Task = {
  ...fourteen,
  logs: [
    { parts: [{ value: 140, unit: 'mm' }], steps: 14 },
    { parts: [{ value: 104, unit: 'mm' }], steps: 10.4 },
    { parts: [{ value: 5, unit: 'cm' }], steps: 5 },
  ],
};
const twoLogs: Task = {
  ...seven,
  ruler: 'cm20',
  length: 15,
  tell: { kind: 'sign', parts: [{ value: 15, unit: 'cm' }] },
  rule: 'pair',
  logs: [9, 7, 6, 3].map((steps) => ({ parts: [{ value: steps, unit: 'cm' }], steps })),
  pick: 2,
};
const broken: Task = {
  ...seven,
  ruler: 'cm15',
  tell: { kind: 'sign', parts: [{ value: 7, unit: 'cm' }] },
  rule: 'broken',
  logFrom: 4,
};
const middle: Task = {
  ...seven,
  ruler: 'cm20',
  gapAt: 1,
  placed: 5,
  after: 6,
  tell: {
    kind: 'rest',
    whole: [{ value: 18, unit: 'cm' }],
    piece: [{ value: 5, unit: 'cm' }],
    last: [{ value: 6, unit: 'cm' }],
  },
  rule: 'middle',
};
const equal: Task = {
  ...seven,
  ruler: 'cm20',
  gapAt: 2,
  length: 5,
  placed: 10,
  tell: { kind: 'equal', whole: [{ value: 15, unit: 'cm' }], pieces: 3 },
  rule: 'equal',
};
const fishRow: Task = {
  ...seven,
  ruler: 'cm20',
  length: 11,
  tell: {
    kind: 'body',
    parts: [
      { measure: 'fish', count: 1, each: 50 },
      { measure: 'fish', count: 3, each: 20 },
    ],
  },
  rule: 'fish',
};
const handAndFingers: Task = {
  ...fourteen,
  length: 13,
  tell: {
    kind: 'body',
    parts: [
      { measure: 'hand', count: 1 },
      { measure: 'finger', count: 3 },
    ],
  },
  rule: 'hand',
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

  it('opens on the level card with the film, the friends and the timer choice, timer off', () => {
    const fixture = setup('bridge-3');
    const page = el(fixture);
    expect(page.querySelectorAll('.ui-level')).toHaveLength(20);
    expect(page.querySelector('.ui-level[aria-current="page"]')!.textContent!.trim()).toBe('3');
    expect(page.querySelector('app-bridge-demo')).not.toBeNull();
    expect(page.querySelectorAll('.friend')).toHaveLength(20);
    expect(page.querySelectorAll('.friend.is-here')).toHaveLength(0);
    const paces = [...page.querySelectorAll<HTMLInputElement>('.ui-pace-card input')];
    expect(paces).toHaveLength(4);
    expect(paces.findIndex((input) => input.checked)).toBe(0);
    start(fixture);
    expect(el(fixture).querySelector('ui-time-track')).toBeNull();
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

  it('gives logs to pick from: a wrong one is struck out, the right one mends the gap', () => {
    const fixture = setup('bridge-14');
    const choices = () => [...el(fixture).querySelectorAll<HTMLButtonElement>('.pick-log')];
    start(fixture);
    useTask(fixture, whichLog);
    expect(status(fixture)).toBe(en.askLogs);
    expect(choices()).toHaveLength(3);
    // Nothing to cut here: no mark, no Chomp, no − and +.
    expect(el(fixture).querySelector('.chomp')).toBeNull();
    expect(el(fixture).querySelector('.nudge')).toBeNull();
    press(fixture, '2');
    expect(internals(fixture).frame()).toMatchObject({ attempt: { piece: 10.4 }, cuts: 1 });
    step(fixture, LAND);
    step(fixture, DROP);
    expect(internals(fixture).frame()).toMatchObject({ mended: false, misses: 1 });
    expect(choices().map((button) => button.disabled)).toEqual([false, true, false]);
    // The struck log cannot be picked again, by a tap or by its key.
    press(fixture, '2');
    expect(internals(fixture).frame().cuts).toBe(1);
    choices()[0].click();
    fixture.detectChanges();
    step(fixture, LAND);
    expect(internals(fixture).frame()).toMatchObject({ mended: true, fits: 1 });
    expect(round(fixture).score).toBe(10);
  });

  it('takes two logs for one gap: the first waits, a wrong pair clears, the right one fits', () => {
    const fixture = setup('bridge-20');
    const choices = () => [...el(fixture).querySelectorAll<HTMLButtonElement>('.pick-log')];
    const pressed = () => choices().map((button) => button.getAttribute('aria-pressed'));
    start(fixture);
    useTask(fixture, twoLogs);
    expect(status(fixture)).toBe(en.askPair);
    expect(pressed()).toEqual(['false', 'false', 'false', 'false']);
    press(fixture, '1');
    // The first log is laid along the ruler; nothing is cut yet, and a second tap puts it back.
    expect(internals(fixture).frame()).toMatchObject({ cut: 9, attempt: null, cuts: 0 });
    expect(pressed()).toEqual(['true', 'false', 'false', 'false']);
    expect(el(fixture).querySelector('.cut-length')).not.toBeNull();
    press(fixture, '1');
    expect(internals(fixture).frame()).toMatchObject({ cut: 0, cuts: 0 });
    press(fixture, '1');
    press(fixture, '2');
    expect(internals(fixture).frame()).toMatchObject({ attempt: { piece: 16, verdict: 'long' } });
    step(fixture, LAND);
    expect(hint(fixture)).toContain(en.helpPair);
    step(fixture, DROP);
    // Both logs are free again: each may still belong to the right pair.
    expect(choices().every((button) => !button.disabled)).toBe(true);
    expect(pressed()).toEqual(['false', 'false', 'false', 'false']);
    press(fixture, '1');
    press(fixture, '3');
    step(fixture, LAND);
    expect(internals(fixture).frame()).toMatchObject({ mended: true, fits: 1 });
  });

  it('starts the broken ruler at its own number and names the mark, not the length', () => {
    const fixture = setup('bridge-16');
    start(fixture);
    useTask(fixture, broken);
    expect(status(fixture)).toBe(en.askBroken);
    const marks = ruler(fixture, '.log-ruler')!;
    expect([marks.first(), marks.last()]).toEqual([4, 19]);
    expect(el(fixture).querySelector('.play-area')!.textContent).toContain('its mark 4\u00a0cm');
    // Cut where the mark says 7: only three steps from the log's end.
    chompAt(fixture, 3);
    expect(hint(fixture)).toContain(en.helpBroken);
    expect(hint(fixture)).not.toMatch(/7|11/);
    step(fixture, DROP);
    cutTo(fixture, 7);
    expect(el(fixture).querySelector('.cut input')!.getAttribute('aria-valuetext')).toBe(
      '11\u00a0cm',
    );
    click(fixture, '.chomp');
    step(fixture, LAND);
    expect(internals(fixture).frame().mended).toBe(true);
  });

  it('labels both pieces round a hole, and equal pieces only with an equals sign', () => {
    const fixture = setup('bridge-18');
    const chips = () =>
      [...el(fixture).querySelectorAll('.piece-chip')].map((chip) =>
        chip.lastChild!.textContent!.trim(),
      );
    start(fixture);
    useTask(fixture, middle);
    expect(status(fixture)).toBe(en.askMiddle);
    expect(chips()).toEqual(['5\u00a0cm', '6\u00a0cm']);
    expect(internals(fixture).frame()).toMatchObject({ placed: 5, after: 6, signpost: true });
    useTask(fixture, equal);
    expect(chips()).toEqual(['=', '=']);
    expect(status(fixture)).toBe('3 equal pieces fill the gap. Cut the missing one.');
    expect(internals(fixture).frame()).toMatchObject({ placed: 10, pieces: 2 });
    chompAt(fixture, 6);
    expect(hint(fixture)).toContain(en.helpEqual);
  });

  it('puts the length of a fish on the first one of its kind', () => {
    const fixture = setup('bridge-17');
    start(fixture);
    useTask(fixture, fishRow);
    expect(status(fixture)).toBe(en.askFish);
    expect(el(fixture).querySelectorAll('app-bridge-body .unit')).toHaveLength(4);
    const tags = [...el(fixture).querySelectorAll('app-bridge-body .tag')];
    expect(tags.map((tag) => tag.textContent)).toEqual(['5\u00a0cm', '2\u00a0cm']);
    expect(el(fixture).querySelector('.play-area')!.textContent).toContain(
      '1 fish, 5\u00a0cm long + 3 fish, each 2\u00a0cm long',
    );
  });

  it('lays hands and fingers across the gap and reads them out', () => {
    const fixture = setup('bridge-12');
    start(fixture);
    useTask(fixture, handAndFingers);
    expect(status(fixture)).toBe(en.askBody);
    expect(el(fixture).querySelectorAll('app-bridge-body .unit')).toHaveLength(4);
    const spoken = el(fixture).querySelector('.play')?.textContent ?? el(fixture).textContent!;
    expect(spoken).toContain('1 hand');
    expect(spoken).toContain('3 fingers');
    // How long a hand is comes only as help, never the length of the gap.
    expect(hint(fixture)).toBe('');
    chompAt(fixture, 4);
    expect(hint(fixture)).toContain(en.helpHand);
    step(fixture, DROP);
    chompAt(fixture, 13);
    expect(internals(fixture).frame().mended).toBe(true);
  });

  it('brings the friend of the level, and keeps who came at the lodge', () => {
    TestBed.inject(BridgeScores).finish('bridge-3', 50);
    TestBed.inject(BridgeScores).finish('bridge-14', 50);
    TestBed.resetTestingModule();
    const fixture = setup('bridge-9');
    const friends = [...el(fixture).querySelectorAll('.friend')];
    expect(friends.filter((friend) => friend.matches('.is-here'))).toHaveLength(2);
    expect(friends.filter((friend) => friend.matches('.is-next'))).toHaveLength(1);
    expect(el(fixture).textContent).toContain('Frog');
    start(fixture);
    expect(internals(fixture).frame().friend).toBe('owl');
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
    // It took three cuts, so a gap like it will come back.
    expect(status(fixture)).toBe(en.statusFitBack);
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
    expect(el(fixture).querySelector('ui-time-track')).not.toBeNull();
    expect(internals(fixture).frame().timer).toBeGreaterThan(0.9);
    solve(fixture);
    expect(el(fixture).querySelector('ui-reward-burst')!.textContent).toContain(en.inTimeBonus);
    goOn(fixture);
    useTask(fixture, seven);
    step(fixture, cloudSeconds('fast', 'read') * 1000 + 1000);
    expect(status(fixture)).toBe(en.rained);
    expect(el(fixture).querySelector('ui-time-track[data-state="over"]')).not.toBeNull();
    expect(sounds).toHaveBeenCalledWith('rain');
    expect(internals(fixture).frame().raining).toBe(true);
    solve(fixture);
    expect(el(fixture).querySelector('ui-reward-burst')!.textContent).not.toContain(en.inTimeBonus);
    // The timer can be switched off from the track at any time.
    goOn(fixture);
    click(fixture, 'ui-time-track .off');
    expect(el(fixture).querySelector('ui-time-track')).toBeNull();
  });

  it('stops the rain when the timer is switched off', () => {
    localStorage.setItem('feenland.bridge-pace.v1', 'fast');
    const fixture = setup('bridge-1');
    start(fixture);
    useTask(fixture, seven);
    step(fixture, cloudSeconds('fast', 'read') * 1000 + 1000);
    expect(internals(fixture).frame().raining).toBe(true);
    click(fixture, 'ui-time-track .off');
    expect(internals(fixture).frame()).toMatchObject({ raining: false, timer: null });
    expect(status(fixture)).not.toBe(en.rained);
  });

  it('mends a whole bridge, lights the lantern and shows the winnings', () => {
    const rounds = recordedRounds();
    const play = vi.spyOn(GameMusic.prototype, 'play');
    const win = vi.spyOn(GameMusic.prototype, 'win');
    const fixture = setup('bridge-5');
    expect(play).toHaveBeenLastCalledWith(BRIDGE_MUSIC, 0);
    const sounds = vi.spyOn(fixture.debugElement.injector.get(BridgeSounds), 'play');
    start(fixture);
    expect(play).toHaveBeenLastCalledWith(BRIDGE_MUSIC, 1);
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
    expect(rounds()).toEqual([{ levelId: 'bridge-5', stars: 3, correct: 7, mistakes: 0 }]);
    expect(page.querySelector('.lantern-line')!.textContent).toContain(
      en.friendCame.replace('{name}', 'Duck'),
    );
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

  /** One piece too short for the gap that is up, then the piece that fits. */
  function missThenMend(fixture: ComponentFixture<Bridge>) {
    chompAt(fixture, task(fixture).length - 1);
    step(fixture, DROP);
    solve(fixture);
  }

  it('brings a missed gap back before the lodge and counts it as clean when it is won', () => {
    const rounds = recordedRounds();
    const fixture = setup('bridge-2');
    start(fixture);
    solve(fixture);
    goOn(fixture);
    const missed = task(fixture);
    missThenMend(fixture);
    // The second chance joins the row before the lodge, and the child is told it will come.
    expect(status(fixture)).toBe(en.statusFitBack);
    expect(round(fixture).tasks).toHaveLength(ROUND_LENGTH + 1);
    const slots = [...el(fixture).querySelectorAll('.slot')];
    expect(slots).toHaveLength(ROUND_LENGTH + 1);
    expect(slots.findIndex((slot) => slot.classList.contains('comeback'))).toBe(GAPS);
    expect(slots[GAPS + 1].classList.contains('finale')).toBe(true);
    goOn(fixture);
    for (let gap = 2; gap < GAPS; gap++) {
      expect(el(fixture).querySelector('.gap-count')!.textContent).toContain('of 8');
      solve(fixture);
      goOn(fixture);
    }
    // The second chance: the same kind of gap with another length, and it says so.
    expect(round(fixture).index).toBe(GAPS);
    expect(task(fixture).ruler).toBe(missed.ruler);
    expect(task(fixture).rule).toBe(missed.rule);
    expect(task(fixture).length).not.toBe(missed.length);
    expect(status(fixture)).toContain(en.comebackLead);
    expect(el(fixture).querySelector('.gap-count')!.textContent).toContain('Gap 7 of 8');
    expect(internals(fixture).frame().finale).toBe(false);
    solve(fixture);
    expect(status(fixture)).toBe(en.statusBackWon);
    expect(el(fixture).querySelector('ui-reward-burst')!.textContent).toContain(en.comebackTag);
    goOn(fixture);
    expect(internals(fixture).frame().finale).toBe(true);
    solve(fixture);
    goOn(fixture);
    const page = el(fixture);
    // Seven lines for the seven gaps; the second chance is told on its gap's line.
    expect(page.querySelectorAll('.gap-lines li')).toHaveLength(ROUND_LENGTH);
    expect(page.querySelectorAll('.gap-lines .back.won')).toHaveLength(1);
    expect(page.querySelectorAll('.gap-lines li')[1].querySelector('.back')).not.toBeNull();
    expect(page.querySelectorAll('.gap-lines .tick.first')).toHaveLength(ROUND_LENGTH);
    expect(page.querySelector('.stars')!.getAttribute('aria-label')).toBe('3 of 3 stars');
    // The stars let the second chance count; the history keeps the seven gaps of the round.
    expect(rounds()).toEqual([{ levelId: 'bridge-2', stars: 3, correct: 6, mistakes: 1 }]);
  });

  it('gives two second chances at most, and none for a second chance or the last gap', () => {
    const fixture = setup('bridge-4');
    start(fixture);
    // Three of the six gaps take two cuts: only the first two come back.
    for (let gap = 0; gap < GAPS; gap++) {
      if (gap < 3) missThenMend(fixture);
      else solve(fixture);
      goOn(fixture);
    }
    expect(round(fixture).comebackOf).toEqual([null, null, null, null, null, null, 0, 1, null]);
    expect(el(fixture).querySelectorAll('.slot')).toHaveLength(ROUND_LENGTH + 2);
    // A second chance that takes two cuts again does not come back once more.
    missThenMend(fixture);
    expect(status(fixture)).toBe(en.statusFit);
    goOn(fixture);
    solve(fixture);
    goOn(fixture);
    // Nor does the last gap.
    expect(internals(fixture).frame().finale).toBe(true);
    missThenMend(fixture);
    expect(round(fixture).tasks).toHaveLength(ROUND_LENGTH + 2);
    goOn(fixture);
    const page = el(fixture);
    expect(page.querySelectorAll('.gap-lines li')).toHaveLength(ROUND_LENGTH);
    expect(page.querySelectorAll('.gap-lines .back')).toHaveLength(2);
    expect(page.querySelectorAll('.gap-lines .back.won')).toHaveLength(1);
    // Clean: gaps 4 to 6 and the one won back. Four of seven are two stars.
    expect(page.querySelectorAll('.gap-lines .tick.first')).toHaveLength(4);
    expect(page.querySelector('.stars')!.getAttribute('aria-label')).toBe('2 of 3 stars');
  });

  it('tints the stretch of the log the cut would take, and hides it while a piece flies', () => {
    const fixture = setup('bridge-1');
    start(fixture);
    useTask(fixture, seven);
    const tint = () => el(fixture).querySelector<HTMLElement>('.cut-length')!;
    cutTo(fixture, 4);
    const four = parseFloat(tint().style.width);
    cutTo(fixture, 8);
    expect(parseFloat(tint().style.width)).toBeCloseTo(four * 2, 3);
    expect(tint().textContent).toBe('');
    expect(tint().getAttribute('aria-hidden')).toBe('true');
    expect(tint().classList.contains('is-away')).toBe(false);
    click(fixture, '.chomp');
    expect(tint().classList.contains('is-away')).toBe(true);
    step(fixture, LAND + DROP);
    expect(tint().classList.contains('is-away')).toBe(false);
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
