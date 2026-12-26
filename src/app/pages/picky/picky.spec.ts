import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { PickyMonsters } from './picky';
import type { PickyFrame } from './picky-frame';
import { isFed, type PickyPlay, possible, whoEats } from './picky-game';
import { pickyTranslations } from './picky-messages';
import { eats, enough, type PickyTask, pickyStages } from './picky-stages';
import { likes, ruleKey } from './picky-things';

const en = pickyTranslations.en;

interface Round {
  readonly tasks: readonly PickyTask[];
  readonly at: number;
  readonly play: PickyPlay;
  readonly phase: 'play' | 'eat' | 'clear' | 'look' | 'guessed' | 'party';
  readonly chosen: number | null;
  readonly asks: number;
  readonly clean: readonly boolean[];
  readonly quick: number;
  readonly late: boolean;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): PickyFrame;
  nextTap(): boolean;
  opens(): boolean;
  stars(): number;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.picky-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [PickyMonsters],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(PickyMonsters);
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
  const click = (selector: string) => {
    const [button] = all(selector);
    if (!button) throw new Error(`No ${selector}`);
    button.click();
    fixture.detectChanges();
  };
  const key = (name: string) => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
    fixture.detectChanges();
  };
  const play = () => game.round().play;
  const phase = () => game.round().phase;
  const until = async (...phases: Round['phase'][]) => {
    for (let n = 0; n < 100 && !phases.includes(phase()); n++) await wait(250);
    expect(phases).toContain(phase());
  };
  const tap = (n: number) => click(`.thing[data-n="${n}"]`);
  /** The first thing on the table that somebody eats, or that nobody does. */
  const one = (liked: boolean) =>
    play().table.findIndex((id) => id !== null && !!whoEats(play(), id) === liked);
  /** A bite after which the ones that are left are still enough. */
  const wise = () => {
    const { task, table } = play();
    const left = task.rules.map((_, n) => possible(play(), n));
    const bites = task.bites - (play().served.length - task.shown.length) - 1;
    return table.findIndex((id) => {
      if (!id) return false;
      const things = table.flatMap((other) => (other && other !== id ? [other] : []));
      const who = whoEats(play(), id);
      // What is left for each of them after this one.
      const after = left.map((some, n) =>
        some.filter((rule) => likes(rule, id, task.names) === eats(who, n)),
      );
      return (
        after.some((some, n) => some.length < left[n]!.length) &&
        enough(after, things, bites, task.names)
      );
    });
  };
  const eat = async () => {
    const { kind } = play().task;
    const place = kind === 'two' ? play().table.findIndex((id) => id) : -1;
    if (place >= 0) {
      const id = play().table[place]!;
      tap(place);
      click(`.plate[data-who="${whoEats(play(), id)}"]`);
    } else tap(kind === 'bites' ? wise() : one(true));
    await until('play', 'party');
  };
  const answer = (right = true) => {
    const { task, named } = play();
    const wanted = ruleKey(task.rules[named]!);
    const n = task.cards[named]!.findIndex((rule) => (ruleKey(rule) === wanted) === right);
    click(`.answer[data-n="${n}"]`);
  };
  /** One table from the first bite to the last answer. */
  const solve = async () => {
    const { at } = game.round();
    while (game.round().at === at && phase() !== 'party') {
      const { task } = play();
      const ready =
        task.kind === 'bites'
          ? task.rules.every((_, n) => possible(play(), n).length === 1)
          : isFed(play());
      if (ready) {
        answer();
        await until('play', 'party');
      } else await eat();
    }
  };
  return {
    game,
    all,
    text,
    wait,
    click,
    key,
    play,
    phase,
    until,
    tap,
    one,
    eat,
    answer,
    solve,
    page,
    begin: () => click('.start-dock .button'),
  };
}

