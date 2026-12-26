import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import type { DropPoint } from '../../shared/drag-to-zone';
import { nextHang } from './testing/next-hang';
import { WashingDay } from './wash';
import type { WashFrame } from './wash-frame';
import { lineOf, type Play } from './wash-game';
import { layoutFor, lineAt, pegAt, type Point, project } from './wash-layout';
import { type Line, MOST } from './wash-lines';
import { washTranslations } from './wash-messages';
import { type Wash, washStages } from './wash-stages';

const en = washTranslations.en;

interface Round {
  readonly tasks: readonly Wash[];
  readonly wash: number;
  readonly play: Play;
  readonly phase: 'play' | 'dry' | 'party';
  readonly finishes: readonly string[];
  readonly lamp: number;
  readonly shown: number;
  readonly late: boolean;
  readonly quick: number;
  readonly score: number;
  readonly bumps: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): WashFrame;
  locked(): boolean;
  nextTap(): string | null;
  basketCalls(): boolean;
  dragging(event: { id: number; at: DropPoint | null }): void;
  drop(event: { id: number; at: DropPoint }): void;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.wash-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [WashingDay],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(WashingDay);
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
  const layout = () => layoutFor(0, 0, play().lines.length, { timed: pace !== 'off' });
  /** The middle of a line, or of a sock that hangs, on the screen. */
  const spotOf = (where: { line: number } | { sock: number }): Point => {
    if ('line' in where) {
      const { left, right, y } = lineAt(layout(), where.line);
      return project(layout(), (left + right) / 2, y - 0.6);
    }
    const line = lineOf(play(), where.sock);
    const socks = play().lines[line]!;
    const n = socks.findIndex((sock) => sock.id === where.sock);
    const peg = pegAt(layout(), line, n, play().pegs?.[line] ?? socks.length);
    return project(layout(), peg.x, peg.y - 0.6);
  };
  const finger = (type: string, { x: clientX, y: clientY }: Point) => {
    page
      .querySelector('.lines')!
      .dispatchEvent(new MouseEvent(type, { clientX, clientY, bubbles: true }));
    fixture.detectChanges();
  };
  const tap = (at: Point) => {
    finger('pointerdown', at);
    finger('pointerup', at);
  };
  /** Takes a sock in the hand with a tap, wherever it is. */
  const take = (sock: number) => {
    if (lineOf(play(), sock) < 0) click(`app-wash-basket [data-id="${sock}"]`);
    else tap(spotOf({ sock }));
  };
  /** Tap, tap. */
  const tapTo = (sock: number, line: number) => {
    take(sock);
    if (line < 0) click('app-wash-basket .down');
    else tap(spotOf({ line }));
  };
  /** Pulls a sock to a line. */
  const pullTo = (sock: number, line: number) => {
    const to = spotOf({ line });
    if (lineOf(play(), sock) < 0) {
      game.dragging({ id: sock, at: { ...to, inside: true } });
      game.drop({ id: sock, at: { ...to, inside: true } });
      return fixture.detectChanges();
    }
    const from = spotOf({ sock });
    finger('pointerdown', from);
    finger('pointermove', { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 });
    finger('pointermove', to);
    finger('pointerup', to);
  };
  /** Hangs the whole wash, by turns with taps and by pulling. */
  const wash = () => {
    for (let n = 0; n < 60 && !game.locked(); n++) {
      const { id, to } = nextHang(play())!;
      if (n % 2 && to >= 0) pullTo(id, to);
      else tapTo(id, to);
    }
  };
  return {
    page,
    game,
    all,
    text,
    wait,
    click,
    finger,
    tap,
    take,
    tapTo,
    pullTo,
    spotOf,
    wash,
    play,
    begin: () => click('.start-dock .button'),
  };
}
const ids = (line: Line) => line.map(({ id }) => id);

