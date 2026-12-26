import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { WhoIsAwake } from './awake';
import type { AwakeFrame } from './awake-frame';
import { type Play, sleepersOf } from './awake-game';
import {
  alike,
  bestQuestion,
  cardsOf,
  questionId,
  saysYes,
  type Single,
  worstLeft,
} from './awake-house';
import { awakeTranslations } from './awake-messages';
import { asksOf, awakeStages, type Search } from './awake-stages';

const en = awakeTranslations.en;

interface Round {
  readonly tasks: readonly Search[];
  readonly at: number;
  readonly play: Play;
  readonly phase: 'play' | 'found' | 'party';
  readonly clever: readonly boolean[];
  readonly neat: number;
  readonly quick: number;
  readonly races: number;
  readonly magpie: readonly number[];
  readonly late: boolean;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  dial: WritableSignal<number>;
  frame(): AwakeFrame;
  cardCalls(): boolean;
  nextTap(): string | null;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.awake-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [WhoIsAwake],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(WhoIsAwake);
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
  const play = () => game.round().play;
  const lit = () => play().search.residents.filter(({ id }) => play().lit.includes(id));
  /** Asks with the finger: a card, or the dial and its button. */
  const ask = (question = bestQuestion(lit(), asksOf(play().search))!) => {
    if (question.kind === 'over' && play().search.dial) {
      game.dial.set(question.n);
      fixture.detectChanges();
      return click('.go');
    }
    const cards = cardsOf(question).map(card);
    cards.forEach((one) => click(one));
    // One card alone is tapped twice where two make a question.
    if (play().search.pairs && cards.length === 1) click(cards[0]!);
  };
  const card = (question: Single) => `.card[data-ask="${questionId(question)}"]`;
  /** Fills the letter with cards that tell the windows apart, and sends it. */
  const write = () => {
    const { questions, letter } = play().search;
    const fill = (from: number, chosen: readonly Single[]): readonly Single[] | null => {
      if (chosen.length === letter) return alike(lit(), chosen) ? null : chosen;
      for (let n = from; n < questions.length; n++) {
        const found = fill(n + 1, [...chosen, questions[n]!]);
        if (found) return found;
      }
      return null;
    };
    for (const one of fill(0, [])!) click(card(one));
    click('.send');
  };
  const windowOf = (one: number) => click(`.window[data-id="${one}"]`);
  const lightsOut = () => {
    for (let n = 0; n < 100 && play().open; n++) windowOf(sleepersOf(play())[0]!);
  };
  const search = () => {
    for (let n = 0; n < 12 && game.round().phase === 'play'; n++) {
      if (play().search.letter) write();
      else ask();
      lightsOut();
    }
  };
  return {
    page,
    game,
    all,
    text,
    wait,
    click,
    play,
    lit,
    ask,
    write,
    windowOf,
    lightsOut,
    search,
    begin: () => click('.start-dock .button'),
  };
}

