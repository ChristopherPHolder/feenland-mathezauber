import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { seeded } from '../../core/random';
import {
  cellAt,
  cellsOf,
  crossings,
  type Cross,
  fits,
  lettersOf,
  type Slot,
  unitsOf,
  waysToFill,
} from './popup-cross';
import {
  cleanWords,
  erase,
  goTo,
  helpFor,
  isDone,
  left,
  pageSeconds,
  parsePopupPace,
  pickStrip,
  place,
  placeAt,
  type PopupPlay,
  put,
  starsFor,
  startPlay,
  step,
  tapCell,
  touch,
} from './popup-game';
import { hidesWell, linesOf } from './popup-hide';
import { PARTED, partsOf } from './popup-parts';
import { hasRiddle, RIDDLERS, RIDDLES } from './popup-riddles';
import {
  HIDEOUT,
  openBook,
  openPage,
  type PopupPage,
  popupStage,
  popupStages,
} from './popup-stages';
import { VERSES } from './popup-verses';
import { TOY_NAMES } from '../../shared/toys/toy-names';
import type { ToyId } from '../../shared/toys/toy-list';
import { spell, wordsIn } from '../../shared/toys/toy-words';
import { alike } from './popup-words';
import { frameOf } from './popup-frame';

const LOCALES: readonly Locale[] = ['en', 'de', 'es', 'fr'];
const slot = (text: string, x: number, y: number, down = false): Slot => ({
  toy: 'sun',
  text,
  x,
  y,
  down,
});
/** HUND across, and KUH down through its U. */
const CROSS: Cross = { columns: 4, rows: 3, slots: [slot('KUH', 1, 0, true), slot('HUND', 0, 1)] };
const page = (more: Partial<PopupPage> = {}): PopupPage => ({
  ...CROSS,
  kind: 'write',
  clues: ['picture', 'picture'],
  misprints: new Map(),
  printed: new Map(),
  piles: [...'DHKNU'].map((letter) => ({ letter, count: letter === 'H' ? 2 : 1 })),
  strips: [],
  ...more,
});
const type = (play: PopupPlay, text: string) =>
  [...text].reduce(
    ({ play: now }, letter) => put(now, letter) ?? { play: now, right: [], missed: null },
    { play, right: [] as readonly number[], missed: null as number | null },
  );

/** Puts one letter after the other in its place. */
function unshake(start: PopupPlay, n: number): PopupPlay {
  const { text, ...slot } = start.page.slots[n]!;
  const cells = cellsOf({ text, ...slot });
  let play = start;
  for (let turn = 0; turn < 9 && !play.solved[n]; turn++) {
    const now = cells.map((cell) => play.letters.get(cell)!);
    const to = now.findIndex((letter, k) => letter !== text[k]);
    const from = now.findIndex((letter, k) => letter === text[to] && letter !== text[k]);
    play = touch(touch(play, cells[from]!).play, cells[to]!).play;
  }
  return play;
}

describe('the words', () => {
  it('stand in capitals, the way crosswords have them', () => {
    expect(spell('Käse', 'de')).toBe('KÄSE');
    expect(spell('plátano', 'es')).toBe('PLATANO');
    expect(spell('muñeco', 'es')).toBe('MUÑECO');
    expect(spell('glaçon', 'fr')).toBe('GLACON');
    expect(spell('éléphant', 'fr')).toBe('ELEPHANT');
  });
  it.each(LOCALES)('are enough in %s, and all of them can be written', (locale) => {
    const words = wordsIn(locale);
    expect(words.length).toBeGreaterThan(40);
    expect(new Set(words.map(({ text }) => text)).size).toBe(words.length);
    for (const { text } of words) {
      expect(text).toMatch(/^[A-ZÄÖÜÑ]{3,9}$/);
      for (const letter of text)
        for (const other of alike(letter, locale)) expect(other).not.toBe(letter);
    }
    expect(words.filter(({ toy }) => hasRiddle(toy)).length).toBeGreaterThan(20);
  });
  it.each(LOCALES)('are never in their own riddle in %s', (locale) => {
    const riddles = RIDDLERS.map((toy) => RIDDLES[locale][toy]);
    expect(new Set(riddles).size).toBe(riddles.length);
    for (const { toy, text } of wordsIn(locale))
      if (hasRiddle(toy)) expect(spell(RIDDLES[locale][toy], locale)).not.toContain(text);
  });
});