describe('The Picky Monsters', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it.each(pickyStages.map(({ stage }) => stage))(
    'level %i: who thinks gets every star, and the book has a new animal',
    async (stage) => {
      const rounds = recordedRounds();
      const picky = setup(`picky-${stage}`);
      expect(picky.all('.album button')).toHaveLength(0);
      picky.begin();
      for (let n = 0; n < 10 && picky.phase() !== 'party'; n++) await picky.solve();
      const { clean, score, tasks } = picky.game.round();
      expect(clean).toEqual(tasks.map(() => true));
      expect(score).toBe(tasks.length * 30);
      await picky.wait(6000);
      expect(picky.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.picky.v1')!).best).toEqual({
        [`picky-${stage}`]: score,
      });
      expect(picky.all('.won-picture')).toHaveLength(1);
      expect(picky.text('.won-tells')).toBe(en[`tells${stage}` as 'tells1']);
      expect(rounds()).toEqual([
        { levelId: `picky-${stage}`, stars: 3, correct: tasks.length, mistakes: 0 },
      ]);
    },
  );

  it('puts what was tried on the right plate, and forgives two tries', async () => {
    const picky = setup('picky-1');
    picky.begin();
    expect(picky.all('.answer')).toHaveLength(0);
    for (let tries = 0; tries < 3; tries++) {
      const before = picky.play().served.length;
      picky.tap(picky.one(false));
      expect(picky.phase()).toBe('eat');
      // Nobody is fed twice at once.
      picky.key('1');
      expect(picky.play().served).toHaveLength(before + 1);
      await picky.until('play');
      expect(picky.text('.status')).toMatch(/^Bah! /);
    }
    await picky.solve();
    expect(picky.game.round()).toMatchObject({ clean: [false], score: 15 });
    picky.tap(picky.one(false));
    await picky.until('play');
    await picky.solve();
    expect(picky.game.round().clean).toEqual([false, true]);
  });

  it('shows after a wrong answer why it is wrong, and goes on at a tap', async () => {
    const picky = setup('picky-3');
    picky.begin();
    while (!isFed(picky.play())) await picky.eat();
    // What nobody wanted is gone, and the answers are there.
    expect(picky.all('button.thing')).toHaveLength(0);
    const answers = picky.all('.answer');
    expect(answers).toHaveLength(4);
    picky.answer(false);
    expect(picky.phase()).toBe('look');
    expect(picky.text('.status')).toMatch(/“.+”/);
    expect(picky.all('app-picky-plate .lit')).toHaveLength(1);
    picky.click('.answer:not(.out)');
    expect(picky.phase()).toBe('play');
    expect(picky.all('.answer.out')).toHaveLength(1);
    picky.click('.answer.out');
    expect(picky.play().wrong).toBe(1);
    await picky.solve();
    expect(picky.game.round().clean).toEqual([false]);
  });

  it('counts an answer that could still have been another one as luck', async () => {
    const picky = setup('picky-6');
    picky.begin();
    expect(picky.all('.answer')).toHaveLength(3);
    picky.answer();
    expect(picky.text('.status')).toMatch(/guess/);
    await picky.until('play');
    expect(picky.game.round()).toMatchObject({ at: 1, clean: [false], score: 15 });
  });

  it('asks who eats it when there are two, and shows it when it was wrong', async () => {
    const picky = setup('picky-9');
    picky.begin();
    expect(picky.all('.plate[data-who]')).toHaveLength(4);
    // The first one is ready to be given.
    expect(picky.game.round().chosen).toBe(0);
    picky.tap(2);
    expect(picky.game.round().chosen).toBe(2);
    const who = whoEats(picky.play(), picky.play().table[2]!);
    picky.click(`.plate[data-who="${who ? 0 : 1}"]`);
    await picky.until('look');
    expect(picky.play().misses).toBe(1);
    await picky.until('play');
    // The next one is ready at once.
    expect(picky.game.round().chosen).not.toBeNull();
    while (!isFed(picky.play())) await picky.eat();
    expect(picky.game.frame().asked).toBe(0);
    picky.answer();
    await picky.until('play');
    expect(picky.game.frame().asked).toBe(1);
    expect(picky.all('.asked')).toHaveLength(1);
  });

  it('16: says what it was when the one right thing is eaten, and shows a wrong one', async () => {
    const picky = setup('picky-16');
    picky.begin();
    expect(picky.all('.answer')).toHaveLength(0);
    expect(picky.text('.status')).toMatch(/^Only one of these is for/);
    picky.tap(picky.one(false));
    await picky.until('look');
    expect(picky.text('.status')).toMatch(/^Bah!/);
    await picky.until('play');
    picky.tap(picky.one(true));
    await picky.until('guessed');
    expect(picky.text('.status')).toMatch(/^Exactly: /);
    await picky.until('play');
    expect(picky.game.round()).toMatchObject({ at: 1, clean: [false] });
  });

  it('17: both taste a bite, and it is to be seen who is asked about', async () => {
    const picky = setup('picky-17');
    picky.begin();
    expect(picky.all('.answer')).toHaveLength(4);
    // The plates only show what was eaten here.
    expect(picky.all('app-picky-plate')).toHaveLength(4);
    expect(picky.all('button.plate')).toHaveLength(0);
    expect(picky.game.frame().asked).toBe(0);
    picky.tap(0);
    expect(picky.game.frame().meal!.to).toBe(3);
    await picky.until('play');
    expect(picky.text('.status')).not.toBe('');
  });

  it('18: three plates and one for nobody', () => {
    const picky = setup('picky-18');
    picky.begin();
    expect(picky.all('.plate').map((plate) => plate.dataset['who'])).toEqual(['1', '2', '4', '0']);
    expect(picky.game.frame().guests).toHaveLength(3);
  });

  it('19: a card with two signs says “or”', async () => {
    const picky = setup('picky-19');
    picky.begin();
    while (!isFed(picky.play())) await picky.eat();
    await picky.until('play');
    expect(picky.all('.answer .join').map((one) => one.textContent)).toContain('or');
  });

  it('shows the words where they count', () => {
    const picky = setup('picky-13');
    picky.begin();
    expect(picky.all('button.thing .word')).toHaveLength(picky.play().table.length);
  });

  it('can be played with the digits', async () => {
    const picky = setup('picky-6');
    picky.begin();
    picky.key('2');
    await picky.until('play');
    picky.key('3');
    await picky.until('play');
    expect(isFed(picky.play())).toBe(true);
    picky.key('1');
    expect(['look', 'guessed']).toContain(picky.phase());
  });

  it('keeps the star after one hint, and not after the second', async () => {
    const picky = setup('picky-4');
    picky.begin();
    picky.click('.cook');
    expect(picky.text('.status')).toBe(en.helpSame);
    expect(picky.all('app-picky-plate .lit').length).toBeGreaterThan(1);
    await picky.solve();
    expect(picky.game.round().clean).toEqual([true]);
    picky.click('.cook');
    picky.click('.cook');
    expect(picky.game.round().asks).toBe(2);
    await picky.solve();
    expect(picky.game.round().clean).toEqual([true, false]);
  });

  it('shows a newcomer what to tap, and only until the first bite', async () => {
    const picky = setup('picky-1');
    picky.begin();
    expect(picky.game.opens()).toBe(true);
    await picky.eat();
    expect(picky.game.opens()).toBe(false);
  });

  it('shakes the table when the time is up: only the bonus is gone', async () => {
    const picky = setup('picky-1', 'fast');
    picky.begin();
    expect(picky.page.querySelector('ui-time-track')).toBeTruthy();
    const { table } = picky.play();
    await picky.wait(3000);
    const near = picky.game.frame().near!;
    await picky.wait(3000);
    expect(picky.game.frame().near!).toBeGreaterThan(near);
    for (let n = 0; n < 200 && !picky.game.round().late; n++) await picky.wait(250);
    expect(picky.game.round()).toMatchObject({ late: true, phase: 'play' });
    expect(picky.game.frame().bells).toBe(1);
    expect(new Set(picky.play().table)).toEqual(new Set(table));
    await picky.solve();
    expect(picky.game.round()).toMatchObject({ quick: 0, clean: [true] });
    await picky.solve();
    expect(picky.game.round().quick).toBe(1);
  });

  it('offers the little cook after a while', async () => {
    const picky = setup('picky-5');
    picky.begin();
    await picky.wait(30_000);
    expect(picky.game.nextTap()).toBe(true);
  });

  it('waits with the end while the film is open', async () => {
    const picky = setup('picky-1');
    picky.begin();
    while (picky.phase() !== 'party') await picky.solve();
    picky.click('ui-play-bar .help');
    await picky.wait(12_000);
    expect(picky.game.round().complete).toBe(false);
    picky.click('ui-coach-dialog .primary');
    await picky.wait(8000);
    expect(picky.game.round().complete).toBe(true);
  });

  it('an animal of the book tells its story again', () => {
    localStorage.setItem(
      'feenland.picky.v1',
      JSON.stringify({ version: 1, best: { 'picky-3': 100 } }),
    );
    const picky = setup('picky-3');
    picky.click('.album button');
    expect(picky.text('.tells')).toContain(en.tells3);
  });
});
