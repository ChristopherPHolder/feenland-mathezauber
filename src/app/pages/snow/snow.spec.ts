import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { SnowDogs } from './snow';
import { cellsIn, columnName, rowName, swapped, xOf, yOf } from './snow-field';
import type { SnowFrame } from './snow-frame';
import { countsOf, holeAt, noseArea, partsOf, type SnowPlay, thingAt } from './snow-game';
import { snowText, snowTranslations } from './snow-messages';
import { snowStages, type SnowTask } from './snow-stages';

const en = snowTranslations.en;

interface Round {
  readonly tasks: readonly SnowTask[];
  readonly at: number;
  readonly play: SnowPlay;
  readonly phase: 'play' | 'run' | 'fox' | 'done' | 'party';
  readonly mark: number | null;
  readonly picked: { readonly column: number | null; readonly row: number | null };
  readonly clean: readonly boolean[];
  readonly quick: number;
  readonly late: boolean;
  readonly found: number;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): SnowFrame;
  nextTap(): boolean;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.snow-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [SnowDogs],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(SnowDogs);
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
  const task = () => game.round().play.task;
  const square = (n: number) => click(`.square[data-n="${n}"]`);
  const pad = (way: 'column' | 'row', n: number) => click(`.key[data-way="${way}"][data-n="${n}"]`);
  /** Sends the dog there, the way this task asks for it. */
  const call = (n: number) => {
    if (task().kind === 'go') return square(n);
    pad('column', xOf(task().grid, n));
    pad('row', yOf(task().grid, n));
  };
  /** The next square to call, for somebody who can see through snow. */
  const next = () => {
    const { play } = game.round();
    if (task().goal !== null) return task().goal!;
    return cellsIn(task().grid).find((n) => !holeAt(play, n) && thingAt(task(), n) !== null)!;
  };
  /** A square where nothing lies. */
  const empty = (fits: (n: number) => boolean = () => true) =>
    cellsIn(task().grid).find(
      (n) =>
        !holeAt(game.round().play, n) &&
        n !== task().goal &&
        !task().poles.includes(n) &&
        !task().trees.includes(n) &&
        thingAt(task(), n) === null &&
        fits(n),
    )!;
  const solve = async () => {
    const { at } = game.round();
    for (let n = 0; n < 60 && game.round().at === at && game.round().phase !== 'done'; n++) {
      if (game.round().phase === 'play') call(next());
      await wait(1250);
    }
  };
  return {
    page,
    game,
    all,
    text,
    wait,
    click,
    key,
    task,
    square,
    pad,
    call,
    next,
    empty,
    solve,
    begin: () => click('.start-dock .button'),
  };
}