describe('words in parts, and in rhymes', () => {
  it.each(LOCALES)('are the same words in %s', (locale) => {
    expect(PARTED[locale].length).toBeGreaterThan(20);
    for (const toy of PARTED[locale]) {
      const parts = partsOf(toy, locale);
      expect(parts.join(''), toy).toBe(spell(TOY_NAMES[locale][toy], locale));
      expect(parts.length, toy).toBeGreaterThan(1);
      expect(parts.length, toy).toBeLessThan(5);
      for (const part of parts) {
        expect(part.length, toy).toBeLessThanOrEqual(5);
        // Every part can be clapped: there is a vowel in it.
        expect(part, toy).toMatch(/[AEIOUYÄÖÜ]/);
      }
    }
  });
  it.each(LOCALES)('leave the end of the rhyme open in %s', (locale) => {
    const known = new Set(wordsIn(locale).map(({ toy }) => toy));
    const verses = Object.entries(VERSES[locale]) as [ToyId, string][];
    expect(verses.length).toBeGreaterThan(16);
    expect(new Set(verses.map(([, verse]) => verse)).size).toBe(verses.length);
    for (const [toy, verse] of verses) {
      expect(known.has(toy), toy).toBe(true);
      expect(verse).toMatch(/ …$/);
      expect(verse.length, verse).toBeLessThanOrEqual(62);
      const words = spell(verse, locale).split(/[^\p{L}]+/u);
      expect(words, verse).not.toContain(spell(TOY_NAMES[locale][toy], locale));
    }
  });
});

describe('a crossword', () => {
  it('lets words meet at the same letter only', () => {
    const slots = [slot('HUND', 0, 1)];
    expect(fits(slots, slot('KUH', 1, 0, true))).toBe(true);
    expect(fits(slots, slot('KUH', 2, 0, true))).toBe(false);
    // Right beside it, and from the same square.
    expect(fits(slots, slot('BUS', 0, 2))).toBe(false);
    expect(fits(slots, slot('HAT', 0, 1, true))).toBe(false);
    expect(fits(slots, slot('HUNDE', 0, 1))).toBe(false);
  });
  it('knows whether there is more than one way', () => {
    expect(waysToFill(CROSS.slots)).toBe(1);
    expect(waysToFill([slot('HUT', 0, 0), slot('BUS', 0, 2)])).toBe(2);
  });
});

