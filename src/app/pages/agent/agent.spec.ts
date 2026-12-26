import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { AgentChameleon } from './agent';
import { SIZE, wheelTurn } from './agent-code';
import type { AgentFrame } from './agent-frame';
import type { Task } from './agent-game';
import { agentTranslations } from './agent-messages';
import { agentStages } from './agent-stages';

const en = agentTranslations.en;

interface Round {
  readonly n: number;
  readonly count: number;
  readonly task: Task;
  readonly found: readonly (string | null)[];
  readonly active: number;
  readonly turn: number;
  readonly misses: number;
  readonly nonsense: string | null;
  readonly wrong: unknown;
  readonly phase: 'play' | 'open' | 'party';
  readonly caught: readonly string[];
  readonly finishes: readonly string[];
  readonly late: boolean;
  readonly quick: number;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): AgentFrame;
  locked(): boolean;
  nextTap(): string | null;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.agent-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [AgentChameleon],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(AgentChameleon);
  fixture.detectChanges();
  const page = fixture.nativeElement as HTMLElement;
  const game = fixture.componentInstance as unknown as Internals;
  const all = (selector: string) => [...page.querySelectorAll<HTMLButtonElement>(selector)];
  const text = (selector: string) => page.querySelector(selector)?.textContent?.trim() ?? '';
  const wait = async (ms: number) => {
    for (let t = 0; t < ms; t += 100) {
      vi.advanceTimersByTime(100);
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
  const pick = (one: string) => click(`[data-pick="${one}"]`);
  /** Turns the wheel the short way to where the message can be read. */
  const set = () => {
    const { task, turn } = game.round();
    const off = wheelTurn(task.turn - turn);
    const back = off > SIZE / 2;
    for (let n = 0; n < (back ? SIZE - off : off); n++) click(back ? '.turn.back' : '.turn.on');
  };
  /** Reads the message without a slip. */
  const solve = async () => {
    const { task } = game.round();
    if (task.kind.way === 'set') {
      set();
      click('.read');
    } else for (const one of task.wanted) pick(one);
    for (let n = 0; n < 40 && game.round().phase === 'play'; n++) await wait(100);
  };
  return { page, game, all, text, wait, click, pick, set, solve, begin: () => click('.start-dock .button') }; // prettier-ignore
}

describe('Agent Chameleon', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(agentStages.map(({ stage }) => stage))(
    'level %i: every message can be read without a slip',
    async (stage) => {
      const rounds = recordedRounds();
      const agent = setup(`agent-${stage}`);
      expect(agent.all('.album-strip .mine')).toHaveLength(0);
      agent.begin();
      const { count } = agent.game.round();
      for (let n = 0; n < count; n++) {
        expect(agent.game.round().n).toBe(n);
        const { toy } = agent.game.round().task.word;
        await agent.solve();
        expect(agent.game.round().phase).toBe('open');
        expect(agent.game.round().caught.at(-1)).toBe(toy);
        await agent.wait(3200);
      }
      expect(agent.game.round().phase).toBe('party');
      expect(agent.game.round().finishes).toEqual(Array(count).fill('Best'));
      expect(new Set(agent.game.round().caught).size).toBe(count);
      await agent.wait(5000);
      expect(agent.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.agent.v1')!).best).toEqual({
        [`agent-${stage}`]: count * 75,
      });
      expect(rounds()).toEqual([
        { levelId: `agent-${stage}`, stars: 3, correct: count, mistakes: 0 },
      ]);
    },
  );

  it('shakes off a wrong letter and says nothing about the right one', async () => {
    const agent = setup('agent-1');
    agent.begin();
    const { task } = agent.game.round();
    const wrong = task.picks.find((one) => one !== task.wanted[0])!;
    agent.pick(wrong);
    expect(agent.game.round()).toMatchObject({ misses: 1, active: 0 });
    expect(agent.game.frame().noes).toBe(1);
    expect(agent.text('.status')).toBe(en.wrong);
    expect(agent.all('.calls')).toHaveLength(0);
    await agent.wait(1000);
    expect(agent.game.round().wrong).toBe(null);
    // One slip is allowed, two are not.
    await agent.solve();
    expect(agent.game.round().finishes).toEqual(['Clean']);
    await agent.wait(3200);
    for (let n = 0; n < 2; n++) {
      const { task: next } = agent.game.round();
      agent.pick(next.picks.find((one) => one !== next.wanted[0])!);
    }
    await agent.solve();
    expect(agent.game.round().finishes).toEqual(['Clean', 'Free']);
    expect(agent.game.round().score).toBe(60 + 40);
  });

  it('lets the child begin with any letter, but not in a chain of jumps', () => {
    const signs = setup('agent-2');
    signs.begin();
    signs.click('app-agent-strip button', 2);
    expect(signs.game.round().active).toBe(2);
    const { task } = signs.game.round();
    signs.pick(task.wanted[2]!);
    expect(signs.game.round().found[2]).toBe(task.wanted[2]);
    expect(signs.game.round().active).toBe(3);
    TestBed.resetTestingModule();
    const jumps = setup('agent-9');
    jumps.begin();
    expect(jumps.all('app-agent-strip button:not([disabled])')).toHaveLength(0);
  });

  it('takes letters from the keyboard, and arrows for the wheel', () => {
    const agent = setup('agent-7');
    agent.begin();
    const press = (key: string) => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      TestBed.tick();
    };
    press(agent.game.round().task.wanted[0]!.toLowerCase());
    expect(agent.game.round().found[0]).toBe(agent.game.round().task.wanted[0]);
    TestBed.resetTestingModule();
    const wheel = setup('agent-13');
    wheel.begin();
    const { turn } = wheel.game.round();
    press('ArrowRight');
    press('ArrowRight');
    press('ArrowLeft');
    expect(wheel.game.round().turn).toBe(turn + 1);
  });

  it('reads nonsense with a wrong wheel, and lets the child turn on', async () => {
    const agent = setup('agent-15');
    agent.begin();
    agent.click('.read');
    expect(agent.game.round().misses).toBe(1);
    expect(agent.game.round().nonsense).toHaveLength(agent.game.round().task.word.text.length);
    expect(agent.text('.status')).toBe(en.wrongTurn);
    expect(agent.game.locked()).toBe(true);
    await agent.wait(1800);
    expect(agent.game.locked()).toBe(false);
    await agent.solve();
    expect(agent.game.round().finishes).toEqual(['Clean']);
  });

  it('the lamp leaves several buttons bright, the right one among them, and costs nothing', async () => {
    const agent = setup('agent-2');
    agent.begin();
    const { wanted, picks } = agent.game.round().task;
    agent.click('.lamp');
    const dim = agent.all('.pick.dim').map((one) => one.dataset['pick']);
    expect(dim).not.toContain(wanted[0]);
    expect(picks.length - dim.length).toBeGreaterThanOrEqual(3);
    agent.pick(wanted[0]!);
    expect(agent.all('.pick.dim')).toHaveLength(0);
    agent.pick(wanted[1]!);
    expect(agent.game.round().misses).toBe(0);
  });

  it('lets the torch go out, and only its bonus with it', async () => {
    const agent = setup('agent-1', 'fast');
    agent.begin();
    expect(agent.page.querySelector('ui-time-track')).toBeTruthy();
    await agent.wait(60_000);
    expect(agent.game.round().late).toBe(true);
    expect(agent.game.frame().late).toBe(true);
    await agent.solve();
    expect(agent.game.round()).toMatchObject({ quick: 0, score: 75, finishes: ['Best'] });
    await agent.wait(3200);
    expect(agent.game.round().late).toBe(false);
    await agent.solve();
    expect(agent.game.round().quick).toBe(1);
    expect(agent.game.round().score).toBeGreaterThan(150);
  });

  it('calls a beginner to all the buttons at once, and after a while to the lamp', async () => {
    const agent = setup('agent-1');
    agent.begin();
    expect(agent.game.nextTap()).toBe('picks');
    await agent.wait(40_000);
    expect(agent.game.nextTap()).toBe('lamp');
    for (let n = 0; n < 2; n++) {
      await agent.solve();
      await agent.wait(3200);
    }
    expect(agent.game.nextTap()).toBe(null);
  });

  it('waits with the end while the film is open', async () => {
    const agent = setup('agent-3');
    agent.begin();
    for (let n = agent.game.round().count; n > 0; n--) {
      await agent.solve();
      await agent.wait(3200);
    }
    agent.click('ui-play-bar .help');
    await agent.wait(10_000);
    expect(agent.game.round().complete).toBe(false);
    agent.click('ui-coach-dialog .primary');
    await agent.wait(500);
    expect(agent.game.round().complete).toBe(true);
  });
});
