import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { WildPlace } from './wild';
import { fewest, many } from './wild-day';
import type { WildFrame } from './wild-frame';
import { answerOf, isLiving, type WildPlay } from './wild-game';
import type { KindId } from './wild-kinds';
import { wildTranslations } from './wild-messages';
import { huntersOf, wildStages, type WildTask } from './wild-stages';
import { KIND_WORDS } from './wild-words';

const en = wildTranslations.en;

interface Round {
  readonly tasks: readonly WildTask[];
  readonly at: number;
  readonly play: WildPlay;
  readonly phase: 'opens' | 'play' | 'day' | 'trouble' | 'done' | 'back' | 'party';
  readonly clean: readonly boolean[];
  readonly dry: number;
  readonly late: boolean;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): WildFrame;
  nextTap(): boolean;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.wild-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [WildPlace],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(WildPlace);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const game = fixture.componentInstance as unknown as Internals;
  const all = (selector: string) => [...root.querySelectorAll<HTMLButtonElement>(selector)];
  const text = (selector: string) => root.querySelector(selector)?.textContent?.trim() ?? '';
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
  const play = () => game.round().play;
  const phase = () => game.round().phase;
  const until = async (...phases: Round['phase'][]) => {
    for (let n = 0; n < 90 && !phases.includes(phase()); n++) await wait(250);
    expect(phases).toContain(phase());
  };
  const add = (kind: KindId, by: number) => {
    for (let n = 0; n < Math.abs(by); n++)
      click(`li[data-kind="${kind}"] ${by > 0 ? '.more' : '.less'}`);
  };
  const card = (kind: KindId) => click(`.card-who[data-kind="${kind}"]`);
  /** Nearly nobody: one of every kind. */
  const oneEach = () => {
    const { task, counts } = play();
    for (const kind of task.kinds) if (!many(counts, kind)) add(kind, 1);
  };
  /** One place, up to the next one or the party. */
  const solve = async () => {
    await until('play');
    const { task, counts } = play();
    const { at } = game.round();
    if (isLiving(task)) {
      const good = fewest(task.kinds, task.fixed, task.appetite);
      const steps = task.kinds.map((kind) => [kind, good[kind]! - many(counts, kind)] as const);
      // First who leaves: that makes room.
      for (const [kind, by] of [...steps].sort((a, b) => a[1] - b[1])) add(kind, by);
      click('.go');
    } else while (!play().solved) card(answerOf(play())!);
    for (let n = 0; n < 120 && game.round().at === at && phase() !== 'party'; n++) await wait(250);
  };
  return { game, all, text, wait, click, play, phase, until, add, card, oneEach, solve, root, begin: () => click('.start-dock .button') }; // prettier-ignore
}