describe('the pages of every level', () => {
  it.each(LOCALES.flatMap((locale) => popupStages.map((stage) => [locale, stage] as const)))(
    'are right in %s: $stage',
    (locale, stage) => {
      for (let seed = 0; seed < 12; seed++) {
        const book = openBook(stage, locale, seeded(seed));
        expect(book).toHaveLength(stage.pages.length);
        book.forEach((one, n) => {
          const spec = stage.pages[n]!;
          expect(one.slots).toHaveLength(spec.words);
          expect(one.columns).toBeLessThanOrEqual(9);
          // The free lines of a list are low.
          expect(one.rows).toBeLessThanOrEqual(spec.labels ? 7 : 6);
          expect(new Set(one.slots.map(({ toy }) => toy)).size).toBe(spec.words);
          expect(one.clues.filter((clue) => clue === 'blot')).toHaveLength(
            spec.kind === 'place' && !spec.labels ? spec.words : (spec.blots ?? 0),
          );
          for (const [k, clue] of one.clues.entries())
            if (clue === 'verse') expect(VERSES[locale][one.slots[k]!.toy]).toBeTruthy();
            else if (clue === 'riddle') expect(hasRiddle(one.slots[k]!.toy)).toBe(true);
          if (spec.labels) {
            // Counting does not help: these have to be read.
            expect(new Set(one.slots.map(({ text }) => text.length)).size).toBe(1);
          } else if (one.kind === 'place') {
            expect(waysToFill(one.slots)).toBe(1);
            expect([...one.strips].sort((a, b) => a - b)).toEqual([...one.slots.keys()]);
          }
          if (one.kind === 'mend') {
            expect(one.misprints.size).toBe(spec.words);
            const [right, twice] = [lettersOf(one.slots), crossings(one.slots)];
            for (const [cell, letter] of one.misprints) {
              expect(letter).not.toBe(right.get(cell));
              expect(twice.has(cell)).toBe(false);
            }
          }
          if (one.kind === 'write') {
            const letters = [...lettersOf(one.slots)].flatMap(([cell, letter]) =>
              one.printed.has(cell) ? [] : [letter],
            );
            for (const letter of letters)
              expect(one.piles.find((pile) => pile.letter === letter)?.count).toBe(
                letters.filter((it) => it === letter).length,
              );
            const many = one.piles.reduce((sum, { count }) => sum + count, 0);
            expect(many).toBeGreaterThanOrEqual(letters.length);
            expect(many).toBeLessThanOrEqual(
              letters.length + (spec.vowels ? 5 : (spec.extra ?? 0)),
            );
            if (spec.vowels) {
              expect(letters.length).toBeGreaterThan(0);
              expect(letters.join('')).toMatch(/^[AEIOUÄÖÜ]+$/);
              expect([...one.printed.values()].join('')).not.toMatch(/[AEIOUÄÖÜ]/);
            }
            // Broad tiles: with the one that takes back, two rows of five.
            if (spec.parts) expect(one.piles.length).toBeLessThanOrEqual(9);
          }
          if (one.kind === 'swap')
            for (const { text, ...slot } of one.slots) {
              const now = cellsOf({ text, ...slot }).map((cell) => one.printed.get(cell)!);
              expect([...now].sort()).toEqual([...text].sort());
              expect(now.filter((letter, k) => letter !== text[k])).toHaveLength(spec.swaps! + 1);
            }
          if (one.kind === 'find') {
            expect(one.printed.size).toBe(HIDEOUT.columns * HIDEOUT.rows);
            const known = wordsIn(locale).map(({ text }) => text);
            expect(hidesWell(one.slots, one.printed, HIDEOUT, known)).toBe(true);
            for (const slot of one.slots)
              expect(linesOf(one.printed, HIDEOUT).join(' ')).toContain(slot.text);
          }
          // The desk has room for so many.
          expect(one.piles.length).toBeLessThanOrEqual(19);
        });
      }
    },
  );
  it.each(LOCALES)('can be played to the end in %s', (locale) => {
    for (const stage of popupStages)
      for (const one of openBook(stage, locale, seeded(7))) {
        let play = startPlay(one);
        one.slots.forEach((slot, n) => {
          if (one.kind === 'place') play = place(play, n, n).play;
          else if (one.kind === 'find') {
            const cells = cellsOf(slot);
            // From behind is just as good.
            const ends = n % 2 ? [cells[0]!, cells.at(-1)!] : [cells.at(-1)!, cells[0]!];
            for (const cell of ends) play = touch(play, cell).play;
          } else if (one.kind === 'swap') play = unshake(play, n);
          else if (one.kind === 'mend') {
            const at = cellsOf(slot).findIndex((cell) => one.misprints.has(cell));
            play = put(tapCell(play, cellsOf(slot)[at]!), slot.text[at]!)!.play;
          } else {
            play = goTo(play, n);
            for (let k = 0; k < slot.text.length && !play.solved[n]; k++) {
              const at = cellsOf(slot).indexOf(play.cursor!);
              play = put(play, unitsOf(slot)[at]!)!.play;
            }
          }
          expect(play.solved[n]).toBe(true);
        });
        expect(isDone(play)).toBe(true);
        expect(cleanWords(play)).not.toContain(false);
      }
  });
});

