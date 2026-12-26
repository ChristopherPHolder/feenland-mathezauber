import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { WanderingLibrary } from './maze';
import {
  cellOf,
  type Gate,
  gatesOf,
  lookAhead,
  type Maze,
  push,
  reach,
  standsAt,
  type Step,
} from './maze-board';
import type { FrameBook, MazeFrame } from './maze-frame';
import { canFetch, type Match, pushIn, solveBooks, type Task, think } from './maze-game';
import { mazeTranslations } from './maze-messages';
import { mazeStages } from './maze-stages';

const en = mazeTranslations.en;

interface Round {
  readonly n: number;
  readonly kinds: readonly (readonly number[])[];
  readonly task: Task | null;
  readonly left: readonly FrameBook[];
  readonly match: Match | null;
  readonly phase: 'push' | 'walk' | 'moves' | 'found' | 'party';
  readonly pushes: number;
  readonly finishes: readonly string[];
  readonly late: boolean;
  readonly quick: number;
  readonly score: number;
  readonly noes: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  maze(): Maze;
  frame(): MazeFrame;
  locked(): boolean;
  hares(): boolean;
  nextTap(): string | null;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.maze-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [WanderingLibrary],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(WanderingLibrary);
  fixture.detectChanges();
  const page = fixture.nativeElement as HTMLElement;
  const game = fixture.componentInstance as unknown as Internals;
  const stage = mazeStages.find((one) => `maze-${one.stage}` === id)!;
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
  const arrow = ({ lie, line, way }: Gate) => click(`[data-gate="${lie} ${line} ${way}"]`);
  const next = (): Step => {
    const { task, left, pushes } = game.round();
    if (left.length > 1) return solveBooks(game.maze(), left, 2)![0]!;
    const most = Math.max(1, task!.best - pushes) + 1;
    return lookAhead(game.maze(), 0, { most }).get(left[0]!.tile)!.steps[0]!;
  };
  /** Walks to the right place, turns the loose piece and pushes. */
  const play = async ({ stand, gate, turn }: Step) => {
    if (!game.round().match && stand !== standsAt(game.maze(), 0)) {
      click(`[data-cell="${stand}"]`);
      await wait(2500);
    }
    for (let n = 0; n < turn; n++) click('.loose');
    arrow(gate);
  };
  /** Fetches the book the child is asked for on a shortest way. */
  const fetch = async () => {
    const { n } = game.round();
    for (let k = 0; k < 6 && game.round().n === n && game.round().phase === 'push'; k++) {
      await play(next());
      await wait(750);
      const busy = () => {
        const { phase, left } = game.round();
        return phase === 'moves' || (phase === 'found' && left.length > 1);
      };
      while (busy()) await wait(250);
    }
    await wait(2000);
  };
  /** A push that does not bring the mole to the book. */
  const miss = (): Gate => {
    const book = game.round().left[0]!.tile;
    return gatesOf(game.maze()).find((gate) => {
      const after = push(game.maze(), gate);
      return !reach(after, standsAt(after, 0)).includes(cellOf(after, book));
    })!;
  };
  return { page, game, stage, all, text, wait, click, arrow, next, play, fetch, miss, begin: () => click('.start-dock .button') }; // prettier-ignore
}

