import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { FlyingCarpets } from './carpet';
import { carpetStage, carpetStages } from './carpet-levels';
import { carpetTranslations } from './carpet-messages';
import {
  answerTo,
  chunksFor,
  foldLines,
  isRight,
  type Answers,
  type Ask,
  type Task,
} from './carpet-tasks';

const en = carpetTranslations.en;

interface Round {
  readonly tasks: readonly Task[];
  readonly index: number;
  readonly answered: Answers;
  readonly hold: number;
  readonly slips: number;
  readonly busy: boolean;
  readonly solved: boolean;
  readonly complete: boolean;
  readonly score: number;
  readonly candles: number;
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
  localStorage.setItem('feenland.carpet-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [FlyingCarpets],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(FlyingCarpets);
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
  /** Puts other numbers into the turn that is on screen. */
  const deal = (task: Task) => {
    game.round.update((round) => ({
      ...round,
      tasks: round.tasks.map((one, index) => (index === round.index ? task : one)),
    }));
    fixture.detectChanges();
  };
  /** Folds at the ten where there is one, and gives the right number everywhere else. */
  const right = () => {
    const task = game.task();
    const ask = game.ask();
    const { answered } = game.round();
    if (ask === 'fold') {
      const goal = foldLines(task).includes(10) ? 10 : 5;
      while (game.round().hold < goal) click('.nudge', 1);
      click('.fold');
    } else if (ask === 'pair') click('.pair', answerTo(task, ask, answered)!);
    else if (ask === 'chunk') click('.chunk', chunksFor(task).length - 2);
    else [...`${answerTo(task, ask, answered)}`, 'Enter'].forEach(press);
  };
  const slip = () => {
    const task = game.task();
    const { answered } = game.round();
    // There is no wrong place to fold.
    if (game.ask() === 'fold') click('.fold');
    if (game.ask() === 'pair')
      click(
        '.pair',
        [0, 1, 2].find((n) => !isRight(task, 'pair', answered, n)),
      );
    else if (game.ask() === 'chunk') click('.chunk', chunksFor(task).length - 1);
    else ['9', '9', '9', 'Enter'].forEach(press);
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
    deal,
    right,
    slip,
    solve,
    playOut,
    begin,
    refresh: () => fixture.detectChanges(),
  };
}
describe('the Flying Carpets', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(carpetStages.map(({ stage }) => stage))(
    'level %i: a round without a slip ends with three stars and the carpet in the collection',
    async (stage) => {
      const rounds = recordedRounds();
      const loom = setup(`carpet-${stage}`);
      expect(loom.all('.rug.mine')).toHaveLength(0);
      loom.begin();
      await loom.playOut();
      const { turns } = carpetStage(`carpet-${stage}`)!;
      expect(loom.game.round().complete).toBe(true);
      expect(loom.game.stars()).toBe(3);
      // Ten for the carpet and ten for the first try, and the last one twice.
      expect(loom.game.round().score).toBe((turns.length + 1) * 20);
      expect(loom.page.querySelector('.outcome')?.textContent).toContain('Carpet is yours.');
      expect(JSON.parse(localStorage.getItem('feenland.carpet.v1')!).carpets).toHaveLength(1);
      expect(rounds()).toHaveLength(1);
      expect(rounds()[0]).toMatchObject({
        levelId: `carpet-${stage}`,
        stars: 3,
        correct: turns.length,
        mistakes: 0,
      });
    },
  );

  it('takes any fold, shows both pieces, and adds them', async () => {
    const loom = setup('carpet-5');
    loom.begin();
    loom.deal({ kind: 'fold', strips: 14, knots: 6 });
    expect(loom.text('.sign')).toBe('14 × 6');
    expect(loom.text('.half.first')).toBe('1 × 6');
    loom.click('.nudge', 1);
    loom.click('.nudge', 1);
    expect(loom.text('.half.first')).toBe('3 × 6');
    expect(loom.text('.half.second')).toBe('11 × 6');
    loom.click('.fold');
    expect(loom.text('.line')).toContain('3 × 6 =');
    ['1', '9', 'Enter'].forEach(loom.press);
    expect(loom.text('.hint')).toContain(en.helpPiece);
    // The wrong number is wiped.
    expect(loom.text('.typed')).toBe('?');
    await loom.wait(1000);
    ['1', '8', 'Enter'].forEach(loom.press);
    ['6', '6', 'Enter'].forEach(loom.press);
    expect(loom.text('.line')).toContain('18 + 66 =');
    ['8', '4', 'Enter'].forEach(loom.press);
    expect(loom.game.round().solved).toBe(true);
    expect(loom.text('.sum')).toBe('14 × 6 = 18 + 66 = 84');
    expect(loom.game.round().results).toEqual([false]);
  });

  it('folds where the finger is, with the arrows, and with the slider itself', () => {
    const loom = setup('carpet-5');
    loom.begin();
    loom.deal({ kind: 'fold', strips: 14, knots: 6 });
    const carpet = loom.page.querySelector<HTMLElement>('.folding')!;
    carpet.getBoundingClientRect = () => ({ left: 100, width: 280 }) as DOMRect;
    const point = (type: string, clientX: number) => {
      carpet.dispatchEvent(new MouseEvent(type, { clientX, bubbles: true }));
      loom.refresh();
    };
    point('pointerdown', 300);
    expect(loom.game.round().hold).toBe(10);
    point('pointermove', 260);
    expect(loom.text('.half.first')).toBe('8 × 6');
    point('pointerup', 260);
    point('pointermove', 120);
    expect(loom.game.round().hold).toBe(8);
    loom.press('ArrowRight');
    expect(loom.game.round().hold).toBe(9);
    const slider = loom.page.querySelector<HTMLInputElement>('.clip input')!;
    expect(slider.getAttribute('aria-valuetext')).toBe('9 strips and 5 strips');
    slider.value = '9';
    slider.dispatchEvent(new Event('input'));
    loom.refresh();
    expect(loom.game.round().hold).toBe(10);
    loom.press('Enter');
    expect(loom.game.round().answered).toEqual({ fold: 10 });
    expect(loom.page.querySelector('.folding')).toBe(null);
  });

  it('hangs up tens of a long carpet, but never more than there are', async () => {
    const loom = setup('carpet-12');
    loom.begin();
    loom.deal({ kind: 'share', strips: 24, knots: 4 });
    expect(loom.text('.sign')).toBe('96 ÷ 4');
    loom.press('3');
    expect(loom.text('.hint')).toContain(en.helpTooMany);
    await loom.wait(1000);
    loom.press('2');
    expect(loom.text('.line')).toContain('96 − 20 × 4 =');
    ['1', '6', 'Enter'].forEach(loom.press);
    expect(loom.text('.line')).toContain('16 ÷ 4 =');
    ['4', 'Enter'].forEach(loom.press);
    ['2', '4', 'Enter'].forEach(loom.press);
    expect(loom.text('.sum')).toBe('96 ÷ 4 = 20 + 4 = 24');
  });

  it('hangs half the carpet under the other half', async () => {
    const loom = setup('carpet-17');
    loom.begin();
    loom.deal({ kind: 'swap', strips: 16, knots: 5 });
    expect(loom.text('.sign')).toBe('16 × 5');
    // Nothing on the halves says how many strips they have.
    expect(loom.all('app-carpet-labels .piece')).toHaveLength(0);
    expect(loom.text('.line')).toContain('16 ÷ 2 =');
    ['8', 'Enter'].forEach(loom.press);
    expect(loom.all('app-carpet-labels .piece')).toHaveLength(2);
    expect(loom.text('.line')).toContain('8 × 10 =');
    ['8', '0', 'Enter'].forEach(loom.press);
    expect(loom.text('.sum')).toBe('16 × 5 = 8 × 10 = 80');
  });

  it('shows how big the holes are, and takes four digits for hundreds', async () => {
    const loom = setup('carpet-18');
    loom.begin();
    loom.deal({
      kind: 'hole',
      strips: 20,
      knots: 8,
      holes: [{ c: 4, r: 2, strips: 3, knots: 2 }],
    });
    expect(loom.all('.size').map((size) => size.textContent)).toEqual(['3', '2']);
    ['1', '6', '0', 'Enter'].forEach(loom.press);
    ['5', 'Enter'].forEach(loom.press);
    expect(loom.text('.hint')).toContain(en.helpHole);
    await loom.wait(1000);
    ['6', 'Enter'].forEach(loom.press);
    ['1', '5', '4', 'Enter'].forEach(loom.press);
    expect(loom.text('.sum')).toBe('160 − 6 = 154');
    loom.click('.after .primary');
    loom.deal({ kind: 'blocks', strips: 60, knots: 30 });
    ['1', '8', 'Enter'].forEach(loom.press);
    ['1', '8', '0', '0', 'Enter'].forEach(loom.press);
    expect(loom.text('.sum')).toBe('60 × 30 = 1800');
  });

  it('puts the collected carpets in the order of the levels', () => {
    // Collected when there were fourteen levels: the comet belongs to level id 13.
    localStorage.setItem(
      'feenland.carpet.v1',
      JSON.stringify({ version: 1, best: { 'carpet-13': 90 }, carpets: ['comet'] }),
    );
    const loom = setup('carpet-13');
    expect(loom.all('.rug')).toHaveLength(carpetStages.length);
    const place = carpetStages.findIndex(({ stage }) => stage === 13);
    expect(loom.all('.rug').findIndex((rug) => rug.classList.contains('mine'))).toBe(place);
  });

  it('brings a missed kind back once, before the last carpet', async () => {
    const loom = setup('carpet-3');
    loom.begin();
    await loom.playOut([0]);
    const { results } = loom.game.round();
    expect(results).toHaveLength(carpetStages[2]!.turns.length + 1);
    expect(loom.game.stars()).toBe(3);
  });

  it('leaves Enter to the button that has the focus while a number is typed', () => {
    const loom = setup('carpet-7');
    loom.begin();
    loom.deal({ kind: 'nearly', strips: 9, knots: 2 });
    /** Whether the button keeps its own Enter. */
    const enterOn = (selector: string) =>
      loom.page
        .querySelector(selector)!
        .dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
        );
    document.body.append(loom.page);
    ['2', '1'].forEach(loom.press);
    expect(enterOn('.hud button:last-of-type')).toBe(true);
    loom.press('Tab');
    expect(enterOn('app-carpet-desk button')).toBe(true);
    expect(loom.text('.typed')).toBe('21');
    expect(loom.game.round().slips).toBe(0);
    // Straight after a digit, Enter on the pad sends the number.
    loom.press('Backspace');
    loom.press('0');
    expect(enterOn('app-carpet-desk button')).toBe(false);
    expect(loom.game.round().answered).toEqual({ big: 20 });
  });

