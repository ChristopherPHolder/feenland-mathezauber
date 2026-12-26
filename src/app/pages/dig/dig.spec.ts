import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { MeerkatDig } from './dig';
import type { DigFrame, Tool } from './dig-frame';
import { type Advice, adviceFor, type DigPlay } from './dig-game';
import type { DigLayout } from './dig-layout';
import { digTranslations } from './dig-messages';
import { digStages, type DigTask } from './dig-stages';

const en = digTranslations.en;

interface Round {
  readonly tasks: readonly DigTask[];
  readonly at: number;
  readonly play: DigPlay;
  readonly phase: 'play' | 'done' | 'party';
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
  tool(): Tool;
  frame(): DigFrame;
  layout(): DigLayout;
  nextTap(): boolean;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.dig-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [MeerkatDig],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(MeerkatDig);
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
  const square = (n: number) => click(`.square[data-n="${n}"]`);
  /** The next square that is certain, from the game's own rules: the map is not opened. */
  const next = () => adviceFor(play(), true) as Extract<Advice, { kind: 'square' }>;
  /** Brushes a certain stone free, or puts up a flag where certainly nothing lies. */
  const digNext = () => {
    const { square: n, is } = next();
    if ((game.tool() === 'flag') !== (is === 'none'))
      click(`.tool[data-tool="${is === 'none' ? 'flag' : 'brush'}"]`);
    square(n);
  };
  const solve = () => {
    const { at } = game.round();
    for (let n = 0; n < 100 && game.round().phase === 'play' && game.round().at === at; n++)
      digNext();
  };
  /** A square that is still under sand, with a stone or without one. */
  const under = (stone: boolean) =>
    play().squares.findIndex(
      (one, n) => one === 'sand' && (play().task.picture.squares[n] !== null) === stone,
    );
  /** The middle of a square; the scene lies at 0, 0 here. */
  const middle = (n: number) => {
    const { left, top, cell } = game.layout();
    const { width } = play().task.picture;
    return [left + ((n % width) + 0.5) * cell, top + (Math.floor(n / width) + 0.5) * cell] as const;
  };
  const pointer = (target: EventTarget, type: string, n: number, button = 0) => {
    const [x, y] = middle(n);
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        isPrimary: true,
        pointerId: 1,
        pointerType: 'mouse',
        button,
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
    square,
    next,
    digNext,
    solve,
    under,
    pointer,
    /** From one square to another without lifting the finger. */
    stroke: (from: number, to: number, button = 0) => {
      pointer(all('.square')[from]!, 'pointerdown', from, button);
      pointer(document, 'pointermove', to, button);
      pointer(document, 'pointerup', to, button);
    },
    begin: () => click('.start-dock .button'),
  };
}

/** A round with this wall in it, whatever the dice said. */
function withRow(dig: ReturnType<typeof setup>, long: number) {
  const { width, squares } = dig.play().task.picture;
  for (let from = 0; from < squares.length; from++) {
    const row = Array.from({ length: long }, (_, n) => from + n);
    if (from % width <= width - long && row.every((n) => squares[n] !== null)) return row;
  }
  throw new Error('No such row');
}

