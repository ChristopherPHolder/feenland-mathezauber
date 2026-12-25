import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { CaterpillarJam } from './jam';
import type { JamFrame } from './jam-frame';
import type { Play, Task } from './jam-game';
import { layoutFor, middleOf, project } from './jam-layout';
import { blockersOf, crawlerOf, roomOf, solve } from './jam-leaf';
import { jamTranslations } from './jam-messages';
import { jamStages } from './jam-stages';

const en = jamTranslations.en;

interface Round {
  readonly tasks: readonly Task[];
  readonly leaf: number;
  readonly play: Play;
  readonly phase: 'play' | 'free' | 'hatch';
  readonly finishes: readonly string[];
  readonly cocoons: readonly string[];
  readonly lamp: number;
  readonly lit: readonly string[];
  readonly late: boolean;
  readonly quick: number;
  readonly score: number;
  readonly bumps: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): JamFrame;
  locked(): boolean;
  nextTap(): string | null;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.jam-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [CaterpillarJam],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(CaterpillarJam);
  fixture.detectChanges();
  const page = fixture.nativeElement as HTMLElement;
  const game = fixture.componentInstance as unknown as Internals;
  const stage = jamStages.find((one) => `jam-${one.stage}` === id)!;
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
  const leaf = () => game.round().play.leaf;
  /** A finger on the lanes, over a place in somebody's lane. */
  const finger = (type: string, id: string, at: number, end = 0) => {
    const one = crawlerOf(game.round().tasks[game.round().leaf]!.leaf, id)!;
    const { x, z } = middleOf(leaf(), one, at);
    const layout = layoutFor(0, 0, leaf(), { timed: pace !== 'off', duo: stage.duo });
    const [dx, dz] = one.lie === 'across' ? [end, 0] : [0, end];
    const { x: clientX, y: clientY } = project(layout, x + dx, 0, z + dz);
    page
      .querySelector('.lanes')!
      .dispatchEvent(new MouseEvent(type, { clientX, clientY, bubbles: true }));
    fixture.detectChanges();
  };
  /** Pulls somebody along the lane. */
  const pull = (id: string, to: number) => {
    const { at } = crawlerOf(leaf(), id)!;
    finger('pointerdown', id, at);
    finger('pointermove', id, (at + to) / 2);
    finger('pointermove', id, to);
    finger('pointerup', id, to);
  };
  const next = () => solve(leaf())![0]!;
  /** Clears the leaf on the shortest way. */
  const clear = () => {
    for (let n = 0; n < 30 && game.round().phase === 'play'; n++) {
      const { id, to } = next();
      pull(id, to);
    }
  };
  return {
    page,
    game,
    stage,
    all,
    text,
    wait,
    click,
    finger,
    pull,
    next,
    clear,
    leaf,
    moves: () => game.round().play.steps.length,
    begin: () => click('.start-dock .button'),
  };
}

