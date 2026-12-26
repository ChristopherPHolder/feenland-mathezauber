import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { PopupBook } from './popup';
import { type Cell, cellOf, cellsOf, lettersOf } from './popup-cross';
import type { PopupFrame } from './popup-frame';
import { left, type PopupPlay } from './popup-game';
import { popupTranslations } from './popup-messages';
import { type PopupPage, popupStages } from './popup-stages';

const en = popupTranslations.en;

interface Round {
  readonly pages: readonly PopupPage[];
  readonly at: number;
  readonly play: PopupPlay;
  readonly phase: 'play' | 'done' | 'turn' | 'party';
  readonly shakes: number;
  readonly clean: readonly boolean[];
  readonly saved: number;
  readonly late: boolean;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): PopupFrame;
  nextTap(): boolean;
  opens(): boolean;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.popup-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [PopupBook],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(PopupBook);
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
  const until = async (...phases: Round['phase'][]) => {
    for (let n = 0; n < 60 && !phases.includes(phase()); n++) await wait(250);
    expect(phases).toContain(phase());
  };
  const type = (letter: string) => click(`.key[data-letter="${letter}"]`);
  const tap = (cell: Cell) => click(`.spot.cell[data-cell="${cell}"]`);
  /** The letter that belongs into the square that is next. */
  const wanted = () => lettersOf(play().page.slots).get(play().cursor!)!;
  /** Something else that is in the desk. */
  const other = () =>
    play().page.piles.find(({ letter }) => letter !== wanted() && left(play(), letter))!.letter;
  const move = () => {
    const { page, solved, picked, cursor } = play();
    if (page.kind === 'place') {
      const n = picked ?? solved.indexOf(false);
      if (picked === null) click(`.strip[data-n="${n}"]`);
      const cells = cellsOf(page.slots[n]!);
      const others = page.slots.flatMap((slot, k) => (k === n ? [] : cellsOf(slot)));
      return tap(cells.find((cell) => !others.includes(cell)) ?? cells[0]!);
    }
    if (page.kind === 'find') {
      const cells = cellsOf(page.slots[solved.indexOf(false)]!);
      return tap(cursor ? cells.at(-1)! : cells[0]!);
    }
    if (page.kind === 'swap') {
      const { text, ...slot } = page.slots[solved.indexOf(false)]!;
      const cells = cellsOf({ text, ...slot });
      const now = cells.map((one) => play().letters.get(one)!);
      const to = now.findIndex((letter, k) => letter !== text[k]);
      return tap(cursor ? cells[now.findIndex((letter, k) => letter === text[to] && letter !== text[k])]! : cells[to]!); // prettier-ignore
    }
    if (page.kind === 'mend' && !cursor) {
      const right = lettersOf(page.slots);
      return tap([...page.misprints.keys()].find((cell) => play().letters.get(cell) !== right.get(cell))!); // prettier-ignore
    }
    type(wanted());
  };
  /** One page, from its first letter to its last. */
  const solve = async () => {
    for (let n = 0; n < 80 && phase() === 'play'; n++) move();
    await until('play', 'party');
  };
  return {
    game,
    all,
    text,
    wait,
    click,
    key,
    play,
    phase,
    until,
    type,
    tap,
    wanted,
    other,
    move,
    solve,
    root,
    begin: () => click('.start-dock .button'),
  };
}

