import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../random';
import { CHART_FACTS } from './fact-key';
import {
  dayNumber,
  dueFacts,
  EXTRA_LIMIT,
  type FactBook,
  knowFact,
  missFact,
  parseFacts,
  storeFacts,
} from './fact-schedule';

describe('the schedule', () => {
  it('brings a missed fact back at once, then after 1, 3 and 7 days, then turns it to gold', () => {
    let book: FactBook = missFact({}, '7×8', 100);
    expect(dueFacts(book, 100)).toEqual(['7×8']);
    for (const [day, next] of [
      [100, 101],
      [101, 104],
      [104, 111],
    ]) {
      book = knowFact(book, '7×8', day);
      expect(dueFacts(book, next - 1)).toEqual([]);
      expect(dueFacts(book, next)).toEqual(['7×8']);
      expect(book['7×8'].gold).toBe(false);
    }
    book = knowFact(book, '7×8', 111);
    expect(book['7×8']).toMatchObject({ gold: true, tricky: false });
    expect(dueFacts(book, 500)).toEqual([]);
  });

  it('counts one step a visit, however often a round asks', () => {
    const once = knowFact(missFact({}, '7×8', 100), '7×8', 100);
    expect(knowFact(once, '7×8', 100)).toBe(once);
  });

  it('starts over after a slip, and waits no longer than it should after days away', () => {
    let book = knowFact(missFact({}, '7×8', 100), '7×8', 100);
    book = knowFact(book, '7×8', 130);
    expect(book['7×8']).toMatchObject({ step: 2, due: 133 });
    book = missFact(book, '7×8', 133);
    expect(book['7×8']).toMatchObject({ step: 0, due: 133, tricky: true });
  });

  it('keeps gold gold when the fact slips later, and brings it back all the same', () => {
    const gold: FactBook = { '7×8': { step: 4, due: 90, tricky: false, gold: true } };
    const slipped = missFact(gold, '7×8', 100);
    expect(slipped['7×8'].gold).toBe(true);
    expect(dueFacts(slipped, 100)).toEqual(['7×8']);
  });

  it('lights a fact that was never tricky on three days, without asking for it', () => {
    let book = knowFact({}, '2+3', 10);
    expect(dueFacts(book, 1000)).toEqual([]);
    book = knowFact(book, '2+3', 13);
    book = knowFact(book, '2+3', 20);
    expect(book['2+3'].gold).toBe(true);
  });

  it('remembers sums beyond the chart only while they are tricky, and not too many', () => {
    expect(knowFact({}, '25+34', 1)).toEqual({});
    let book = missFact({}, '25+34', 1);
    for (const day of [1, 2, 5, 12]) book = knowFact(book, '25+34', day);
    expect(book).toEqual({});
    for (let n = 0; n < EXTRA_LIMIT + 5; n++) book = missFact(book, `${n + 20}+57`, n);
    expect(Object.keys(book)).toHaveLength(EXTRA_LIMIT);
    expect(book['20+57']).toBeUndefined();
  });

  it('counts days where the child is', () => {
    const late = dayNumber(new Date(2026, 11, 24, 23, 59));
    expect(dayNumber(new Date(2026, 11, 25, 0, 1))).toBe(late + 1);
  });
});

describe('the save', () => {
  it('comes back as it was', () => {
    const book = knowFact(missFact(missFact({}, '7×8', 5), '13−6', 6), '2+3', 6);
    expect(parseFacts(JSON.parse(JSON.stringify(storeFacts(book))))).toEqual(book);
  });
  it('drops what it cannot read', () => {
    expect(parseFacts(null)).toEqual({});
    expect(parseFacts({ version: 2, facts: {} })).toEqual({});
    expect(
      parseFacts({ version: 1, facts: { '7×8': [9, 1, 1, 0], '2+3': 'x', '3+4': [1, 7, 1, 0] } }),
    ).toEqual({ '3+4': { step: 1, due: 7, tricky: true, gold: false } });
  });
});

/**
 * A child who forgets: a fact holds with 2^(-days / half-life), every meeting makes it last
 * longer, and more so when it was nearly forgotten (the spacing effect).
 */
function fourWeeks(spaced: boolean, seed: number): number {
  const random = seeded(seed);
  const facts = [...CHART_FACTS['×']].filter((key) => !/^1×|^2×|×10$/.test(key));
  const memory = new Map(facts.map((key) => [key, { half: 0.4 + random() * 1.6, last: -1 }]));
  const recall = (key: string, day: number) => {
    const { half, last } = memory.get(key)!;
    return last < 0 ? 0.35 : 2 ** (-(day - last) / half);
  };
  let book: FactBook = {};
  for (let day = 0; day < 28; day++) {
    if (day % 7 > 3) continue;
    const asked = new Set<string>();
    for (let turn = 0; turn < 12; turn++) {
      const due = spaced ? dueFacts(book, day).filter((key) => !asked.has(key)) : [];
      const fresh = facts.filter((key) => !asked.has(key));
      const key =
        turn % 3 === 2 && due.length ? due[0] : fresh[Math.floor(random() * fresh.length)];
      asked.add(key);
      const chance = recall(key, day);
      const right = random() < chance;
      const item = memory.get(key)!;
      item.half *= right ? 1 + 1.6 * (1.2 - chance) : 1.15;
      item.last = day;
      book = right ? knowFact(book, key, day) : missFact(book, key, day);
    }
  }
  return facts.reduce((sum, key) => sum + recall(key, 28), 0) / facts.length;
}

describe('over four weeks', () => {
  it('a child who forgets keeps more facts than with sums drawn at random', () => {
    const mean = (spaced: boolean) =>
      Array.from({ length: 60 }, (_, seed) => fourWeeks(spaced, seed)).reduce((a, b) => a + b) / 60;
    expect(mean(true)).toBeGreaterThan(mean(false));
  });
});
