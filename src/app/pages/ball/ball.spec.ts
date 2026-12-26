import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { ButterflyBall } from './ball';
import type { BallFrame } from './ball-frame';
import { type BallPlay, countOf, judge, touch } from './ball-game';
import { ballTranslations } from './ball-messages';
import { ballStages, answersIn, ballStage, type BallTask } from './ball-stages';
import { triosIn } from './ball-wings';

const en = ballTranslations.en;

interface Round {
  readonly tasks: readonly BallTask[];
  readonly at: number;
  readonly play: BallPlay;
  readonly phase: 'play' | 'judge' | 'miss' | 'dance' | 'show' | 'nox' | 'party';
  readonly asks: number;
  readonly clean: readonly boolean[];
  readonly wrong: number;
  readonly quick: number;
  readonly late: boolean;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): BallFrame;
  nextTap(): boolean;
  opens(): boolean;
  stars(): number;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.ball-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [ButterflyBall],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(ButterflyBall);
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
    document.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
    fixture.detectChanges();
  };
  const play = () => game.round().play;
  const phase = () => game.round().phase;
  const tap = (n: number) => click(`.flower[data-n="${n}"]`);
  const until = async (...phases: Round['phase'][]) => {
    for (let n = 0; n < 100 && !phases.includes(phase()); n++) await wait(250);
    expect(phases).toContain(phase());
  };
  /** The places that fit with what is asked, or null when nobody does. */
  const right = (): readonly number[] | null => {
    const { task, field } = play();
    const [answer] = answersIn(task, field);
    if (!answer || task.kind !== 'swap') return answer ?? null;
    return [
      task.wrong.find((n) => !answer.includes(n))!,
      answer.find((n) => !task.wrong.includes(n))!,
    ];
  };
  /** Some that do not fit. */
  const wrong = (): readonly number[] => {
    if (play().task.kind === 'third')
      return [play().field.findIndex((_, n) => !judge(touch(play(), n))?.good)];
    for (const c of play().field.keys())
      if (c > 1 && !judge([0, 1, c].reduce(touch, play()))!.good) return [0, 1, c];
    throw new Error('Every one fits');
  };
  const answer = () => {
    const places = right();
    if (places) places.forEach(tap);
    else click('.answer');
  };
  /** Finds one trio, and waits until it has danced (and until Nox has had its turn). */
  const solve = async () => {
    answer();
    await until('dance', 'show');
    await until('play', 'party');
  };
  const miss = async () => {
    wrong().forEach(tap);
    await until('miss');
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
    phase,
    tap,
    until,
    right,
    answer,
    solve,
    miss,
    begin: () => click('.start-dock .button'),
  };
}

