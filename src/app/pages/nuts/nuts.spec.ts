import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { NutMachine } from './nuts';
import type { NutFrame } from './nuts-frame';
import type { NutPlay } from './nuts-game';
import { nutsText, nutsTranslations } from './nuts-messages';
import { answerOf, solved } from './nuts-solver';
import { lines, nutStages, type NutTask, watches } from './nuts-stages';

const en = nutsTranslations.en;

interface Round {
  readonly tasks: readonly NutTask[];
  readonly at: number;
  readonly number: number;
  readonly play: NutPlay;
  readonly phase: 'play' | 'run' | 'done' | 'party';
  readonly hand: string | null;
  readonly asks: number;
  readonly clean: readonly boolean[];
  readonly quick: number;
  readonly late: boolean;
  readonly stored: number;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): NutFrame;
  nextTap(): boolean;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.nuts-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [NutMachine],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(NutMachine);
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
    fixture.detectChanges();
  };
  const key = (name: string) => {
    (document.activeElement ?? document).dispatchEvent(
      new KeyboardEvent('keydown', { key: name, bubbles: true }),
    );
    fixture.detectChanges();
  };
  const play = () => game.round().play;
  const spot = (n: number) => click(`.spot[data-n="${n}"]`);
  const place = (n: number) => click(`.place[data-n="${n}"]`);
  const go = () => click('.go');
  const until = async (phase: Round['phase']) => {
    for (let n = 0; n < 100 && game.round().phase !== phase; n++) await wait(250);
    expect(game.round().phase).toBe(phase);
  };
  /** Does what this task asks for, with the buttons on the screen. */
  const answer = () => {
    const good = solved(play());
    if (watches(play().task)) return spot(good.spot!);
    if (lines(play().task)) return good.nuts.forEach((nut) => click(`.key[data-nut="${nut}"]`));
    if (play().task.kind === 'fix') return good.turned.forEach((one) => place(one));
    good.parts.forEach((part, n) => {
      if (!part || play().parts[n]) return;
      click(`.part[data-part="${part.id}"]`);
      place(n);
      if (part.id !== 'cross' && part.way > 0) place(n);
    });
  };
  const solve = async () => {
    answer();
    go();
    await until('done');
  };
  return {
    page,
    game,
    all,
    text,
    wait,
    click,
    key,
    play,
    spot,
    place,
    go,
    until,
    answer,
    solve,
    begin: () => click('.start-dock .button'),
  };
}

