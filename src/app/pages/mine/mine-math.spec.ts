import { seeded } from '../../core/random';
import { describe, expect, it } from 'vite-plus/test';
import {
  answerChoices,
  canCrack,
  canFuse,
  checkCrack,
  classifyAnswer,
  comeBack,
  comebackOrder,
  crack,
  cracksFor,
  farShelf,
  createRound,
  fuse,
  fusesFor,
  inLine,
  isMastered,
  doneText,
  fences,
  pieces,
  riddleClue,
  riddleSlip,
  sumOf,
  wrongColumn,
  mineLevel,
  mineLevels,
  nextPay,
  nextPour,
  oilSeconds,
  orderPoints,
  orderText,
  parseMinePace,
  pilesOf,
  roundStars,
  roundTo,
  settled,
  SHELVES,
  shelvesFor,
  startPiles,
  target,
  unfused,
  valueOf,
  wrongPile,
  writtenColumns,
} from './mine-math';
import { mineCatalog } from './mine-levels';

/** Every order a level can ask, from many seeded rounds. */
function ordersOf(stage: number, rounds = 60) {
  const level = mineLevel(`mine-${stage}`)!;
  return Array.from({ length: rounds }, (_, seed) => createRound(level, seeded(seed + 1))).flat();
}

describe('piles', () => {
  it('splits a number into gems, bars and blocks and back', () => {
    expect(pilesOf(347)).toEqual([7, 4, 3, 0]);
    expect(pilesOf(406)).toEqual([6, 0, 4, 0]);
    expect(pilesOf(58)).toEqual([8, 5, 0, 0]);
    expect(valueOf([13, 4, 0, 0])).toBe(53);
    expect(settled([13, 4, 0, 0])).toBe(false);
    expect(settled([3, 5, 0, 0])).toBe(true);
  });

  it('fuses ten gems into a bar and ten bars into a block, never on its own', () => {
    expect(canFuse([9, 4, 0, 0], 0)).toBe(false);
    expect(fuse([9, 4, 0, 0], 0)).toEqual([9, 4, 0, 0]);
    expect(fuse([13, 4, 0, 0], 0)).toEqual([3, 5, 0, 0]);
    expect(fuse([3, 12, 2, 0], 1)).toEqual([3, 2, 3, 0]);
    expect(canFuse([3, 3, 12, 0], 2)).toBe(true);
    expect(canFuse([3, 3, 3, 12], 3)).toBe(false);
  });

  it('cracks a bar into ten gems and a block into ten bars, never gems', () => {
    expect(crack([2, 4, 0, 0], 1)).toEqual([12, 3, 0, 0]);
    expect(crack([3, 0, 4, 0], 2)).toEqual([3, 10, 3, 0]);
    expect(canCrack([3, 0, 4, 0], 1)).toBe(false);
    expect(canCrack([3, 4, 4, 0], 0)).toBe(false);
    expect(valueOf(crack(pilesOf(403), 2))).toBe(403);
  });
});

describe('regrouping', () => {
  it('finds every fuse of a sum, ones first', () => {
    expect(fusesFor(38, 5)).toEqual([0]);
    expect(fusesFor(38, 25)).toEqual([0]);
    expect(fusesFor(456, 278)).toEqual([0, 1]);
    expect(fusesFor(250, 170)).toEqual([1]);
    expect(fusesFor(95, 5)).toEqual([0, 1]);
    expect(fusesFor(23, 45)).toEqual([]);
  });

  it('finds every crack of a difference, through a zero too', () => {
    expect(cracksFor(42, 7)).toEqual([1]);
    expect(cracksFor(62, 27)).toEqual([1]);
    expect(cracksFor(403, 128)).toEqual([2, 1]);
    expect(cracksFor(532, 271)).toEqual([2]);
    expect(cracksFor(342, 158)).toEqual([1, 2]);
    expect(cracksFor(58, 23)).toEqual([]);
  });
});

