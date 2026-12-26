import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { SunbeamPalace } from './ray';
import type { RayFrame } from './ray-frame';
import { lightOf, type RayPlay } from './ray-game';
import type { Point, RayLayout } from './ray-layout';
import { rayTranslations } from './ray-messages';
import { awake, type Board, solve } from './ray-optics';
import { gateCell } from './ray-layout';
import { rayStages } from './ray-stages';

const en = rayTranslations.en;

interface Round {
  readonly play: RayPlay;
  readonly halls: readonly Board[];
  readonly phase: 'play' | 'glad' | 'leaves' | 'party';
  readonly clean: readonly boolean[];
  readonly early: number;
  readonly late: boolean;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): RayFrame;
  layout(): RayLayout;
  beads(): readonly unknown[];
  calls(): string | null;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.ray-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [SunbeamPalace],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(SunbeamPalace);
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
  const key = (name: string) => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
    fixture.detectChanges();
  };
  const play = () => game.round().play;
  const phase = () => game.round().phase;
  /** A finger on the picture. */
  const tap = ({ x, y }: Point) => {
    const event = new MouseEvent('pointerdown', { clientX: x, clientY: y, bubbles: true, button: 0 }); // prettier-ignore
    Object.assign(event, { pointerId: 1, pointerType: 'touch' });
    root.querySelector('.glass')!.dispatchEvent(event);
    fixture.detectChanges();
  };
  const until = async (...phases: Round['phase'][]) => {
    for (let n = 0; n < 80 && !phases.includes(phase()); n++) await wait(250);
    expect(phases).toContain(phase());
  };
  const spot = (name: string) => click(`.spot[data-spot="${name}"]`);
  const LEANS = [null, '/', '\\'] as const;
  /** Sets the mirrors of one hall right, without letting the light in. */
  const arrange = () => {
    const { board } = play();
    if (board.kind === 'guess')
      return spot(`statue ${awake(board, lightOf(play())).indexOf(true)}`);
    const way = solve(board)!;
    if (board.kind === 'gate') return spot(`gate ${way.gate}`);
    if (board.kind === 'shade') {
      way.put.forEach((put, n) => put !== play().put[n] && !put && spot(`stand ${n}`));
      way.put.forEach((put, n) => put !== play().put[n] && spot(`stand ${n}`));
      return;
    }
    for (let n = 0; n < board.mirrors.length; n++) {
      const right = () => play().solved || play().tilts[n] === way.tilts[n] && play().slid![n] === way.slid![n]; // prettier-ignore
      for (let k = 0; k < 3 && !right(); k++) spot(`mirror ${n}`);
    }
    // First the ones that go away or move, so there is a mirror in the hand for the others.
    for (let n = 0; n < board.stands.length; n++) {
      const [from, to] = [LEANS.indexOf(play().put[n] as '/'), LEANS.indexOf(way.put[n] as '/')];
      for (let k = 0; k < (to - from + 3) % 3; k++) spot(`stand ${n}`);
    }
  };
  const wakeAll = async () => {
    arrange();
    if (!play().solved) click('.go.sun');
    expect(play().solved).toBe(true);
    await until('glad');
    await until('play', 'party');
  };
  return { game, all, text, wait, click, key, tap, play, phase, arrange, wakeAll, spot, until, root, begin: () => click('.start-dock .button') }; // prettier-ignore
}

