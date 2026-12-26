import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { seeded } from '../../core/random';
import { TOY_NAMES } from '../../shared/toys/toy-names';
import { frameOf, needsOf } from './popup-frame';
import { startPlay } from './popup-game';
import {
  biteAt,
  BITES,
  bitten,
  BOOK,
  cellButton,
  crawlTo,
  LAYER_OUT,
  MARK_AT,
  onBack,
  PICTURE_OUT,
  pictureButton,
  popupLayout,
  project,
  trackInset,
} from './popup-layout';
import { openBook, popupStages } from './popup-stages';

/** The box of the scene on the windows that children play in. */
const BOXES = [
  ['a phone', 390, 480],
  ['a phone with its bars', 390, 390],
  ['the smallest phone', 320, 285],
  ['a small phone on its side', 400, 270],
  ['the smallest phone on its side', 320, 215],
  ['a phone on its side', 520, 300],
  ['an iPad on its side', 690, 550],
  ['an iPad', 768, 560],
  ['a desk', 860, 700],
] as const;
const LOCALES = Object.keys(TOY_NAMES) as Locale[];
/** Pages of every level in every language. */
const pages = popupStages.flatMap((level) =>
  LOCALES.flatMap((locale) =>
    [1, 2].flatMap((seed) =>
      openBook(level, locale, seeded(seed * 100 + level.stage)).map(
        (page) => [`level ${level.stage} ${locale}`, page] as const,
      ),
    ),
  ),
);

describe('where everything is in the book', () => {
  for (const [name, width, height] of BOXES)
    for (const timed of [false, true])
      it(`fits on ${name}${timed ? ', under the time track' : ''}`, () => {
        const top = timed ? trackInset(height) : 0;
        for (const [what, page] of pages) {
          const frame = frameOf(startPlay(page), { page: 1, land: 1, worm: timed });
          const at = popupLayout(width, height, needsOf(frame, timed));
          const fold = project(at, { x: 0, y: 0, z: 0 }).y;
          const front = project(at, { x: 0, y: 0, z: at.front }).y;
          const spine = project(at, onBack(0, at.back)).y;
          expect(spine, what).toBeGreaterThan(top);
          expect(front, what).toBeLessThanOrEqual(height);
          expect(project(at, { x: BOOK / 2, y: 0, z: at.front }).x, what).toBeLessThan(width);
          // The squares are on the front page, one beside the other.
          const cells = frame.cells.map(({ x, y }) => ({ ...cellButton(at, x, y), at: [x, y] }));
          for (const { x, y, w, h } of cells) {
            expect(x - w / 2, what).toBeGreaterThan(0);
            expect(x + w / 2, what).toBeLessThan(width);
            expect(y - h / 2, what).toBeGreaterThan(fold);
            expect(y + h / 2, what).toBeLessThan(front);
          }
          // The pictures are on the back page, and none hides another one's middle.
          const pictures = frame.pictures.map((_, n) => pictureButton(at, n));
          for (const [n, one] of pictures.entries()) {
            expect(one.y - one.h / 2, what).toBeGreaterThan(spine - 6);
            expect(one.y + one.h / 2, what).toBeLessThan(fold + 6);
            expect(one.x - one.w / 2, what).toBeGreaterThan(0);
            for (const other of pictures.slice(n + 1))
              expect(Math.hypot(one.x - other.x, one.y - other.y), what).toBeGreaterThan(
                one.w * 0.6,
              );
          }
        }
      });

  it('has squares that can be read on every phone', () => {
    for (const [what, page] of pages) {
      const frame = frameOf(startPlay(page), { page: 1, land: 1 });
      const { cell, scale } = popupLayout(390, 390, needsOf(frame, false));
      expect(cell * scale, what).toBeGreaterThanOrEqual(20);
    }
  });
  it('keeps the pictures in front of the trees', () => {
    for (const [, stands] of LAYER_OUT) expect(PICTURE_OUT[1]).toBeGreaterThan(stands + 0.1);
  });
  it('leaves one bite after the other behind the worm, none at first', () => {
    const counts = Array.from({ length: 101 }, (_, n) => bitten(n / 100));
    expect(counts[0]).toBe(0);
    expect(counts[10]).toBe(1);
    expect(counts.at(-1)).toBe(BITES);
    counts.slice(1).forEach((count, n) => expect(count - counts[n]!).toBeLessThanOrEqual(1));
    for (const share of [0.1, 0.5, 0.9])
      expect(biteAt(bitten(share) - 1)).toBeLessThanOrEqual(crawlTo(share));
    // The bookmark stays whole until the worm is there.
    expect(biteAt(BITES - 1)).toBeLessThan(MARK_AT - 0.6);
  });
  it('lets the worm crawl from one corner to the bookmark', () => {
    expect(crawlTo(0)).toBeGreaterThan(-BOOK / 2);
    expect(Math.abs(crawlTo(1) - MARK_AT)).toBeLessThan(0.6);
  });
});