describe('Who Is Still Awake?', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(awakeStages.map(({ stage }) => stage))(
    'level %i: everybody awake is found by finger, and Flora reads a new story',
    async (stage) => {
      const rounds = recordedRounds();
      const night = setup(`awake-${stage}`);
      expect(night.all('.album-strip .mine')).toHaveLength(0);
      night.begin();
      const { tasks } = night.game.round();
      for (const n of tasks.keys()) {
        expect(night.game.round().at).toBe(n);
        night.search();
        expect(night.game.round().phase).toBe('found');
        expect(night.game.frame().found).toBe(tasks[n]!.awake);
        await night.wait(3750);
      }
      const { clever, phase, races } = night.game.round();
      expect(phase).toBe('party');
      expect(clever).toEqual(tasks.map(() => true));
      await night.wait(5000);
      expect(night.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.awake.v1')!).best).toEqual({
        [`awake-${stage}`]: tasks.length * 50 + races * 15,
      });
      expect(night.all('.won-picture')).toHaveLength(1);
      expect(rounds()).toEqual([
        { levelId: `awake-${stage}`, stars: 3, correct: tasks.length, mistakes: 0 },
      ]);
    },
  );

  it('makes one question of two cards, and lets the second one be the same again', () => {
    const night = setup('awake-16');
    night.begin();
    expect(night.text('.status')).toBe(en.askPair);
    const { questions } = night.play().search;
    night.click('.card', 0);
    expect(night.play().asked).toHaveLength(0);
    expect(night.text('.status')).toBe(en.askSecond);
    expect(night.all('.card')[0]!.getAttribute('aria-pressed')).toBe('true');
    // The lamp counts for both cards together.
    night.click('.lamp');
    const both = night
      .lit()
      .filter((one) => [questions[0]!, questions[1]!].some((card) => saysYes(one, card))).length;
    expect(night.all('.card')[1]!.querySelector('.split b')!.textContent).toBe(String(both));
    night.click('.card', 1);
    expect(night.play().asked[0]!.question).toEqual({
      kind: 'either',
      of: [questions[0], questions[1]],
    });
    expect(night.all('.reply app-awake-ask')).toHaveLength(2);
    night.lightsOut();
    // Both cards can be used again, with another one.
    expect(night.all('.card')[0]!.disabled).toBe(false);
    night.click('.card', 2);
    night.click('.card', 2);
    expect(night.play().asked[1]!.question).toEqual(questions[2]);
  });

  it('sends a letter only when it is full, and shows all the answers on the cards', () => {
    const night = setup('awake-19');
    night.begin();
    expect(night.text('.status')).toBe(en.askLetter.replace('{n}', '4'));
    expect(night.all('.send')[0]!.disabled).toBe(true);
    for (const n of [0, 1, 2, 3]) night.click('.card', n);
    expect(night.all('.asked .picked')).toHaveLength(4);
    // A fifth card does not fit; one that is taken can go back.
    night.click('.card', 4);
    expect(night.all('.card.picked')).toHaveLength(4);
    night.click('.card', 0);
    expect(night.all('.send')[0]!.disabled).toBe(true);
    night.click('.lamp');
    expect(night.text('.status')).not.toContain('{');
    night.click('.card', 0);
    expect(night.play().asked).toHaveLength(0);
    night.click('.send');
    expect(night.play().asked).toHaveLength(4);
    expect(night.all('.card .stamp')).toHaveLength(4);
  });

  it('writes another letter when the first one left some lights on', () => {
    const night = setup('awake-19');
    night.begin();
    for (let n = 0; n < 6 && night.game.round().phase === 'play'; n++) {
      // Whatever lies there first.
      while (night.all('.send')[0]!.disabled && night.all('.card:not(.asked):not(.picked)').length)
        night.click('.card:not(.asked):not(.picked)');
      night.click('.send');
      night.lightsOut();
    }
    expect(night.game.round().phase).toBe('found');
  });

  it('says no for yes while the moon is upside down', () => {
    const night = setup('awake-18');
    night.begin();
    expect(night.game.frame().upsideDown).toBe(true);
    expect(night.text('.fib')).toBe(en.fibPill);
    night.ask();
    const { yes, says } = night.play().asked[0]!;
    expect(says).toBe(!yes);
    expect(night.text('.reply b')).toBe(says ? en.yes : en.no);
    expect(night.text('.banner')).toBe(says ? en.yes : en.no);
  });

  it('moves the dial in tens, never past the ends', () => {
    const night = setup('awake-20');
    night.game.round.update((round) => ({ ...round, at: 2 }));
    night.begin();
    night.game.round.update((round) => ({ ...round, at: 2 }));
    night.game.dial.set(970);
    TestBed.tick();
    const steps = () => night.all('app-awake-dial .step');
    expect(steps().map((one) => one.textContent!.trim())).toEqual(['−100', '−10', '+10', '+100']);
    steps()[3]!.click();
    TestBed.tick();
    expect(night.game.dial()).toBe(980);
    expect(steps()[3]!.disabled).toBe(true);
  });

  it('answers with yes or no, and says whose light goes out', () => {
    const night = setup('awake-1');
    night.begin();
    expect(night.text('.status')).toBe(en.askFirst);
    const { search } = night.play();
    const question = search.questions[0]!;
    night.ask(question);
    const yes = saysYes(search.residents[search.awake]!, question);
    expect(night.text('.reply b')).toBe(yes ? en.yes : en.no);
    expect(night.text('.banner')).toBe(yes ? en.yes : en.no);
    // The other cards wait until the lights are out.
    expect(night.all('.card').every(({ disabled }) => disabled)).toBe(true);
    night.lightsOut();
    expect(night.all('button.window')).toHaveLength(night.play().lit.length);
    expect(night.all(`.card[data-ask="${questionId(question)}"]`)[0]!.disabled).toBe(true);
    expect(night.all('.asked .done')).toHaveLength(1);
  });

  it('keeps the light of somebody who may still be awake', () => {
    const night = setup('awake-2');
    night.begin();
    night.ask();
    const before = night.play().lit;
    night.windowOf(night.play().search.awake);
    expect(night.play()).toMatchObject({ lit: before, slips: 1 });
    expect(night.text('.status')).toContain(en.slip);
    night.lightsOut();
    // One slip is forgiven, but the bonus for a neat search is gone.
    night.search();
    expect(night.game.round()).toMatchObject({ clever: [true], neat: 0 });
  });

  it('shows the questions to a child that taps a window first', () => {
    const night = setup('awake-6');
    localStorage.setItem('feenland.awake-guided.v1', '9');
    night.begin();
    night.windowOf(0);
    expect(night.play().asked).toHaveLength(0);
    expect(night.game.cardCalls()).toBe(true);
  });

  it('takes a guess with "I know who!", and lets the child think again', () => {
    const night = setup('awake-5');
    night.begin();
    const { awake, residents } = night.play().search;
    night.click('.know');
    expect(night.text('.status')).toBe(en.guessWho);
    night.click('.know');
    expect(night.play().asked).toHaveLength(0);
    const wrong = (awake + 1) % residents.length;
    night.click('.know');
    night.windowOf(wrong);
    expect(night.play().lit).toHaveLength(residents.length - 1);
    expect(night.play().asked).toHaveLength(1);
    night.click('.know');
    night.windowOf(awake);
    expect(night.game.round()).toMatchObject({ phase: 'found', clever: [true] });
  });

  it('does not count a search as clever after too many questions', async () => {
    const night = setup('awake-4');
    night.begin();
    const { goal } = night.play().search;
    // The worst question there is, again and again.
    for (let n = 0; n < 20 && night.game.round().phase === 'play'; n++) {
      const lit = night.lit();
      const worst = night
        .play()
        .search.questions.filter((question) => worstLeft(lit, question) < lit.length)
        .sort((a, b) => worstLeft(lit, b) - worstLeft(lit, a))[0]!;
      night.ask(worst);
      night.lightsOut();
    }
    const { play, clever, score } = night.game.round();
    expect(clever).toEqual([play.asked.length <= goal]);
    expect(score).toBe(play.asked.length <= goal ? 50 : 30);
  });

  it('the lamp counts for every card how many would say yes', () => {
    const night = setup('awake-4');
    night.begin();
    expect(night.all('.split')).toHaveLength(0);
    night.click('.lamp');
    const { questions, residents } = night.play().search;
    expect(night.all('.split')).toHaveLength(questions.length);
    const label = night.all('.card')[0]!.getAttribute('aria-label')!;
    const yes = residents.filter((one) => saysYes(one, questions[0]!)).length;
    expect(label).toContain(String(yes));
    expect(label).toContain(String(residents.length - yes));
    expect(night.all('.lamp')[0]!.disabled).toBe(true);
    night.search();
    // Clever all the same: the child chose the questions itself.
    expect(night.game.round()).toMatchObject({ clever: [true], neat: 0, score: 40 });
  });

  it('is played with presses alone, and every window says who lives there', () => {
    const night = setup('awake-7');
    night.begin();
    const [first] = night.play().search.residents;
    expect(night.all('button.window')[0]!.getAttribute('aria-label')).toContain(String(first!.n));
    night.ask();
    expect(night.page.querySelector('.status')!.textContent).toMatch(/yes|no/i);
  });

  it('puts out half of the street with one tap', () => {
    const night = setup('awake-10');
    night.begin();
    night.ask({ kind: 'over', n: 5 });
    night.windowOf(sleepersOf(night.play())[0]!);
    expect(night.play()).toMatchObject({ open: false });
    expect(night.all('button.window')).toHaveLength(5);
  });

  it('lets the sun come up when time is up, and only the bonus is gone', async () => {
    const night = setup('awake-1', 'fast');
    night.begin();
    expect(night.page.querySelector('ui-time-track')).toBeTruthy();
    const early = night.game.frame().dawn!;
    await night.wait(20_000);
    expect(night.game.frame().dawn!).toBeGreaterThan(early);
    await night.wait(50_000);
    expect(night.game.round().late).toBe(true);
    expect(night.game.frame().dawn).toBe(1);
    night.search();
    expect(night.game.round()).toMatchObject({ quick: 0, score: 50, clever: [true] });
    await night.wait(3750);
    expect(night.game.round().late).toBe(false);
    night.search();
    expect(night.game.round().quick).toBe(1);
    expect(night.game.round().score).toBeGreaterThan(100);
  });

  it('lets the magpie search along, and losing the race costs only its bonus', () => {
    const night = setup('awake-14');
    night.begin();
    const all = night.play().search.residents.length;
    expect(night.game.frame().magpie).toBe(all);
    night.game.round.update((round) => ({ ...round, magpie: [round.play.search.magpieSeeks] }));
    TestBed.tick();
    expect(night.game.frame().magpie).toBe(1);
    night.search();
    expect(night.game.round()).toMatchObject({ races: 0, clever: [true], score: 50 });
  });

  it('offers the lamp after a while', async () => {
    const night = setup('awake-3');
    night.begin();
    expect(night.game.cardCalls()).toBe(true);
    await night.wait(26_000);
    expect(night.game.nextTap()).toBe('lamp');
  });

  it('waits with the end while the film is open', async () => {
    const night = setup('awake-10');
    night.begin();
    for (let n = night.game.round().tasks.length; n > 0; n--) {
      night.search();
      await night.wait(3750);
    }
    night.click('ui-play-bar .help');
    await night.wait(10_000);
    expect(night.game.round().complete).toBe(false);
    night.click('ui-coach-dialog .primary');
    await night.wait(500);
    expect(night.game.round().complete).toBe(true);
  });
});
