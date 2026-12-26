import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { MusicBox } from './cog';
import { fillings, loose, perches, twists, works } from './cog-boards';
import type { CogFrame } from './cog-frame';
import { type CogPlay, rightOf } from './cog-game';
import type { Board } from './cog-gears';
import type { CogLayout, Point } from './cog-layout';
import { cogTranslations } from './cog-messages';
import { cogStages } from './cog-stages';

const en = cogTranslations.en;

interface Round {
  readonly play: CogPlay;
  readonly toys: readonly Board[];
  readonly phase: 'play' | 'glad' | 'leaves' | 'party';
  readonly clean: readonly boolean[];
  readonly early: number;
  readonly late: boolean;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): CogFrame;
  layout(): CogLayout;
  beads(): readonly unknown[];
  calls(): string | null;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.cog-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [MusicBox],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(MusicBox);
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
  const hold = (size: number) => {
    const button = all('.tray .cog').find((one) => one.getAttribute('aria-label')!.includes(en[`size${size}` as 'size1'])); // prettier-ignore
    button!.click();
    fixture.detectChanges();
  };
  /** Does one machine right, without sending the hamster. */
  const arrange = () => {
    const { board } = play();
    if (board.kind === 'pick') return spot(`dancer ${rightOf(board)}`);
    if (board.kind === 'count') {
      all('.number')[board.choices.indexOf(rightOf(board))]!.click();
      return fixture.detectChanges();
    }
    if (board.kind === 'seat')
      return spot(`cog ${perches(board).find((n) => works(board, [], null, n))}`);
    if (board.kind === 'twist') {
      const right = twists(board.belts).find((belts) => works({ ...board, belts }, []))!;
      for (const [n, { crossed }] of right.entries())
        if (play().belts[n]!.crossed !== crossed) spot(`belt ${n}`);
      return;
    }
    if (board.kind === 'take') return spot(`cog ${loose(board).find((n) => works(board, [], n))}`);
    const way = [...fillings(board)].find((put) => works(board, put))!;
    for (const [n, size] of way.entries())
      if (play().put[n] && play().put[n] !== size) spot(`peg ${n}`);
    for (const [n, size] of way.entries())
      if (size && !play().put[n] && !play().solved) {
        hold(size);
        spot(`peg ${n}`);
      }
  };
  const playIt = async () => {
    arrange();
    if (!play().solved) click('.run');
    expect(play().solved).toBe(true);
    await until('glad');
    await until('play', 'party');
  };
  return { game, all, text, wait, click, key, tap, play, phase, arrange, hold, playIt, spot, until, root, begin: () => click('.start-dock .button') }; // prettier-ignore
}

