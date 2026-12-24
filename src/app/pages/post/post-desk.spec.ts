import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  add,
  canAdd,
  canShift,
  type Desk,
  drop,
  emptyDesk,
  gapOf,
  inLoop,
  markAt,
  type PileCard,
  shift,
  swap,
  takeOut,
} from './post-desk';
import { cardsIn, type Token } from './post-village';

const desk = (route: readonly Token[], mark: number | null = null): Desk => ({ route, mark });
const MOST = 12;

describe('the cards on the desk', () => {
  it('lays one card behind the other', () => {
    let now = emptyDesk;
    for (const card of ['ahead', 'left', 'ahead'] as const) now = add(now, card, MOST);
    expect(now).toEqual(desk(['ahead', 'left', 'ahead']));
  });

  it('puts cards in behind the marked one, and goes on from there', () => {
    const start = desk(['ahead', 'ahead', 'ahead'], 0);
    expect(gapOf(start)).toBe(1);
    const once = add(start, 'left', MOST);
    expect(once).toEqual(desk(['ahead', 'left', 'ahead', 'ahead'], 1));
    expect(add(once, 'right', MOST)).toEqual(desk(['ahead', 'left', 'right', 'ahead', 'ahead'], 2));
  });

  it('puts a dragged card in where it was let go', () => {
    expect(add(desk(['ahead', 'left']), 'right', MOST, 0)).toEqual(
      desk(['right', 'ahead', 'left'], 0),
    );
  });

  it('stops when the desk is full, and counts the loop card once', () => {
    const full = desk(['ahead', 'ahead']);
    expect(canAdd(full, 'left', 2)).toBe(false);
    expect(add(full, 'left', 2)).toBe(full);
    expect(canAdd(desk(['open', 'ahead', 'close']), 'left', 3)).toBe(true);
  });

  it('opens the loop card so that the next cards land inside it', () => {
    let now = add(desk(['ahead']), 'loop', MOST);
    expect(now).toEqual(desk(['ahead', 'open', 'close'], 1));
    now = add(add(now, 'ahead', MOST), 'left', MOST);
    expect(now.route).toEqual(['ahead', 'open', 'ahead', 'left', 'close']);
    expect([0, 1, 2, 3, 4].map((at) => inLoop(now.route, at))).toEqual([
      false,
      false,
      true,
      true,
      false,
    ]);
    // There is one loop card in the pile.
    expect(canAdd(now, 'loop', MOST)).toBe(false);
  });

  it('takes out the marked card, or the last one', () => {
    expect(takeOut(desk(['ahead', 'left']))).toEqual(desk(['ahead']));
    expect(takeOut(desk(['ahead', 'left', 'right'], 1))).toEqual(desk(['ahead', 'right'], 0));
    expect(takeOut(desk(['ahead', 'left'], 0))).toEqual(desk(['left']));
    expect(takeOut(emptyDesk)).toEqual(emptyDesk);
  });

  it('takes the loop card out with both its ends, and leaves what was inside', () => {
    const route: Token[] = ['ahead', 'open', 'left', 'close'];
    for (const mark of [1, 3, null])
      expect(takeOut(desk(route, mark)).route).toEqual(['ahead', 'left']);
  });

  it('moves a card one place, never past the ends or one end of the loop past the other', () => {
    expect(shift(desk(['ahead', 'left', 'right'], 1), 1)).toEqual(
      desk(['ahead', 'right', 'left'], 2),
    );
    // Without a mark it is the last card that moves.
    expect(shift(desk(['ahead', 'left']), -1)).toEqual(desk(['left', 'ahead'], 0));
    expect(canShift(desk(['ahead'], 0), -1)).toBe(false);
    expect(canShift(desk(['ahead'], 0), 1)).toBe(false);
    expect(canShift(emptyDesk, -1)).toBe(false);
    expect(canShift(desk(['open', 'close'], 0), 1)).toBe(false);
    expect(canShift(desk(['open', 'close'], 1), -1)).toBe(false);
  });

  it('drops a card between two others', () => {
    const start = desk(['left', 'ahead', 'right']);
    expect(drop(start, 0, 3).route).toEqual(['ahead', 'right', 'left']);
    expect(drop(start, 2, 0)).toEqual(desk(['right', 'left', 'ahead'], 0));
    // Where it was already.
    expect(drop(start, 1, 1)).toEqual(start);
    expect(drop(start, 1, 2)).toEqual(start);
    expect(drop(desk(['open', 'ahead', 'close']), 2, 0).route).toEqual(['open', 'ahead', 'close']);
  });

  it('swaps the marked card, and lets go of a card tapped twice', () => {
    expect(swap(desk(['ahead', 'left'], 1), 'right').route).toEqual(['ahead', 'right']);
    expect(swap(desk(['ahead', 'left']), 'right').route).toEqual(['ahead', 'left']);
    expect(markAt(desk(['ahead'], 0), 0).mark).toBeNull();
    expect(markAt(desk(['ahead']), 0).mark).toBe(0);
  });

  it('stays whole whatever a child does to it', () => {
    const random = seeded(5);
    const pick = <T>(all: readonly T[]) => all[Math.floor(random() * all.length)]!;
    let now = emptyDesk;
    for (let turn = 0; turn < 6000; turn++) {
      const places = now.route.length;
      const any = Math.floor(random() * (places + 1));
      now = pick([
        () => add(now, pick<PileCard>(['ahead', 'left', 'right', 'loop']), MOST),
        () => add(now, 'ahead', MOST, any),
        () => takeOut(now),
        () => shift(now, pick([-1, 1] as const)),
        () => (places ? drop(now, Math.min(any, places - 1), pick([0, any, places])) : now),
        () => (places ? markAt(now, Math.min(any, places - 1)) : now),
      ])();
      const { route, mark } = now;
      expect(cardsIn(route)).toBeLessThanOrEqual(MOST);
      expect(mark === null || (mark >= 0 && mark < route.length)).toBe(true);
      const [open, close] = [route.indexOf('open'), route.indexOf('close')];
      expect(open < 0 ? close < 0 : close > open).toBe(true);
      expect(route.filter((one) => one === 'open').length).toBeLessThanOrEqual(1);
    }
  });
});
