import { describe, expect, it } from 'vite-plus/test';
import {
  eachPlan,
  easiestWay,
  type Hue,
  inOrder,
  isRow,
  isSet,
  kindOf,
  type Line,
  MOST,
  type Plan,
  stateOf,
} from './wash-lines';

let id = 0;
/** 'r3 b4' is a red 3 and a blue 4, '*' the magic sock, and 'r3!' is frozen. */
const read = (text: string): Line =>
  text
    .split(' ')
    .filter(Boolean)
    .map((word) =>
      word === '*'
        ? { id: id++, hue: 0, n: 0, wild: true }
        : {
            id: id++,
            hue: 'rbyg'.indexOf(word[0]!) as Hue,
            n: parseInt(word.slice(1), 10),
            ...(word.endsWith('!') && { ice: true }),
          },
    );

describe('the rules of a washing line', () => {
  it('a row has one colour and numbers that follow each other', () => {
    expect(isRow(read('r3 r5 r4'), 1)).toBe(true);
    expect(isRow(read('r3 r4'), 1)).toBe(false);
    expect(isRow(read('r3 b4 r5'), 1)).toBe(false);
    expect(isRow(read('r3 r4 r6'), 1)).toBe(false);
    expect(isRow(read('r3 r3 r4'), 1)).toBe(false);
    expect(isRow(read('r3 r5 r7'), 2)).toBe(true);
    expect(isRow(read('r3 r4 r5'), 2)).toBe(false);
  });

  it('a set has one number and every colour once', () => {
    expect(isSet(read('r3 b3 g3'))).toBe(true);
    expect(isSet(read('r3 b3 y3 g3'))).toBe(true);
    expect(isSet(read('r3 b3'))).toBe(false);
    expect(isSet(read('r3 b3 b3'))).toBe(false);
    expect(isSet(read('r3 b3 g4'))).toBe(false);
  });

  it('a line is open as long as another sock could still make it right', () => {
    expect(stateOf([], 1)).toBe('empty');
    for (const open of ['r3', 'r3 r4', 'r3 r6', 'r3 b3'])
      expect(stateOf(read(open), 1)).toBe('open');
    for (const good of ['r3 r4 r5', 'r3 b3 g3']) expect(stateOf(read(good), 1)).toBe('good');
    for (const clash of ['r3 b4', 'r3 r3', 'r3 r4 b3', 'r3 b3 r4'])
      expect(stateOf(read(clash), 1), clash).toBe('clash');
    // In steps of two, a three and a six never meet.
    expect(stateOf(read('r3 r6'), 2)).toBe('clash');
    expect(stateOf(read('r3 r7'), 2)).toBe('open');
    // The row between them would be longer than the line.
    expect(stateOf(read('r4 r9'), 1)).toBe('open');
    expect(stateOf(read('r4 r10'), 1)).toBe('clash');
    expect(stateOf(read('r5 r30'), 5)).toBe('open');
    expect(stateOf(read('r5 r35'), 5)).toBe('clash');
  });

  it('hangs the socks by number, and those with one number by colour', () => {
    expect(inOrder(read('g4 r9 r4 b2')).map(kindOf)).toEqual(read('b2 r4 g4 r9').map(kindOf));
  });
});

describe('the magic sock', () => {
  it('fills a gap, goes on with a row, or is the colour a set needs', () => {
    for (const good of [
      'r4 * r6',
      'r4 r5 *',
      '* r1 r2 r3',
      'r3 b3 *',
      'r3 b3 y3 *',
      'r1 r2 * r4 r5',
    ])
      expect(stateOf(read(good), 1), good).toBe('good');
    for (const open of ['*', 'r3 *', 'r3 * r6', 'r3 * r8'])
      expect(stateOf(read(open), 1), open).toBe('open');
    for (const clash of ['r3 b4 *', 'r3 r3 *', 'r3 b3 y3 g3 *', 'r3 * r9'])
      expect(stateOf(read(clash), 1), clash).toBe('clash');
  });

  it('hangs in the gap, or at the end', () => {
    const order = (text: string, step = 1) =>
      inOrder(read(text), step).map(({ wild, n }) => (wild ? '*' : n));
    expect(order('* r6 r4')).toEqual([4, '*', 6]);
    expect(order('* r5 r4')).toEqual([4, 5, '*']);
    expect(order('* r6 r4', 2)).toEqual([4, 6, '*']);
    expect(order('* b6 r6')).toEqual([6, 6, '*']);
  });
});

