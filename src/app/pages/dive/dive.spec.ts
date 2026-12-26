import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { DeepDive } from './dive';
import { diveStage, diveStages } from './dive-levels';
import { diveTranslations } from './dive-messages';
import { depthY, layoutFor } from './dive-layout';
import {
  fewestStrokes,
  guestsOf,
  nearestHold,
  nearestTo,
  startWork,
  typedAnswer,
  type Task,
  type Work,
} from './dive-tasks';

const en = diveTranslations.en;

interface Round extends Work {
  readonly tasks: readonly Task[];
  readonly index: number;
  readonly slips: number;
  readonly busy: boolean;
  readonly complete: boolean;
  readonly score: number;
  readonly bubbles: number;
  readonly gone: boolean;
  readonly results: readonly boolean[];
}
interface Internals {
  round: WritableSignal<Round>;
  task(): Task;
  stars(): number;
  nextTap(): string | null;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.dive-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [DeepDive],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(DeepDive);
  fixture.detectChanges();
  const page = fixture.nativeElement as HTMLElement;
  const game = fixture.componentInstance as unknown as Internals;
  const all = (selector: string) => [...page.querySelectorAll<HTMLButtonElement>(selector)];
  const text = (selector: string) => page.querySelector(selector)?.textContent?.trim() ?? '';
  const wait = async (ms: number) => {
    for (let t = 0; t < ms; t += 250) {
      vi.advanceTimersByTime(250);
      fixture.detectChanges();
      // Angular takes that many changes for an endless loop unless the browser gets a turn.
      await Promise.resolve();
    }
  };
  const click = (selector: string, index = 0) => {
    const button = all(selector)[index];
    if (!button) throw new Error(`No ${selector} ${index}`);
    button.click();
    vi.advanceTimersByTime(20);
    fixture.detectChanges();
  };
  const press = (key: string) => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    fixture.detectChanges();
  };
  /** Puts another dive into the turn that is on screen. */
  const deal = (task: Task) => {
    game.round.update((round) => ({
      ...round,
      ...startWork(task),
      tasks: round.tasks.map((one, index) => (index === round.index ? task : one)),
    }));
    fixture.detectChanges();
  };
  const type = (n: number) => [...`${n}`, 'Enter'].forEach(press);
  const steerTo = (goal: number) => {
    for (let n = 0; n < 60 && game.round().hold < goal - 1e-6; n++) press('ArrowDown');
    for (let n = 0; n < 60 && game.round().hold > goal + 1e-6; n++) press('ArrowUp');
  };
  /** The next right thing to do. */
  const right = () => {
    const task = game.task();
    const { hold, placed } = game.round();
    switch (task.kind) {
      case 'read':
      case 'map':
      case 'way':
        return type(typedAnswer(task));
      case 'visit':
        return click(
          '.animal',
          guestsOf(task).find((n) => !placed.includes(n))!,
        );
      case 'near':
        return click('.station', task.stations!.indexOf(nearestTo(task.at, task.unit!)));
      case 'order': {
        const left = task.depths!.filter((_, n) => !placed.includes(n));
        return click('.animal', task.depths!.indexOf(Math.min(...left)));
      }
      case 'pumps': {
        const units = task.units!;
        // Down in the first row, up in the second.
        const strokes = units.flatMap((unit, n) => [
          { by: unit, at: n },
          { by: -unit, at: units.length + n },
        ]);
        const after = (by: number) => fewestStrokes(task.at - hold - by, units);
        const best = strokes
          .filter(({ by }) => hold + by >= 0)
          .sort((a, b) => after(a.by) - after(b.by))[0]!;
        return click('.pump', best.at);
      }
      default:
        steerTo(nearestHold(task, task.at));
        return click('.stop');
    }
  };
  const slip = async () => {
    const task = game.task();
    if (task.kind === 'read' || task.kind === 'map' || task.kind === 'way')
      type(typedAnswer(task) + 1);
    else if (task.kind === 'visit')
      click(
        '.animal',
        task.depths!.findIndex((_, n) => !guestsOf(task).includes(n)),
      );
    else if (task.kind === 'near')
      click(
        '.station',
        task.stations!.findIndex((one) => one !== nearestTo(task.at, task.unit!)),
      );
    else if (task.kind === 'order')
      click('.animal', task.depths!.indexOf(Math.max(...task.depths!)));
    else if (task.kind === 'pumps') {
      const small = task.units!.length - 1;
      // To and fro until the air is gone.
      for (let n = 0; n < task.air!; n++)
        click('.pump', (task.start === 0) === (n % 2 === 0) ? small : small * 2 + 1);
    } else {
      steerTo(task.at > (task.rope.from + task.rope.to) / 2 ? task.rope.from : task.rope.to);
      click('.stop');
    }
    expect(game.round().slips).toBe(1);
  };
  const solve = async () => {
    for (let n = 0; n < 40 && !game.round().solved; n++) {
      if (game.round().busy) await wait(250);
      else right();
    }
  };
  /** Plays the whole round, with a slip in the turns named. */
  const playOut = async (slips: readonly number[] = []) => {
    const start = game.round().index;
    for (let turn = start; turn < 12 && !game.round().complete; turn++) {
      if (slips.includes(turn)) {
        await slip();
        await wait(1000);
      }
      await solve();
      click('.after .primary');
    }
  };
  const begin = () => click('.start-dock .button');
  return {
    page,
    game,
    all,
    text,
    wait,
    click,
    press,
    deal,
    type,
    steerTo,
    right,
    slip,
    solve,
    playOut,
    begin,
    refresh: () => fixture.detectChanges(),
  };
}
describe('the Deep Dive', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(diveStages.map(({ stage }) => stage))(
    'level %i: a round without a slip ends with three stars and its animal in the logbook',
    async (stage) => {
      const rounds = recordedRounds();
      const sea = setup(`dive-${stage}`);
      expect(sea.all('.find.mine')).toHaveLength(0);
      sea.begin();
      await sea.playOut();
      const { turns } = diveStage(`dive-${stage}`)!;
      expect(sea.game.round().complete).toBe(true);
      expect(sea.game.stars()).toBe(3);
      // Ten for the dive and ten for the first try, and the last one twice.
      expect(sea.game.round().score).toBe((turns.length + 1) * 20);
      expect(sea.page.querySelector('.outcome')?.textContent).toContain('is in your logbook.');
      expect(JSON.parse(localStorage.getItem('feenland.dive.v1')!).creatures).toHaveLength(1);
      expect(rounds()).toHaveLength(1);
      expect(rounds()[0]).toMatchObject({
        levelId: `dive-${stage}`,
        stars: 3,
        correct: turns.length,
        mistakes: 0,
      });
    },
  );

  it('wipes a wrong number and says how to count, never how much', async () => {
    const sea = setup('dive-4');
    sea.begin();
    const rope = { from: 3000, to: 4000, tick: 100, named: 500 };
    sea.deal({ kind: 'read', at: 3400, sea: 10000, rope });
    expect(sea.text('.tag')).toBe('? m');
    sea.type(3040);
    expect(sea.text('.hint')).toContain(en.helpMarks);
    expect(sea.text('.hint')).not.toContain('3');
    expect(sea.text('.typed')).toBe('?');
    await sea.wait(1000);
    sea.type(3400);
    expect(sea.text('.tag')).toContain('3,400');
    expect(sea.game.round().results).toEqual([false]);
  });

  it('steers with the finger, the arrows, the buttons and the slider itself', () => {
    const sea = setup('dive-5');
    sea.begin();
    const rope = { from: 3000, to: 4000, tick: 100, named: 500 };
    sea.deal({ kind: 'steer', at: 3400, sea: 10000, rope });
    const water = sea.page.querySelector<HTMLElement>('.steering')!;
    const top = parseFloat(water.style.top);
    water.getBoundingClientRect = () => ({ top, height: 300 }) as DOMRect;
    const point = (type: string, clientY: number) => {
      water.dispatchEvent(new MouseEvent(type, { clientY, bubbles: true }));
      sea.refresh();
    };
    const at = layoutFor(0, 0);
    point('pointerdown', depthY(at, rope, 3710));
    expect(sea.game.round().hold).toBe(3700);
    point('pointermove', depthY(at, rope, 3180));
    expect(sea.game.round().hold).toBe(3200);
    point('pointerup', 0);
    point('pointermove', depthY(at, rope, 3900));
    expect(sea.game.round().hold).toBe(3200);
    // Down is deeper.
    sea.press('ArrowDown');
    expect(sea.game.round().hold).toBe(3300);
    const slider = sea.page.querySelector<HTMLInputElement>('.handle input')!;
    expect(slider.getAttribute('aria-valuetext')).toBe('mark 3 of 10');
    slider.value = '5';
    slider.dispatchEvent(new Event('input'));
    sea.refresh();
    expect(sea.game.round().hold).toBe(3500);
    sea.click('.nudge', 0);
    expect(sea.game.round().hold).toBe(3400);
    sea.press('Enter');
    expect(sea.game.round().solved).toBe(true);
    expect(sea.page.querySelector('.steering')).toBe(null);
  });

  it('starts again with fresh air when the pumps have used it up', async () => {
    const sea = setup('dive-8');
    sea.begin();
    const rope = { from: 0, to: 1000, tick: 100, named: 500 };
    sea.deal({ kind: 'pumps', at: 190, start: 0, units: [100, 10], air: 5, sea: 1000, rope });
    for (let n = 0; n < 5; n++) sea.click('.pump', 1);
    expect(sea.game.round()).toMatchObject({ hold: 50, strokes: 5, busy: true });
    expect(sea.text('.hint')).toContain(en.helpClever);
    await sea.wait(1000);
    expect(sea.game.round()).toMatchObject({ hold: 0, strokes: 0, busy: false });
    // Up is shut at the surface.
    expect(sea.all('.pump')[2]!.disabled).toBe(true);
    for (const n of [0, 0, 3]) sea.click('.pump', n);
    expect(sea.game.round()).toMatchObject({ solved: true, strokes: 3 });
  });

  it('shows the middle of a rope without marks after a slip, and takes a close guess', async () => {
    const sea = setup('dive-14');
    sea.begin();
    const rope = { from: 0, to: 1000, tick: 0, named: 1000 };
    sea.deal({ kind: 'guess', at: 700, sea: 1000, rope });
    expect(sea.all('.mark')).toHaveLength(2);
    sea.steerTo(300);
    sea.press('Enter');
    expect(sea.all('.mark')).toHaveLength(3);
    await sea.wait(1000);
    sea.steerTo(740);
    sea.press('Enter');
    expect(sea.game.round().solved).toBe(true);
  });

  it('brings the animals home from the surface down, the last one by itself', async () => {
    const sea = setup('dive-13');
    sea.begin();
    const rope = { from: 0, to: 10000, tick: 1000, named: 5000 };
    sea.deal({ kind: 'order', at: 4709, sea: 10000, rope, depths: [4709, 4079, 4097] });
    sea.press('1');
    expect(sea.text('.hint')).toContain(en.helpOrder);
    await sea.wait(1000);
    sea.press('2');
    expect(sea.all('.animal')[1]!.disabled).toBe(true);
    expect(sea.all('.name.home')).toHaveLength(1);
    sea.press('3');
    expect(sea.game.round().solved).toBe(true);
    expect(sea.text('.sum')).toBe('4,079 < 4,097 < 4,709');
  });

  it('asks how far it still is, and tells the way from the depth of the station', async () => {
    const sea = setup('dive-19');
    sea.begin();
    const rope = { from: 2500, to: 3500, tick: 100, named: 500 };
    sea.deal({ kind: 'way', at: 3400, start: 2700, sea: 10000, rope });
    expect(sea.text('.way')).toBe('? m');
    expect(sea.text('.mark.wanted')).toBe('3,400');
    expect(sea.text('.tag')).toContain('2,700');
    sea.type(3400);
    expect(sea.text('.hint')).toContain(en.helpStation);
    await sea.wait(1000);
    sea.type(700);
    expect(sea.text('.way')).toContain('700');
    expect(sea.text('.sum')).toBe('3,400 − 2,700 = 700');
  });

  it('finds all the guests of a station, and shows the middles after a slip', async () => {
    const sea = setup('dive-20');
    sea.begin();
    const rope = { from: 2000, to: 4000, tick: 1000, named: 1000 };
    const depths = [3700, 2600, 2400, 3300];
    sea.deal({ kind: 'visit', at: 3000, unit: 1000, sea: 10000, rope, depths });
    expect(sea.all('.mark')).toHaveLength(3);
    sea.press('1');
    expect(sea.text('.hint')).toContain(en.helpVisit);
    expect(sea.all('.mark')).toHaveLength(5);
    await sea.wait(1000);
    sea.press('2');
    expect(sea.game.round().solved).toBe(false);
    expect(sea.all('.name.home')).toHaveLength(1);
    sea.press('4');
    expect(sea.game.round().solved).toBe(true);
    expect(sea.all('.name.home')).toHaveLength(2);
    expect(sea.text('.sum')).toBe('2,600 · 3,300 ≈ 3,000');
  });

  it('takes a piece of more than nine apart after a slip', async () => {
    const sea = setup('dive-18');
    sea.begin();
    const rope = { from: 0, to: 1000, tick: 100, named: 500 };
    const parts = [{ unit: 10, n: 14 } as const, { unit: 100, n: 3 } as const];
    sea.deal({ kind: 'map', at: 440, sea: 1000, rope, parts });
    expect(sea.all('.chart li').map((one) => one.textContent)).toEqual(['14 tens', '3 hundreds']);
    sea.type(314);
    expect(sea.all('.chart li')).toHaveLength(3);
    await sea.wait(1000);
    sea.type(440);
    expect(sea.game.round().solved).toBe(true);
  });

  it('brings a missed kind back once, before the last dive', async () => {
    const sea = setup('dive-3');
    sea.begin();
    await sea.playOut([0]);
    const { results } = sea.game.round();
    expect(results).toHaveLength(diveStages[2]!.turns.length + 1);
    expect(sea.game.stars()).toBe(3);
  });

  it('leaves Enter to the button that has the focus while a number is typed', () => {
    const sea = setup('dive-1');
    sea.begin();
    /** Whether the button keeps its own Enter. */
    const enterOn = (selector: string) =>
      sea.page
        .querySelector(selector)!
        .dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
        );
    document.body.append(sea.page);
    ['2', '1'].forEach(sea.press);
    expect(enterOn('.hud button:last-of-type')).toBe(true);
    sea.press('Tab');
    expect(enterOn('app-dive-desk button')).toBe(true);
    expect(sea.text('.typed')).toBe('21');
    expect(sea.game.round().slips).toBe(0);
    // Straight after a digit, Enter on the pad sends the number.
    sea.press('Backspace');
    sea.press('0');
    expect(enterOn('app-dive-desk button')).toBe(false);
    expect(sea.game.round().slips).toBe(1);
  });

  it('keeps the bonus while the bubble burns, and never takes a star for it', async () => {
    const sea = setup('dive-2', 'normal');
    sea.begin();
    expect(sea.page.querySelector('ui-time-track')).toBeTruthy();
    await sea.solve();
    expect(sea.game.round()).toMatchObject({ bubbles: 1, score: 35 });
    sea.click('.after .primary');
    await sea.wait(50_000);
    expect(sea.game.round().gone).toBe(true);
    await sea.solve();
    expect(sea.game.round()).toMatchObject({ bubbles: 1, score: 55, results: [true, true] });
  });

  it('lights a spark for every dive before the bubble is out, and the bonus grows with them', async () => {
    const sea = setup('dive-2', 'normal');
    const lit = () => sea.page.querySelectorAll('ui-time-track .chain .lit').length;
    sea.begin();
    expect(lit()).toBe(0);
    await sea.solve();
    sea.click('.after .primary');
    expect(lit()).toBe(1);
    expect(sea.page.querySelector('ui-time-track .prize')!.textContent).toContain('+20');
    await sea.solve();
    expect(sea.game.round().score).toBe(35 + 40);
    sea.click('.after .primary');
    await sea.wait(50_000);
    await sea.solve();
    expect(sea.game.round().score).toBe(35 + 40 + 20);
    sea.click('.after .primary');
    expect(lit()).toBe(0);
  });

  it('waits with the bubble and the next dive while the film is open', async () => {
    const sea = setup('dive-2', 'fast');
    sea.begin();
    await sea.solve();
    sea.click('ui-play-bar .help');
    await sea.wait(20_000);
    expect(sea.game.round().index).toBe(0);
    sea.click('ui-coach-dialog .primary');
    await sea.wait(500);
    expect(sea.game.round().index).toBe(1);
  });

  it('goes on to the next dive by itself', async () => {
    const sea = setup('dive-2');
    sea.begin();
    await sea.solve();
    await sea.wait(12_000);
    expect(sea.game.round().index).toBe(1);
  });

  it('shows a child where to tap, and stops once it knows', async () => {
    const sea = setup('dive-2');
    sea.begin();
    expect(sea.game.nextTap()).toBe('desk');
    for (let n = 0; n < 3; n++) {
      await sea.solve();
      sea.click('.after .primary');
    }
    expect(sea.game.nextTap()).toBe(null);
    await sea.wait(7500);
    expect(sea.game.nextTap()).toBe('desk');
  });
});