describe('level generators', () => {
  it('has twenty levels in seven topics with stable ids, paper after the thousand', () => {
    expect(mineLevels.map((level) => level.stage)).toEqual([
      1, 2, 3, 4, 16, 19, 5, 6, 7, 17, 8, 9, 10, 18, 13, 14, 15, 20, 11, 12,
    ]);
    expect(mineCatalog[0].id).toBe('mine-1');
    expect(new Set(mineLevels.map((level) => level.group)).size).toBe(7);
    expect(mineLevel('mine-12')?.strict).toBe(true);
    expect(mineLevel('mine-13')?.places).toBe(4);
    expect(mineLevel('mine-21')).toBeUndefined();
    expect(mineLevel('gondola-1')).toBeUndefined();
  });

  it('plays six orders and a royal crown, none asked twice', () => {
    for (const level of mineLevels) {
      const round = createRound(level, seeded(level.stage));
      expect(round).toHaveLength(7);
      expect(round.filter((order) => order.royal)).toEqual([round[6]]);
      expect(round[6].treasure).toBe('crown');
      expect(new Set(round.map((order) => order.treasure)).size).toBe(7);
      expect(new Set(round.map((order) => orderText(order))).size).toBe(7);
    }
  });

  it('builds numbers to 100 from bars and gems, with no empty pile (level 1)', () => {
    for (const order of ordersOf(1)) {
      expect(order.kind).toBe('build');
      expect(order.a).toBeGreaterThanOrEqual(11);
      expect(order.a).toBeLessThanOrEqual(99);
      expect(order.a % 10).not.toBe(0);
    }
  });

  it('builds numbers to 1000 (level 2) and numbers with an empty pile (level 3)', () => {
    for (const order of ordersOf(2)) {
      expect(order.a).toBeGreaterThanOrEqual(111);
      expect(pilesOf(order.a).slice(0, 3)).not.toContain(0);
    }
    for (const order of ordersOf(3)) {
      expect(order.a).toBeGreaterThanOrEqual(101);
      expect(order.a).toBeLessThanOrEqual(990);
      expect(pilesOf(order.a).slice(0, 2)).toContain(0);
    }
  });

  it('adds and takes away three digits on paper, every kind of ten and answers of three digits', () => {
    const fused = new Set(ordersOf(14).map((o) => fusesFor(o.a, o.b).join()));
    expect(fused).toEqual(new Set(['0', '1', '0,1']));
    for (const order of ordersOf(14)) expect(String(target(order))).toHaveLength(3);
    const cracked = new Set(ordersOf(15).map((o) => cracksFor(o.a, o.b).join()));
    expect(cracked).toEqual(new Set(['1', '2', '1,2', '2,1']));
    for (const order of ordersOf(15)) expect(String(target(order))).toHaveLength(3);
  });

  it('puts four different numbers in line, never already sorted (level 16)', () => {
    const ways = new Set<number>();
    for (const order of ordersOf(16)) {
      const numbers = order.numbers!;
      ways.add(order.b);
      expect(new Set(numbers).size).toBe(4);
      expect(Math.max(...numbers)).toBeLessThan(1000);
      const line = inLine(order);
      expect(order.a).toBe(line[0]);
      expect(line).toEqual([...numbers].sort((x, y) => (x - y) * order.b));
      expect(numbers).not.toEqual(line);
      expect(numbers).not.toEqual([...line].reverse());
    }
    expect(ways).toEqual(new Set([1, -1]));
  });

  it('steps by ten or a hundred inside one pile, never fusing or cracking (level 4)', () => {
    const steps = new Set<number>();
    for (const order of ordersOf(4)) {
      expect(order.kind).toBe('step');
      steps.add(order.b);
      const from = pilesOf(order.a);
      const to = pilesOf(target(order));
      const changed = [0, 1, 2].filter((place) => from[place] !== to[place]);
      expect(changed).toEqual([Math.abs(order.b) === 10 ? 1 : 2]);
      expect(target(order)).toBeGreaterThanOrEqual(100);
    }
    expect([...steps].sort((x, y) => x - y)).toEqual([-100, -10, 10, 100]);
  });

  it('fuses exactly once in the ones on levels 5 and 6, and stays under 100', () => {
    for (const stage of [5, 6]) {
      for (const order of ordersOf(stage)) {
        expect(order.kind).toBe('add');
        expect(fusesFor(order.a, order.b)).toEqual([0]);
        expect(target(order)).toBeLessThanOrEqual(99);
      }
    }
    for (const order of ordersOf(5)) expect(order.b).toBeLessThan(10);
    for (const order of ordersOf(6)) expect(order.b).toBeGreaterThanOrEqual(10);
  });

  it('fuses once or twice on level 7, twice on the royal order, never past 999', () => {
    const kinds = new Set<string>();
    for (const order of ordersOf(7)) {
      const fuses = fusesFor(order.a, order.b);
      expect(fuses.length).toBeGreaterThanOrEqual(1);
      expect(fuses).not.toContain(2);
      expect(target(order)).toBeLessThanOrEqual(999);
      expect(order.a).toBeGreaterThanOrEqual(100);
      expect(order.b).toBeGreaterThanOrEqual(100);
      if (order.royal) expect(fuses).toEqual([0, 1]);
      kinds.add(fuses.join());
    }
    expect([...kinds].sort()).toEqual(['0', '0,1', '1']);
  });

  it('cracks exactly one bar on levels 8 and 9', () => {
    for (const stage of [8, 9]) {
      for (const order of ordersOf(stage)) {
        expect(order.kind).toBe('sub');
        expect(cracksFor(order.a, order.b)).toEqual([1]);
        expect(target(order)).toBeGreaterThan(0);
      }
    }
    for (const order of ordersOf(8)) expect(order.b).toBeLessThan(10);
    for (const order of ordersOf(9)) expect(order.b).toBeGreaterThanOrEqual(10);
  });

  it('cracks a block on level 10, through a zero on every other order and the royal one', () => {
    let zeros = 0;
    for (const order of ordersOf(10)) {
      const cracks = cracksFor(order.a, order.b);
      expect(cracks).toContain(2);
      if (Math.floor(order.a / 10) % 10 === 0) {
        zeros++;
        expect(cracks).toEqual([2, 1]);
      }
      if (order.royal) expect(Math.floor(order.a / 10) % 10).toBe(0);
    }
    expect(zeros).toBeGreaterThan(60 * 3);
  });

  it('never regroups on the levels that are not about it', () => {
    for (const stage of [1, 2, 3, 4, 11]) {
      for (const order of ordersOf(stage)) expect(['build', 'step', 'round']).toContain(order.kind);
    }
    for (const stage of [5, 6, 7])
      for (const order of ordersOf(stage)) expect(order.kind).toBe('add');
    for (const stage of [8, 9, 10])
      for (const order of ordersOf(stage)) expect(order.kind).toBe('sub');
  });

  it('rounds numbers that sit between two shelves (level 11)', () => {
    const tos = new Set<number>();
    for (const order of ordersOf(11)) {
      expect(order.kind).toBe('round');
      expect(order.a % order.b).not.toBe(0);
      tos.add(order.b);
      const shelves = shelvesFor(order);
      expect(shelves).toHaveLength(SHELVES);
      expect(shelves).toContain(target(order));
      // Four tens (or hundreds) in a row, the number between two of them.
      shelves.slice(1).forEach((shelf, index) => expect(shelf - shelves[index]).toBe(order.b));
      expect(shelves[0]).toBeLessThan(order.a);
      expect(shelves[SHELVES - 1]).toBeGreaterThan(order.a);
      expect(shelves[0]).toBeGreaterThanOrEqual(0);
      expect(shelves[SHELVES - 1]).toBeLessThanOrEqual(order.a < 100 ? 100 : 1000);
    }
    expect([...tos].sort((x, y) => x - y)).toEqual([10, 100]);
  });

  it('puts the right shelf in every spot of the row, so its place gives nothing away', () => {
    const spots = [0, 0, 0, 0];
    for (const order of ordersOf(11, 120)) spots[shelvesFor(order).indexOf(target(order))]++;
    const total = spots.reduce((sum, count) => sum + count, 0);
    for (const count of spots) expect(count / total).toBeGreaterThan(0.12);
  });

  it('tells a far shelf from the two the number sits between', () => {
    const order = { kind: 'round', a: 347, b: 10 } as const;
    expect(farShelf(order, 340)).toBe(false);
    expect(farShelf(order, 350)).toBe(false);
    expect(farShelf(order, 330)).toBe(true);
    expect(farShelf(order, 360)).toBe(true);
    expect(shelvesFor({ kind: 'round', a: 96, b: 10 })).toEqual([70, 80, 90, 100]);
    expect(shelvesFor({ kind: 'round', a: 949, b: 100 })).toEqual([700, 800, 900, 1000]);
    expect(shelvesFor({ kind: 'round', a: 12, b: 10 })[0]).toBeGreaterThanOrEqual(0);
  });

  it('fuses ten blocks into a giant crystal or cracks it on every thousand order (level 13)', () => {
    const orders = ordersOf(13);
    for (const order of orders) {
      if (order.kind === 'add') {
        expect(target(order)).toBe(1000);
        expect(fusesFor(order.a, order.b)).toContain(2);
      } else {
        expect(order.kind).toBe('sub');
        expect(order.a).toBe(1000);
        expect(cracksFor(order.a, order.b)[0]).toBe(3);
        expect(target(order)).toBeGreaterThan(0);
      }
    }
    // One-digit, ten and three-digit second numbers, adding and taking away.
    const sizes = new Set(orders.map((order) => `${order.kind}${String(order.b).length}`));
    expect([...sizes].sort()).toEqual(['add1', 'add2', 'add3', 'sub1', 'sub2', 'sub3']);
    const level = mineLevel('mine-13')!;
    for (let seed = 1; seed <= 30; seed++) {
      const round = createRound(level, seeded(seed));
      round.forEach((order, index) => {
        const again = comebackOrder(level, round, index, seeded(seed * 31));
        expect(again.kind).toBe(order.kind);
        expect(String(again.b).length).toBe(String(order.b).length);
      });
    }
  });

  it('works 999 + 1 and 1000 − 1 pile by pile with a giant crystal', () => {
    expect(pilesOf(1000)).toEqual([0, 0, 0, 1]);
    expect(fusesFor(999, 1)).toEqual([0, 1, 2]);
    expect(cracksFor(1000, 1)).toEqual([3, 2, 1]);
    expect(fuse([0, 0, 10, 0], 2)).toEqual([0, 0, 0, 1]);
    expect(crack([0, 0, 0, 1], 3)).toEqual([0, 0, 10, 0]);
    expect(valueOf([0, 0, 10, 0])).toBe(1000);
    const columns = writtenColumns({ kind: 'sub', a: 1000, b: 1 }, [0, 0, 0, 0], [0, 1, 1, 1]);
    expect(columns.map((c) => c.top)).toEqual([0, 0, 0, 1]);
    expect(columns.map((c) => c.rewritten)).toEqual([10, 9, 9, 0]);
    const sum = writtenColumns({ kind: 'add', a: 999, b: 1 }, [1, 1, 1, 0], [0, 0, 0, 0]);
    expect(sum.map((c) => c.carry)).toEqual([0, 1, 1, 1]);
    expect(sum.map((c) => c.bottom)).toEqual([1, null, null, null]);
  });

  it('mixes every kind of order on the master level, shown as digits', () => {
    const level = mineLevel('mine-12')!;
    expect(level.digits).toBe(true);
    const kinds = new Set(ordersOf(12).map((order) => order.kind));
    expect([...kinds].sort()).toEqual(['add', 'build', 'round', 'sub']);
    for (const order of ordersOf(12)) {
      if (order.kind === 'add') expect(fusesFor(order.a, order.b).length).toBeGreaterThan(0);
      if (order.kind === 'sub') expect(cracksFor(order.a, order.b)).toContain(2);
    }
  });
});

