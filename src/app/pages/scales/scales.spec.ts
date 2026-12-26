import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { LocaleService } from '../../core/locale';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { GameMusic } from '../../shared/game-music';
import { Scales } from './scales';
import { jugAnswer, orderAnswer, type Task } from './scales-levels';
import { startLine, type LineState } from './scales-line';
import { eitherPan, fewestWeights } from './scales-math';
import { scalesTranslations } from './scales-messages';
import { ScalesScores } from './scales-scores';
import { ScalesSounds } from './scales-sounds';
import { recordedRounds } from '../../testing/recorded-rounds';
import { SCALES_MUSIC } from './scales-music';

/** Moves time on in quarter seconds, letting the page and its effects catch up at each step. */
function step(fixture: ComponentFixture<unknown>, ms: number) {
  for (let t = 0; t < ms; t += 250) {
    vi.advanceTimersByTime(Math.min(250, ms - t));
    fixture.detectChanges();
  }
}

const en = scalesTranslations.en;

interface Internals {
  round: WritableSignal<{
    tasks: readonly Task[];
    kinds: readonly string[];
    index: number;
    line: LineState;
  }>;
}

function setup(id: string) {
  TestBed.configureTestingModule({
    imports: [Scales],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(Scales);
  fixture.detectChanges();
  return fixture;
}

const el = (fixture: ComponentFixture<Scales>) => fixture.nativeElement as HTMLElement;
const internals = (fixture: ComponentFixture<Scales>) =>
  fixture.componentInstance as unknown as Internals;
const task = (fixture: ComponentFixture<Scales>) => internals(fixture).round().line.task;

function start(fixture: ComponentFixture<Scales>) {
  el(fixture).querySelector<HTMLButtonElement>('.start-dock button')!.click();
  fixture.detectChanges();
}

/** Puts a known task on the current line. */
function useTask(fixture: ComponentFixture<Scales>, next: Task) {
  internals(fixture).round.update((round) => ({
    ...round,
    tasks: round.tasks.map((item, index) => (index === round.index ? next : item)),
    line: startLine(next),
  }));
  fixture.detectChanges();
}

function click(fixture: ComponentFixture<Scales>, selector: string, text?: string) {
  const buttons = [...el(fixture).querySelectorAll<HTMLButtonElement>(selector)];
  const button = text ? buttons.find((b) => b.textContent!.trim().startsWith(text)) : buttons[0];
  if (!button) throw new Error(`No ${selector} ${text ?? ''}`);
  button.click();
  fixture.detectChanges();
}

const status = (fixture: ComponentFixture<Scales>) =>
  el(fixture).querySelector('.status')!.textContent!.trim();
const hint = (fixture: ComponentFixture<Scales>) =>
  el(fixture).querySelector('.hint')?.textContent?.trim() ?? '';

/** Finishes whatever line is up, right first time. */
function solve(fixture: ComponentFixture<Scales>) {
  const current = task(fixture);
  switch (current.kind) {
    case 'compare': {
      const heavier = current.left.amount > current.right.amount ? 0 : 1;
      if (current.ask === 'claim') {
        const claimed = current.claim === 'left' ? 0 : 1;
        click(fixture, '.pick', claimed === heavier ? en.yes : en.no);
      } else {
        const want = current.ask === 'heavier' ? heavier : 1 - heavier;
        el(fixture).querySelectorAll<HTMLButtonElement>('.pick')[want].click();
        fixture.detectChanges();
      }
      break;
    }
    case 'order': {
      // The winner stays on the pans and meets the next one.
      const put = (index: number) => {
        el(fixture).querySelectorAll<HTMLButtonElement>('.put')[index].click();
        fixture.detectChanges();
      };
      const better = (a: number, b: number) => {
        const [x, y] = [current.things[a].amount, current.things[b].amount];
        return x > y === (current.ask === 'heaviest') ? a : b;
      };
      let winner = 0;
      put(0);
      for (let next = 1; next < current.things.length; next++) {
        put(next);
        const loser = better(winner, next) === winner ? next : winner;
        winner = better(winner, next);
        if (next < current.things.length - 1) put(loser);
      }
      expect(winner).toBe(orderAnswer(current));
      el(fixture).querySelectorAll<HTMLButtonElement>('.choose')[winner].click();
      fixture.detectChanges();
      break;
    }
    case 'balance':
      if (current.either) {
        const way = eitherPan(current.need, current.sizes)!;
        const pans = [...el(fixture).querySelectorAll('.pan')];
        const mine = pans[current.side === 'left' ? 0 : 1];
        const other = pans[current.side === 'left' ? 1 : 0];
        for (const [pan, sizes] of [
          [mine, way.mine],
          [other, way.across],
        ] as const)
          for (const size of sizes) {
            pan.querySelectorAll<HTMLButtonElement>('.lay')[current.sizes.indexOf(size)].click();
            fixture.detectChanges();
          }
        click(fixture, '.weigh');
        break;
      }
      for (const size of fewestWeights(current.need, current.sizes)!) {
        const index = current.sizes.indexOf(size);
        el(fixture).querySelectorAll<HTMLButtonElement>('.weight-button')[index].click();
        fixture.detectChanges();
      }
      click(fixture, '.weigh');
      break;
    case 'pour':
      for (const jug of fewestWeights(current.target, current.jugs)!) {
        el(fixture)
          .querySelectorAll<HTMLButtonElement>('.jug-button')
          [current.jugs.indexOf(jug)].click();
        fixture.detectChanges();
      }
      click(fixture, '.done-pour');
      break;
    default: {
      const answer =
        current.kind === 'dial'
          ? current.amount
          : current.kind === 'jug'
            ? jugAnswer(current)
            : current.answer;
      for (const digit of String(answer)) click(fixture, '.pad-key', digit);
      click(fixture, '.pad-key.check');
    }
  }
}

const pumpkin: Task = {
  kind: 'balance',
  unit: 'kg',
  left: [{ kind: 'item', item: 'pumpkin', amount: 7 }],
  right: [],
  side: 'right',
  sizes: [10, 5, 2, 1],
  need: 7,
  item: 'pumpkin',
  equation: false,
};

describe('The Giant’s Scales', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('opens on the level card with the film, the feast table and the timer choice', () => {
    const fixture = setup('scales-3');
    const page = el(fixture);
    expect(page.querySelectorAll('.ui-level')).toHaveLength(20);
    expect(page.querySelector('.ui-level[aria-current="page"]')!.textContent!.trim()).toBe('4');
    expect(page.querySelector('app-scales-demo')).not.toBeNull();
    expect(page.querySelectorAll('.plate')).toHaveLength(20);
    expect(page.querySelectorAll('.ui-pace-card input')).toHaveLength(4);
  });

  it.each([16, 17, 18, 19, 20])('cooks a whole round of level %i right first time', (level) => {
    const fixture = setup(`scales-${level}`);
    start(fixture);
    for (let line = 0; line < 7; line++) {
      solve(fixture);
      expect(status(fixture)).toBe(en.statusCookedFirst);
      click(fixture, '.after-cook .button');
    }
    expect(el(fixture).querySelectorAll('.star.earned')).toHaveLength(3);
    expect(el(fixture).querySelector('.dish-line')!.textContent).toContain(
      en[`dish${level}` as keyof typeof en],
    );
  });

  it('lets two things on the pans at a time and asks only when enough were weighed', () => {
    const fixture = setup('scales-16');
    start(fixture);
    useTask(fixture, {
      kind: 'order',
      unit: 'kg',
      things: [
        { kind: 'item', item: 'honey', amount: 2 },
        { kind: 'item', item: 'rock', amount: 7 },
        { kind: 'item', item: 'pumpkin', amount: 9 },
      ],
      ask: 'heaviest',
    });
    const put = (n: number) => {
      el(fixture).querySelectorAll<HTMLButtonElement>('.put')[n].click();
      fixture.detectChanges();
    };
    const choices = () => [...el(fixture).querySelectorAll<HTMLButtonElement>('.choose')];
    put(0);
    put(1);
    expect(el(fixture).querySelectorAll<HTMLButtonElement>('.put')[2].disabled).toBe(true);
    expect(choices().every((button) => button.disabled)).toBe(true);
    expect(status(fixture)).toBe(en.statusSwap);
    put(0);
    put(2);
    expect(status(fixture)).toBe(en.statusKnow);
    // A wrong pick gets the rule, not the answer.
    choices()[1].click();
    fixture.detectChanges();
    expect(hint(fixture)).toContain(en.helpHeaviest);
    expect(hint(fixture)).not.toContain(en.pumpkin);
    choices()[2].click();
    fixture.detectChanges();
    expect(status(fixture)).toBe(en.statusCooked);
  });

  it('moves a weight from one pan to the other', () => {
    const fixture = setup('scales-20');
    start(fixture);
    useTask(fixture, { ...pumpkin, need: 2, sizes: [3, 1], either: true });
    const lay = (n: number) => {
      el(fixture).querySelectorAll<HTMLButtonElement>('.lay')[n].click();
      fixture.detectChanges();
    };
    const pressed = () =>
      [...el(fixture).querySelectorAll('.lay')].map((b) => b.getAttribute('aria-pressed'));
    lay(0);
    expect(pressed()).toEqual(['true', 'false', 'false', 'false']);
    lay(2);
    expect(pressed()).toEqual(['false', 'false', 'true', 'false']);
    lay(2);
    expect(pressed()).toEqual(['false', 'false', 'false', 'false']);
  });

  it('balances a pumpkin with weights and cooks it, with the fewest-weights bonus', () => {
    const fixture = setup('scales-3');
    start(fixture);
    useTask(fixture, pumpkin);
    expect(el(fixture).querySelector('.recipe-chip')!.textContent).toContain('7');
    click(fixture, '.weight-button', '5');
    click(fixture, '.weight-button', '2');
    expect(status(fixture)).toBe(en.statusHeld);
    click(fixture, '.weigh');
    expect(status(fixture)).toBe(en.statusCookedFirst);
    expect(el(fixture).querySelector('ui-reward-burst')!.textContent).toContain(en.fewestBonus);
  });

  it('tips the beam after a wrong weigh and says which side, never how much', () => {
    const fixture = setup('scales-3');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(ScalesSounds), 'play');
    start(fixture);
    useTask(fixture, pumpkin);
    click(fixture, '.weight-button', '5');
    click(fixture, '.weigh');
    expect(hint(fixture)).toContain(en.helpLeftDown);
    // The beam creaks over: a wooden sound, never a buzzer.
    expect(sounds).toHaveBeenLastCalledWith('creak');
    expect(hint(fixture)).not.toMatch(/\d/);
    click(fixture, '.pan-chip');
    click(fixture, '.weight-button', '10');
    click(fixture, '.weigh');
    expect(hint(fixture)).toContain(en.helpRightDown);
  });

  it('reads a dial and asks to count the marks after a wrong number', () => {
    const fixture = setup('scales-4');
    start(fixture);
    useTask(fixture, {
      kind: 'dial',
      unit: 'kg',
      dial: { max: 10, step: 1, label: 5 },
      amount: 3,
      item: 'melon',
    });
    click(fixture, '.pad-key', '7');
    click(fixture, '.pad-key.check');
    expect(hint(fixture)).toContain(en.helpMisread);
    expect(hint(fixture)).not.toContain('3');
    click(fixture, '.pad-key', '4');
    click(fixture, '.pad-key.check');
    expect(hint(fixture)).toContain(en.helpNearMark);
    expect(hint(fixture)).not.toMatch(/\d/);
    click(fixture, '.pad-key', '3');
    click(fixture, '.pad-key.check');
    expect(status(fixture)).toBe(en.statusCooked);
  });

  it('writes the equation with a gap and fills it once the scale is level', () => {
    const fixture = setup('scales-7');
    start(fixture);
    useTask(fixture, {
      kind: 'balance',
      unit: 'kg',
      left: [{ kind: 'weight', amount: 7 }],
      right: [
        { kind: 'weight', amount: 4 },
        { kind: 'weight', amount: 5 },
      ],
      side: 'left',
      sizes: [5, 2, 1],
      need: 2,
      item: 'salt',
      equation: true,
    });
    expect(el(fixture).querySelector('.equation')!.textContent).toContain('7 + □ = 4 + 5');
    expect(el(fixture).querySelector('.totals')).toBeNull();
    // "= means the answer comes next": the pan gets 4 + 5 and forgets the 7 already on it.
    click(fixture, '.weight-button', '5');
    click(fixture, '.weight-button', '2');
    click(fixture, '.weight-button', '2');
    click(fixture, '.weigh');
    expect(hint(fixture)).toContain(en.helpSameAsPan);
    expect(hint(fixture)).not.toMatch(/\d/);
    for (let k = 0; k < 3; k++) click(fixture, '.pan-chip');
    click(fixture, '.weight-button', '2');
    click(fixture, '.weigh');
    expect(el(fixture).querySelector('.equation')!.textContent).toContain('7 + 2 = 4 + 5');
    // Both sides weigh the same, and the equation says so.
    expect(el(fixture).querySelector('.totals')!.textContent).toContain('9 kg = 9 kg');
  });

  it('swaps a wrong mystery box for a weight and lets the tilt answer', () => {
    const fixture = setup('scales-8');
    start(fixture);
    useTask(fixture, {
      kind: 'missing',
      unit: 'kg',
      left: [
        { kind: 'mystery', amount: 9 },
        { kind: 'weight', amount: 6 },
      ],
      right: [{ kind: 'weight', amount: 15 }],
      answer: 9,
    });
    expect(el(fixture).querySelector('.equation')!.textContent).toContain('□ + 6 = 15');
    click(fixture, '.pad-key', '5');
    click(fixture, '.pad-key.check');
    expect(hint(fixture)).toContain(en.helpRightDown);
    // The other side's total, as if "=" meant "the answer comes next".
    click(fixture, '.pad-key', '1');
    click(fixture, '.pad-key', '5');
    click(fixture, '.pad-key.check');
    expect(hint(fixture)).toContain(en.helpSameAs);
    click(fixture, '.pad-key', '9');
    click(fixture, '.pad-key.check');
    expect(el(fixture).querySelector('.equation')!.textContent).toContain('9 + 6 = 15');
  });

  it('pours to the line and says when it went over', () => {
    const fixture = setup('scales-10');
    start(fixture);
    useTask(fixture, {
      kind: 'pour',
      unit: 'l',
      target: 1500,
      jugs: [1000, 500],
      capacity: 3000,
      item: 'milk',
    });
    click(fixture, '.jug-button');
    click(fixture, '.jug-button');
    click(fixture, '.done-pour');
    expect(hint(fixture)).toContain(en.helpOver);
    click(fixture, '.pour-row .button.secondary');
    click(fixture, '.jug-button');
    el(fixture).querySelectorAll<HTMLButtonElement>('.jug-button')[1].click();
    fixture.detectChanges();
    click(fixture, '.done-pour');
    expect(status(fixture)).toBe(en.statusCooked);
  });

  it('writes half litres with ½ for the recipe and the jugs', () => {
    const fixture = setup('scales-10');
    TestBed.inject(LocaleService).select('de');
    start(fixture);
    useTask(fixture, {
      kind: 'pour',
      unit: 'l',
      target: 1500,
      jugs: [1000, 500],
      capacity: 3000,
      item: 'milk',
    });
    expect(el(fixture).querySelector('.recipe-chip')!.textContent).toContain('1½ l');
    expect(el(fixture).querySelectorAll('.jug-button')[1].textContent).toContain('½ l');
    TestBed.inject(LocaleService).select('en');
  });

  it('asks which is heavier and hints with the rule after a wrong pick', () => {
    const fixture = setup('scales-1');
    start(fixture);
    useTask(fixture, {
      kind: 'compare',
      unit: 'kg',
      left: { kind: 'item', item: 'pillow', amount: 1 },
      right: { kind: 'item', item: 'rock', amount: 7 },
      ask: 'heavier',
      claim: 'left',
      labelled: false,
    });
    expect(status(fixture)).toBe(en.askHeavier);
    click(fixture, '.pick', en.pillow);
    expect(hint(fixture)).toContain(en.helpHeavier);
    click(fixture, '.pick', en.rock);
    expect(status(fixture)).toBe(en.statusCooked);
  });

  it('cooks a whole round, puts the dish on the feast table and warms the egg', () => {
    const rounds = recordedRounds();
    const play = vi.spyOn(GameMusic.prototype, 'play');
    const intensity = vi.spyOn(GameMusic.prototype, 'intensity');
    const win = vi.spyOn(GameMusic.prototype, 'win');
    const fixture = setup('scales-5');
    expect(play).toHaveBeenLastCalledWith(SCALES_MUSIC, 0);
    const warm = vi.spyOn(TestBed.inject(HatcheryStore), 'warm');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(ScalesSounds), 'play');
    start(fixture);
    expect(play).toHaveBeenLastCalledWith(SCALES_MUSIC, 1);
    for (let line = 0; line < 7; line++) {
      solve(fixture);
      click(fixture, '.after-cook .button');
    }
    const page = el(fixture);
    expect(page.querySelector('.outcome')).not.toBeNull();
    expect(page.querySelectorAll('.recipe-lines li')).toHaveLength(7);
    expect(page.querySelector('.stars')!.getAttribute('aria-label')).toBe('3 of 3 stars');
    expect(warm).toHaveBeenCalledExactlyOnceWith(15);
    expect(TestBed.inject(ScalesScores).table()[4]).toBe(true);
    expect(rounds()).toEqual([{ levelId: 'scales-5', stars: 3, correct: 7, mistakes: 0 }]);
    expect(page.querySelector('.dish-line')!.textContent).toContain(en.dish5);
    // A hearty streak and the feast turn the band up; the end is the three-star fanfare.
    expect(intensity).toHaveBeenCalledWith(2);
    expect(sounds).toHaveBeenCalledWith('trumpet', 0, expect.any(Number));
    expect(sounds).toHaveBeenCalledWith('feast');
    expect(win).toHaveBeenCalledOnce();
    expect(win).toHaveBeenCalledWith(3);
    expect(sounds).toHaveBeenCalledWith('dish', 0, expect.any(Number));
  });

  it('brings a missed line back with new numbers before the feast, without costing a star', () => {
    const rounds = recordedRounds();
    const fixture = setup('scales-3');
    start(fixture);
    useTask(fixture, pumpkin);
    click(fixture, '.weight-button', '5');
    click(fixture, '.weigh');
    click(fixture, '.weight-button', '2');
    click(fixture, '.weigh');
    expect(status(fixture)).toBe(en.statusCooked);
    const round = internals(fixture).round();
    expect(round.kinds).toEqual(['line', 'line', 'line', 'again', 'line', 'line', 'line', 'line']);
    const again = round.tasks[3];
    expect(again.kind === 'balance' && again.unit === 'kg' && !again.equation).toBe(true);
    expect(again).not.toEqual(pumpkin);
    const page = el(fixture);
    expect(page.querySelector('ui-reward-burst')!.textContent).toContain(en.againTag);
    expect(page.querySelectorAll('.slot')).toHaveLength(8);
    expect(page.querySelectorAll('.slot.again')).toHaveLength(1);
    click(fixture, '.after-cook .button');
    for (let line = 1; line < 8; line++) {
      if (line === 3)
        expect(page.querySelector('.line-count')!.textContent).toContain(en.againLine);
      solve(fixture);
      click(fixture, '.after-cook .button');
    }
    expect(page.querySelectorAll('.recipe-lines li')).toHaveLength(8);
    expect(page.querySelectorAll('.recipe-lines .again-mark')).toHaveLength(1);
    // Six of the seven recipe lines right first time: the comeback line is practice, not a star.
    expect(page.querySelector('.stars')!.getAttribute('aria-label')).toBe('3 of 3 stars');
    expect(rounds()).toEqual([{ levelId: 'scales-3', stars: 3, correct: 6, mistakes: 1 }]);
  });

  it('adds a "same on both sides" line after two "=" slips', () => {
    const fixture = setup('scales-8');
    start(fixture);
    useTask(fixture, {
      kind: 'missing',
      unit: 'kg',
      left: [
        { kind: 'mystery', amount: 9 },
        { kind: 'weight', amount: 6 },
      ],
      right: [{ kind: 'weight', amount: 15 }],
      answer: 9,
    });
    for (const wrong of ['15', '21']) {
      for (const digit of wrong) click(fixture, '.pad-key', digit);
      click(fixture, '.pad-key.check');
      expect(hint(fixture)).toContain(en.helpSameAs);
    }
    expect(internals(fixture).round().kinds.slice(0, 2)).toEqual(['line', 'same']);
    click(fixture, '.pad-key', '9');
    click(fixture, '.pad-key.check');
    click(fixture, '.after-cook .button');
    expect(el(fixture).querySelector('.line-count')!.textContent).toContain(en.sameLine);
    expect(task(fixture).kind).toBe('missing');
  });

  it('serves the master scale as the feast to a child with three stars on the level', () => {
    localStorage.setItem(
      'feenland.progress',
      JSON.stringify({
        version: 1,
        mastered: ['scales-6'],
        chapters: [],
        explored: [],
        stars: { 'scales-6': 3 },
      }),
    );
    const feast = internals(setup('scales-6')).round().tasks.at(-1)!;
    expect(feast.kind === 'dial' && feast.dial).toEqual({ max: 2000, step: 200, label: 1000 });
  });

  it('has no time track without a timer', () => {
    const fixture = setup('scales-3');
    start(fixture);
    expect(el(fixture).querySelector('ui-time-track')).toBeNull();
  });

  it('runs the soup timer and lets it bubble over without stopping the line', () => {
    localStorage.setItem('feenland.scales-pace.v1', 'fast');
    const hurry = vi.spyOn(GameMusic.prototype, 'hurry');
    const fixture = setup('scales-3');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(ScalesSounds), 'play');
    start(fixture);
    useTask(fixture, pumpkin);
    expect(el(fixture).querySelector('ui-time-track')).not.toBeNull();
    step(fixture, 40_000);
    fixture.detectChanges();
    expect(status(fixture)).toBe(en.bubbled);
    expect(el(fixture).querySelector('ui-time-track[data-state="over"]')).not.toBeNull();
    expect(hurry).toHaveBeenCalledWith(true);
    expect(hurry).toHaveBeenLastCalledWith(false);
    expect(sounds).toHaveBeenCalledWith('bubble');
    solve(fixture);
    expect(el(fixture).querySelector('ui-reward-burst')!.textContent).not.toContain(en.inTimeBonus);
  });
});
