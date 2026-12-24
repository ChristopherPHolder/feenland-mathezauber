import {
  canFuse,
  checkCrack,
  type CrackCheck,
  type Order,
  type Piles,
  type Place,
} from './mine-math';

/**
 * The written sum on the paper levels, worked out the way it is on paper: ones first, one digit
 * under each column. Ten or more in a column writes only its ones, and the ten goes up over the
 * next column; too few in a column cracks the digit to its left. The carts under the cloth hold
 * the same piles all the while, so a peek shows exactly the column the child is working on.
 *
 * Pure rules: what may be written now, and which of the usual slips a wrong digit is. Nothing is
 * ever written for the child.
 */
export interface PaperWork {
  readonly kind: 'add' | 'sub';
  readonly cart: Piles;
  /** Adding: what the second cart still holds. */
  readonly other: Piles;
  /** Taking away: what is still to pay. */
  readonly owe: Piles;
  /** The tens carried out of each column so far. */
  readonly fusedAt: Piles;
  /** The digits written under the line, ones first. */
  readonly written: readonly number[];
}

/** How many columns the sum has: the first number's digits, and the answer never has more. */
export const paperWidth = (order: Order) => String(order.a).length;

/** The column the next digit goes in. */
export const paperColumn = (work: PaperWork) => work.written.length as Place;

/** What the column holds before anything of it is written: both digits and a carried 1. */
const total = (work: PaperWork, place: Place) => work.cart[place] + work.other[place];

/** A column already written whose ten has not gone up yet, or null. */
export function openCarry(work: PaperWork): Place | null {
  const last = (work.written.length - 1) as Place;
  return work.kind === 'add' && last >= 0 && canFuse(work.cart, last) ? last : null;
}

export type DigitCheck =
  | 'ok'
  /** The column before made a ten that has not been carried. */
  | 'carryFirst'
  /** Right but for the small 1 above the column. */
  | 'forgotCarry'
  /** The 1 of a two-digit result goes up, not under the line. */
  | 'onesOnly'
  /** Too few to take away from: crack first. */
  | 'short'
  | 'wrong';

export function checkDigit(work: PaperWork, digit: number): DigitCheck {
  const place = paperColumn(work);
  if (work.kind === 'sub') {
    if (work.cart[place] < work.owe[place]) return 'short';
    return digit === work.cart[place] - work.owe[place] ? 'ok' : 'wrong';
  }
  if (openCarry(work) !== null) return 'carryFirst';
  const sum = total(work, place);
  // Carried before its digit was written: the ten is already gone from the column.
  if (digit === sum % 10) return 'ok';
  if (place > 0 && work.fusedAt[(place - 1) as Place] > 0 && digit === (sum + 9) % 10)
    return 'forgotCarry';
  if (sum >= 10 && digit === 1) return 'onesOnly';
  return 'wrong';
}

export type CarryCheck = 'ok' | 'done' | 'noTen' | 'later';

/** May a small 1 be written over column `to` now? Only when the column to its right made a ten. */
export function checkCarry(work: PaperWork, to: Place): CarryCheck {
  const from = (to - 1) as Place;
  if (work.fusedAt[from] > 0) return 'done';
  if (from > paperColumn(work)) return 'later';
  return total(work, from) >= 10 ? 'ok' : 'noTen';
}

/** May the digit at `place` be cracked for the column being worked on? */
export function checkPaperCrack(work: PaperWork, place: Place): CrackCheck {
  return checkCrack(work.cart, work.owe, paperColumn(work), place);
}

/** Every column is written and no ten waits to go up. */
export function paperDone(work: PaperWork, order: Order) {
  return work.written.length >= paperWidth(order) && openCarry(work) === null;
}