describe('The Sunbeam Palace', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(rayStages.map(({ stage }) => stage))(
    'level %i: whoever thinks well gets every star, and an animal wakes up',
    async (stage) => {
      const rounds = recordedRounds();
      const page = setup(`ray-${stage}`);
      expect(page.all('.album button')).toHaveLength(0);
      page.begin();
      for (let n = 0; n < 8 && page.phase() !== 'party'; n++) await page.wakeAll();
      const { clean, score } = page.game.round();
      expect(clean).toEqual(page.game.beads().map(() => true));
      await page.wait(6000);
      expect(page.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.ray.v1')!).best).toEqual({
        [`ray-${stage}`]: score,
      });
      expect(page.text('.won-tells')).toBe(en[`tells${stage}` as 'tells1']);
      expect(rounds()).toEqual([
        { levelId: `ray-${stage}`, stars: 3, correct: clean.length, mistakes: 0 },
      ]);
    },
  );

  it('shows the light at once in level 1, wherever the mirror sends it', () => {
    const page = setup('ray-1');
    page.begin();
    expect(page.all('.go.sun')).toHaveLength(0);
    const before = page.game.frame().legs;
    expect(before.length).toBeGreaterThan(1);
    const { mirrors } = page.play().board;
    for (const [n, mirror] of mirrors.entries()) {
      if (page.play().solved) break;
      page.tap(page.game.layout().place(mirror));
      expect(page.play().tilts[n]).not.toBe(mirror.tilt);
    }
  });

  it('keeps the light on after a miss, and gives fewer points', async () => {
    const page = setup('ray-2');
    page.begin();
    await page.wakeAll();
    page.click('.go.sun');
    expect(page.play()).toMatchObject({ misses: 1, open: true, solved: false });
    await page.wait(3000);
    expect(page.text('.note')).toBe(en.stillSleeps);
    expect(page.all('.go.sun')).toHaveLength(0);
    await page.wakeAll();
    expect(page.game.round().clean).toEqual([true, false]);
  });

  it('says no to the wrong animal, and does not show the way', async () => {
    const page = setup('ray-3');
    page.begin();
    const wrong = awake(page.play().board, lightOf(page.play())).indexOf(false);
    page.spot(`statue ${wrong}`);
    expect(page.text('.note')).toBe(en.notThis);
    expect(page.game.frame().legs).toEqual([]);
    expect(page.all(`.spot[data-spot="statue ${wrong}"]`)).toHaveLength(0);
    await page.wakeAll();
    expect(page.game.round().clean).toEqual([false]);
  });

  it('says when there is no mirror left', () => {
    const page = setup('ray-7');
    page.begin();
    page.spot('stand 0');
    page.spot('stand 1');
    expect(page.text('.note')).toContain(en.noMirror);
    expect(page.play().put.filter(Boolean)).toHaveLength(1);
  });

  it('puts stones into the light, no more than there are', async () => {
    const page = setup('ray-15');
    page.begin();
    page.click('.go.sun');
    await page.wait(3000);
    expect(page.text('.note')).toBe(en.batShade);
    page.click('.ask');
    expect(page.text('.note')).toBe(en.helpShade);
    expect(page.game.frame().lost).toEqual(page.play().board.bats[0]);
    page.spot('stand 0');
    if (!page.play().solved) {
      page.spot('stand 1');
      expect(page.text('.note')).toContain(en.noStone);
    }
    await page.wakeAll();
    expect(page.game.round().clean).toEqual([false]);
  });

  it('turns both mirrors on a chain, and slides the one on rails to where a finger finds it', () => {
    const twins = setup('ray-16');
    twins.begin();
    const pair = twins.play().board.mirrors.flatMap(({ twin }, n) => (twin === 0 ? [n] : []));
    const before = twins.play().tilts;
    twins.spot(`mirror ${pair[0]}`);
    for (const n of pair) expect(twins.play().tilts[n]).not.toBe(before[n]);
    TestBed.resetTestingModule();
    const rails = setup('ray-17');
    rails.begin();
    const [mirror] = rails.play().board.mirrors;
    for (const cell of [mirror!.rail![0]!, mirror!.rail![1]!, mirror!.rail![2]!]) {
      const now = rails.play().slid![0]!;
      expect(rails.game.frame().at[0]).toEqual(mirror!.rail![now]);
      rails.tap(rails.game.layout().place(rails.game.frame().at[0]!));
      expect(rails.play().slid![0]).toBe((now + 1) % 3);
      expect(cell).toBeTruthy();
    }
  });

  it('opens a window at a tap: the wrong one shows where its light goes', async () => {
    const page = setup('ray-18');
    page.begin();
    expect(page.all('.go.sun')).toHaveLength(0);
    const { board } = page.play();
    const right = solve(board)!.gate!;
    page.click('.ask');
    expect(page.text('.note')).toBe(en.helpBack);
    // Help begins at the animal, and never comes as far as the window.
    const [last] = page.game.frame().legs;
    expect(last!.meets).toBe('statue');
    page.click('.ask');
    expect(page.game.frame().legs.some(({ start }) => !start)).toBe(false);
    const wrong = board.suns.findIndex((_, n) => n !== right);
    page.tap(page.game.layout().place(gateCell(board.suns[wrong]!)));
    expect(page.play()).toMatchObject({ open: true, solved: false, gate: wrong, wrong: [wrong] });
    expect(page.game.frame().gates.filter(Boolean)).toHaveLength(1);
    await page.wait(3000);
    expect(page.text('.note')).toBe(en.notWindow);
    expect(page.all('.spot')).toHaveLength(board.suns.length - 1);
    await page.wakeAll();
    expect(page.game.round().clean).toEqual([false]);
  });

  it('hops when a child waits long, and help shows how the light begins', async () => {
    const page = setup('ray-4');
    page.begin();
    await page.wait(40_000);
    expect(page.game.calls()).toBe('ask');
    page.click('.ask');
    expect(page.game.frame().legs).toHaveLength(1);
    expect(page.text('.note')).toBe(en.helpWay);
    page.click('.ask');
    expect(page.game.frame().legs).toHaveLength(2);
    await page.wakeAll();
    expect(page.game.round().clean).toEqual([false]);
  });

  it('has a name for everything that can be reached with the keys, and Enter lets the sun in', () => {
    const page = setup('ray-4');
    page.begin();
    const names = page.all('.spot').map((one) => one.getAttribute('aria-label')!);
    expect(names.length).toBeGreaterThan(1);
    expect(new Set(names).size).toBe(names.length);
    page.key('Enter');
    expect(page.play().open).toBe(true);
  });

  it('gets dark when the time is up: only the bonus is gone', async () => {
    const page = setup('ray-2', 'fast');
    page.begin();
    expect(page.root.querySelector('ui-time-track')).toBeTruthy();
    for (let n = 0; n < 300 && !page.game.round().late; n++) await page.wait(250);
    expect(page.game.round()).toMatchObject({ late: true, phase: 'play', early: 0 });
    expect(page.game.frame().moon).toBe(true);
    await page.wakeAll();
    expect(page.game.round()).toMatchObject({ late: false, early: 0, clean: [true] });
    await page.wakeAll();
    expect(page.game.round().early).toBe(1);
  });

  it('goes on with a tap, but not by accident right after the last mirror', async () => {
    const page = setup('ray-2');
    page.begin();
    page.arrange();
    page.click('.go.sun');
    await page.until('glad');
    page.tap({ x: 10, y: 10 });
    expect(page.phase()).toBe('glad');
    await page.wait(1000);
    page.tap({ x: 10, y: 10 });
    expect(page.phase()).toBe('leaves');
  });

  it('waits with the end while the film is open', async () => {
    const page = setup('ray-2');
    page.begin();
    while (page.phase() !== 'party') await page.wakeAll();
    page.click('ui-play-bar .help');
    await page.wait(12_000);
    expect(page.game.round().complete).toBe(false);
    page.click('ui-coach-dialog .primary');
    await page.wait(8000);
    expect(page.game.round().complete).toBe(true);
  });

  it('tells something about the animal that is tapped', () => {
    localStorage.setItem('feenland.ray.v1', JSON.stringify({ version: 1, best: { 'ray-3': 100 } }));
    const page = setup('ray-3');
    page.click('.album button');
    expect(page.all('.album button')[0]!.getAttribute('aria-pressed')).toBe('true');
    expect(page.text('.tells')).toContain(en.tells3);
  });
});