describe('every way to hang a wash', () => {
  const plansOf = (socks: string, lines: number, step = 1) => {
    const plans: Plan[] = [];
    eachPlan(read(socks), { step }, lines, (plan) => void plans.push(plan));
    return plans;
  };

  it('finds rows, sets and mixtures, every one once', () => {
    expect(plansOf('r1 r2 r3', 1)).toHaveLength(1);
    // Three numbers in three colours: as rows, or as sets.
    expect(plansOf('r1 r2 r3 b1 b2 b3 y1 y2 y3', 3)).toHaveLength(2);
    expect(plansOf('r1 r2 r3 b1 b2 b3 y1 y2 y3', 2)).toHaveLength(0);
    expect(plansOf('r1 r2 r4', 3)).toHaveLength(0);
    expect(plansOf('r5 r10 r15', 1, 5)).toHaveLength(1);
    // Six in a row, or twice three.
    expect(plansOf('r1 r2 r3 r4 r5 r6', 2)).toHaveLength(2);
  });

  it('never puts more on a line than it holds', () => {
    const long = Array.from({ length: MOST + 1 }, (_, n) => `r${n + 1}`).join(' ');
    expect(plansOf(long, 1)).toHaveLength(0);
    expect(plansOf(long, 2).length).toBeGreaterThan(0);
  });

  it('tries the magic sock everywhere', () => {
    expect(plansOf('r4 r6 *', 1)).toHaveLength(1);
    expect(plansOf('r4 r7 *', 1)).toHaveLength(0);
    expect(plansOf('r4 b4 *', 1)).toHaveLength(1);
    // The five is needed in its set, so the magic sock stands in for it.
    expect(plansOf('r4 r5 r6 * b5 y5', 2).map((plan) => plan.length)).toEqual([2, 2]);
    expect(plansOf('r1 r2 r3 r4 r5 *', 1)).toHaveLength(1);
    expect(plansOf('*', 1)).toHaveLength(0);
  });

  it('leaves frozen socks where they hang', () => {
    const basket = read('r6 r7');
    expect(easiestWay([read('r5 b5 y5 g5'), []], basket, { step: 1 })!.lift).toBe(1);
    // The red five is frozen: the row has to come to it, and the three others leave.
    const frozen = easiestWay([read('r5! b5 y5 g5'), []], basket, { step: 1 })!;
    expect(frozen.lift).toBe(3);
    expect(easiestWay([read('r5! b5 y5!'), []], basket, { step: 1 })).toBe(null);
  });

  it('fills counted pegs, each line to its last one', () => {
    const socks = read('r1 r2 r3 r4 r5 r6 r7');
    const way = easiestWay([[], []], socks, { step: 1, pegs: [4, 3] })!;
    expect(way.becomes.map((n) => way.plan[n!]!.length)).toEqual([4, 3]);
    expect(easiestWay([[], []], socks, { step: 1, pegs: [5, 3] })).toBe(null);
    expect(stateOf(read('r1 r2 r3'), 1, 4)).toBe('open');
    expect(stateOf(read('r1 r2 r3'), 1, 3)).toBe('good');
    expect(stateOf(read('r1 b1'), 1, 5)).toBe('clash');
    expect(stateOf(read('r1 r4'), 1, 3)).toBe('clash');
  });

  it('hangs every row where its step is', () => {
    const socks = read('r2 r4 r6 r5 r10 r15');
    const way = easiestWay([[], [], []], socks, { step: 1, steps: [5, 2, 5] })!;
    expect(way.plan[way.becomes[1]!]).toEqual(read('r2 r4 r6').map(kindOf));
    expect(easiestWay([[], []], socks, { step: 1, steps: [5, 5] })).toBe(null);
  });

  it('takes down as few socks as possible', () => {
    // The red five can spare itself for the six and the seven.
    const way = easiestWay([read('r5 b5 y5 g5'), []], read('r6 r7'), { step: 1 })!;
    expect(way.lift).toBe(1);
    expect(way.becomes[0]).not.toBe(null);
    expect(easiestWay([read('r5 r6 r7'), []], read('r4 r8'), { step: 1 })!.lift).toBe(0);
    expect(easiestWay([read('r5 r6 r7'), []], read('b4'), { step: 1 })).toBe(null);
  });
});