describe('The Music Box', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(cogStages.map(({ stage }) => stage))(
    'level %i: whoever thinks well gets every star, and finds something with cogs',
    async (stage) => {
      const rounds = recordedRounds();
      const page = setup(`cog-${stage}`);
      expect(page.all('.album button')).toHaveLength(0);
      page.begin();
      for (let n = 0; n < 8 && page.phase() !== 'party'; n++) await page.playIt();
      const { clean, score } = page.game.round();
      expect(clean).toEqual(page.game.beads().map(() => true));
      await page.wait(6000);
      expect(page.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.cog.v1')!).best).toEqual({
        [`cog-${stage}`]: score,
      });
      expect(page.text('.won-tells')).toBe(en[`tells${stage}` as 'tells1']);
      expect(rounds()).toEqual([
        { levelId: `cog-${stage}`, stars: 3, correct: clean.length, mistakes: 0 },
      ]);
    },
  );

  it('runs from the start in level 1: what is put up turns at once', () => {
    const page = setup('cog-1');
    page.begin();
    expect(page.all('.run')).toHaveLength(0);
    const { pegs, cogs } = page.play().board;
    page.tap(page.game.layout().place(pegs[0]!));
    expect(page.play().put[0]).toBeTruthy();
    expect(page.game.frame().turns[cogs.length]).toBeTruthy();
  });

  it('keeps the hamster running after a miss, says why, and gives fewer points', async () => {
    const page = setup('cog-4');
    page.begin();
    await page.playIt();
    const { board } = page.play();
    const name = en[`who${board.dancers[0]!.who}` as 'who0'];
    page.spot('peg 0');
    page.click('.run');
    expect(page.play()).toMatchObject({ misses: 1, runs: true, solved: false });
    expect(page.text('.note')).toContain(name);
    expect(page.root.querySelector('.note.missed')).toBeTruthy();
    expect(page.all('.run')).toHaveLength(0);
    await page.playIt();
    expect(page.game.round().clean).toEqual([true, false]);
  });

  it('says no to the wrong dancer, and does not show the way', async () => {
    const page = setup('cog-3');
    page.begin();
    const wrong = rightOf(page.play().board) ? 0 : 1;
    page.spot(`dancer ${wrong}`);
    expect(page.text('.note')).toBe(en.notThis);
    expect(page.game.frame()).toMatchObject({ runs: false, wrong: [wrong] });
    expect(page.game.frame().tells.filter(Boolean)).toHaveLength(1);
    expect(page.all(`.spot[data-spot="dancer ${wrong}"]`)).toHaveLength(0);
    await page.playIt();
    expect(page.game.round().clean).toEqual([false]);
  });

  it('says no to the wrong number of rounds', async () => {
    const page = setup('cog-12');
    page.begin();
    const { board } = page.play();
    page.all('.number')[board.choices.findIndex((n) => n !== rightOf(board))]!.click();
    await page.wait(250);
    expect(page.text('.note')).toBe(en.notSoOften);
    page.click('.ask');
    expect(page.text('.note')).toBe(en.helpCount);
    await page.playIt();
    expect(page.game.round().clean).toEqual([false]);
  });

  it('hops when a child waits long, and help begins at the hamster', async () => {
    const page = setup('cog-11');
    page.begin();
    await page.wait(40_000);
    expect(page.game.calls()).toBe('ask');
    page.click('.ask');
    expect(page.text('.note')).toBe(en.helpStuck);
    expect(page.game.frame().tells.filter(Boolean)).toHaveLength(2);
    await page.playIt();
    expect(page.game.round().clean).toEqual([false]);
  });

  it('has a name for everything that can be reached with the keys, and Enter sends the hamster', () => {
    const page = setup('cog-4');
    page.begin();
    const names = page.all('.spot').map((one) => one.getAttribute('aria-label')!);
    expect(names.length).toBeGreaterThan(1);
    expect(new Set(names).size).toBe(names.length);
    page.key('Enter');
    expect(page.play().runs).toBe(false);
    page.spot('peg 0');
    page.key('Enter');
    expect(page.play().runs).toBe(true);
  });

  it('gets dark when the candles have burnt down: only the bonus is gone', async () => {
    const page = setup('cog-2', 'fast');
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
    const page = setup('cog-2');
    page.begin();
    page.arrange();
    await page.until('glad');
    page.tap({ x: 10, y: 10 });
    expect(page.phase()).toBe('glad');
    await page.wait(1000);
    page.tap({ x: 10, y: 10 });
    expect(page.phase()).toBe('leaves');
  });

  it('waits with the end while the film is open', async () => {
    const page = setup('cog-2');
    page.begin();
    while (page.phase() !== 'party') await page.playIt();
    page.click('ui-play-bar .help');
    await page.wait(12_000);
    expect(page.game.round().complete).toBe(false);
    page.click('ui-coach-dialog .primary');
    await page.wait(8000);
    expect(page.game.round().complete).toBe(true);
  });

  it('lets the hamster hop onto another cog, also while everything turns', async () => {
    const page = setup('cog-16');
    page.begin();
    expect(page.all('.run')).toHaveLength(0);
    const { board } = page.play();
    const wrong = perches(board).find((n) => n && !works(board, [], null, n));
    if (wrong !== undefined) {
      page.spot(`cog ${wrong}`);
      page.click('.run');
      expect(page.play()).toMatchObject({ misses: 1, from: wrong, solved: false });
      expect(page.all(`.spot[data-spot="cog ${wrong}"]`)).toHaveLength(0);
    }
    await page.playIt();
    expect(page.game.round().clean).toEqual([wrong === undefined]);
  });

  it('counts anew after a miss where somebody wants to go round just so often', async () => {
    const page = setup('cog-18');
    page.begin();
    const name = en[`who${page.play().board.dancers[0]!.who}` as 'who0'];
    // A big cog under the feet is too slow for two rounds.
    page.hold(3);
    page.spot('peg 3');
    page.hold(1);
    page.spot('peg 0');
    page.click('.run');
    expect(page.play()).toMatchObject({ misses: 1, runs: true, solved: false });
    expect(page.text('.note')).toBe(en.whyLess.replace('{name}', name));
    page.spot('peg 3');
    expect(page.play().runs).toBe(false);
    expect(page.all('.run')).toHaveLength(1);
    await page.playIt();
    expect(page.game.round().clean).toEqual([false]);
  });

  it('goes on to the next level in the row, not to the next number', async () => {
    const page = setup('cog-1');
    expect(page.all('ui-level-row a').slice(0, 3).map((one) => one.getAttribute('href'))).toEqual(['/adventure/cog-1', '/adventure/cog-15', '/adventure/cog-2']); // prettier-ignore
    page.begin();
    while (page.phase() !== 'party') await page.playIt();
    await page.wait(6000);
    expect(page.root.querySelector('.outcome-actions a')!.getAttribute('href')).toBe('/adventure/cog-15'); // prettier-ignore
  });

  it('tells something about the thing that is tapped', () => {
    localStorage.setItem('feenland.cog.v1', JSON.stringify({ version: 1, best: { 'cog-3': 100 } }));
    const page = setup('cog-3');
    page.click('.album button');
    expect(page.all('.album button')[0]!.getAttribute('aria-pressed')).toBe('true');
    expect(page.text('.tells')).toContain(en.tells3);
  });
});