describe('Snow Dogs', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(snowStages.map(({ stage }) => stage))(
    'level %i: everything is found, and the kennel has a new dog',
    async (stage) => {
      const rounds = recordedRounds();
      const snow = setup(`snow-${stage}`);
      expect(snow.all('.album button')).toHaveLength(0);
      snow.begin();
      const { tasks } = snow.game.round();
      let points = 0;
      for (const [n, { kind, stays }] of tasks.entries()) {
        expect(snow.game.round().at).toBe(n);
        // What was found before stays on the same field.
        expect(snow.game.frame().finds).toHaveLength(stays ? n : 0);
        await snow.solve();
        expect(snow.game.round().phase).toBe('done');
        const parts =
          kind === 'search' || kind === 'match' ? partsOf(snow.game.round().play, 'me') : 0;
        points += 30 + parts * 3;
        if (tasks[n + 1]?.stays) await snow.wait(1750);
        else snow.click('.after .primary');
      }
      expect(snow.game.round()).toMatchObject({
        phase: 'party',
        // Fence posts and twins count as well as what lies under the snow.
        found: tasks.reduce(
          (sum, { goal, things }) => sum + (goal === null ? things.length : 1),
          0,
        ),
        clean: tasks.map(() => true),
        score: points,
      });
      await snow.wait(4000);
      expect(snow.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.snow.v1')!).best).toEqual({
        [`snow-${stage}`]: points,
      });
      expect(snow.all('.won-picture')).toHaveLength(1);
      expect(snow.text('.won-tells')).toBe(en[`tells${stage}` as 'tells1']);
      expect(rounds()).toEqual([
        { levelId: `snow-${stage}`, stars: 3, correct: tasks.length, mistakes: 0 },
      ]);
    },
  );

  it('says where the dog is after a wrong square, and that the letter comes first', async () => {
    const snow = setup('snow-1');
    snow.begin();
    const { goal, grid } = snow.task();
    const name = columnName(grid, xOf(grid, goal!)) + rowName(grid, yOf(grid, goal!));
    expect(snow.text('.status')).toContain(name);
    expect(snow.text('.call strong')).toBe(name);
    const wrong = snow.empty((n) => n !== swapped(grid, goal!));
    snow.call(wrong);
    expect(snow.text('.status')).toMatch(/^[A-D][1-4]!$/);
    await snow.wait(1250);
    expect(snow.text('.status')).toBe(
      snowText('en', 'wrongGo', {
        here: columnName(grid, xOf(grid, wrong)) + rowName(grid, yOf(grid, wrong)),
        name,
      }),
    );
    await snow.solve();
    expect(snow.game.round()).toMatchObject({ clean: [false], score: 15 });
  });

  it('lets a newcomer see the way to the letter, and that is no help from the whistle', async () => {
    const snow = setup('snow-1');
    snow.begin();
    const { goal, grid } = snow.task();
    expect(snow.game.frame().help).toMatchObject({ column: xOf(grid, goal!), row: null });
    await snow.solve();
    await snow.wait(2000);
    await snow.solve();
    await snow.wait(2000);
    expect(snow.game.frame().help).toBeNull();
    expect(snow.game.round().clean).toEqual([true, true]);
  });

  it('goes on the same field, where the empty holes are snowed in again', async () => {
    const snow = setup('snow-1');
    snow.begin();
    snow.call(snow.empty());
    await snow.wait(1250);
    await snow.solve();
    await snow.wait(2000);
    expect(snow.game.round()).toMatchObject({ at: 1, phase: 'play' });
    expect(snow.game.round().play.holes).toHaveLength(1);
  });

  it('calls with two keys, and another tap changes the first one', async () => {
    const snow = setup('snow-2');
    snow.begin();
    snow.pad('column', 0);
    snow.pad('column', 3);
    expect(snow.game.round().picked).toEqual({ column: 3, row: null });
    expect(snow.text('.called')).toBe('D ?');
    snow.pad('column', 3);
    expect(snow.game.round().picked).toEqual({ column: null, row: null });
    const goal = snow.next();
    snow.pad('row', yOf(snow.task().grid, goal));
    expect(snow.game.round().phase).toBe('play');
    snow.pad('column', xOf(snow.task().grid, goal));
    expect(snow.game.round().phase).toBe('run');
    // Nobody else is sent off while the dog runs.
    snow.pad('column', 0);
    expect(snow.game.round().picked).toEqual({ column: null, row: null });
    await snow.wait(1250);
    expect(snow.game.round().clean).toEqual([true]);
  });

  it('leaves a peg where the child taps a field that has to be named', () => {
    const snow = setup('snow-2');
    snow.begin();
    snow.square(7);
    expect(snow.game.frame().mark).toBe(7);
    expect(snow.game.round()).toMatchObject({ phase: 'play' });
    expect(snow.game.round().play.holes).toHaveLength(0);
    expect(snow.text('.status')).toBe(en.marked);
    // The buttons count and do not say the name.
    expect(snow.all('.square[data-n="7"]')[0]!.getAttribute('aria-label')).toBe(
      'Column 3, row 2: snow',
    );
  });

  it('shows with the nose where to go on, and with the whistle where it can still be', async () => {
    const snow = setup('snow-4');
    snow.begin();
    snow.call(snow.empty());
    await snow.wait(1250);
    const { play } = snow.game.round();
    expect(play.holes[0]!.nose).toBeTruthy();
    expect(snow.text('.status')).toMatch(/^The nose points/);
    expect(snow.text('.tin')).toContain('3');
    snow.click('.whistle');
    expect(snow.game.frame().help!.squares).toEqual(noseArea(play));
    // Looking twice at the same squares costs nothing.
    snow.click('.whistle');
    await snow.solve();
    expect(snow.game.round().clean).toEqual([true]);
  });

  it('brings a new tin when the biscuits are gone, and the star goes with the old one', async () => {
    const snow = setup('snow-4');
    snow.begin();
    for (let n = 0; n < 4; n++) {
      snow.call(snow.empty());
      await snow.wait(1250);
    }
    expect(snow.text('.status')).toBe(en.tin);
    expect(snow.game.round().play).toMatchObject({ biscuits: 4, tins: 1 });
    await snow.solve();
    expect(snow.game.round()).toMatchObject({ clean: [false], score: 15 });
  });

  it('does not dig twice in the same hole', async () => {
    const snow = setup('snow-6');
    snow.begin();
    const n = snow.empty();
    snow.call(n);
    await snow.wait(1250);
    snow.call(n);
    expect(snow.text('.status')).toBe(en.again);
    expect(snow.game.round()).toMatchObject({ phase: 'play' });
    expect(snow.game.round().play.biscuits).toBe(snow.task().biscuits - 1);
  });

  it('gives Fips the turn after an empty hole, and gets it back after his', async () => {
    const snow = setup('snow-10');
    snow.begin();
    snow.call(snow.next());
    await snow.wait(1250);
    expect(snow.game.round().phase).toBe('play');
    snow.call(snow.empty());
    await snow.wait(1250);
    expect(snow.game.round().phase).toBe('fox');
    for (let n = 0; n < 20 && snow.game.round().phase === 'fox'; n++) await snow.wait(1000);
    const { play } = snow.game.round();
    expect(play.holes.filter(({ by }) => by === 'fox').length).toBeGreaterThan(0);
    // His last hole was an empty one.
    expect(play.holes.at(-1)).toMatchObject({ by: 'fox', thing: null });
    expect(snow.text('.status')).toBe(en.foxEmpty);
    expect(snow.game.round().phase).toBe('play');
  });

  it('keeps three stars after one help, and not after the second', async () => {
    localStorage.setItem('feenland.snow-guided.v1', '9');
    const snow = setup('snow-3');
    snow.begin();
    expect(snow.game.frame().help).toBeNull();
    snow.click('.whistle');
    expect(snow.game.frame().help).toMatchObject({ row: null });
    expect(snow.text('.status')).toBe(en.helpGo);
    await snow.solve();
    await snow.wait(2000);
    snow.click('.whistle');
    snow.click('.whistle');
    // The square itself never lights up.
    expect(snow.game.frame().help!.squares).not.toContain(snow.task().goal);
    expect(snow.text('.status')).toBe(en.helpCallMore);
    await snow.solve();
    expect(snow.game.round()).toMatchObject({ clean: [true, false], score: 45 });
  });

  it('works with the keys alone', async () => {
    const snow = setup('snow-3');
    document.body.append(snow.page);
    snow.begin();
    await snow.wait(250);
    expect(document.activeElement?.classList.contains('square')).toBe(true);
    snow.key('ArrowUp');
    await snow.wait(250);
    snow.key('ArrowRight');
    await snow.wait(250);
    expect(document.activeElement?.getAttribute('data-n')).toBe('9');
    expect(snow.game.frame().cursor).toBe(9);
    const type = (n: number) => {
      const { grid } = snow.task();
      snow.key(columnName(grid, xOf(grid, n)).toLowerCase());
      snow.key(rowName(grid, yOf(grid, n)));
    };
    type(snow.next());
    await snow.wait(3500);
    type(snow.next());
    await snow.wait(1250);
    expect(snow.game.round().clean).toEqual([true, true]);
    snow.page.remove();
  });

  it('types a point as two digits', async () => {
    const snow = setup('snow-13');
    snow.begin();
    const { grid, goal } = snow.task();
    snow.key(String(xOf(grid, goal!)));
    snow.key(String(yOf(grid, goal!)));
    await snow.wait(1250);
    expect(snow.game.round().clean).toEqual([true]);
  });

  it('is snowed in when the storm comes: the last empty holes and the bonus are gone', async () => {
    const snow = setup('snow-7', 'fast');
    snow.begin();
    expect(snow.page.querySelector('ui-time-track')).toBeTruthy();
    for (let n = 0; n < 4; n++) {
      snow.call(snow.empty());
      await snow.wait(1250);
    }
    const [first] = snow.game.round().play.holes;
    const near = snow.game.frame().near!;
    await snow.wait(3000);
    expect(snow.game.frame().near!).toBeGreaterThan(near);
    await snow.wait(120_000);
    expect(snow.game.round().late).toBe(true);
    expect(snow.game.frame().storms).toBe(1);
    expect(snow.game.round().play.holes).toEqual([first]);
    expect(snow.text('.status')).toBe(en.storm);
    await snow.solve();
    // It was the storm and not the child.
    expect(snow.game.round()).toMatchObject({ quick: 0, clean: [true] });
    snow.click('.after .primary');
    await snow.solve();
    expect(snow.game.round().quick).toBe(1);
  });

  it('offers the whistle after a while', async () => {
    const snow = setup('snow-5');
    snow.begin();
    await snow.wait(21_000);
    expect(snow.game.nextTap()).toBe(true);
  });

  it('keeps the way from the flag in sight, and says where a wrong count ends', async () => {
    const snow = setup('snow-15');
    snow.begin();
    const { from, goal, grid } = snow.task();
    expect(snow.game.frame().flag).toBe(from);
    expect(snow.text('.status')).toMatch(/^From the flag \d to the right, then \d up\./);
    expect(snow.all('.steps b').map((one) => Number(one.textContent))).toEqual([
      xOf(grid, goal!) - xOf(grid, from!),
      yOf(grid, goal!) - yOf(grid, from!),
    ]);
    snow.call(snow.empty((n) => n !== from));
    await snow.wait(1250);
    expect(snow.text('.status')).toMatch(/^This is [A-G]\d\. Count once more/);
    expect(snow.all('.steps b')).toHaveLength(2);
    await snow.solve();
    expect(snow.game.round().clean).toEqual([false]);
  });

  it('hears how many steps it is', async () => {
    const snow = setup('snow-16');
    snow.begin();
    const n = snow.empty();
    snow.call(n);
    await snow.wait(1250);
    const { far } = snow.game.round().play.holes[0]!;
    expect(snow.text('.status')).toContain(far === 1 ? 'One bark' : `${far} barks`);
    expect(snow.all(`.square[data-n="${n}"]`)[0]!.getAttribute('aria-label')).toContain(
      `${far} steps away`,
    );
  });

  it('does not send the dog where a tree stands', () => {
    const snow = setup('snow-17');
    snow.begin();
    snow.call(snow.task().trees[0]!);
    expect(snow.game.round().phase).toBe('play');
    expect(snow.text('.status')).toBe(en.treeThere);
  });

  it('reads out the numbers at the edge', () => {
    const snow = setup('snow-18');
    snow.begin();
    const { columns, rows } = countsOf(snow.task());
    expect(snow.page.textContent).toContain(
      snowText('en', 'countsSay', { columns: columns.join(', '), rows: rows.join(', ') }),
    );
  });

  it('leads from level to level in the order of the row, not of the ids', () => {
    const snow = setup('snow-3');
    expect(snow.text('[aria-current="page"]')).toBe('3');
    const strip = [...snow.page.querySelectorAll('a[href^="/adventure/snow-"]')];
    expect(strip.map((one) => one.getAttribute('href')).slice(2, 5)).toEqual([
      '/adventure/snow-3',
      '/adventure/snow-15',
      '/adventure/snow-4',
    ]);
  });

  it('waits with the end while the film is open', async () => {
    const snow = setup('snow-14');
    snow.begin();
    for (let n = snow.game.round().tasks.length; n > 0; n--) {
      await snow.solve();
      if (n > 1) snow.click('.after .primary');
    }
    snow.click('ui-play-bar .help');
    await snow.wait(12_000);
    expect(snow.game.round().complete).toBe(false);
    snow.click('ui-coach-dialog .primary');
    await snow.wait(5000);
    expect(snow.game.round().complete).toBe(true);
  });

  it('a dog of the kennel tells its story again', () => {
    localStorage.setItem(
      'feenland.snow.v1',
      JSON.stringify({ version: 1, best: { 'snow-3': 100 } }),
    );
    const snow = setup('snow-3');
    snow.click('.album button');
    expect(snow.text('.tells')).toContain(en.tells3);
  });
});