describe('writing', () => {
  it('goes from square to square, and to the next word', () => {
    const start = startPlay(page());
    expect(start).toMatchObject({ active: 0, cursor: '1,0' });
    const { play, right } = type(start, 'KUH');
    expect(right).toEqual([0]);
    // The U is there already.
    expect(play).toMatchObject({ active: 1, cursor: '0,1' });
    const after = put(play, 'H')!.play;
    expect(after.cursor).toBe('2,1');
    expect(type(after, 'ND').right).toEqual([1]);
  });
  it('has only so many letters', () => {
    const { play } = type(startPlay(page()), 'U');
    expect(left(play, 'U')).toBe(0);
    expect(put(play, 'U')).toBeNull();
    expect(put(play, 'X')).toBeNull();
    expect(left(play, 'H')).toBe(2);
  });
  it('first says only that something is wrong, and then what', () => {
    const start = startPlay(page());
    const first = type(start, 'KHU');
    expect(first.missed).toBe(0);
    expect(first.play.letters.size).toBe(3);
    expect(first.play.wrong.size).toBe(0);
    const again = put(tapCell(first.play, '1,2'), 'U')!;
    expect(again.missed).toBe(0);
    expect([...again.play.wrong]).toEqual(['1,1', '1,2']);
    expect([...again.play.letters.keys()]).toEqual(['1,0']);
    expect(cleanWords(again.play)).toEqual([false, true]);
  });
  it('takes letters out again, but none of a word that is right', () => {
    const half = type(startPlay(page()), 'KU').play;
    expect([...erase(half).letters.values()]).toEqual(['K']);
    const done = type(half, 'H').play;
    expect(erase(done)).toBe(done);
    // The U belongs to a word that is right.
    expect(tapCell(done, '1,1').letters.get('1,1')).toBe('U');
  });
  it('changes to the other word where two cross', () => {
    const start = tapCell(startPlay(page()), '1,1');
    expect(start).toMatchObject({ active: 0, cursor: '1,1' });
    expect(tapCell(start, '1,1').active).toBe(1);
    expect(step(start, 1).active).toBe(1);
    expect(step(start, -1).active).toBe(1);
  });
  it('gives the letters of the word as help, not their order', () => {
    const { play, help } = helpFor(startPlay(page()));
    expect([...help.letters].sort()).toEqual(['H', 'K', 'U']);
    expect(cleanWords(play)).toEqual([false, true]);
  });
});

describe('mending', () => {
  const broken = page({
    kind: 'mend',
    misprints: new Map([
      ['1,2', 'N'],
      ['3,1', 'T'],
    ]),
    piles: [...'BDGH'].map((letter) => ({ letter, count: 1 })),
  });
  it('needs the right square and the right letter', () => {
    const start = startPlay(broken);
    expect(start.letters.get('3,1')).toBe('T');
    expect(put(start, 'D')).toBeNull();
    const wrongPlace = put(tapCell(start, '0,1'), 'D')!;
    expect(wrongPlace).toMatchObject({ missed: 1, near: false });
    const wrongLetter = put(tapCell(start, '3,1'), 'B')!;
    expect(wrongLetter).toMatchObject({ missed: 1, near: true });
    expect(wrongLetter.play.letters.get('3,1')).toBe('T');
    const right = put(tapCell(start, '3,1'), 'D')!;
    expect(right.right).toEqual([1]);
    expect(left(right.play, 'D')).toBe(0);
    expect(left(right.play, 'H')).toBe(1);
  });
  it('shows two squares as help, one of them wrong', () => {
    const { help } = helpFor(tapCell(startPlay(broken), '3,1'));
    expect(help.cells.size).toBe(2);
    expect(help.cells.has('3,1')).toBe(true);
  });
});

describe('placing', () => {
  const words = page({ kind: 'place', clues: ['blot', 'blot'], piles: [], strips: [1, 0] });
  it('puts a word where it belongs, and says why not', () => {
    const start = pickStrip(startPlay(words), 0);
    // The crossing square means the place that has the right size.
    expect(placeAt(start, '1,1')).toBe(0);
    expect(place(start, 0, 1)).toMatchObject({ missed: 0, misfit: 'short' });
    expect(place(start, 1, 0)).toMatchObject({ misfit: 'long' });
    const done = place(start, 0, 0).play;
    expect(done.letters.get('1,1')).toBe('U');
    expect(isDone(place(done, 1, 1).play)).toBe(true);
  });
  it('helps with a word and the places of its size', () => {
    const { help, play } = helpFor(startPlay(words));
    expect(play.picked).toBe(help.strip);
    const { length } = words.slots[help.strip!]!.text;
    // When there is only one such place, counting has to find it.
    const places = words.slots.filter(({ text }) => text.length === length);
    expect(help.cells.size > 0).toBe(places.length > 1);
  });
});

