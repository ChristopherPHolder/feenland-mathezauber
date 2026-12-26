import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { SleepyRobots } from './robots';
import type { RobotsFrame } from './robots-frame';
import { type Advice, adviceFor, pieceAt, plain, type RobotPlay, spotFor } from './robots-game';
import type { RobotLayout } from './robots-layout';
import { robotsTranslations } from './robots-messages';
import { type Cell, extentOf, poseCells, sameCells, turned } from './robots-parts';
import { robotsStages, type RobotTask } from './robots-stages';

const en = robotsTranslations.en;

interface Round {
  readonly tasks: readonly RobotTask[];
  readonly at: number;
  readonly play: RobotPlay;
  readonly phase: 'play' | 'done' | 'party';
  readonly held: number | null;
  readonly advice: Advice | null;
  readonly clean: readonly boolean[];
  readonly neat: number;
  readonly quick: number;
  readonly late: boolean;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): RobotsFrame;
  layout(): RobotLayout;
  benchCalls(): boolean;
  nextTap(): boolean;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.robots-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [SleepyRobots],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(SleepyRobots);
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
  const take = (piece: number) => click('.part', piece);
  const square = ([x, y]: Cell) => {
    const n = play().task.belly.cells.findIndex((cell) => cell[0] === x && cell[1] === y);
    click(`.square[data-n="${n}"]`);
  };
  /** Where the next part goes, from the game's own rules: the lamp is not pressed. */
  const next = () => adviceFor(play(), true) as Extract<Advice, { kind: 'next' }>;
  /** Takes a part, turns and flips it with the buttons until it lies like that, and puts it in. */
  const putNext = () => {
    const { piece, pose, at } = next();
    const { part } = play().task.pieces[piece]!;
    const cells = poseCells(part, pose);
    if (game.round().held !== piece) take(piece);
    const lies = () => sameCells(poseCells(part, play().poses[piece]!), cells);
    for (let n = 0; n < 8 && !lies(); n++) {
      if (n === 4) click('.tool.flip');
      click('.tool.turn');
    }
    expect(lies()).toBe(true);
    // A square from which a tap finds exactly this place.
    const tap = cells
      .map(([x, y]): Cell => [x + at[0], y + at[1]])
      .find((cell) => {
        const spot = spotFor(play(), piece, cell);
        return spot?.[0] === at[0] && spot[1] === at[1];
      })!;
    square(tap);
  };
  const solve = () => {
    const { at } = game.round();
    for (let n = 0; n < 9 && game.round().phase === 'play' && game.round().at === at; n++)
      putNext();
  };
  const pointer = (target: EventTarget, type: string, x: number, y: number) => {
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        isPrimary: true,
        pointerId: 1,
        pointerType: 'mouse',
        button: 0,
        clientX: x,
        clientY: y,
      }),
    );
    fixture.detectChanges();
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
    take,
    square,
    next,
    putNext,
    solve,
    pointer,
    begin: () => click('.start-dock .button'),
  };
}

