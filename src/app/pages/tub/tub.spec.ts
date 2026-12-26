import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { BathtubHarbour } from './tub';
import { type Board, cubesOf, loadsOf, movesOf, raftWays } from './tub-boards';
import type { TubFrame } from './tub-frame';
import type { TubPlay } from './tub-game';
import type { Point, TubLayout } from './tub-layout';
import { tubTranslations } from './tub-messages';
import { tubStages } from './tub-stages';
import { floats, STUFF, weightOf } from './tub-stuff';

const en = tubTranslations.en;

interface Round {
  readonly play: TubPlay;
  readonly toys: readonly Board[];
  readonly phase: 'play' | 'glad' | 'leaves' | 'party';
  readonly clean: readonly boolean[];
  readonly early: number;
  readonly late: boolean;
  readonly busy: boolean;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): TubFrame;
  layout(): TubLayout;
  beads(): readonly unknown[];
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.tub-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [BathtubHarbour],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(BathtubHarbour);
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
  /** Nobody can tap while something goes wrong. */
  const calmDown = async () => {
    for (let n = 0; n < 40 && page().busy; n++) await wait(250);
  };
  const page = () => game.round();
  /** The way to do this round right. */
  const solve = async () => {
    await calmDown();
    const { board, inside } = play();
    if (board.kind === 'hop')
      for (const n of board.things.keys()) {
        if (play().solved || play().landed.includes(n)) continue;
        if (floats(board.things[n]!, board.salt) === (board.wants === 'float')) spot(`rack ${n}`);
      }
    else if (board.kind === 'rise') {
      for (const n of inside) spot(`inside ${n}`);
      const all = [...board.pieces.keys()];
      const sets = Array.from({ length: 2 ** all.length }, (_, bits) => all.filter((n) => (bits >> n) & 1)); // prettier-ignore
      const right = sets.find((some) => some.length === board.take && cubesOf([...board.start, ...some.map((n) => board.pieces[n]!)]) === board.goal)!; // prettier-ignore
      for (const n of right) spot(`rack ${n}`);
    } else if (board.kind === 'load') {
      for (const n of inside) spot(`inside ${n}`);
      for (const n of loadsOf(board)[0]!) spot(`rack ${n}`);
    } else if (board.from) {
      const [move] = movesOf(board);
      spot(`rider ${move!.crew}`);
      spot(`seat ${move!.seat}`);
    } else {
      play().seats.forEach((seat, n) => seat !== null && spot(`rider ${n}`));
      for (const { crew, seat } of raftWays(board, 1)[0]!) {
        if (play().hold !== crew) spot(`rack ${crew}`);
        // Where there is only one place it sits there already.
        if (play().seats[crew] === null) spot(`seat ${seat}`);
      }
    }
  };
  const playIt = async () => {
    await solve();
    expect(play().solved).toBe(true);
    await until('glad');
    await until('play', 'party');
  };
  return { game, all, text, wait, click, key, tap, play, phase, solve, calmDown, playIt, spot, until, root, begin: () => click('.start-dock .button') }; // prettier-ignore
}