describe('The Pop-up Book', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it.each(popupStages.map(({ stage }) => stage))(
    'level %i: who spells everything right gets every star, and a page of the book in colour',
    async (stage) => {
      const rounds = recordedRounds();
      const book = setup(`popup-${stage}`);
      expect(book.all('.album button')).toHaveLength(0);
      book.begin();
      for (let n = 0; n < 8 && book.phase() !== 'party'; n++) await book.solve();
      const { clean, score, pages } = book.game.round();
      const words = pages.reduce((sum, { slots }) => sum + slots.length, 0);
      expect(clean).toEqual(Array.from({ length: words }, () => true));
      await book.wait(6000);
      expect(book.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.popup.v1')!).best).toEqual({
        [`popup-${stage}`]: score,
      });
      expect(book.all('.won-picture')).toHaveLength(1);
      expect(book.text('.won-tells')).toBe(en[`tells${stage}` as 'tells1']);
      expect(rounds()).toEqual([
        { levelId: `popup-${stage}`, stars: 3, correct: words, mistakes: 0 },
      ]);
    },
  );

  it('says first only that something is wrong, and takes the letters out the second time', async () => {
    const book = setup('popup-2');
    book.begin();
    const wrongly = () => {
      for (let n = 0; n < 12 && book.play().cursor; n++) {
        const { cursor, page } = book.play();
        const last = cursor === cellsOf(page.slots[0]!).at(-1);
        book.type(last ? book.other() : book.wanted());
        if (last) return;
      }
    };
    wrongly();
    expect(book.game.round().shakes).toBe(1);
    expect(book.text('.status')).toBe(en.missed);
    expect(book.text('.status')).not.toMatch(new RegExp(book.play().page.slots[0]!.text, 'i'));
    // All letters are still there: the child looks for the wrong one.
    const { slots } = book.play().page;
    expect(book.play().letters.size).toBe(slots[0]!.text.length);
    book.tap(cellOf(slots[0]!, slots[0]!.text.length - 1));
    wrongly();
    expect(book.play().letters.size).toBe(slots[0]!.text.length - 1);
    await book.solve();
    expect(book.game.round().clean).toEqual([false]);
  });

  it('can be written on a keyboard', async () => {
    const book = setup('popup-3');
    book.begin();
    const first = book.play().active;
    book.key('ArrowDown');
    expect(book.play().active).not.toBe(first);
    book.key(book.wanted().toLowerCase());
    expect(book.play().letters.size).toBe(1);
    book.key('Backspace');
    expect(book.play().letters.size).toBe(0);
    for (let n = 0; n < 30 && book.phase() === 'play'; n++) book.key(book.wanted());
    expect(book.phase()).toBe('done');
  });

  it('goes to the word whose picture is tapped', () => {
    const book = setup('popup-4');
    book.begin();
    expect(book.all('.spot.picture')).toHaveLength(3);
    book.click('.spot.picture[data-n="2"]');
    expect(book.play().active).toBe(2);
    expect(book.all('.spot.picture[aria-pressed="true"]')).toHaveLength(1);
  });

  it('lets a word fall only where it fits', () => {
    const book = setup('popup-8');
    book.begin();
    const { slots } = book.play().page;
    const lengths = slots.map(({ text }) => text.length);
    const [n, to] = lengths.flatMap((one, a) =>
      lengths.flatMap((two, b) => (one > two ? [[a, b] as const] : [])),
    )[0] ?? [0, 0];
    const cells = cellsOf(slots[to]!);
    const own = cells.find((cell) => slots.every((slot, k) => k === to || !cellsOf(slot).includes(cell)))!; // prettier-ignore
    // First a word, and then its place.
    book.tap(own);
    expect(book.text('.status')).toBe(en.askPlace);
    book.click(`.strip[data-n="${n}"]`);
    book.tap(own);
    if (n !== to) {
      expect(book.play().solved).toEqual(slots.map(() => false));
      expect(book.game.round().shakes).toBe(1);
    }
  });

  it('puts a word to its picture, on the square or on the picture itself', () => {
    const book = setup('popup-15');
    book.begin();
    expect(book.text('.status')).toBe(en.askLabel);
    book.click('.strip[data-n="0"]');
    book.click('.spot.picture[data-n="1"]');
    expect(book.text('.status')).toBe(en.fitPicture);
    expect(book.play().solved).not.toContain(true);
    book.click('.spot.picture[data-n="0"]');
    expect(book.play().solved[0]).toBe(true);
    // The levels stand in their order, whatever their numbers are.
    expect(book.root.textContent).toContain('Level 3 of 20');
  });

  it('needs no desk where all letters are in the book', () => {
    for (const id of ['popup-17', 'popup-19']) {
      const book = setup(id);
      book.begin();
      expect(book.all('.cards')).toHaveLength(0);
      expect(book.all('.play-area.bare')).toHaveLength(1);
      TestBed.resetTestingModule();
    }
  });

  it('writes a part of a word with its first letter on a keyboard', () => {
    const book = setup('popup-18');
    book.begin();
    book.key(book.play().page.piles[0]!.letter[0]!.toLowerCase());
    expect(book.play().letters.size).toBe(1);
  });

  it('shows with the lamp some letters, but never their order', () => {
    const book = setup('popup-2');
    book.begin();
    book.click('.ask');
    expect(book.text('.status')).toBe(en.helpLetters);
    expect(book.all('.key.lit').length).toBeGreaterThan(0);
    expect(book.play().letters.size).toBe(0);
    expect(book.play().helped).toEqual([true]);
  });

  it('shows a newcomer what to tap, and only until the first word', async () => {
    const book = setup('popup-1');
    book.begin();
    expect(book.game.opens()).toBe(true);
    await book.solve();
    expect(book.game.opens()).toBe(false);
  });

  it('lets the worm eat the bookmark when the time is up: only the bonus is gone', async () => {
    const book = setup('popup-1', 'fast');
    book.begin();
    expect(book.root.querySelector('ui-time-track')).toBeTruthy();
    await book.wait(2000);
    const near = book.game.frame().near!;
    await book.wait(2000);
    expect(book.game.frame().near!).toBeGreaterThan(near);
    for (let n = 0; n < 200 && !book.game.round().late; n++) await book.wait(250);
    expect(book.game.round()).toMatchObject({ late: true, phase: 'play', saved: 0 });
    expect(book.game.frame().late).toBe(true);
    await book.solve();
    expect(book.game.round()).toMatchObject({ late: false, saved: 0, clean: [true] });
    await book.solve();
    expect(book.game.round().saved).toBe(1);
  });

  it('offers the lamp after a while', async () => {
    const book = setup('popup-5');
    book.begin();
    await book.wait(30_000);
    expect(book.game.nextTap()).toBe(true);
  });

  it('waits with the end while the film is open', async () => {
    const book = setup('popup-1');
    book.begin();
    while (book.phase() !== 'party') await book.solve();
    book.click('ui-play-bar .help');
    await book.wait(12_000);
    expect(book.game.round().complete).toBe(false);
    book.click('ui-coach-dialog .primary');
    await book.wait(8000);
    expect(book.game.round().complete).toBe(true);
  });

  it('a page of the album says its tongue twister', () => {
    localStorage.setItem(
      'feenland.popup.v1',
      JSON.stringify({ version: 1, best: { 'popup-3': 100 } }),
    );
    const book = setup('popup-3');
    book.click('.album button');
    expect(book.text('.tells')).toContain(en.tells3);
  });
});
