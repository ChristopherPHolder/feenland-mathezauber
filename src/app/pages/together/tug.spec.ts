import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  answerTug,
  grumbling,
  HEAVE,
  matchOver,
  mayAnswer,
  nextRound,
  pass,
  type Seat,
  SHOW_SECONDS,
  SLIP_SECONDS,
  startTug,
  type Tug,
  TUG_SUMS,
} from './tug';

const random = seeded(4);
const start = (mode: Tug['mode'] = 'rivals') =>
  startTug(mode, [{ kind: 'add10' }, { kind: 'times' }], random);
const right = (tug: Tug, seat: Seat, after = 3) => {
  const later = pass(tug, after);
  return answerTug(later, seat, later.sides[seat].sum.answer, random);
};
const wrongOf = (tug: Tug, seat: Seat, nth = 0) =>
  tug.sides[seat].sum.choices.filter((value) => value !== tug.sides[seat].sum.answer)[nth];

describe('the rope', () => {
  it('goes to the child who answers right, and only that child gets a new sum', () => {
    const before = start();
    const left = right(before, 0);
    expect(left.rope).toBeLessThan(0);
    expect(left.sides[0].sum).not.toBe(before.sides[0].sum);
    expect(left.sides[1].sum).toBe(before.sides[1].sum);
    expect(right(before, 1).rope).toBeGreaterThan(0);
  });

  it('gives a child their own kind of sums', () => {
    const tug = start();
    expect(tug.sides[0].sum.text).toContain('+');
    expect(tug.sides[1].sum.text).toContain('×');
    for (const { kind } of TUG_SUMS)
      expect(startTug('team', [{ kind }, { kind }], random).sides[1].kind).toBe(kind);
  });

  it('holds a side up after a slip, a little longer each time, and the pull is smaller', () => {
    const clean = Math.abs(right(start(), 0).rope);
    let tug = pass(start(), 3);
    tug = answerTug(tug, 0, wrongOf(tug, 0), random);
    expect(tug.rope).toBe(0);
    expect(tug.sides[0].struck).toHaveLength(1);
    expect(mayAnswer(tug, 0)).toBe(false);
    expect(mayAnswer(tug, 1)).toBe(true);
    // Taps while it waits, and on a struck choice, do nothing.
    expect(answerTug(tug, 0, tug.sides[0].sum.answer, random)).toBe(tug);
    tug = pass(tug, SLIP_SECONDS[0]);
    expect(answerTug(tug, 0, tug.sides[0].struck[0], random)).toBe(tug);
    const again = answerTug(tug, 0, wrongOf(tug, 0, 1), random);
    expect(again.sides[0].waitUntil - again.time).toBeCloseTo(SLIP_SECONDS[1]);
    const solved = answerTug(tug, 0, tug.sides[0].sum.answer, random);
    expect(Math.abs(solved.rope)).toBeLessThan(clean / 2);
  });

  it('waits a moment after a right answer, so a double tap does not hit the next sum', () => {
    const tug = right(start(), 0);
    expect(mayAnswer(tug, 0)).toBe(false);
    expect(mayAnswer(pass(tug, SHOW_SECONDS + 0.01), 0)).toBe(true);
  });

  it('pulls harder for a child who needs longer', () => {
    const pull = (seconds: number) => {
      let tug = start();
      for (let i = 0; i < 3; i++) tug = { ...right(tug, 0, seconds), rope: 0, time: 0 };
      tug = { ...tug, sides: [{ ...tug.sides[0], waitUntil: 0, askedAt: 0 }, tug.sides[1]] };
      return Math.abs(right(tug, 0, seconds).rope);
    };
    expect(pull(9)).toBeGreaterThan(pull(3) * 2);
  });

  it('steps the sums up after three quick ones in a row, and down after a slip', () => {
    let tug = start();
    for (let i = 0; i < 3; i++) tug = { ...right(tug, 0, 2), rope: 0 };
    expect(tug.sides[0].tier).toBe(1);
    tug = pass(tug, 1);
    tug = answerTug(tug, 0, wrongOf(tug, 0), random);
    expect(tug.sides[0].tier).toBe(0);
    expect(tug.sides[0].best).toBe(3);
  });

  it('is over at the puddle, then starts in the middle again, and two rounds win the match', () => {
    let tug = start();
    while (tug.winner === null) tug = right(tug, 1);
    expect([tug.rope, tug.winner, tug.wins]).toEqual([1, 1, [0, 1]]);
    expect(matchOver(tug)).toBe(false);
    expect(pass(tug, 1)).toBe(tug);
    expect(mayAnswer(tug, 0)).toBe(false);
    const solved = tug.sides[1].right;
    tug = nextRound(tug, random);
    expect([tug.rope, tug.time, tug.winner]).toEqual([0, 0, null]);
    expect(tug.sides[1].right).toBe(solved);
    while (tug.winner === null) tug = right(tug, 1);
    expect(matchOver(tug)).toBe(true);
  });
});

describe('pulling against Grumble', () => {
  it('both children pull the same way, and Grumble pulls back in heaves', () => {
    const tug = start('team');
    expect(right(tug, 0, 1).rope).toBeLessThan(0);
    expect(right(tug, 1, 1).rope).toBeLessThan(0);
    const drift = (at: number) => {
      const before = pass({ ...tug, rope: 0 }, at);
      return pass(before, 0.2).rope - before.rope;
    };
    expect(grumbling(1)).toBe('rest');
    expect(grumbling(HEAVE.breath + 0.1)).toBe('breath');
    expect(grumbling(HEAVE.pull + 0.1)).toBe('heave');
    expect(drift(HEAVE.breath + 0.1)).toBeCloseTo(0);
    expect(drift(HEAVE.pull + 0.1)).toBeGreaterThan(drift(1) * 2);
    // Nobody answers: Grumble wins.
    let idle: Tug = tug;
    for (let i = 0; i < 3000 && idle.winner === null; i++) idle = pass(idle, 0.1);
    expect(idle.winner).toBe(1);
  });

  it('makes one big heave of two right answers close together', () => {
    const one = right(start('team'), 0, 1);
    const both = right(one, 1, 1);
    expect(one.together).toBe(0);
    expect(both.together).toBe(1);
    const late = right(pass(one, 5), 1, 1);
    expect(late.together).toBe(0);
    expect(right(right(start(), 0, 1), 1, 1).together).toBe(0);
  });
});