describe('messy carts, gaps, riddles and mistakes', () => {
  it('starts with ten or more in one pile or two, and never twenty (level 17)', () => {
    const full = new Set<string>();
    for (const order of ordersOf(17)) {
      const piles = startPiles(order);
      const tens = [0, 1].filter((place) => piles[place]! >= 10);
      expect(tens.length).toBeGreaterThan(0);
      expect(Math.max(...piles)).toBeLessThan(20);
      expect(valueOf(piles)).toBe(target(order));
      if (order.royal) expect(tens).toEqual([0, 1]);
      full.add(tens.join());
      // The bars never fuse to twenty either.
      expect(fuse(piles, 0)[1]).toBeLessThan(20);
    }
    expect(full).toEqual(new Set(['0', '1', '0,1']));
    expect(orderText({ kind: 'tidy', a: 245, b: 0, piles: [15, 13, 1, 0] })).toBe('100 + 130 + 15');
  });

  it('asks for the missing number over a ten, forwards and backwards (level 18)', () => {
    const ways = new Set<number>();
    for (const order of ordersOf(18)) {
      ways.add(Math.sign(order.b));
      const end = order.a + order.b;
      const low = Math.min(order.a, end);
      expect(target(order)).toBe(Math.abs(order.b));
      expect(target(order)).toBeGreaterThan(9);
      expect(Math.max(order.a, end)).toBeLessThan(1000);
      expect(fusesFor(low, target(order))).toContain(0);
      if (order.royal) expect(end % 100).toBe(0);
    }
    expect(ways).toEqual(new Set([1, -1]));
    expect(orderText({ kind: 'missing', a: 63, b: -25 })).toBe('63 − ? = 38');
    expect(doneText({ kind: 'missing', a: 38, b: 25 })).toBe('38 + 25 = 63');
  });

  it('has exactly one number for every riddle (level 19)', () => {
    const clues = new Set<string>();
    for (const order of ordersOf(19)) {
      const [low, high] = fences(order);
      const clue = riddleClue(order);
      clues.add(String(clue));
      const want = pieces(pilesOf(order.a));
      const fits = Array.from({ length: high - low - 1 }, (_, i) => low + 1 + i).filter((n) => {
        const [gems, bars] = pilesOf(n);
        if (pieces(pilesOf(n)) !== want) return false;
        if (clue === 'noBars') return bars === 0;
        if (clue === 'noGems') return gems === 0;
        return clue !== 'same' || gems === bars;
      });
      expect(fits, orderText(order)).toEqual([order.a]);
    }
    expect(clues).toEqual(new Set(['null', 'noBars', 'noGems', 'same']));
  });

  it('says which clue a cart misses', () => {
    const order = { kind: 'riddle', a: 344, b: 100 } as const;
    expect(riddleSlip(order, pilesOf(444))).toBe('fence');
    expect(riddleSlip(order, pilesOf(300))).toBe('fence');
    expect(riddleSlip(order, pilesOf(345))).toBe('pieces');
    expect(riddleSlip(order, pilesOf(353))).toBe('clue');
    expect(riddleSlip(order, pilesOf(344))).toBeNull();
  });

  it('writes one wrong digit, or none, in a finished sum (level 20)', () => {
    let fine = 0;
    const columns = new Set<number>();
    const orders = ordersOf(20);
    for (const order of orders) {
      const sum = sumOf(order);
      expect(target(sum)).toBe(target(order));
      expect(String(order.shown)).toHaveLength(3);
      const wrong = [0, 1, 2].filter(
        (place) => pilesOf(order.shown!)[place] !== pilesOf(target(order))[place],
      );
      expect(wrong.length).toBeLessThan(2);
      expect(wrongColumn(order)).toBe(wrong[0] ?? null);
      if (wrong.length) columns.add(wrong[0]!);
      else fine++;
      if (order.royal) expect(wrong).toHaveLength(1);
    }
    expect(columns).toEqual(new Set([0, 1, 2]));
    expect(fine / orders.length).toBeGreaterThan(0.08);
    expect(fine / orders.length).toBeLessThan(0.22);
  });
});

