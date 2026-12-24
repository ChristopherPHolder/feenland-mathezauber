import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { crack, createRound, fuse, mineLevel, type Piles, pilesOf, type Place } from './mine-math';
import {
  checkCarry,
  checkDigit,
  checkPaperCrack,
  openCarry,
  paperColumn,
  paperDone,
  type PaperWork,
} from './mine-paper';

const NONE: Piles = [0, 0, 0, 0];
const adding = (a: number, b: number, more: Partial<PaperWork> = {}): PaperWork => ({
  kind: 'add',
  cart: pilesOf(a),
  other: pilesOf(b),
  owe: NONE,
  fusedAt: NONE,
  written: [],
  ...more,
});
const takingAway = (a: number, b: number, more: Partial<PaperWork> = {}): PaperWork => ({
  ...adding(a, 0),
  kind: 'sub',
  owe: pilesOf(b),
  ...more,
});

describe('a sum on paper', () => {
  it('tells the usual slips of adding apart', () => {
    const start = adding(148, 235);
    expect(checkDigit(start, 3)).toBe('ok');
    expect(checkDigit(start, 1)).toBe('onesOnly');
    expect(checkDigit(start, 4)).toBe('wrong');
    // 13 gems counted, the 3 written, the ten still there.
    const waiting = adding(148, 235, { cart: [13, 4, 1, 0], other: [0, 3, 2, 0], written: [3] });
    expect(openCarry(waiting)).toBe(0);
    expect(checkDigit(waiting, 8)).toBe('carryFirst');
    const carried = { ...waiting, cart: fuse(waiting.cart, 0), fusedAt: [1, 0, 0, 0] as Piles };
    expect(checkDigit(carried, 7)).toBe('forgotCarry');
    expect(checkDigit(carried, 8)).toBe('ok');
  });

  it('lets a small 1 up only from a column of ten, before or after its digit', () => {
    const start = adding(148, 235);
    expect(checkCarry(start, 1)).toBe('ok');
    expect(checkCarry(start, 2)).toBe('later');
    expect(checkCarry(adding(141, 235), 1)).toBe('noTen');
    expect(checkCarry(adding(148, 235, { fusedAt: [1, 0, 0, 0] }), 1)).toBe('done');
  });

  it('asks for a crack when a column is too short', () => {
    const start = takingAway(452, 128);
    expect(checkDigit(start, 6)).toBe('short');
    expect(checkPaperCrack(start, 1)).toBe('ok');
    const cracked = { ...start, cart: crack(start.cart, 1) };
    expect(checkDigit(cracked, 4)).toBe('ok');
    expect(checkDigit(cracked, 6)).toBe('wrong');
  });

  /** Plays an order the way the page does; every step must be allowed. */
  function solve(order: { kind: 'add' | 'sub'; a: number; b: number }) {
    let work = order.kind === 'add' ? adding(order.a, order.b) : takingAway(order.a, order.b);
    const put = (piles: Piles, place: Place, n: number) =>
      piles.map((count, at) => (at === place ? n : count)) as unknown as Piles;
    for (let guard = 0; guard < 30 && !paperDone(work, order); guard++) {
      const open = openCarry(work);
      if (open !== null) {
        expect(checkCarry(work, (open + 1) as Place)).toBe('ok');
        work = { ...work, cart: fuse(work.cart, open), fusedAt: put(work.fusedAt, open, 1) };
        continue;
      }
      const place = paperColumn(work);
      if (order.kind === 'sub' && work.cart[place] < work.owe[place]) {
        const from = ([1, 2] as const).find((p) => p > place && work.cart[p] > 0)!;
        expect(checkPaperCrack(work, from)).toBe('ok');
        work = { ...work, cart: crack(work.cart, from) };
        continue;
      }
      const total = work.cart[place] + work.other[place] - work.owe[place];
      expect(checkDigit(work, total % 10)).toBe('ok');
      work = {
        ...work,
        cart: put(work.cart, place, total),
        other: put(work.other, place, 0),
        owe: put(work.owe, place, 0),
        written: [...work.written, total % 10],
      };
    }
    return Number([...work.written].reverse().join(''));
  }

  it('can be finished for every order of the two levels', () => {
    for (const id of ['mine-14', 'mine-15'])
      for (let seed = 1; seed <= 60; seed++)
        for (const { kind, a, b } of createRound(mineLevel(id)!, seeded(seed))) {
          if (kind !== 'add' && kind !== 'sub') throw new Error(kind);
          expect(solve({ kind, a, b })).toBe(kind === 'add' ? a + b : a - b);
        }
  });
});