describe('The Meerkat Dig', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(digStages.map(({ stage }) => stage))(
    'level %i: every wall is read by finger, and the museum has a new mosaic',
    async (stage) => {
      const rounds = recordedRounds();
      const dig = setup(`dig-${stage}`);
      expect(dig.all('.album button')).toHaveLength(0);
      dig.begin();
      const { tasks } = dig.game.round();
      for (const n of tasks.keys()) {
        expect(dig.game.round().at).toBe(n);
        expect(dig.game.frame().mood).toBe('dig');
        dig.solve();
        expect(dig.game.round().phase).toBe('done');
        expect(dig.text('.status')).toContain(en[`is.${tasks[n]!.picture.id}`]);
        dig.click('.after .primary');
      }
      expect(dig.game.round()).toMatchObject({ phase: 'party', clean: tasks.map(() => true) });
      await dig.wait(4000);
      expect(dig.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.dig.v1')!).best).toEqual({
        [`dig-${stage}`]: tasks.length * 50,
      });
      expect(dig.all('.won-picture')).toHaveLength(1);
      expect(dig.text('.won-tells')).toBe(en[`tells${stage}` as 'tells1']);
      expect(rounds()).toEqual([
        { levelId: `dig-${stage}`, stars: 3, correct: tasks.length, mistakes: 0 },
      ]);
    },
  );

  it('goes on by itself once the mosaic has shone', async () => {
    const dig = setup('dig-1');
    dig.begin();
    dig.solve();
    await dig.wait(6000);
    expect(dig.game.round()).toMatchObject({ at: 1, phase: 'play' });
  });

  it('shows a newcomer the line to begin with, and that is no help from the map', () => {
    const dig = setup('dig-1');
    dig.begin();
    expect(dig.game.frame().line).toBeTruthy();
    dig.digNext();
    expect(dig.game.frame().line).toBeNull();
    dig.solve();
    expect(dig.game.round()).toMatchObject({ clean: [true], neat: 1 });
    dig.click('.after .primary');
    dig.solve();
    dig.click('.after .primary');
    expect(dig.game.frame().line).toBeNull();
  });

  it('wakes a beetle where nothing lies: one costs the extra points, two the clean wall', () => {
    const dig = setup('dig-4');
    dig.begin();
    const slip = () => {
      const n = dig.under(false);
      dig.square(n);
      expect(dig.play().squares[n]).toBe('bare');
      expect(dig.game.frame().slip).toBe(n);
      expect(dig.text('.status')).toBe(en.slip);
    };
    slip();
    dig.solve();
    expect(dig.game.round()).toMatchObject({ clean: [true], neat: 0, score: 40 });
    dig.click('.after .primary');
    slip();
    slip();
    dig.solve();
    expect(dig.game.round()).toMatchObject({ clean: [true, false], neat: 0, score: 60 });
  });

  it('brushes along a row in one stroke, and drifting off it does not dig next door', () => {
    const dig = setup('dig-6');
    dig.begin();
    const row = withRow(dig, 3);
    dig.stroke(row[0]!, row[2]!);
    expect(row.map((n) => dig.play().squares[n])).toEqual(['stone', 'stone', 'stone']);
    expect(dig.play().slips).toBe(0);
    expect(dig.play().order).toEqual(row);
  });

  it('ends a stroke at a beetle: the squares behind it keep their sand', () => {
    const dig = setup('dig-9');
    dig.begin();
    const { task, squares } = dig.play();
    const { width } = task.picture;
    const from = squares.findIndex(
      (one, n) =>
        one === 'sand' &&
        task.picture.squares[n] === null &&
        n % width < width - 1 &&
        squares[n + 1] === 'sand',
    );
    dig.stroke(from, from + 1);
    expect(dig.play().slips).toBe(1);
    expect(dig.play().squares[from + 1]).toBe('sand');
  });

  it('puts up flags with the flag or the right button, and the brush takes one down first', () => {
    const dig = setup('dig-5');
    dig.begin();
    const n = dig.under(false);
    dig.click('.tool[data-tool="flag"]');
    dig.square(n);
    expect(dig.play().squares[n]).toBe('flag');
    expect(dig.text('.status')).toBe(en.flagUp);
    dig.click('.tool[data-tool="brush"]');
    dig.square(n);
    expect(dig.play()).toMatchObject({ slips: 0 });
    expect(dig.play().squares[n]).toBe('sand');
    dig.stroke(n, n, 2);
    expect(dig.play().squares[n]).toBe('flag');
    expect(dig.game.tool()).toBe('brush');
  });

  it('shows with the map which line to look at, and only then a square of it', () => {
    localStorage.setItem('feenland.dig-guided.v1', '9');
    const dig = setup('dig-7');
    dig.begin();
    expect(dig.game.frame().line).toBeNull();
    dig.click('.map');
    expect(dig.game.frame().line).toBeTruthy();
    expect(dig.game.frame().hint).toBeNull();
    expect(dig.text('.status')).toBe(en.mapLine);
    dig.solve();
    expect(dig.game.round()).toMatchObject({ clean: [true], neat: 0, score: 40 });
    dig.click('.after .primary');
    dig.click('.map');
    dig.click('.map');
    expect(dig.game.frame().hint).toBeTruthy();
    dig.solve();
    expect(dig.game.round()).toMatchObject({ clean: [true, false], score: 60 });
  });

  it('finds a flag that stands on a stone before it says anything else', () => {
    const dig = setup('dig-8');
    dig.begin();
    const n = dig.under(true);
    dig.click('.tool[data-tool="flag"]');
    dig.square(n);
    dig.click('.map');
    expect(dig.game.frame()).toMatchObject({ wrong: n, line: null, hint: null });
    expect(dig.text('.status')).toBe(en.mapWrong);
  });

  it('works with the keys alone', async () => {
    const dig = setup('dig-5');
    document.body.append(dig.page);
    dig.begin();
    await dig.wait(250);
    const at = () => Number(document.activeElement?.getAttribute('data-n'));
    expect(document.activeElement?.classList.contains('square')).toBe(true);
    expect(dig.game.frame().cursor).toBeNull();
    dig.key('ArrowDown');
    await dig.wait(250);
    expect(at()).toBe(dig.play().task.picture.width);
    dig.key('ArrowRight');
    await dig.wait(250);
    expect(dig.game.frame().cursor).toBe(at());
    dig.key('ArrowUp');
    dig.key('ArrowUp');
    await dig.wait(250);
    expect(at()).toBe(1);
    expect(dig.all('.square[tabindex="0"]')).toHaveLength(1);
    dig.key('f');
    expect(dig.game.tool()).toBe('flag');
    dig.key('F');
    expect(dig.game.tool()).toBe('brush');
    dig.page.remove();
  });

  it('is buried again when the storm arrives: the last stones and the bonus are gone', async () => {
    const dig = setup('dig-6', 'fast');
    dig.begin();
    expect(dig.page.querySelector('ui-time-track')).toBeTruthy();
    for (let n = 0; n < 60 && dig.play().order.length < 4; n++) dig.digNext();
    const [first] = dig.play().order;
    const early = dig.game.frame().near!;
    await dig.wait(5000);
    expect(dig.game.frame().near!).toBeGreaterThan(early);
    await dig.wait(180_000);
    expect(dig.game.round().late).toBe(true);
    expect(dig.game.frame().storms).toBe(1);
    expect(dig.play().order).toEqual([first]);
    expect(dig.text('.status')).toBe(en.storm);
    dig.solve();
    // It was the storm and not the child: still read alone.
    expect(dig.game.round()).toMatchObject({ quick: 0, clean: [true], neat: 1, score: 50 });
    dig.click('.after .primary');
    dig.solve();
    expect(dig.game.round().quick).toBe(1);
    expect(dig.game.round().score).toBeGreaterThan(100);
  });

  it('offers the map after a while', async () => {
    const dig = setup('dig-5');
    dig.begin();
    await dig.wait(26_000);
    expect(dig.game.nextTap()).toBe(true);
  });

  it('waits with the end while the film is open', async () => {
    const dig = setup('dig-3');
    dig.begin();
    for (let n = dig.game.round().tasks.length; n > 0; n--) {
      dig.solve();
      if (n > 1) dig.click('.after .primary');
    }
    dig.click('ui-play-bar .help');
    await dig.wait(12_000);
    expect(dig.game.round().complete).toBe(false);
    dig.click('ui-coach-dialog .primary');
    await dig.wait(4000);
    expect(dig.game.round().complete).toBe(true);
  });

  it('a mosaic of the museum tells its secret again', () => {
    localStorage.setItem('feenland.dig.v1', JSON.stringify({ version: 1, best: { 'dig-3': 100 } }));
    const dig = setup('dig-3');
    dig.click('.album button');
    expect(dig.text('.tells')).toContain(en.tells3);
  });

  it('counts the levels as they stand in the strip, whatever number their id has', () => {
    const dig = setup('dig-15');
    const links = dig.all('a.ui-level');
    expect(links).toHaveLength(20);
    const here = links.find((link) => link.getAttribute('aria-current') === 'page');
    expect(here?.textContent?.trim()).toBe('9');
    expect(here?.getAttribute('aria-label')).toContain('Level 9 of 20');
  });

  it('says the colours and the round numbers aloud as well', () => {
    const colors = setup('dig-15');
    colors.begin();
    const label = (of: typeof colors, n: number) =>
      of.page.querySelector(`.square[data-n="${n}"]`)?.getAttribute('aria-label') ?? '';
    expect(label(colors, 0)).toMatch(/The row says \d in \w+/);
    const stone = colors.under(true);
    colors.square(stone);
    expect(label(colors, stone)).toMatch(/a stone in \w+/);
  });

  it('says one number for a whole line where it is a round one', () => {
    const dig = setup('dig-17');
    dig.begin();
    const labels = dig.all('.square').map((one) => one.getAttribute('aria-label') ?? '');
    expect(labels.some((one) => /says \d stones in all/.test(one))).toBe(true);
  });
});