describe('The Wandering Library', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(mazeStages.filter(({ kind }) => kind === 'fetch').map(({ stage }) => stage))(
    'level %i: every book can be fetched with the fewest pushes',
    async (stage) => {
      const rounds = recordedRounds();
      const maze = setup(`maze-${stage}`);
      expect(maze.all('.album-strip .mine')).toHaveLength(0);
      maze.begin();
      const count = maze.game.round().kinds.length;
      for (let n = 0; n < count; n++) {
        expect(maze.game.round().n).toBe(n);
        await maze.fetch();
      }
      expect(maze.game.round().phase).toBe('party');
      expect(maze.game.round().finishes).toEqual(Array(count).fill('Best'));
      await maze.wait(5000);
      expect(maze.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.maze.v1')!).best).toEqual({
        [`maze-${stage}`]: count * 60,
      });
      expect(rounds()).toEqual([
        { levelId: `maze-${stage}`, stars: 3, correct: count, mistakes: 0 },
      ]);
    },
  );

  it.each(mazeStages.filter(({ kind }) => kind === 'match').map(({ stage }) => stage))(
    'level %i: a match against the hare comes to an end',
    async (stage) => {
      const rounds = recordedRounds();
      const maze = setup(`maze-${stage}`);
      maze.begin();
      const { need } = maze.stage as { need: number };
      for (let turn = 0; turn < 120 && maze.game.round().phase !== 'party'; turn++) {
        while (maze.game.locked() && maze.game.round().phase !== 'party') await maze.wait(250);
        const { match, phase } = maze.game.round();
        if (phase === 'party') break;
        const { step, to } = think(match!, { sees: 1, plans: 1 });
        await maze.play(step);
        await maze.wait(750);
        if (maze.game.round().phase === 'walk') {
          if (to === standsAt(maze.game.maze(), 0)) maze.click('.stay');
          else maze.click(`[data-cell="${to}"]`);
        }
        await maze.wait(500);
      }
      const { won } = maze.game.round().match!;
      expect(Math.max(won[0].length, won[1].length)).toBe(need);
      await maze.wait(5000);
      expect(maze.game.round().complete).toBe(true);
      const stars = won[0].length === need ? 3 : won[1].length - won[0].length === 1 ? 2 : 1;
      expect(rounds()).toEqual([
        { levelId: `maze-${stage}`, stars, correct: won[0].length, mistakes: need - won[0].length },
      ]);
    },
  );

  it('two books: a push that opens one way only leaves the other book to be fetched', async () => {
    const maze = setup('maze-15');
    maze.begin();
    const { left } = maze.game.round();
    const gate = gatesOf(maze.game.maze()).find((one) => {
      const after = push(maze.game.maze(), one);
      const near = reach(after, standsAt(after, 0));
      return left.filter(({ tile }) => near.includes(cellOf(after, tile))).length === 1;
    })!;
    maze.arrow(gate);
    await maze.wait(1500);
    if (maze.game.round().phase === 'found') expect(maze.text('.status')).toBe(en.statusFirst);
    await maze.wait(3000);
    expect(maze.game.round()).toMatchObject({ n: 0, pushes: 1, phase: 'push', finishes: [] });
    expect(maze.game.round().left).toHaveLength(1);
    expect(maze.text('.status')).toBe(en.askRest);
    expect(maze.all('.bead.now .got')).toHaveLength(1);
    maze.click('.restart');
    expect(maze.game.round().left).toHaveLength(2);
  });

  it('nobody pushes where the cat sleeps', async () => {
    const maze = setup('maze-16');
    maze.begin();
    const shut = maze.all('.arrow.shut');
    expect(shut).toHaveLength(4);
    const before = maze.game.maze();
    for (const arrow of shut) {
      expect(arrow.getAttribute('aria-label')).toBe(en.catGate);
      arrow.click();
    }
    await maze.wait(1000);
    expect(maze.game.maze()).toEqual(before);
    expect(maze.game.round().noes).toBe(4);
    expect(maze.game.round().pushes).toBe(0);
  });

  it('does not walk where no way leads, and shows where ways lead instead', async () => {
    localStorage.setItem('feenland.maze-guided.v1', '5');
    const maze = setup('maze-3');
    maze.begin();
    const near = reach(maze.game.maze(), standsAt(maze.game.maze(), 0));
    const far = maze.game.maze().tiles.findIndex((_, cell) => !near.includes(cell));
    const before = maze.game.maze();
    expect(maze.game.frame().near).toEqual([]);
    maze.click(`[data-cell="${far}"]`);
    expect(maze.game.maze()).toEqual(before);
    expect(maze.game.round().noes).toBe(1);
    expect(maze.text('.status')).toBe(en.noWay);
    expect(maze.game.frame().near).toHaveLength(near.length);
    await maze.wait(3000);
    expect(maze.text('.status')).not.toBe(en.noWay);
  });

  it('lets a push go round, and the child start again', async () => {
    const maze = setup('maze-4');
    maze.begin();
    await maze.fetch();
    const start = maze.game.maze();
    expect(maze.all('.restart')[0]!.disabled).toBe(true);
    maze.arrow(maze.miss());
    expect(maze.game.locked()).toBe(true);
    await maze.wait(1000);
    expect(maze.game.round().pushes).toBe(1);
    expect(maze.game.maze().tiles).not.toEqual(start.tiles);
    maze.click('.restart');
    expect(maze.game.maze()).toEqual(start);
    // Somebody who has started again has seen something: that is "within the goal" now.
    await maze.fetch();
    expect(maze.game.round().finishes).toEqual(['Best', 'Clean']);
  });

  it('counts the pushes against the goal', async () => {
    const maze = setup('maze-2');
    maze.begin();
    for (let n = 0; n < 2; n++) {
      maze.arrow(maze.miss());
      await maze.wait(1000);
    }
    expect(maze.game.round().pushes).toBe(2);
    await maze.fetch();
    expect(maze.game.round().finishes).toEqual(['Free']);
    expect(maze.game.round().score).toBe(30);
  });

  it('the lamp shows the ways first, and only then a line, never from which end', async () => {
    const maze = setup('maze-8');
    maze.begin();
    maze.click('.lamp');
    const { near, far, line } = maze.game.frame();
    expect(near.length).toBeGreaterThan(0);
    expect(far.length).toBeGreaterThan(0);
    expect(line).toBe(null);
    expect(maze.text('.hint')).toBe(en.lampWays);
    maze.click('.lamp');
    expect(maze.game.frame().line).toBeTruthy();
    expect(maze.text('.hint')).toBe(en.lampLine);
    expect(maze.all('.lamp')[0]!.disabled).toBe(true);
    // Both arrows of that line shine, and they look the same: which way is for the child to find.
    const asked = maze.all('.arrow.asked').map(({ className }) => className);
    expect(asked).toHaveLength(2);
    expect(asked[0]).toBe(asked[1]);
    await maze.fetch();
    expect(maze.game.round().finishes).toEqual(['Free']);
    maze.click('.lamp');
    maze.click('.lamp');
    maze.click('.restart');
    await maze.fetch();
    expect(maze.game.round().finishes).toEqual(['Free', 'Clean']);
  });

  it('turns the loose piece on the desk and with the keyboard', () => {
    const maze = setup('maze-7');
    maze.begin();
    const label = () => maze.all('.loose')[0]!.getAttribute('aria-label');
    const before = label();
    maze.click('.loose');
    if (maze.game.maze().spare!.open !== 15) expect(label()).not.toBe(before);
    for (let n = 0; n < 3; n++)
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }));
    TestBed.tick();
    expect(label()).toBe(before);
  });

  it('against the hare nobody may push back at once', async () => {
    const maze = setup('maze-12');
    maze.begin();
    const { match } = maze.game.round();
    // A push after which the mole cannot fetch its book, so that it is asked where to go.
    const gate = gatesOf(match!.maze).find((one) => !canFetch(pushIn(match!, one, 0), 0))!;
    maze.arrow(gate);
    await maze.wait(1000);
    if (maze.game.round().phase === 'walk') maze.click('.stay');
    expect(maze.game.hares()).toBe(true);
    expect(maze.all('.arrow.shut')).toHaveLength(1);
    expect(maze.text('.status')).toBe(en.hareThinks);
    for (let n = 0; n < 60 && (maze.game.hares() || maze.game.locked()); n++) await maze.wait(250);
    // Now the hare has pushed, and it is another arrow that is closed.
    const [shut] = maze.all('.arrow.shut');
    expect(shut!.getAttribute('aria-label')).toBe(en.shutGate);
    const tiles = maze.game.maze().tiles;
    shut!.click();
    expect(maze.game.maze().tiles).toEqual(tiles);
  });

  it('lets the candle go out, and only its bonus with it', async () => {
    const maze = setup('maze-2', 'fast');
    maze.begin();
    expect(maze.page.querySelector('ui-time-track')).toBeTruthy();
    const before = maze.game.maze();
    await maze.wait(24_000);
    expect(maze.game.round().late).toBe(true);
    expect(maze.game.frame().dark).toBe(true);
    expect(maze.game.maze()).toEqual(before);
    await maze.fetch();
    expect(maze.game.round()).toMatchObject({ quick: 0, score: 60, finishes: ['Best'], late: false }); // prettier-ignore
    await maze.fetch();
    expect(maze.game.round().quick).toBe(1);
    expect(maze.game.round().score).toBeGreaterThan(120);
  });

  it('shows a beginner the ways, and offers the lamp after a while', async () => {
    const maze = setup('maze-1');
    maze.begin();
    expect(maze.game.nextTap()).toBe('arrows');
    // All of them hop: none is pointed out.
    expect(maze.all('.arrow.calls')).toHaveLength(maze.all('.arrow').length);
    expect(maze.game.frame().near.length).toBeGreaterThan(0);
    await maze.wait(26_000);
    expect(maze.game.nextTap()).toBe('lamp');
    for (let n = 0; n < 2; n++) await maze.fetch();
    expect(maze.game.nextTap()).toBe(null);
    expect(maze.game.frame().near).toEqual([]);
  });

  it('waits with the end while the film is open', async () => {
    const maze = setup('maze-6');
    maze.begin();
    for (let n = maze.game.round().kinds.length; n > 0; n--) await maze.fetch();
    maze.click('ui-play-bar .help');
    await maze.wait(10_000);
    expect(maze.game.round().complete).toBe(false);
    maze.click('ui-coach-dialog .primary');
    await maze.wait(500);
    expect(maze.game.round().complete).toBe(true);
  });

  it('says what lies on every piece of floor, and which ones can be walked to', () => {
    const maze = setup('maze-9');
    maze.begin();
    const near = reach(maze.game.maze(), standsAt(maze.game.maze(), 0));
    const cells = maze.all('.cell');
    expect(cells).toHaveLength(25);
    cells.forEach((cell, n) => {
      const label = cell.getAttribute('aria-label')!;
      const here = n === standsAt(maze.game.maze(), 0);
      expect(label.includes(en.moleHere)).toBe(here);
      expect(label.includes(en.canWalk)).toBe(near.includes(n) && !here);
      expect(cell.getAttribute('tabindex')).toBe(near.includes(n) && !here ? null : '-1');
    });
  });
});