describe('Caterpillar Jam', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(jamStages.map(({ stage }) => stage))(
    'level %i: every leaf is cleared by finger, and a butterfly hatches',
    async (stage) => {
      const rounds = recordedRounds();
      const jam = setup(`jam-${stage}`);
      expect(jam.all('.album-strip .mine')).toHaveLength(0);
      jam.begin();
      for (const [n, { best }] of jam.game.round().tasks.entries()) {
        expect(jam.game.round().leaf).toBe(n);
        jam.clear();
        expect(jam.moves()).toBe(best);
        expect(jam.game.locked()).toBe(true);
        await jam.wait(3500);
      }
      const { finishes, phase, tasks, cocoons, play } = jam.game.round();
      expect(phase).toBe('hatch');
      expect(finishes).toEqual(tasks.map(() => 'Best'));
      expect([...cocoons, ...play.out]).toHaveLength(tasks.length * (jam.stage.duo ? 2 : 1));
      await jam.wait(5000);
      expect(jam.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.jam.v1')!).best).toEqual({
        [`jam-${stage}`]: tasks.length * 60,
      });
      expect(rounds()).toEqual([
        { levelId: `jam-${stage}`, stars: 3, correct: tasks.length, mistakes: 0 },
      ]);
    },
  );

  it('follows the finger, but not through others', () => {
    const jam = setup('jam-3');
    jam.begin();
    const { id, to } = jam.next();
    const { at } = crawlerOf(jam.leaf(), id)!;
    jam.finger('pointerdown', id, at);
    jam.finger('pointermove', id, at + (to - at) * 0.5);
    expect(jam.game.frame().held!.at).toBeCloseTo(at + (to - at) * 0.5, 1);
    expect(jam.moves()).toBe(0);
    // Pulled much too far, it stops at the one in the way.
    const way = Math.sign(to - at);
    jam.finger('pointermove', id, at + way * 9);
    const [from, end] = roomOf(jam.leaf(), crawlerOf(jam.leaf(), id)!);
    const last = way > 0 ? end : from;
    expect(Math.abs(jam.game.frame().held!.at - last)).toBeLessThan(0.2);
    // Back where it was: no move.
    jam.finger('pointermove', id, at);
    jam.finger('pointerup', id, at);
    expect(jam.moves()).toBe(0);
    expect(jam.game.frame().held).toBe(null);
  });

  it('crawls one cell on a tap, and bumps when it cannot', () => {
    const jam = setup('jam-3');
    jam.begin();
    const { id, to } = jam.next();
    const { at } = crawlerOf(jam.leaf(), id)!;
    const way = Math.sign(to - at);
    jam.finger('pointerdown', id, at, way * 0.4);
    jam.finger('pointerup', id, at, way * 0.4);
    expect(jam.moves()).toBe(1);
    const stuck = jam
      .leaf()
      .crawlers.find((one) => roomOf(jam.leaf(), one).every((place) => place === one.at));
    if (!stuck) return;
    const { bumps } = jam.game.round();
    jam.finger('pointerdown', stuck.id, stuck.at);
    jam.finger('pointerup', stuck.id, stuck.at);
    expect(jam.moves()).toBe(1);
    expect(jam.game.round().bumps).toBe(bumps + 1);
  });

  it('is played with the keys alone', () => {
    const jam = setup('jam-2');
    jam.begin();
    for (let n = 0; n < 40 && jam.game.round().phase === 'play'; n++) {
      const { id, to } = jam.next();
      const one = crawlerOf(jam.leaf(), id)!;
      const [back, on] =
        one.lie === 'across' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
      const button = jam.page.querySelector(`.crawler[data-id="${id}"]`)!;
      button.dispatchEvent(
        new KeyboardEvent('keydown', { key: to > one.at ? on : back, bubbles: true }),
      );
      TestBed.tick();
    }
    expect(jam.game.round().phase).toBe('free');
    expect(jam.game.round().finishes).toEqual(['Best']);
  });

  it('takes a move back and starts the leaf again', () => {
    const jam = setup('jam-5');
    jam.begin();
    const start = jam.leaf();
    expect(jam.all('.undo')[0]!.disabled).toBe(true);
    const first = jam.next();
    jam.pull(first.id, first.to);
    const after = jam.leaf();
    const second = jam.next();
    jam.pull(second.id, second.to);
    expect(jam.moves()).toBe(2);
    jam.click('.undo');
    expect(jam.leaf()).toEqual(after);
    jam.pull(second.id, second.to);
    jam.click('.restart');
    expect(jam.leaf()).toEqual(start);
    expect(jam.moves()).toBe(0);
  });

  it('the lamp shows who is in the way first, and only then who moves first', async () => {
    const jam = setup('jam-4');
    jam.begin();
    jam.click('.lamp');
    expect(jam.game.frame().lit).toEqual(blockersOf(jam.leaf()));
    expect(jam.text('.hint')).not.toBe('');
    jam.click('.lamp');
    expect(jam.game.frame().lit).toEqual([jam.next().id]);
    expect(jam.text('.hint')).toBe(en.lampMove);
    expect(jam.all('.lamp')[0]!.disabled).toBe(true);
    // Shown who moves first, the leaf does not count for the stars …
    jam.clear();
    expect(jam.game.round().finishes).toEqual(['Free']);
    await jam.wait(3500);
    jam.click('.lamp');
    jam.click('.lamp');
    // … unless the child starts it again.
    jam.click('.restart');
    jam.clear();
    expect(jam.game.round().finishes).toEqual(['Free', 'Best']);
  });

  it('lets the snail take a bite when time is up, and only its bonus with it', async () => {
    const jam = setup('jam-2', 'fast');
    jam.begin();
    expect(jam.page.querySelector('ui-time-track')).toBeTruthy();
    const before = jam.leaf();
    await jam.wait(40_000);
    expect(jam.game.round().late).toBe(true);
    expect(jam.game.frame().bitten).toBe(true);
    expect(jam.leaf()).toEqual(before);
    jam.clear();
    expect(jam.game.round()).toMatchObject({ quick: 0, score: 60, finishes: ['Best'] });
    await jam.wait(3500);
    expect(jam.game.round().late).toBe(false);
    jam.clear();
    expect(jam.game.round().quick).toBe(1);
    expect(jam.game.round().score).toBeGreaterThan(120);
  });

  it('tells a beginner whom to pull, and offers the lamp after a while', async () => {
    const jam = setup('jam-1');
    jam.begin();
    expect(jam.game.frame().calls.length).toBeGreaterThan(0);
    expect(jam.game.nextTap()).toBe(null);
    await jam.wait(26_000);
    expect(jam.game.nextTap()).toBe('lamp');
    for (let n = 0; n < 2; n++) {
      jam.clear();
      await jam.wait(3500);
    }
    expect(jam.game.round().leaf).toBe(2);
    expect(jam.game.frame().calls).toEqual([]);
  });

  it('waits with the end while the film is open', async () => {
    const jam = setup('jam-5');
    jam.begin();
    for (let n = jam.game.round().tasks.length; n > 0; n--) {
      jam.clear();
      await jam.wait(3500);
    }
    jam.click('ui-play-bar .help');
    await jam.wait(10_000);
    expect(jam.game.round().complete).toBe(false);
    jam.click('ui-coach-dialog .primary');
    await jam.wait(500);
    expect(jam.game.round().complete).toBe(true);
  });

  it('reaches every place in a lane by presses alone, as a screen reader does it', () => {
    for (const stage of [1, 5, 8, 13]) {
      const jam = setup(`jam-${stage}`);
      jam.begin();
      for (const { id } of jam.leaf().crawlers) {
        const one = crawlerOf(jam.leaf(), id)!;
        // Rosa and Benno leave the leaf at the end of their lane.
        if (id === 'A' || id === 'B') continue;
        const [from, to] = roomOf(jam.leaf(), one);
        const seen = new Set([one.at]);
        for (let n = 0; n < (to - from) * 2; n++) {
          jam.page.querySelector<HTMLElement>(`[data-id="${id}"]`)!.click();
          if (jam.game.locked()) break;
          seen.add(crawlerOf(jam.leaf(), id)!.at);
        }
        if (jam.game.locked()) break;
        expect(seen.size, `level ${stage}, ${id}`).toBe(to - from + 1);
      }
      TestBed.resetTestingModule();
    }
  });
});