describe('The Sleepy Robots', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(robotsStages.map(({ stage }) => stage))(
    'level %i: every robot wakes up by finger, and the album has a new one',
    async (stage) => {
      const rounds = recordedRounds();
      const shop = setup(`robots-${stage}`);
      expect(shop.all('.album button')).toHaveLength(0);
      shop.begin();
      const { tasks } = shop.game.round();
      for (const n of tasks.keys()) {
        expect(shop.game.round().at).toBe(n);
        expect(shop.game.frame().mood).toBe('sleep');
        shop.solve();
        expect(shop.game.round().phase).toBe('done');
        expect(shop.game.frame().mood).toBe('awake');
        shop.click('.after .primary');
      }
      expect(shop.game.round()).toMatchObject({ phase: 'party', clean: tasks.map(() => true) });
      await shop.wait(4000);
      expect(shop.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.robots.v1')!).best).toEqual({
        [`robots-${stage}`]: tasks.length * 50,
      });
      expect(shop.all('.won-picture')).toHaveLength(1);
      expect(shop.text('.won-tells')).toBe(en[`tells${stage}` as 'tells1']);
      expect(rounds()).toEqual([
        { levelId: `robots-${stage}`, stars: 3, correct: tasks.length, mistakes: 0 },
      ]);
    },
  );

  it('goes on by itself once the robot has shown what it can do', async () => {
    const shop = setup('robots-1');
    shop.begin();
    shop.solve();
    await shop.wait(4500);
    expect(shop.game.round()).toMatchObject({ at: 1, phase: 'play' });
  });

  it('lets the parts hop when a square is tapped with nothing in the hand', () => {
    localStorage.setItem('feenland.robots-guided.v1', '9');
    const shop = setup('robots-4');
    shop.begin();
    expect(shop.game.benchCalls()).toBe(false);
    shop.square(shop.play().task.belly.cells[0]!);
    expect(shop.game.benchCalls()).toBe(true);
    shop.take(0);
    expect(shop.game.benchCalls()).toBe(false);
  });

  it('turns a part with a second tap', () => {
    const shop = setup('robots-5');
    shop.begin();
    const before = shop.play().poses[0]!;
    shop.take(0);
    expect(shop.text('.status')).toBe(en.putTurn);
    expect(shop.play().poses[0]).toEqual(before);
    shop.take(0);
    expect(shop.play().poses[0]).toEqual(turned(before));
    expect(shop.game.round().held).toBe(0);
  });

  it('keeps a part in the hand that does not fit', () => {
    // Somewhere in a round there is a part that does not go everywhere the way it lies.
    const shop = setup('robots-6');
    shop.begin();
    const { cells } = shop.play().task.belly;
    const [piece, cell] = shop
      .play()
      .task.pieces.flatMap((_, n) => cells.map((one) => [n, one] as const))
      .find(([n, one]) => !spotFor(shop.play(), n, one))!;
    shop.take(piece);
    shop.square(cell);
    expect(shop.text('.status')).toBe(en.noFitTurn);
    expect(shop.game.round().held).toBe(piece);
    expect(shop.page.querySelector('.tool.turn.calls')).toBeTruthy();
  });

  it('leaves a rusty part the way it lies, and says why', () => {
    const shop = setup('robots-15');
    shop.begin();
    expect(shop.text('.status')).toBe(en.takeRusty);
    const { pieces } = shop.play().task;
    const rusty = pieces.findIndex((one) => one.rusty);
    expect(shop.all('.part')[rusty]!.getAttribute('aria-label')).toContain('rusty');
    shop.take(rusty);
    expect(shop.text('.status')).toBe(en.putStill);
    expect(shop.all('.tool.turn')[0]!.disabled).toBe(true);
    const before = shop.play().poses[rusty];
    shop.take(rusty);
    expect(shop.play().poses[rusty]).toEqual(before);
    expect(shop.text('.status')).toBe(en.rusty);
    expect(shop.page.querySelector('.part.stiff')).toBeTruthy();
    expect(shop.game.round().held).toBe(rusty);
    shop.take(rusty ? 0 : 1);
    expect(shop.all('.tool.turn')[0]!.disabled).toBe(false);
    expect(shop.page.querySelector('.part.stiff')).toBeNull();
  });

  it('keeps a square with a picture for the part in the picture', () => {
    // Which part of a round fits over the picture by its shape is up to chance: look for one.
    for (let tries = 0; tries < 40; tries++) {
      TestBed.resetTestingModule();
      const shop = setup('robots-18');
      shop.begin();
      expect(shop.text('.status')).toBe(en.takeSocket);
      const { belly, pieces } = shop.play().task;
      const { cell, part } = belly.sockets![0]!;
      const n = belly.cells.findIndex(([x, y]) => x === cell[0] && y === cell[1]);
      expect(shop.all(`.square[data-n="${n}"]`)[0]!.getAttribute('aria-label')).toContain(
        en[`part.${part}`],
      );
      const other = pieces.findIndex(
        (one, k) => one.part !== part && spotFor(plain(shop.play()), k, cell),
      );
      if (other < 0) continue;
      expect(spotFor(shop.play(), other, cell)).toBeNull();
      shop.take(other);
      shop.square(cell);
      expect(shop.text('.status')).toBe(en.noFitSocket);
      expect(shop.play().at[other]).toBeNull();
      // It is not the way it lies that is wrong: no button asks to be pressed.
      expect(shop.page.querySelector('.tool.calls')).toBeNull();
      return;
    }
    throw new Error('No part ever fitted over the picture');
  });

  it('says what is new about the special robots, and leads on in the order of the cards', () => {
    const says = (id: string) => {
      TestBed.resetTestingModule();
      const shop = setup(id);
      expect(shop.all('ui-level-row a')).toHaveLength(20);
      const here = shop.page.querySelector('ui-level-row [aria-current="page"]')!;
      shop.begin();
      return [here.textContent!.trim(), shop.text('.status')];
    };
    expect(says('robots-17')).toEqual(['11', en.takeTwo]);
    expect(says('robots-16')).toEqual(['13', en.takeMirror]);
    expect(says('robots-20')).toEqual(['20', en.spareOne]);
    expect(says('robots-6')).toEqual(['7', en.take]);
  });

  it('gives a part back when it is tapped in the belly, and that costs only the extra points', () => {
    const shop = setup('robots-1');
    shop.begin();
    const first = shop.next().piece;
    shop.putNext();
    const inside = () =>
      shop.play().task.belly.cells.find((cell) => pieceAt(shop.play(), cell) === first)!;
    for (let n = 0; n < 2; n++) {
      shop.square(inside());
      expect(shop.play().at[first]).toBeNull();
      expect(shop.game.round().held).toBe(first);
      expect(shop.text('.status')).toBe(en.outAgain);
      shop.putNext();
    }
    shop.solve();
    expect(shop.game.round()).toMatchObject({ clean: [true], neat: 0, score: 40 });
  });

  it('shows with the lamp where to look, and only then what goes there', () => {
    const shop = setup('robots-8');
    shop.begin();
    shop.click('.lamp');
    expect(shop.game.round().advice?.kind).toBe('corner');
    expect(shop.game.frame()).toMatchObject({ hint: null });
    expect(shop.game.frame().corner).toBeTruthy();
    expect(shop.text('.status')).toBe(en.lampCorner);
    shop.solve();
    expect(shop.game.round()).toMatchObject({ clean: [true], neat: 0, score: 40 });
    shop.click('.after .primary');
    shop.click('.lamp');
    shop.click('.lamp');
    const { piece } = shop.game.frame().hint!;
    expect(shop.game.round().held).toBe(piece);
    shop.solve();
    expect(shop.game.round()).toMatchObject({ clean: [true, false], score: 60 });
  });

  it('works with the keys alone', async () => {
    const shop = setup('robots-7');
    document.body.append(shop.page);
    shop.begin();
    await shop.wait(250);
    const { pose } = shop.play().task.pieces[0]!;
    shop.key('Shift');
    shop.take(0);
    await shop.wait(250);
    expect(document.activeElement?.classList.contains('square')).toBe(true);
    shop.key('r');
    expect(shop.play().poses[0]).toEqual(turned(pose));
    const from = document.activeElement?.getAttribute('data-n');
    // Not every belly has a square under its first one.
    const { cells } = shop.play().task.belly;
    const below = cells.some(([x, y]) => x === cells[0]![0] && y > cells[0]![1]);
    shop.key(below ? 'ArrowDown' : 'ArrowRight');
    await shop.wait(250);
    expect(document.activeElement?.getAttribute('data-n')).not.toBe(from);
    expect(shop.all('.square[tabindex="0"]')).toHaveLength(1);
    shop.key('Escape');
    expect(shop.game.round().held).toBeNull();
    shop.page.remove();
  });

  it('pulls a part into the belly and out of it again', () => {
    const shop = setup('robots-1');
    shop.begin();
    const { piece, at } = shop.next();
    const { part } = shop.play().task.pieces[piece]!;
    const { width, height } = extentOf(poseCells(part, shop.play().poses[piece]!));
    const { left, top, cell } = shop.game.layout();
    // The scene lies at 0, 0 here; the middle of the part hangs on the pointer.
    const x = left + (at[0] + width / 2) * cell;
    const y = top + (at[1] + height / 2) * cell;
    shop.pointer(shop.all('.part')[piece]!, 'pointerdown', 10, 900);
    shop.pointer(document, 'pointermove', x, y + 4);
    expect(shop.page.querySelector('.pulled')).toBeTruthy();
    expect(shop.game.frame().preview).toMatchObject({ piece, at });
    shop.pointer(document, 'pointerup', x, y + 4);
    expect(shop.play().at[piece]).toEqual(at);
    expect(shop.page.querySelector('svg.pulled')).toBeNull();

    shop.pointer(shop.all(`.square[data-piece="${piece}"]`)[0]!, 'pointerdown', x, y);
    shop.pointer(document, 'pointermove', x, y + 600);
    shop.pointer(document, 'pointerup', x, y + 600);
    expect(shop.play().at[piece]).toBeNull();
    // Beside the robot it is back on the bench, which is no mistake.
    expect(shop.game.round().phase).toBe('play');
  });

  it('hiccups when the alarm clock rings: the last part is out, and the bonus gone', async () => {
    const shop = setup('robots-6', 'fast');
    shop.begin();
    expect(shop.page.querySelector('ui-time-track')).toBeTruthy();
    shop.putNext();
    expect(shop.play().order).toHaveLength(1);
    const early = shop.game.frame().near!;
    await shop.wait(5000);
    expect(shop.game.frame().near!).toBeGreaterThan(early);
    await shop.wait(60_000);
    expect(shop.game.round().late).toBe(true);
    expect(shop.game.frame().hiccups).toBe(1);
    expect(shop.play().order).toHaveLength(0);
    // The sun stays on the robot's face until its belly is full.
    expect(shop.game.frame().near).toBe(1);
    shop.solve();
    expect(shop.game.frame().near).toBeNull();
    // It was the clock and not the child: still done alone.
    expect(shop.game.round()).toMatchObject({ quick: 0, clean: [true], neat: 1, score: 50 });
    shop.click('.after .primary');
    shop.solve();
    expect(shop.game.round().quick).toBe(1);
    expect(shop.game.round().score).toBeGreaterThan(100);
  });

  it('offers the lamp after a while', async () => {
    const shop = setup('robots-5');
    shop.begin();
    await shop.wait(26_000);
    expect(shop.game.nextTap()).toBe(true);
  });

  it('waits with the end while the film is open', async () => {
    const shop = setup('robots-9');
    shop.begin();
    for (let n = shop.game.round().tasks.length; n > 0; n--) {
      shop.solve();
      await shop.wait(4500);
    }
    shop.click('ui-play-bar .help');
    await shop.wait(10_000);
    expect(shop.game.round().complete).toBe(false);
    shop.click('ui-coach-dialog .primary');
    await shop.wait(500);
    expect(shop.game.round().complete).toBe(true);
  });

  it('a robot of the album tells its secret again', () => {
    localStorage.setItem(
      'feenland.robots.v1',
      JSON.stringify({ version: 1, best: { 'robots-3': 100 } }),
    );
    const shop = setup('robots-3');
    shop.click('.album button');
    expect(shop.text('.tells')).toContain(en.tells3);
  });
});
