import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { PenguinFerry } from './ferry';
import { ferryStage, ferryStages } from './ferry-levels';
import { ferryTranslations } from './ferry-messages';
import { answerTo, fits, fitsDocks, type Ask, type Task } from './ferry-tasks';

const en = ferryTranslations.en;

interface Round {
  readonly tasks: readonly Task[];
  readonly index: number;
  readonly sent: readonly number[];
  readonly answered: Readonly<Record<string, number>>;
  readonly slips: number;
  readonly busy: boolean;
  readonly solved: boolean;
  readonly complete: boolean;
  readonly score: number;
  readonly shells: number;
  readonly gone: boolean;
  readonly results: readonly boolean[];
}
interface Internals {
  round: WritableSignal<Round>;
  task(): Task;
  ask(): Ask;
  stars(): number;
  nextTap(): string | null;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.ferry-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [PenguinFerry],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(PenguinFerry);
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
  const left = () => game.task().n - game.round().sent.reduce((sum, one) => sum + one, 0);
  /** Puts other numbers into the turn that is on screen. */
  const deal = (task: Task) => {
    game.round.update((round) => ({
      ...round,
      tasks: round.tasks.map((one, index) => (index === round.index ? task : one)),
    }));
    fixture.detectChanges();
  };
  /** One right move, whatever is asked. */
  const right = () => {
    const task = game.task();
    const ask = game.ask();
    const answer = answerTo(task, ask);
    if (ask === 'call') click(left() >= answerSeats(task) ? '.call' : '.stay');
    else if (ask === 'send' && 'boats' in task) {
      const next = task.boats.findIndex(
        (seats) =>
          seats <= left() &&
          (task.kind === 'fleet' && task.docks
            ? fitsDocks(left() - seats, task.boats, task.docks - game.round().sent.length - 1)
            : fits(left() - seats, task.boats)),
      );
      click('app-ferry-desk .boat', next);
    } else if (ask === 'ferry' && 'boats' in task)
      click('app-ferry-desk .boat', task.boats.indexOf(answer));
    else if (ask === 'count') [...`${answer}`, 'Enter'].forEach(press);
    else
      click(
        '.number',
        all('.number').findIndex((one) => one.textContent?.trim() === `${answer}`),
      );
  };
  const slip = () => {
    const task = game.task();
    switch (game.ask()) {
      case 'call':
        return click('.stay');
      case 'send':
        // Twice stuck: the first time is free.
        return null;
      case 'ferry':
        return click(
          'app-ferry-desk .boat',
          'boats' in task ? task.boats.findIndex((one) => one !== answerTo(task, 'ferry')) : 0,
        );
      case 'count':
        return ['1', 'Enter'].forEach(press);
      default:
        return click('.number', answerTo(task, game.ask()) >= 5 ? 0 : 9);
    }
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
        slip();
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
    left,
    deal,
    right,
    slip,
    solve,
    playOut,
    begin,
  };
}
const answerSeats = (task: Task) => ('seats' in task ? task.seats : 0);