describe('orders', () => {
  it('starts empty to build and full to step or take away', () => {
    expect(startPiles({ kind: 'build', a: 347, b: 0 })).toEqual([0, 0, 0, 0]);
    expect(startPiles({ kind: 'sub', a: 42, b: 7 })).toEqual([2, 4, 0, 0]);
    expect(orderText({ kind: 'step', a: 357, b: -100 })).toBe('357 − 100');
    expect(orderText({ kind: 'sub', a: 42, b: 7 })).toBe('42 − 7');
  });

  it('rounds a five up, as in school', () => {
    expect(roundTo(345, 10)).toBe(350);
    expect(roundTo(344, 10)).toBe(340);
    expect(roundTo(350, 100)).toBe(400);
    expect(roundTo(349, 100)).toBe(300);
  });

  it('puts a missed order back once before the royal order', () => {
    const round = createRound(mineLevels[0], seeded(3));
    const next = comeBack(round, round[1]);
    expect(next).toHaveLength(8);
    expect(next[6]).toMatchObject({ a: round[1].a, comeback: true });
    expect(next[7].royal).toBe(true);
  });

  it('brings a missed order back with new numbers for the same treasure', () => {
    const round = createRound(mineLevels[0], seeded(3));
    const next = comeBack(round, round[1], { kind: 'build', a: 58, b: 0 });
    expect(next[6]).toMatchObject({ a: 58, treasure: round[1].treasure, comeback: true });
  });

  it('draws comeback numbers that ask for the same regroup and were not asked yet', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const random = seeded(seed);
      for (const stage of [5, 7, 8, 10]) {
        const level = mineLevel(`mine-${stage}`)!;
        const round = createRound(level, random);
        for (let index = 0; index < 6; index++) {
          const missed = round[index];
          const back = comebackOrder(level, round, index, random);
          expect(round.some((o) => o.kind === back.kind && o.a === back.a && o.b === back.b)).toBe(
            false,
          );
          if (missed.kind === 'add')
            expect(fusesFor(back.a, back.b)).toEqual(fusesFor(missed.a, missed.b));
          if (missed.kind === 'sub') {
            expect(cracksFor(back.a, back.b).length > 0).toBe(true);
            const zero = (n: number) => Math.floor(n / 10) % 10 === 0;
            expect(zero(back.a)).toBe(zero(missed.a));
          }
        }
      }
    }
  });
});