describe('The Little Wilderness', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(wildStages.map(({ stage }) => stage))(
    'level %i: who gets every place to live at once gets every star, and a photo',
    async (stage) => {
      const rounds = recordedRounds();
      const wild = setup(`wild-${stage}`);
      expect(wild.all('.album button')).toHaveLength(0);
      wild.begin();
      for (let n = 0; n < 8 && wild.phase() !== 'party'; n++) await wild.solve();
      const { clean, score, tasks } = wild.game.round();
      expect(clean).toEqual(tasks.map(() => true));
      await wild.wait(6000);
      expect(wild.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.wild.v1')!).best).toEqual({
        [`wild-${stage}`]: score,
      });
      expect(wild.all('.won-picture')).toHaveLength(1);
      expect(wild.text('.won-tells')).toBe(en[`tells${stage}` as 'tells1']);
      expect(rounds()).toEqual([
        { levelId: `wild-${stage}`, stars: 3, correct: tasks.length, mistakes: 0 },
      ]);
    },
  );

  it('shows who is hungry, and gives everybody back to try again', async () => {
    const wild = setup('wild-3');
    wild.begin();
    wild.oneEach();
    const before = wild.play().counts;
    wild.click('.go');
    expect(wild.phase()).toBe('day');
    await wild.until('trouble');
    expect(wild.text('.status')).not.toBe(en.day);
    expect(wild.all('.bubble').length).toBeGreaterThan(0);
    expect(wild.play().misses).toBe(1);
    await wild.until('play');
    expect(wild.play().counts).toEqual(before);
    // What was wrong is still written there, until something changes.
    const said = wild.text('.status');
    wild.add(wild.play().task.kinds[0]!, 1);
    expect(wild.text('.status')).not.toBe(said);
    await wild.solve();
    expect(wild.game.round().clean).toEqual([false]);
  });

  it('lets the child change something while the trouble is still there to be seen', async () => {
    const wild = setup('wild-3');
    wild.begin();
    wild.oneEach();
    wild.click('.go');
    await wild.until('trouble');
    const [plant] = wild.play().task.kinds;
    wild.add(plant!, 1);
    expect(wild.phase()).toBe('play');
    expect(many(wild.play().counts, plant!)).toBe(2);
  });

  it('does not begin the day while a kind is missing, and that is no mistake', () => {
    const wild = setup('wild-1');
    wild.begin();
    wild.click('.go');
    expect(wild.phase()).toBe('play');
    expect(wild.play().misses).toBe(0);
    const missing = wild.play().task.kinds[0]!;
    expect(wild.text('.status')).toContain(KIND_WORDS.en[missing].them);
  });

  it('says when there is no more room', () => {
    const wild = setup('wild-1');
    wild.begin();
    const { task } = wild.play();
    if (!isLiving(task)) throw new Error('a place');
    wild.add(task.kinds[0]!, task.room);
    expect(wild.text('.status')).toBe(en.missFull);
    expect(wild.text('.room')).toContain(en.room.replace('{n}', '0'));
    expect(wild.all(`li[data-kind="${huntersOf(task.kinds)[0]}"] .step`)).toHaveLength(0);
  });

  it('lets a kind go, and brings it back in the end', async () => {
    const wild = setup('wild-4');
    wild.begin();
    const { task } = wild.play();
    if (task.kind !== 'gone') throw new Error('somebody goes');
    const here = () => wild.game.frame().creatures.some(({ kind }) => kind === task.lost);
    expect(wild.phase()).toBe('opens');
    expect(here()).toBe(true);
    await wild.until('play');
    expect(here()).toBe(false);
    wild.card(task.cards.find((kind) => kind !== task.answer)!);
    expect(wild.all('.card-who.gone')).toHaveLength(1);
    wild.card(task.answer);
    expect(wild.phase()).toBe('done');
    await wild.until('back');
    expect(here()).toBe(true);
    expect(wild.text('.status')).toBe(en.backAgain);
    // And at the party nobody is missing.
    while (wild.phase() !== 'party') await wild.solve();
    const { lost } = wild.play().task as Extract<WildTask, { kind: 'gone' }>;
    expect(wild.game.frame().creatures.some(({ kind }) => kind === lost)).toBe(true);
  });

  it('helps with a look at the food, never with a number', () => {
    const wild = setup('wild-5');
    wild.begin();
    wild.click('.ask');
    const { task, look } = wild.play();
    expect(look).toBe(huntersOf(task.kinds)[0]);
    expect(wild.all('.farm .look').length).toBeGreaterThan(1);
    expect(wild.text('.status')).toContain(KIND_WORDS.en[look!].them);
    expect(wild.text('.status')).not.toMatch(/\d/);
  });

  it('lets it rain when the time is up: only the bonus is gone', async () => {
    const wild = setup('wild-1', 'fast');
    wild.begin();
    expect(wild.root.querySelector('ui-time-track')).toBeTruthy();
    for (let n = 0; n < 200 && !wild.game.round().late; n++) await wild.wait(250);
    expect(wild.game.round()).toMatchObject({ late: true, phase: 'play', dry: 0 });
    expect(wild.game.frame().rain).toBe(true);
    await wild.solve();
    expect(wild.game.round()).toMatchObject({ late: false, dry: 0, clean: [true] });
    await wild.solve();
    expect(wild.game.round().dry).toBe(1);
  });

  it('shows the way through the very first place, and no further', async () => {
    const wild = setup('wild-1');
    wild.begin();
    for (let n = 0; n < 12 && !wild.all('.go.calls').length; n++) wild.click('.more.calls');
    wild.click('.go');
    await wild.until('done');
    await wild.until('play');
    expect(wild.all('.farm .calls, .go.calls')).toHaveLength(0);
  });

  it('offers the lamp after a while', async () => {
    const wild = setup('wild-5');
    wild.begin();
    await wild.wait(40_000);
    expect(wild.game.nextTap()).toBe(true);
  });

  it('waits with the end while the film is open', async () => {
    const wild = setup('wild-2');
    wild.begin();
    while (wild.phase() !== 'party') await wild.solve();
    wild.click('ui-play-bar .help');
    await wild.wait(12_000);
    expect(wild.game.round().complete).toBe(false);
    wild.click('ui-coach-dialog .primary');
    await wild.wait(8000);
    expect(wild.game.round().complete).toBe(true);
  });

  it('a photo of the collection tells something', () => {
    localStorage.setItem(
      'feenland.wild.v1',
      JSON.stringify({ version: 1, best: { 'wild-3': 100 } }),
    );
    const wild = setup('wild-3');
    wild.click('.album button');
    expect(wild.text('.tells')).toContain(en.tells3);
  });
});