describe('The Butterfly Ball', () => {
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

  it.each(ballStages.map(({ stage }) => stage))(
    'level %i: everybody dances, and the book has a new butterfly',
    async (stage) => {
      const rounds = recordedRounds();
      const ball = setup(`ball-${stage}`);
      const rival = ballStage(`ball-${stage}`)!.kind === 'rival';
      expect(ball.all('.album button')).toHaveLength(0);
      ball.begin();
      for (let n = 0; n < 40 && ball.phase() !== 'party'; n++) await ball.solve();
      const { clean, score } = ball.game.round();
      const { tasks } = ball.game.round();
      const mine = rival
        ? countOf(ball.play(), 'me')
        : tasks.reduce((sum, { want }) => sum + Math.max(1, want), 0);
      // A golden trio lights two lanterns.
      if (stage === 19) expect(clean.length).toBeLessThanOrEqual(mine);
      else expect(clean).toHaveLength(mine);
      expect(clean).not.toContain(false);
      expect(score).toBe(clean.length * 30);
      expect(ball.all('.play-bar .done, .done')).not.toHaveLength(0);
      await ball.wait(4000);
      expect(ball.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.ball.v1')!).best).toEqual({
        [`ball-${stage}`]: score,
      });
      expect(ball.all('.won-picture')).toHaveLength(1);
      expect(ball.text('.won-tells')).toBe(en[`tells${stage}` as 'tells1']);
      expect(rounds()).toEqual([
        { levelId: `ball-${stage}`, stars: ball.game.stars(), correct: clean.length, mistakes: 0 },
      ]);
      // Who finds a trio in every turn is never behind Nox, except when Nox takes the golden ones.
      if (stage !== 19) expect(ball.game.stars()).toBe(3);
    },
  );

  describe('the levels with a rule of their own', () => {
    it('of three who dance one goes, and another one comes', async () => {
      const ball = setup('ball-16');
      ball.begin();
      expect(ball.text('.status')).toBe(en.askSwap);
      // The card shows from the beginning what is wrong.
      expect(ball.all('app-ball-card [data-match="bad"]').length).toBeGreaterThan(0);
      const { wrong } = ball.play().task;
      const waits = ball.play().field.findIndex((_, n) => !wrong.includes(n));
      ball.tap(waits);
      expect(ball.play().picked).toEqual(wrong);
      ball.tap(wrong[0]!);
      expect(ball.text('.status')).toBe(en.oneMore);
      ball.key('Escape');
      expect(ball.play().picked).toEqual(wrong);
      expect(ball.phase()).toBe('play');
      await ball.solve();
      expect(ball.game.round().clean).toEqual([true]);
    });
    it('a trio that fits is not enough when the moon has a wish', async () => {
      const ball = setup('ball-17');
      ball.begin();
      expect(ball.text('.status')).toMatch(/^The moon wishes: /);
      expect(ball.all('app-ball-card .row.wish')).toHaveLength(1);
      const { task, field } = ball.play();
      const right = answersIn(task, field)[0]!.join();
      triosIn(field)
        .find((trio) => trio.join() !== right)!
        .forEach(ball.tap);
      await ball.until('miss');
      expect(ball.text('.status')).toMatch(/^They fit, but the moon wishes: /);
      expect(ball.all('app-ball-card [data-match="bad"]')).toHaveLength(1);
    });
    it('a trio that leaves somebody over does not dance', async () => {
      const ball = setup('ball-18');
      ball.begin();
      const { task, field } = ball.play();
      const good = answersIn(task, field).map((trio) => trio.join());
      triosIn(field)
        .find((trio) => !good.includes(trio.join()))!
        .forEach(ball.tap);
      await ball.until('miss');
      expect(ball.text('.status')).toBe(en.missLeft);
      await ball.until('play');
      expect(ball.play().field).toEqual(field);
    });
    it('different in everything lights two lanterns', async () => {
      const ball = setup('ball-19');
      ball.begin();
      const best = triosIn(ball.play().field).find(
        (trio) => judge(trio.reduce(touch, ball.play()))!.lights === 2,
      )!;
      best.forEach(ball.tap);
      await ball.until('dance');
      expect(ball.text('.status')).toBe(en.fitsGold);
      await ball.until('nox');
      expect(ball.play().found).toEqual(['me', 'me']);
    });
  });

  it('says what did not fit, and the garden stays as it was', async () => {
    const ball = setup('ball-1');
    ball.begin();
    const { field } = ball.play();
    await ball.miss();
    expect(ball.text('.status')).toMatch(/twice, .* once: that does not fit\.$/);
    // Everything they have in common has its tick, and what is odd its cross.
    expect(ball.game.frame().mood).toBe('sad');
    await ball.until('play');
    expect(ball.play()).toMatchObject({ field, picked: [] });
    await ball.solve();
    expect(ball.game.round()).toMatchObject({ clean: [false], score: 15, wrong: 1 });
  });

  it('goes on at a tap when the miss has been looked at', async () => {
    const ball = setup('ball-4');
    ball.begin();
    await ball.miss();
    ball.click('.flower');
    expect(ball.phase()).toBe('play');
    // One try is free in a garden.
    await ball.solve();
    expect(ball.game.round().clean).toEqual([true]);
    await ball.miss();
    await ball.until('play');
    await ball.miss();
    await ball.until('play');
    await ball.solve();
    expect(ball.game.round().clean).toEqual([true, false]);
  });

  it('sends a butterfly back at a second tap', () => {
    const ball = setup('ball-7');
    ball.begin();
    expect(ball.text('.status')).toBe(en.askClear.replace('{n}', '3'));
    ball.tap(4);
    expect(ball.all('.flower')[4]!.getAttribute('aria-pressed')).toBe('true');
    expect(ball.text('.status')).toBe(en.twoMore);
    ball.tap(2);
    expect(ball.text('.status')).toBe(en.oneMore);
    ball.tap(4);
    expect(ball.play().picked).toEqual([2]);
    ball.key('Escape');
    expect(ball.play().picked).toEqual([]);
    ball.key('3');
    expect(ball.play().picked).toEqual([2]);
  });

  it('shows a newcomer whom to tap, and only until the first has danced', async () => {
    const ball = setup('ball-1');
    ball.begin();
    expect(ball.game.opens()).toBe(true);
    await ball.solve();
    expect(ball.game.opens()).toBe(false);
  });

  it('keeps the star after one look at the lantern, and not after the second', async () => {
    const ball = setup('ball-7');
    ball.begin();
    ball.click('.lantern');
    expect(ball.game.frame().help!.places).toHaveLength(1);
    await ball.solve();
    ball.click('.lantern');
    ball.click('.lantern');
    // The third never lights up.
    expect(ball.game.frame().help!.places).toHaveLength(2);
    ball.click('.lantern');
    expect(ball.game.round().asks).toBe(2);
    await ball.solve();
    expect(ball.game.round().clean).toEqual([true, false]);
  });

  describe('when it may be that nobody fits', () => {
    /** Goes on until a garden with somebody, or with nobody, is there. */
    const reach = async (ball: ReturnType<typeof setup>, somebody: boolean) => {
      while (!!ball.play().task.want !== somebody) await ball.solve();
    };
    it('tells what the third would need, and never whether it is there', async () => {
      const ball = setup('ball-13');
      ball.begin();
      ball.click('.lantern');
      expect(ball.text('.status')).toBe(en.helpTry);
      expect(ball.game.round().asks).toBe(0);
      ball.tap(0);
      ball.tap(1);
      ball.click('.lantern');
      expect(ball.text('.status')).toMatch(/^The third would need: .+, .+, .+\. Is it there\?$/);
      expect(ball.game.frame().help).toBeNull();
    });
    it('does not believe it when three are there', async () => {
      const ball = setup('ball-13');
      ball.begin();
      await reach(ball, true);
      const { at } = ball.game.round();
      ball.click('.answer');
      expect(ball.text('.status')).toBe(en.missSome);
      expect(ball.game.round()).toMatchObject({ at, phase: 'play', wrong: 1 });
    });
    it('goes on when nobody is there', async () => {
      const ball = setup('ball-13');
      ball.begin();
      await reach(ball, false);
      const { score } = ball.game.round();
      ball.click('.answer');
      expect(ball.text('.status')).toBe(en.rightNobody);
      expect(ball.game.round().score).toBe(score + 30);
      await ball.until('play', 'party');
    });
  });

  describe('against Nox', () => {
    it('Nox has its turn after the child, and finds a trio when it is awake', async () => {
      const ball = setup('ball-10');
      ball.begin();
      vi.spyOn(Math, 'random').mockReturnValue(0.1);
      ball.click('.answer');
      expect(ball.phase()).toBe('nox');
      expect(ball.text('.status')).toBe(en.noxLooks);
      // Nobody taps in between.
      ball.click('.flower');
      expect(ball.play().picked).toEqual([]);
      await ball.until('dance');
      expect(ball.text('.status')).toBe(en.noxFound);
      await ball.until('play');
      expect(ball.play().found).toEqual(['nox']);
      // What Nox finds is no trio of the child.
      expect(ball.game.round()).toMatchObject({ clean: [], score: 0 });
    });
    it('Nox nods off when it has not seen one', async () => {
      const ball = setup('ball-10');
      ball.begin();
      vi.spyOn(Math, 'random').mockReturnValue(0.99);
      await ball.miss();
      await ball.until('nox');
      for (let n = 0; n < 20 && ball.text('.status') !== en.noxMissed; n++) await ball.wait(250);
      expect(ball.text('.status')).toBe(en.noxMissed);
      await ball.until('play');
      expect(ball.play().found).toEqual([]);
      expect(ball.text('.status')).toBe(en.askRival);
    });
    it('gives stars even when Nox wins', async () => {
      const ball = setup('ball-10');
      ball.begin();
      vi.spyOn(Math, 'random').mockReturnValue(0.1);
      while (ball.phase() !== 'party') {
        ball.click('.answer');
        await ball.until('dance');
        await ball.until('play', 'party');
      }
      expect(ball.game.stars()).toBe(1);
      await ball.wait(4000);
      expect(ball.game.round().complete).toBe(true);
    });
  });

  it('lets a cloud pass when the time is up: only the bonus is gone', async () => {
    const ball = setup('ball-7', 'fast');
    ball.begin();
    expect(ball.page.querySelector('ui-time-track')).toBeTruthy();
    const { field } = ball.play();
    await ball.wait(4000);
    const near = ball.game.frame().near!;
    await ball.wait(4000);
    expect(ball.game.frame().near!).toBeGreaterThan(near);
    ball.tap(0);
    for (let n = 0; n < 120 && !ball.game.round().late; n++) await ball.wait(250);
    expect(ball.game.round()).toMatchObject({ late: true, phase: 'play' });
    expect(ball.game.frame().clouds).toBe(1);
    expect(ball.text('.status')).toBe(en.cloud);
    expect(ball.play().picked).toEqual([]);
    expect(ball.play().field).toHaveLength(field.length);
    expect(ball.play().field).toEqual(expect.arrayContaining([...field]));
    await ball.solve();
    expect(ball.game.round()).toMatchObject({ quick: 0, clean: [true] });
    await ball.solve();
    expect(ball.game.round().quick).toBe(1);
  });

  it('gives Nox the turn when the cloud comes', async () => {
    const ball = setup('ball-10', 'fast');
    ball.begin();
    for (let n = 0; n < 200 && !ball.game.frame().clouds; n++) await ball.wait(250);
    expect(ball.phase()).toBe('nox');
    expect(ball.text('.status')).toBe(en.cloudRival);
  });

  it('offers the lantern after a while', async () => {
    const ball = setup('ball-5');
    ball.begin();
    await ball.wait(30_000);
    expect(ball.game.nextTap()).toBe(true);
  });

  it('waits with the end while the film is open', async () => {
    const ball = setup('ball-1');
    ball.begin();
    while (ball.phase() !== 'party') await ball.solve();
    ball.click('ui-play-bar .help');
    await ball.wait(12_000);
    expect(ball.game.round().complete).toBe(false);
    ball.click('ui-coach-dialog .primary');
    await ball.wait(8000);
    expect(ball.game.round().complete).toBe(true);
  });

  it('a butterfly of the book tells its story again', () => {
    localStorage.setItem(
      'feenland.ball.v1',
      JSON.stringify({ version: 1, best: { 'ball-3': 100 } }),
    );
    const ball = setup('ball-3');
    ball.click('.album button');
    expect(ball.text('.tells')).toContain(en.tells3);
  });
});