describe('the written column', () => {
  it('lines the digits up by place and leaves the answer out', () => {
    const columns = writtenColumns({ kind: 'add', a: 38, b: 5 }, [0, 0, 0, 0], [0, 0, 0, 0]);
    expect(columns).toEqual([
      { place: 0, top: 8, bottom: 5, carry: 0, rewritten: null },
      { place: 1, top: 3, bottom: null, carry: 0, rewritten: null },
    ]);
  });

  it('writes the carried 1 over the next column only after the child fuses', () => {
    const order = { kind: 'add', a: 456, b: 278 } as const;
    expect(writtenColumns(order, [1, 0, 0, 0], [0, 0, 0, 0]).map((c) => c.carry)).toEqual([
      0, 1, 0,
    ]);
    expect(writtenColumns(order, [1, 1, 0, 0], [0, 0, 0, 0]).map((c) => c.carry)).toEqual([
      0, 1, 1,
    ]);
  });

  it('gives a sum that carries into a new place a column of its own', () => {
    const columns = writtenColumns({ kind: 'add', a: 95, b: 8 }, [1, 1, 0, 0], [0, 0, 0, 0]);
    expect(columns).toHaveLength(3);
    expect(columns[2]).toMatchObject({ top: null, bottom: null, carry: 1 });
  });

  it('crosses out and rewrites digits as the child cracks, through a zero too', () => {
    const order = { kind: 'sub', a: 403, b: 128 } as const;
    expect(writtenColumns(order, [0, 0, 0, 0], [0, 0, 0, 0]).map((c) => c.rewritten)).toEqual([
      null,
      null,
      null,
    ]);
    // A block cracked: 4 becomes 3 and the empty tens become 10.
    expect(writtenColumns(order, [0, 0, 0, 0], [0, 0, 1, 0]).map((c) => c.rewritten)).toEqual([
      null,
      10,
      3,
    ]);
    // Then a bar: the tens become 9 and the ones 13.
    expect(writtenColumns(order, [0, 0, 0, 0], [0, 1, 1, 0]).map((c) => c.rewritten)).toEqual([
      13, 9, 3,
    ]);
  });
});