describe('The Bathtub Harbour', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(tubStages.map(({ stage }) => stage))(
    'level %i: whoever thinks well gets every star, and finds something',
    async (stage) => {
      const rounds = recordedRounds();
      const page = setup(`tub-${stage}`);
      expect(page.all('.album button')).toHaveLength(0);
      page.begin();
      for (let n = 0; n < 8 && page.phase() !== 'party'; n++) await page.playIt();
      const { clean, score } = page.game.round();
      expect(clean).toEqual(page.game.beads().map(() => true));
      await page.wait(6000);
      expect(page.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.tub.v1')!).best).toEqual({
        [`tub-${stage}`]: score,
      });
      expect(page.text('.won-tells')).toBe(en[`tells${stage}` as 'tells1']);
      expect(rounds()).toEqual([
        { levelId: `tub-${stage}`, stars: 3, correct: clean.length, mistakes: 0 },
      ]);
    },
  );

  it('says why something goes down, and the gap stays open', async () => {
    const page = setup('tub-1');
    page.begin();
    const { board } = page.play();
    if (board.kind !== 'hop') throw new Error('Another kind of round');
    const n = board.things.findIndex((id) => !floats(id));
    const at = page.game.layout();
    page.tap(at.place({ x: at.rack[n]!.x, y: at.rack[n]!.y + 0.5 }));
    expect(page.play()).toMatchObject({ misses: 1, landed: [], solved: false });
    const id = board.things[n]!;
    expect(page.text('.note')).toContain(en[`why${STUFF[id].made}` as 'whywood']);
    expect(page.root.querySelector('.note.missed')).toBeTruthy();
    expect(page.all(`.spot[data-spot="rack ${n}"]`)).toHaveLength(0);
    await page.playIt();
    expect(page.game.round().clean).toEqual([false]);
  });

  it('takes a piece that is one too many out again, and nobody can tap meanwhile', async () => {
    const page = setup('tub-6');
    page.begin();
    const tooBig = ({ goal, pieces }: Extract<Board, { kind: 'rise' }>) =>
      pieces.findIndex(({ cubes }) => cubes > goal);
    let { board } = page.play();
    // Until there is a round with a piece that is too big
    for (let n = 0; n < 4; n++) {
      if (board.kind === 'rise' && tooBig(board) >= 0) break;
      await page.playIt();
      ({ board } = page.play());
    }
    if (board.kind !== 'rise') throw new Error('Another kind of round');
    const before = page.game.round().clean.length;
    page.spot(`rack ${tooBig(board)}`);
    expect(page.play()).toMatchObject({ misses: 1, inside: [] });
    expect(page.game.round().busy).toBe(true);
    expect(page.all('.spot')).toHaveLength(0);
    await page.calmDown();
    expect(page.all('.spot').length).toBe(board.pieces.length);
    await page.playIt();
    expect(page.game.round().clean[before]).toBe(false);
  });

  it('tips the raft over, says which side was too heavy, and lets everybody try again', async () => {
    const page = setup('tub-13');
    page.begin();
    const { board } = page.play();
    if (board.kind !== 'raft') throw new Error('Another kind of round');
    const heavy = board.crew.findIndex((who) => weightOf(who) * board.seats > board.limit);
    if (page.play().hold !== heavy) page.spot(`rack ${heavy}`);
    page.spot(`seat ${board.seats}`);
    expect(page.play().misses).toBe(1);
    expect(page.play().seats.every((seat) => seat === null)).toBe(true);
    await page.playIt();
    expect(page.game.round().clean).toEqual([false]);
  });

  it.each([
    ['tub-1', 'made'],
    ['tub-7', 'lines'],
    ['tub-11', 'places'],
    ['tub-15', 'made'],
    ['tub-16', 'made'],
    ['tub-17', 'lines'],
    ['tub-20', 'places'],
  ])('%s: help shows something, but never the answer', (id) => {
    const page = setup(id);
    page.begin();
    expect(page.all('.tag')).toHaveLength(0);
    page.click('.ask');
    const { board } = page.play();
    const tags = page.all('.tag');
    // One for each of them, so none is pointed at.
    if (board.kind === 'hop') expect(tags).toHaveLength(board.things.length);
    if (board.kind === 'rise') expect(tags).toHaveLength(board.goal);
    if (board.kind === 'raft') expect(tags).toHaveLength(board.seats * 2);
    expect(tags.every((tag) => tag.textContent?.trim())).toBe(true);
    expect(page.play().solved).toBe(false);
  });

  it('has a name for everything that can be reached with the keys', () => {
    for (const id of ['tub-5', 'tub-13', 'tub-17', 'tub-18', 'tub-19', 'tub-20']) {
      const page = setup(id);
      page.begin();
      const names = page.all('.spot').map((one) => one.getAttribute('aria-label')!);
      expect(names.length).toBeGreaterThan(1);
      expect(names.every((name) => name && !name.includes('{'))).toBe(true);
      if (id === 'tub-5') expect(new Set(names).size).toBe(names.length);
      TestBed.resetTestingModule();
    }
  });

  it('gets dark when the shark is there: only the bonus is gone', async () => {
    const page = setup('tub-2', 'fast');
    page.begin();
    expect(page.root.querySelector('ui-time-track')).toBeTruthy();
    for (let n = 0; n < 300 && !page.game.round().late; n++) await page.wait(250);
    expect(page.game.round()).toMatchObject({ late: true, phase: 'play', early: 0 });
    expect(page.game.frame().late).toBe(true);
    await page.playIt();
    expect(page.game.round()).toMatchObject({ late: false, early: 0, clean: [true] });
    await page.playIt();
    expect(page.game.round().early).toBe(1);
  });

  it('goes on with a tap, but not by accident right after the answer', async () => {
    const page = setup('tub-2');
    page.begin();
    await page.solve();
    await page.until('glad');
    page.tap({ x: 10, y: 10 });
    expect(page.phase()).toBe('glad');
    await page.wait(1000);
    page.tap({ x: 10, y: 10 });
    expect(page.phase()).toBe('leaves');
  });

  it('waits with the end while the film is open', async () => {
    const page = setup('tub-2');
    page.begin();
    while (page.phase() !== 'party') await page.playIt();
    page.click('ui-play-bar .help');
    await page.wait(12_000);
    expect(page.game.round().complete).toBe(false);
    page.click('ui-coach-dialog .primary');
    await page.wait(8000);
    expect(page.game.round().complete).toBe(true);
  });

  it('tells something about the thing that is tapped', () => {
    localStorage.setItem('feenland.tub.v1', JSON.stringify({ version: 1, best: { 'tub-3': 100 } }));
    const page = setup('tub-3');
    page.click('.album button');
    expect(page.all('.album button')[0]!.getAttribute('aria-pressed')).toBe('true');
    expect(page.text('.tells')).toContain(en.tells3);
  });
});