describe('words that are there already', () => {
  /** Letters on a page four squares wide; a dot is none. */
  const written = (all: string) =>
    new Map(
      [...all].flatMap((one, n) =>
        one === '.' ? [] : [[cellAt(n % 4, Math.floor(n / 4)), one] as const],
      ),
    );
  const shaken = page({
    kind: 'swap',
    columns: 4,
    rows: 3,
    slots: [slot('HUND', 0, 0), slot('KUH', 0, 2)],
    // NUHD and KHU
    printed: written('NUHD....KHU.'),
    piles: [],
  });
  it('get their letters back in order, two at a time', () => {
    const start = startPlay(shaken);
    const first = touch(start, '0,0').play;
    expect(first).toMatchObject({ active: 0, cursor: '0,0' });
    // The same one again: never mind.
    expect(touch(first, '0,0').play.cursor).toBeNull();
    // In another word: that one begins.
    expect(touch(first, '1,2').play).toMatchObject({ active: 1, cursor: '1,2' });
    const wrong = touch(first, '1,0');
    expect(wrong).toMatchObject({ missed: 0, right: [] });
    expect([...wrong.play.wrong].sort()).toEqual(['0,0', '1,0']);
    const right = touch(first, '2,0');
    expect(right.right).toEqual([0]);
    expect(cleanWords(right.play)).toEqual([true, true]);
    // What is right stays.
    expect(touch(right.play, '0,0').play).toBe(right.play);
  });
  it('help with one letter that is wrong, and not with where it belongs', () => {
    const { help } = helpFor(startPlay(shaken));
    expect([...help.cells]).toEqual(['0,0']);
  });
  const hidden = page({
    kind: 'find',
    columns: 4,
    rows: 3,
    slots: [slot('HUT', 1, 0), slot('KUH', 0, 0, true)],
    printed: written('KHUTULEHHASE'),
    piles: [],
  });
  it('are found from their first letter to the last, or the other way', () => {
    const start = startPlay(hidden);
    expect(frameOf(start, { page: 1, land: 1 }).cells).toHaveLength(12);
    const from = touch(start, '3,0').play;
    const found = touch(from, '1,0');
    expect(found.right).toEqual([0]);
    const not = touch(touch(start, '0,1').play, '3,1');
    expect(not.right).toEqual([]);
    expect(not.missed).not.toBeNull();
    // Beside it, or nowhere in line: a new beginning, and no mistake.
    expect(touch(from, '2,0')).toMatchObject({ missed: null, play: { cursor: '2,0' } });
    expect(touch(from, '1,1')).toMatchObject({ missed: null, play: { cursor: '1,1' } });
  });
  it('never show where they are: not when their picture is chosen, and not with help', () => {
    const chosen = goTo(startPlay(hidden), 1);
    expect(frameOf(chosen, { page: 1, land: 1 }).cells.some(({ active }) => active)).toBe(false);
    const { help } = helpFor(goTo(startPlay(hidden), 0));
    expect([...help.cells].sort()).toEqual(['0,2', '1,0', '3,1']);
  });
  it('keep the letters between the vowels', () => {
    const start = startPlay(
      page({ printed: new Map([['1,0', 'K'], ['1,2', 'H'], ['0,1', 'H'], ['2,1', 'N'], ['3,1', 'D']]), piles: [{ letter: 'U', count: 1 }, { letter: 'O', count: 1 }] }), // prettier-ignore
    );
    expect(start.cursor).toBe('1,1');
    expect(erase(start)).toBe(start);
    expect(tapCell(start, '1,0').letters.get('1,0')).toBe('K');
    expect(put(start, 'U')!.right).toEqual([0, 1]);
  });
  it('take a whole part of the word into one square', () => {
    const one = openPage(popupStage('popup-18')!.pages[0]!, 'de', new Set(), seeded(3));
    let play = startPlay(one);
    for (const part of unitsOf(one.slots[0]!)) play = put(play, part)!.play;
    expect(isDone(play)).toBe(true);
  });
  it('are read, when the pictures are there', () => {
    const one = openPage(popupStage('popup-15')!.pages[0]!, 'fr', new Set(), seeded(3));
    const start = startPlay(one);
    expect(place(start, 0, 1)).toMatchObject({ missed: 0, misfit: 'picture' });
    const { help, play } = helpFor(start);
    const { length } = one.slots[0]!.text;
    expect(help.cells.size).toBe(length * 2);
    expect(play.picked).toBe(help.strip);
  });
});

describe('stars and time', () => {
  it('counts words that were written alone', () => {
    expect(starsFor([true, true, true, true, false])).toBe(3);
    expect(starsFor([true, true, false])).toBe(2);
    expect(starsFor([true, false, false])).toBe(1);
  });
  it('gives more time for more words', () => {
    expect(parsePopupPace('quick')).toBe('off');
    expect(pageSeconds('normal', 25, 1)).toBe(30);
    expect(pageSeconds('normal', 25, 4)).toBe(90);
    expect(pageSeconds('fast', 25, 1)).toBeLessThan(pageSeconds('relaxed', 25, 1));
  });
});