describe('the Penguin Ferry', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(ferryStages.map(({ stage }) => stage))(
    'level %i: a round without a slip ends with three stars and the passenger in the album',
    async (stage) => {
      const rounds = recordedRounds();
      const ferry = setup(`ferry-${stage}`);
      expect(ferry.all('.floe.home')).toHaveLength(0);
      ferry.begin();
      await ferry.playOut();
      const { turns } = ferryStage(`ferry-${stage}`)!;
      expect(ferry.game.round().complete).toBe(true);
      expect(ferry.game.stars()).toBe(3);
      // Ten for the crowd and ten for the first try, and the last one twice.
      expect(ferry.game.round().score).toBe((turns.length + 1) * 20);
      expect(ferry.page.querySelector('.outcome')?.textContent).toContain(
        'is home, and in your album',
      );
      expect(JSON.parse(localStorage.getItem('feenland.ferry.v1')!).passengers).toHaveLength(1);
      expect(rounds()).toHaveLength(1);
      expect(rounds()[0]).toMatchObject({
        levelId: `ferry-${stage}`,
        stars: 3,
        correct: turns.length,
        mistakes: 0,
      });
    },
  );

  it('fills ferry after ferry, and says it is enough when the others wait', async () => {
    const ferry = setup('ferry-1');
    ferry.begin();
    ferry.deal({ kind: 'board', n: 12, seats: 5 });
    expect(ferry.text('.sign')).toBe('12');
    ferry.click('.call');
    expect(ferry.text('.sign')).toBe('7');
    // Too early: another five are there.
    ferry.click('.stay');
    expect(ferry.text('.hint')).toContain(en.helpMore);
    await ferry.wait(1000);
    ferry.click('.call');
    expect(ferry.text('.sign')).toBe('2');
    ferry.click('.call');
    expect(ferry.text('.hint')).toContain(en.helpEmptySeats);
    expect(ferry.game.round().sent).toEqual([5, 5]);
    await ferry.wait(1000);
    ferry.click('.stay');
    expect(ferry.game.round().solved).toBe(true);
    expect(ferry.text('.sum')).toBe('12 = 2 × 5 + 2');
    expect(ferry.text('.status')).toContain('2 penguins wait');
    expect(ferry.game.round().results).toEqual([false]);
  });

  it('sends a ferry that is tapped at the quay itself', async () => {
    const ferry = setup('ferry-1');
    ferry.begin();
    ferry.deal({ kind: 'board', n: 12, seats: 5 });
    ferry.click('.spot');
    expect(ferry.game.round().sent).toEqual([5]);
  });

  it('asks for the full ferries first and then for those who wait', async () => {
    const ferry = setup('ferry-2');
    ferry.begin();
    ferry.deal({ kind: 'trips', n: 17, seats: 5 });
    expect(ferry.text('.status')).toBe('How many ferries with 5 seats can 17 penguins fill?');
    ferry.press('4');
    expect(ferry.text('.hint')).toContain(en.helpNotFull);
    await ferry.wait(1000);
    ferry.press('3');
    // The ferries line up; a second tap in that moment is no answer.
    ferry.press('9');
    expect(ferry.game.round().slips).toBe(1);
    await ferry.wait(1000);
    expect(ferry.text('.status')).toBe('3 full ferries! How many penguins have to wait?');
    expect(ferry.text('.number')).toBe('0');
    ferry.press('7');
    expect(ferry.text('.hint')).toContain(en.helpFills);
    await ferry.wait(1000);
    ferry.press('2');
    expect(ferry.game.round().solved).toBe(true);
    expect(ferry.text('.status')).toContain(en.statusBack);
  });

  it('brings a missed kind back once, before the last crowd', async () => {
    const ferry = setup('ferry-3');
    ferry.begin();
    await ferry.playOut([0]);
    const { results } = ferry.game.round();
    expect(results).toHaveLength(ferryStage('ferry-3')!.turns.length + 1);
    expect(ferry.game.stars()).toBe(3);
  });

  it('lets a mixed fleet get stuck once for free, and fetches ferries back', async () => {
    const ferry = setup('ferry-12');
    ferry.begin();
    ferry.deal({ kind: 'fleet', n: 11, boats: [3, 5] });
    const three = 0;
    const five = 1;
    ferry.click('app-ferry-desk .boat', five);
    ferry.click('app-ferry-desk .boat', five);
    // One penguin left: no ferry sails with it.
    expect(ferry.text('.hint')).toBe(en.helpStuck);
    expect(ferry.game.round().slips).toBe(0);
    // A ferry that cannot be filled only shakes its head.
    ferry.click('app-ferry-desk .boat', three);
    expect(ferry.text('.hint')).toBe(en.helpEmptySeats);
    expect(ferry.game.round().slips).toBe(0);
    await ferry.wait(1000);
    ferry.click('.back');
    expect(ferry.game.round().sent).toEqual([5]);
    ferry.click('app-ferry-desk .boat', five);
    expect(ferry.game.round().slips).toBe(1);
    await ferry.wait(1000);
    ferry.press('Backspace');
    ferry.press('3');
    ferry.press('3');
    expect(ferry.game.round().solved).toBe(true);
    expect(ferry.text('.sum')).toBe('11 = 5 + 2 × 3');
  });

  it('wants a ferry at every landing place, and not one more', async () => {
    const ferry = setup('ferry-20');
    ferry.begin();
    ferry.deal({ kind: 'fleet', n: 16, boats: [2, 5], docks: 5 });
    const send = (...berths: number[]) =>
      berths.forEach((berth) => ferry.click('app-ferry-desk .boat', berth));
    expect(ferry.all('.dock')).toHaveLength(5);
    // Everybody could go with fewer ferries of other sizes, but places would stay empty.
    ferry.deal({ kind: 'fleet', n: 12, boats: [2, 4], docks: 4 });
    send(1, 1, 1);
    expect(ferry.game.round().solved).toBe(false);
    expect(ferry.text('.hint')).toBe(en.helpDockFree);
    expect(ferry.all('.dock')).toHaveLength(1);
    ferry.click('.back');
    ferry.click('.back');
    ferry.click('.back');
    // Four small ones: all places taken, and somebody is left.
    send(0, 0, 0, 0);
    expect(ferry.text('.hint')).toContain(en.helpDocks);
    expect(ferry.game.round().slips).toBe(1);
    await ferry.wait(1000);
    // No place for a fifth: that costs nothing.
    send(0);
    expect(ferry.game.round().sent).toHaveLength(4);
    expect(ferry.game.round().slips).toBe(1);
    await ferry.wait(1000);
    ferry.click('.back');
    ferry.click('.back');
    send(1, 1);
    expect(ferry.game.round().solved).toBe(true);
    expect(ferry.text('.sum')).toBe('12 = 2 × 4 + 2 × 2');
  });

  it('counts without the seats of the crates, and draws them', async () => {
    const ferry = setup('ferry-16');
    ferry.begin();
    ferry.deal({ kind: 'trips', n: 23, seats: 7, cargo: 2 });
    expect(ferry.all('.crate')).toHaveLength(2);
    ferry.press('3');
    expect(ferry.text('.hint')).toContain(en.helpCargo);
    await ferry.wait(1000);
    ferry.press('4');
    await ferry.wait(1000);
    ferry.press('3');
    expect(ferry.game.round().solved).toBe(true);
    expect(ferry.text('.sum')).toBe('23 = 4 × 5 + 3');
  });

  it('lets the missing penguins come, so that the last ferry is full', () => {
    const ferry = setup('ferry-15');
    ferry.begin();
    ferry.deal({ kind: 'fill', n: 17, seats: 5 });
    expect(ferry.all('.penguin')).toHaveLength(17);
    ferry.press('3');
    expect(ferry.game.round().solved).toBe(true);
    expect(ferry.all('.penguin')).toHaveLength(20);
    expect(ferry.all('.penguin.new')).toHaveLength(3);
    expect(ferry.text('.sum')).toBe('17 + 3 = 4 × 5');
  });

  it('shows a moon for every trip, and spreads those left over at night', async () => {
    const ferry = setup('ferry-17');
    ferry.begin();
    ferry.deal({ kind: 'moon', n: 17, boats: [5, 6, 8], trips: 3 });
    expect(ferry.all('.moons svg')).toHaveLength(3);
    ferry.click('app-ferry-desk .boat', 2);
    expect(ferry.text('.hint')).toContain(en.helpBig);
    await ferry.wait(1000);
    ferry.click('app-ferry-desk .boat', 1);
    expect(ferry.game.round().solved).toBe(true);
    ferry.click('.after .primary');
    ferry.deal({ kind: 'share', n: 14, ferries: 4, night: true });
    ferry.press('3');
    await ferry.wait(1000);
    ferry.press('2');
    expect(ferry.text('.sum')).toBe('14 = 2 × 4 + 2 × 3');
  });

  it('types the size of a crowd, on the pad and on the keyboard', async () => {
    const ferry = setup('ferry-11');
    ferry.begin();
    ferry.deal({ kind: 'crowd', n: 17, seats: 5, trips: 3, rest: 2 });
    expect(ferry.text('.sign')).toBe('?');
    ['1', '6'].forEach(ferry.press);
    expect(ferry.text('.typed')).toBe('16');
    ferry.press('Backspace');
    ferry.press('5');
    ferry.press('Enter');
    expect(ferry.text('.hint')).toContain(en.helpCount);
    // A wrong number is wiped.
    expect(ferry.text('.typed')).toBe('?');
    await ferry.wait(1000);
    ['1', '7', 'Enter'].forEach(ferry.press);
    expect(ferry.game.round().solved).toBe(true);
    expect(ferry.text('.sign')).toBe('17');
  });

  it('leaves Enter to the button that has the focus while a number is typed', () => {
    const ferry = setup('ferry-11');
    ferry.begin();
    ferry.deal({ kind: 'crowd', n: 17, seats: 5, trips: 3, rest: 2 });
    /** Whether the button keeps its own Enter. */
    const enterOn = (selector: string) =>
      ferry.page
        .querySelector(selector)!
        .dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
        );
    document.body.append(ferry.page);
    ['1', '6'].forEach(ferry.press);
    expect(enterOn('.hud button:last-of-type')).toBe(true);
    ferry.press('Tab');
    expect(enterOn('app-ferry-desk button')).toBe(true);
    expect(ferry.text('.typed')).toBe('16');
    expect(ferry.game.round().slips).toBe(0);
    // Straight after a digit, Enter on the pad sends the number.
    ferry.press('Backspace');
    ferry.press('7');
    expect(enterOn('app-ferry-desk button')).toBe(false);
    expect(ferry.game.round().solved).toBe(true);
  });

  it('keeps the bonus shell before the tide is out, and never takes a star for it', async () => {
    const ferry = setup('ferry-2', 'normal');
    ferry.begin();
    expect(ferry.page.querySelector('ui-time-track')).toBeTruthy();
    await ferry.solve();
    expect(ferry.game.round()).toMatchObject({ shells: 1, score: 35 });
    ferry.click('.after .primary');
    await ferry.wait(31_000);
    expect(ferry.game.round().gone).toBe(true);
    await ferry.solve();
    expect(ferry.game.round()).toMatchObject({ shells: 1, score: 55, results: [true, true] });
  });

  it('lights a spark for every crowd before the tide, and the bonus grows with them', async () => {
    const ferry = setup('ferry-2', 'normal');
    const lit = () => ferry.page.querySelectorAll('ui-time-track .chain .lit').length;
    ferry.begin();
    expect(lit()).toBe(0);
    await ferry.solve();
    ferry.click('.after .primary');
    expect(lit()).toBe(1);
    expect(ferry.page.querySelector('ui-time-track .prize')!.textContent).toContain('+20');
    await ferry.solve();
    expect(ferry.game.round().score).toBe(35 + 40);
    ferry.click('.after .primary');
    await ferry.wait(31_000);
    await ferry.solve();
    expect(ferry.game.round().score).toBe(35 + 40 + 20);
    ferry.click('.after .primary');
    expect(lit()).toBe(0);
  });

  it('waits with the tide and the next crowd while the film is open', async () => {
    const ferry = setup('ferry-2', 'fast');
    ferry.begin();
    await ferry.solve();
    ferry.click('ui-play-bar .help');
    await ferry.wait(20_000);
    expect(ferry.game.round().index).toBe(0);
    ferry.click('ui-coach-dialog .primary');
    await ferry.wait(500);
    expect(ferry.game.round().index).toBe(1);
  });

  it('goes on to the next crowd by itself', async () => {
    const ferry = setup('ferry-2');
    ferry.begin();
    await ferry.solve();
    await ferry.wait(12_000);
    expect(ferry.game.round().index).toBe(1);
  });

  it('shows a child where to tap, and stops once it knows', async () => {
    const ferry = setup('ferry-2');
    ferry.begin();
    expect(ferry.game.nextTap()).toBe('desk');
    for (let n = 0; n < 3; n++) {
      await ferry.solve();
      ferry.click('.after .primary');
    }
    expect(ferry.game.nextTap()).toBe(null);
    await ferry.wait(7500);
    expect(ferry.game.nextTap()).toBe('desk');
  });
});