describe('Washing Day', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(washStages.map(({ stage }) => stage))(
    'level %i: every wash is hung by finger, and Wilma gets new socks',
    async (stage) => {
      const rounds = recordedRounds();
      const day = setup(`wash-${stage}`);
      expect(day.all('.album-strip .mine')).toHaveLength(0);
      day.begin();
      const { tasks } = day.game.round();
      for (const n of tasks.keys()) {
        expect(day.game.round().wash).toBe(n);
        day.wash();
        expect(day.game.round().phase).toBe('dry');
        await day.wait(3000);
      }
      const { finishes, phase } = day.game.round();
      expect(phase).toBe('party');
      expect(finishes).toEqual(tasks.map(() => 'Alone'));
      await day.wait(5000);
      expect(day.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.wash.v1')!).best).toEqual({
        [`wash-${stage}`]: tasks.length * 60,
      });
      expect(rounds()).toEqual([
        { levelId: `wash-${stage}`, stars: 3, correct: tasks.length, mistakes: 0 },
      ]);
    },
  );

  it('takes a sock in the hand and puts it back with a second tap', () => {
    const day = setup('wash-2');
    day.begin();
    const [sock] = day.play().basket;
    day.take(sock!.id);
    expect(day.game.frame().held).toEqual({ id: sock!.id, at: null });
    expect(day.text('.status')).toBe(en.askWhere);
    day.take(sock!.id);
    expect(day.game.frame().held).toBe(null);
    expect(day.play().before).toBe(null);
  });

  it('follows the finger with a sock from a line, and says which line it would go to', () => {
    const day = setup('wash-2');
    day.begin();
    const [first] = day.play().lines[0]!.length ? day.play().lines[0]! : day.play().lines[1]!;
    const from = day.spotOf({ sock: first!.id });
    const free = day.play().lines.findIndex((line) => !line.length);
    const to = day.spotOf({ line: free });
    day.finger('pointerdown', from);
    // A hand that trembles does not pull.
    day.finger('pointermove', { x: from.x + 3, y: from.y });
    expect(day.game.frame().held).toBe(null);
    day.finger('pointermove', to);
    expect(day.game.frame().held).toMatchObject({ id: first!.id });
    expect(day.game.frame().held!.at).not.toBe(null);
    expect(day.game.frame().over).toBe(free);
    day.finger('pointerup', to);
    expect(ids(day.play().lines[free]!)).toEqual([first!.id]);
    // Let go in the sky, it goes back where it was.
    const back = day.play();
    day.finger('pointerdown', day.spotOf({ sock: first!.id }));
    day.finger('pointermove', { x: -400, y: -60 });
    day.finger('pointerup', { x: -400, y: -60 });
    expect(day.play()).toBe(back);
    expect(day.game.frame().held).toBe(null);
  });

  it('is played with presses alone, as the keys and a screen reader do it', () => {
    const day = setup('wash-6');
    day.begin();
    for (let n = 0; n < 30 && !day.game.locked(); n++) {
      const { id, to } = nextHang(day.play())!;
      day.click(`[data-id="${id}"]`);
      if (to < 0) day.click('app-wash-basket .down');
      else day.click(`.line[data-line="${to}"]`);
    }
    expect(day.game.round().finishes).toEqual(['Alone']);
  });

  it('puts a sock from a line back into the basket', () => {
    const day = setup('wash-2');
    day.begin();
    const line = day.play().lines.findIndex((one) => one.length > 0);
    const [first] = day.play().lines[line]!;
    const { length } = day.play().basket;
    day.take(first!.id);
    expect(day.text('.status')).toBe(en.askOther);
    day.click('app-wash-basket .down');
    expect(day.play().basket).toHaveLength(length + 1);
    expect(day.play().basket.at(-1)).toEqual(first);
  });

  it('refuses a sock on a full line and says why', () => {
    const day = setup('wash-3');
    day.begin();
    const round = day.game.round();
    const full = Array.from({ length: MOST }, (_, n) => ({ id: 50 + n, hue: 0 as const, n }));
    const lines = [full, ...round.play.lines.slice(1)];
    day.game.round.set({ ...round, play: { ...round.play, lines } });
    const [sock] = day.play().basket;
    day.tapTo(sock!.id, 0);
    expect(day.game.round().bumps).toBe(1);
    expect(day.game.frame().bump).toBe(0);
    expect(day.play().lines[0]).toHaveLength(MOST);
    expect(day.text('.banner')).toBe(en.fullBanner);
    // It stays in the hand for another line.
    expect(day.game.frame().held?.id).toBe(sock!.id);
  });

  it('says that something does not belong together, but not what', () => {
    const day = setup('wash-1');
    day.begin();
    const round = day.game.round();
    const line: Line = [
      { id: 90, hue: 0, n: 3 },
      { id: 91, hue: 1, n: 4 },
    ];
    day.game.round.set({ ...round, play: { ...round.play, lines: [line, []] } });
    TestBed.tick();
    expect(day.game.frame().states).toEqual(['clash', 'empty']);
    expect(day.text('.status')).toBe(en.askClash);
  });

  it('takes a move back and starts the wash again', () => {
    const day = setup('wash-5');
    day.begin();
    const { lines, basket } = day.play();
    expect(day.all('.undo')[0]!.disabled).toBe(true);
    const first = nextHang(day.play())!;
    day.tapTo(first.id, first.to);
    const after = day.play();
    const second = nextHang(day.play())!;
    day.pullTo(second.id, second.to);
    day.click('.undo');
    expect(day.play()).toBe(after);
    day.pullTo(second.id, second.to);
    day.click('.restart');
    expect(day.play()).toMatchObject({ lines, basket, before: null });
  });

  it('the lamp shows one sock first, and only then who belongs on a line', async () => {
    const day = setup('wash-6');
    day.begin();
    day.click('.lamp');
    expect(day.game.frame().lit).toHaveLength(1);
    expect(day.text('.hint')).toBe(en.lampDown);
    day.click('.lamp');
    expect(day.game.frame().lit.length).toBeGreaterThan(2);
    expect(day.text('.hint')).toBe(en.lampLine);
    expect(day.all('.lamp')[0]!.disabled).toBe(true);
    // Shown a whole line, the wash does not count for the stars …
    day.wash();
    expect(day.game.round().finishes).toEqual(['Helped']);
    await day.wait(3000);
    day.click('.lamp');
    day.click('.lamp');
    // … unless the child starts it again; one sock is only a hint.
    day.click('.restart');
    day.click('.lamp');
    day.wash();
    expect(day.game.round().finishes).toEqual(['Helped', 'Clean']);
  });

  it('lets it rain when time is up, and only the bonus is gone', async () => {
    const day = setup('wash-2', 'fast');
    day.begin();
    expect(day.page.querySelector('ui-time-track')).toBeTruthy();
    const early = day.game.frame().cloud!;
    const before = day.play();
    await day.wait(20_000);
    expect(day.game.frame().cloud!).toBeGreaterThan(early);
    await day.wait(40_000);
    expect(day.game.round().late).toBe(true);
    expect(day.game.frame()).toMatchObject({ wet: true, cloud: 1 });
    expect(day.play()).toEqual(before);
    day.wash();
    expect(day.game.round()).toMatchObject({ quick: 0, score: 60, finishes: ['Alone'] });
    await day.wait(3000);
    expect(day.game.round().late).toBe(false);
    day.wash();
    expect(day.game.round().quick).toBe(1);
    expect(day.game.round().score).toBeGreaterThan(120);
  });

  it('shows a beginner what to tap, and offers the lamp after a while', async () => {
    const day = setup('wash-1');
    day.begin();
    expect(day.game.basketCalls()).toBe(true);
    day.take(day.play().basket[0]!.id);
    expect(day.game.basketCalls()).toBe(false);
    expect(day.game.frame().calls.length).toBeGreaterThan(0);
    expect(day.game.nextTap()).toBe(null);
    await day.wait(31_000);
    expect(day.game.nextTap()).toBe('lamp');
    for (let n = 0; n < 2; n++) {
      day.wash();
      await day.wait(3000);
    }
    expect(day.game.round().wash).toBe(2);
    day.take(day.play().basket[0]!.id);
    expect(day.game.frame().calls).toEqual([]);
  });

  it('does not take a frozen sock down, by tap, by pulling or with a key', () => {
    const day = setup('wash-18');
    day.begin();
    const cold = day
      .play()
      .lines.flat()
      .find(({ ice }) => ice)!;
    const line = lineOf(day.play(), cold.id);
    const before = day.play();
    day.take(cold.id);
    expect(day.text('.banner')).toBe(en.iceBanner);
    expect(day.game.frame()).toMatchObject({ held: null, bump: line, bumps: 1 });
    const from = day.spotOf({ sock: cold.id });
    day.finger('pointerdown', from);
    day.finger('pointermove', { x: from.x + 60, y: from.y + 60 });
    day.finger('pointerup', { x: from.x + 60, y: from.y + 60 });
    expect(day.game.round().bumps).toBe(2);
    day.click(`.on-line[data-id="${cold.id}"]`);
    expect(day.game.round().bumps).toBe(3);
    expect(day.play()).toBe(before);
    expect(day.page.querySelector(`[data-id="${cold.id}"]`)!.getAttribute('aria-label')).toMatch(
      /, frozen, on line \d$/,
    );
  });

  it('says what is new in a level until the first move, and names what a sock shows', () => {
    const says = (id: string) => {
      const day = setup(id);
      day.begin();
      const status = day.text('.status');
      const labels = day.all('app-wash-basket .sock').map((one) => one.getAttribute('aria-label'));
      const lines = [...day.page.querySelectorAll('.lines .sr-only')].map((one) => one.textContent);
      TestBed.resetTestingModule();
      return { status, labels: labels.join('; '), lines: lines.join('; ') };
    };
    expect(says('wash-15')).toMatchObject({ status: en.askDots });
    expect(says('wash-15').labels).toMatch(/\d dots/);
    expect(says('wash-16')).toMatchObject({ status: en.askSums });
    expect(says('wash-16').labels).toMatch(/\d plus \d/);
    expect(says('wash-17')).toMatchObject({ status: en.askWild });
    expect(says('wash-17').labels).toContain(en.sockWild);
    expect(says('wash-19')).toMatchObject({ status: en.askBoards });
    expect(says('wash-19').lines).toMatch(/always go on by 2/);
    expect(says('wash-20')).toMatchObject({ status: en.askPegs });
    expect(says('wash-20').lines).toMatch(/It has [3-6] pegs/);
  });

  it('counts the place in the game, not the number in the address', () => {
    const day = setup('wash-15');
    expect(day.page.querySelector('app-game-header')!.textContent).toContain('Level 3 of 20');
    expect(day.page.querySelector('.ui-level[aria-current]')!.textContent!.trim()).toBe('3');
  });

  it('waits with the end while the film is open', async () => {
    const day = setup('wash-4');
    day.begin();
    for (let n = day.game.round().tasks.length; n > 0; n--) {
      day.wash();
      await day.wait(3000);
    }
    day.click('ui-play-bar .help');
    await day.wait(10_000);
    expect(day.game.round().complete).toBe(false);
    day.click('ui-coach-dialog .primary');
    await day.wait(500);
    expect(day.game.round().complete).toBe(true);
  });
});