describe('The Nut Machine', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(nutStages.map(({ stage }) => stage))(
    'level %i: every nut comes home, and the store has a new one',
    async (stage) => {
      const rounds = recordedRounds();
      const nuts = setup(`nuts-${stage}`);
      expect(nuts.all('.album button')).toHaveLength(0);
      nuts.begin();
      const { tasks } = nuts.game.round();
      for (const n of tasks.keys()) {
        expect(nuts.game.round().at).toBe(n);
        const { number } = nuts.game.round();
        await nuts.solve();
        if (tasks[n + 1]?.stays) {
          // The next nut comes by itself, and the machine is as this one has left it.
          await nuts.until('play');
          expect(nuts.game.round().number).toBe(number);
        } else nuts.click('.after .primary');
      }
      const points = tasks.length * 30;
      expect(nuts.game.round()).toMatchObject({
        phase: 'party',
        clean: tasks.map(() => true),
        score: points,
      });
      await nuts.wait(4000);
      expect(nuts.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.nuts.v1')!).best).toEqual({
        [`nuts-${stage}`]: points,
      });
      expect(nuts.all('.won-picture')).toHaveLength(1);
      expect(nuts.text('.won-tells')).toBe(en[`tells${stage}` as 'tells1']);
      expect(rounds()).toEqual([
        { levelId: `nuts-${stage}`, stars: 3, correct: tasks.length, mistakes: 0 },
      ]);
    },
  );

  it('waits for the squirrel before the nut is let go', () => {
    const nuts = setup('nuts-1');
    nuts.begin();
    expect(nuts.all('.go')[0]!.getAttribute('aria-disabled')).toBe('true');
    nuts.go();
    expect(nuts.game.round().phase).toBe('play');
    expect(nuts.text('.status')).toBe(en.first);
    nuts.spot(0);
    expect(nuts.game.frame().squirrel).toBe(0);
    expect(nuts.all('.go')[0]!.getAttribute('aria-disabled')).toBe('false');
    // It can still run somewhere else.
    nuts.spot(3);
    expect(nuts.game.frame().squirrel).toBe(3);
  });

  it('lights up the beginning for a newcomer, and that is no help from the lantern', async () => {
    const nuts = setup('nuts-1');
    nuts.begin();
    expect(nuts.game.frame().help?.places).toEqual([0]);
    await nuts.solve();
    nuts.click('.after .primary');
    await nuts.solve();
    nuts.click('.after .primary');
    expect(nuts.game.frame().help).toBeNull();
    expect(nuts.game.round().clean).toEqual([true, true]);
  });

  it('brings another machine after a wrong guess, so that the answer is not given away', async () => {
    const nuts = setup('nuts-1');
    nuts.begin();
    const { number, tasks } = nuts.game.round();
    nuts.spot((answerOf(nuts.play()) + 1) % 4);
    nuts.go();
    await nuts.wait(2500);
    expect(nuts.game.frame().mood).toBe('sad');
    expect(nuts.text('.status')).toBe(en.missCatch);
    await nuts.until('play');
    expect(nuts.game.round().number).not.toBe(number);
    expect(nuts.game.round()).toMatchObject({ at: 0 });
    expect(nuts.game.round().tasks).toHaveLength(tasks.length);
    await nuts.solve();
    expect(nuts.game.round()).toMatchObject({ clean: [false], score: 15 });
  });

  it('goes on with the tipped machine after a wrong guess at the switches', async () => {
    const nuts = setup('nuts-6');
    nuts.begin();
    const { number } = nuts.game.round();
    const before = nuts.play().parts;
    nuts.spot((answerOf(nuts.play()) + 1) % 4);
    nuts.go();
    await nuts.until('run');
    await nuts.until('play');
    expect(nuts.game.round().number).toBe(number);
    expect(nuts.play().parts).not.toEqual(before);
    await nuts.solve();
    expect(nuts.game.round().clean).toEqual([false]);
  });

  it('lets a machine be tried out once, and keeps everything that was built', async () => {
    const nuts = setup('nuts-4');
    nuts.begin();
    nuts.go();
    await nuts.wait(3000);
    expect(nuts.text('.status')).toBe(en.missGap);
    await nuts.until('play');
    nuts.answer();
    expect(nuts.text('.status')).toBe(en.full);
    const { parts } = nuts.play();
    await nuts.solve();
    expect(nuts.play().parts).toEqual(parts);
    expect(nuts.game.round()).toMatchObject({ clean: [true], score: 30 });
    nuts.click('.after .primary');
    for (let n = 0; n < 2; n++) {
      nuts.go();
      await nuts.until('run');
      await nuts.until('play');
    }
    await nuts.solve();
    expect(nuts.game.round()).toMatchObject({ clean: [true, false], score: 45 });
  });

  it('takes the next part into the hand when one kind is used up', () => {
    const nuts = setup('nuts-9');
    nuts.begin();
    const { tray, parts } = nuts.play();
    const free = parts.flatMap((part, n) => (part ? [] : [n]));
    expect(nuts.game.round().hand).toBe('board');
    for (let n = 0; n < tray.board; n++) nuts.place(free[n]!);
    expect(nuts.game.round().hand).toBe('switch');
    nuts.click('.part[data-part="board"]');
    expect(nuts.text('.status')).toBe(en.empty);
    // Tipped with the second tap, and back in the tray with the third.
    expect(nuts.play().parts[free[0]!]).toMatchObject({ way: -1 });
    nuts.place(free[0]!);
    expect(nuts.play().parts[free[0]!]).toMatchObject({ way: 1 });
    nuts.place(free[0]!);
    expect(nuts.play().parts[free[0]!]).toBeNull();
    expect(nuts.play().tray.board).toBe(1);
  });

  it('says that a part is screwed on', () => {
    const nuts = setup('nuts-9');
    nuts.begin();
    nuts.place(nuts.play().parts.findIndex(Boolean));
    expect(nuts.text('.status')).toBe(en.fixed);
  });

  it('says how many came where the squirrel stood', async () => {
    const nuts = setup('nuts-12');
    nuts.begin();
    expect(nuts.text('.status')).toBe(
      nutsText('en', 'askCount', { n: nuts.play().task.want, total: 8 }),
    );
    nuts.spot((answerOf(nuts.play()) + 1) % 4);
    nuts.go();
    await nuts.until('run');
    for (let n = 0; n < 60 && nuts.game.frame().mood !== 'sad'; n++) await nuts.wait(250);
    expect(nuts.text('.status')).toMatch(/\d/);
    await nuts.until('play');
    await nuts.solve();
    expect(nuts.game.round().clean).toEqual([false]);
  });

  it('keeps the star after one help, and not after the second', async () => {
    localStorage.setItem('feenland.nuts-guided.v1', '9');
    const nuts = setup('nuts-2');
    nuts.begin();
    expect(nuts.game.frame().help).toBeNull();
    nuts.click('.lantern');
    expect(nuts.game.frame().help!.places).toHaveLength(2);
    await nuts.solve();
    nuts.click('.after .primary');
    nuts.click('.lantern');
    nuts.click('.lantern');
    // The last part never lights up.
    expect(nuts.game.frame().help!.places).toHaveLength(4);
    // Looking at it once more costs nothing.
    nuts.click('.lantern');
    expect(nuts.game.round().asks).toBe(2);
    await nuts.solve();
    expect(nuts.game.round()).toMatchObject({ clean: [true, false], score: 45 });
  });

  it('works with the keys alone', async () => {
    const nuts = setup('nuts-3');
    document.body.append(nuts.page);
    nuts.begin();
    await nuts.wait(250);
    expect(document.activeElement?.getAttribute('data-n')).toBe('0');
    nuts.key('ArrowDown');
    await nuts.wait(250);
    nuts.key('ArrowRight');
    await nuts.wait(250);
    expect(document.activeElement?.getAttribute('data-n')).toBe('2');
    expect(nuts.game.frame().cursor).toBe(2);
    nuts.key('ArrowRight');
    await nuts.wait(250);
    expect(document.activeElement?.getAttribute('data-n')).toBe('2');
    nuts.page.remove();
  });

  it('sends the squirrel with a digit', () => {
    const nuts = setup('nuts-1');
    nuts.begin();
    nuts.key('3');
    expect(nuts.game.frame().squirrel).toBe(2);
    nuts.key('9');
    expect(nuts.game.frame().squirrel).toBe(2);
  });

  it('lets the nuts go when the wind comes: only the bonus is gone', async () => {
    const nuts = setup('nuts-3', 'fast');
    nuts.begin();
    expect(nuts.page.querySelector('ui-time-track')).toBeTruthy();
    await nuts.wait(3000);
    const near = nuts.game.frame().near!;
    await nuts.wait(3000);
    expect(nuts.game.frame().near!).toBeGreaterThan(near);
    await nuts.wait(14_500);
    expect(nuts.game.round()).toMatchObject({ late: true, phase: 'run' });
    expect(nuts.game.frame().gusts).toBe(1);
    expect(nuts.text('.status')).toBe(en.wind);
    await nuts.until('play');
    await nuts.solve();
    // It was the wind and not the child.
    expect(nuts.game.round()).toMatchObject({ quick: 0, clean: [true] });
    nuts.click('.after .primary');
    await nuts.solve();
    expect(nuts.game.round().quick).toBe(1);
  });

  it('takes the cheer away when the next machine comes', async () => {
    const nuts = setup('nuts-3');
    nuts.begin();
    await nuts.solve();
    await nuts.wait(250);
    expect(nuts.text('.banner')).toBe(en.workBanner);
    nuts.click('.after .primary');
    expect(nuts.page.querySelector('.banner')).toBeNull();
  });

  it('offers the lantern after a while', async () => {
    const nuts = setup('nuts-5');
    nuts.begin();
    await nuts.wait(25_000);
    expect(nuts.game.nextTap()).toBe(true);
  });

  it('waits with the end while the film is open', async () => {
    const nuts = setup('nuts-3');
    nuts.begin();
    for (let n = nuts.game.round().tasks.length; n > 0; n--) {
      await nuts.solve();
      if (n > 1) nuts.click('.after .primary');
    }
    nuts.click('ui-play-bar .help');
    await nuts.wait(12_000);
    expect(nuts.game.round().complete).toBe(false);
    nuts.click('ui-coach-dialog .primary');
    await nuts.wait(8000);
    expect(nuts.game.round().complete).toBe(true);
  });

  it('17: turns a board over and back, and the oldest one back when there is no turn left', async () => {
    const nuts = setup('nuts-17');
    nuts.begin();
    const { parts } = nuts.play();
    const [one, other] = parts.flatMap((part, n) => (part?.id === 'board' ? [n] : []));
    expect(nuts.text('.status')).toBe(en.askFix);
    nuts.place(one!);
    expect(nuts.play().parts[one!]).toMatchObject({ way: -parts[one!]!.way });
    expect(nuts.game.frame().turned).toEqual([one]);
    expect(nuts.text('.status')).toBe(en.fullFix);
    nuts.place(other!);
    expect(nuts.play().parts[one!]).toEqual(parts[one!]);
    expect(nuts.game.frame().turned).toEqual([other]);
    nuts.place(other!);
    expect(nuts.play().parts).toEqual(parts);
    // It may be tried out once as it is, and nothing is lost.
    nuts.go();
    await nuts.until('run');
    await nuts.until('play');
    await nuts.solve();
    expect(nuts.game.round().clean).toEqual([true]);
  });

  it('16: an owl wakes up when a nut rolls onto it', async () => {
    const nuts = setup('nuts-16');
    nuts.begin();
    const owl = nuts.play().parts.findIndex((part) => part?.id === 'owl');
    nuts.place(owl);
    expect(nuts.text('.status')).toBe(en.fixed);
    // Straight up from the owl to the top, and down again.
    let [row, n] = [Math.floor((Math.sqrt(8 * owl + 1) - 1) / 2), 0];
    n = owl - (row * (row + 1)) / 2;
    for (; row > 0; row--) {
      const right = n > 0;
      if (right) n--;
      const above = ((row - 1) * row) / 2 + n;
      nuts.place(above);
      if (right) nuts.place(above);
    }
    nuts.go();
    for (let k = 0; k < 60 && nuts.game.frame().mood !== 'sad'; k++) await nuts.wait(100);
    expect(nuts.game.frame().awake).not.toBeNull();
    expect(nuts.text('.status')).toBe(en.missOwl);
  });

  it('19: the nuts go on the branch one by one, and the last one comes back', async () => {
    const nuts = setup('nuts-19');
    nuts.begin();
    expect(nuts.game.frame()).toMatchObject({ nuts: [], slots: 5 });
    expect(nuts.all('.spot, .place')).toHaveLength(0);
    nuts.go();
    expect(nuts.game.round().phase).toBe('play');
    expect(nuts.text('.status')).toBe(en.firstOrder);
    nuts.key('1');
    expect(nuts.game.frame().nuts).toHaveLength(1);
    nuts.key('Backspace');
    expect(nuts.game.frame().nuts).toHaveLength(0);
    // One test run is free, and it says which nut went wrong.
    const good = solved(nuts.play()).nuts;
    const swap = good.findIndex((nut) => nut !== good[0]);
    const wrong = good.map((nut, n) => (n === 0 ? good[swap]! : n === swap ? good[0]! : nut));
    for (const nut of wrong) nuts.click(`.key[data-nut="${nut}"]`);
    expect(nuts.text('.status')).toBe(en.fullOrder);
    nuts.go();
    for (let k = 0; k < 60 && nuts.game.frame().mood !== 'sad'; k++) await nuts.wait(100);
    expect(nuts.text('.status')).toBe(nutsText('en', 'missOrder', { n: 1 }));
    await nuts.until('play');
    expect(nuts.game.frame().nuts).toEqual(wrong);
    wrong.forEach(() => nuts.click('.back'));
    await nuts.solve();
    expect(nuts.game.round().clean).toEqual([true]);
  });

  it('20: says how many came into the basket, and the child corrects the number', async () => {
    const nuts = setup('nuts-20');
    nuts.begin();
    nuts.click('.lantern');
    expect(nuts.text('.status')).toBe(en.firstMany);
    expect(nuts.game.round().asks).toBe(0);
    nuts.click('.key[data-nut]');
    expect(nuts.text('.count')).toBe('1');
    nuts.go();
    for (let k = 0; k < 60 && nuts.game.frame().mood !== 'sad'; k++) await nuts.wait(100);
    expect(nuts.text('.status')).toMatch(/In the basket: [01]\./);
    await nuts.until('play');
    nuts.click('.back');
    await nuts.solve();
    expect(nuts.game.round().clean).toEqual([false]);
  });

  it('a nut of the store tells its story again', () => {
    localStorage.setItem(
      'feenland.nuts.v1',
      JSON.stringify({ version: 1, best: { 'nuts-3': 100 } }),
    );
    const nuts = setup('nuts-3');
    nuts.click('.album button');
    expect(nuts.text('.tells')).toContain(en.tells3);
  });
});