  it('keeps the bonus while the candle burns, and never takes a star for it', async () => {
    const loom = setup('carpet-2', 'normal');
    loom.begin();
    expect(loom.page.querySelector('ui-time-track')).toBeTruthy();
    await loom.solve();
    expect(loom.game.round()).toMatchObject({ candles: 1, score: 35 });
    loom.click('.after .primary');
    await loom.wait(50_000);
    expect(loom.game.round().gone).toBe(true);
    await loom.solve();
    expect(loom.game.round()).toMatchObject({ candles: 1, score: 55, results: [true, true] });
  });

  it('lights a spark for every carpet before the candle is out, and the bonus grows with them', async () => {
    const loom = setup('carpet-2', 'normal');
    const lit = () => loom.page.querySelectorAll('ui-time-track .chain .lit').length;
    loom.begin();
    expect(lit()).toBe(0);
    await loom.solve();
    loom.click('.after .primary');
    expect(lit()).toBe(1);
    expect(loom.page.querySelector('ui-time-track .prize')!.textContent).toContain('+20');
    await loom.solve();
    expect(loom.game.round().score).toBe(35 + 40);
    loom.click('.after .primary');
    await loom.wait(50_000);
    await loom.solve();
    expect(loom.game.round().score).toBe(35 + 40 + 20);
    loom.click('.after .primary');
    expect(lit()).toBe(0);
  });

  it('waits with the candle and the next carpet while the film is open', async () => {
    const loom = setup('carpet-2', 'fast');
    loom.begin();
    await loom.solve();
    loom.click('ui-play-bar .help');
    await loom.wait(20_000);
    expect(loom.game.round().index).toBe(0);
    loom.click('ui-coach-dialog .primary');
    await loom.wait(500);
    expect(loom.game.round().index).toBe(1);
  });

  it('goes on to the next carpet by itself', async () => {
    const loom = setup('carpet-2');
    loom.begin();
    await loom.solve();
    await loom.wait(12_000);
    expect(loom.game.round().index).toBe(1);
  });

  it('shows a child where to tap, and stops once it knows', async () => {
    const loom = setup('carpet-2');
    loom.begin();
    expect(loom.game.nextTap()).toBe('desk');
    for (let n = 0; n < 3; n++) {
      await loom.solve();
      loom.click('.after .primary');
    }
    expect(loom.game.nextTap()).toBe(null);
    await loom.wait(7500);
    expect(loom.game.nextTap()).toBe('desk');
  });
});