describe('checking moves', () => {
  it('points at the biggest wrong pile of a built cart, never at a count', () => {
    expect(wrongPile([7, 4, 3, 0], 347)).toBeNull();
    expect(wrongPile([7, 3, 3, 0], 347)).toBe(1);
    expect(wrongPile([7, 3, 2, 0], 347)).toBe(2);
    expect(wrongPile([6, 0, 4, 0], 406)).toBeNull();
  });

  it('finds a pile of ten still waiting to fuse, and what to pour or pay next', () => {
    expect(unfused([13, 4, 0, 0])).toBe(0);
    expect(unfused([13, 4, 0, 0], 0)).toBeNull();
    expect(unfused([3, 10, 4, 0])).toBe(1);
    expect(unfused([3, 5, 12, 0])).toBe(2);
    expect(unfused([3, 5, 9, 1])).toBeNull();
    expect(nextPour([0, 2, 1, 0])).toBe(1);
    expect(nextPour([0, 0, 0, 0])).toBeNull();
    expect(nextPay([8, 2, 1, 0])).toBe(0);
  });

  it('cracks only the nearest pile above a short one', () => {
    const owe = pilesOf(128);
    expect(checkCrack(pilesOf(403), owe, 0, 1)).toBe('empty');
    expect(checkCrack(pilesOf(403), owe, 0, 2)).toBe('ok');
    expect(checkCrack([3, 10, 3, 0], owe, 0, 1)).toBe('ok');
    expect(checkCrack(pilesOf(442), owe, 0, 2)).toBe('nearer');
    expect(checkCrack(pilesOf(449), owe, 0, 1)).toBe('enough');
    expect(checkCrack(pilesOf(449), owe, 1, 1)).toBe('below');
  });
});

describe('answers', () => {
  it('offers the answer, the no-fuse slip and near misses in counting order', () => {
    const order = { kind: 'add', a: 38, b: 25 } as const;
    for (let seed = 1; seed < 30; seed++) {
      const choices = answerChoices(order, seeded(seed));
      expect(choices).toHaveLength(4);
      expect(choices).toContain(63);
      expect(choices).toContain(53);
      expect([...choices].sort((x, y) => x - y)).toEqual(choices);
      expect(new Set(choices).size).toBe(4);
    }
  });

  it('names the no-fuse and no-crack slips', () => {
    expect(classifyAnswer({ kind: 'add', a: 38, b: 5 }, 33)).toBe('noFuse');
    expect(classifyAnswer({ kind: 'sub', a: 42, b: 7 }, 45)).toBe('noCrack');
    expect(classifyAnswer({ kind: 'sub', a: 42, b: 7 }, 36)).toBe('other');
  });

  it('keeps choices inside the level range', () => {
    for (const order of ordersOf(8, 20)) {
      const choices = answerChoices(order, seeded(order.a));
      expect(Math.max(...choices)).toBeLessThanOrEqual(99);
      expect(Math.min(...choices)).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('score and pace', () => {
  it('doubles the royal order and the mother lode, and adds the lantern bonus', () => {
    const plain = { firstTry: false, lantern: false, lode: false, royal: false };
    expect(orderPoints(plain)).toBe(10);
    expect(orderPoints({ ...plain, firstTry: true })).toBe(20);
    expect(orderPoints({ ...plain, firstTry: true, lode: true })).toBe(40);
    expect(orderPoints({ ...plain, firstTry: true, lode: true, royal: true })).toBe(80);
    expect(orderPoints({ ...plain, lantern: true })).toBe(25);
  });

  it('gives three stars for six first tries of seven and two for four', () => {
    expect(roundStars(7)).toBe(3);
    expect(roundStars(6)).toBe(3);
    expect(roundStars(5)).toBe(2);
    expect(roundStars(4)).toBe(2);
    expect(roundStars(3)).toBe(1);
    expect(isMastered(mineLevels[0], 2)).toBe(true);
    expect(isMastered(mineLevel('mine-12')!, 2)).toBe(false);
  });

  it('burns the lantern as long as the order takes, longest when relaxed', () => {
    const level = mineLevel('mine-7')!;
    const two = { kind: 'add', a: 456, b: 278 } as const;
    const none = { kind: 'add', a: 321, b: 456 } as const;
    expect(oilSeconds('off', two, level)).toBe(0);
    expect(oilSeconds('normal', two, level)).toBeGreaterThan(oilSeconds('normal', none, level));
    expect(oilSeconds('relaxed', two, level)).toBeGreaterThan(oilSeconds('normal', two, level));
    expect(oilSeconds('normal', two, level)).toBeGreaterThan(oilSeconds('fast', two, level));
    const build = mineLevel('mine-2')!;
    expect(oilSeconds('normal', { kind: 'build', a: 999, b: 0 }, build)).toBeGreaterThan(
      oilSeconds('normal', { kind: 'build', a: 111, b: 0 }, build),
    );
    expect(parseMinePace('fast')).toBe('fast');
    expect(parseMinePace('nope')).toBe('off');
  });
});
