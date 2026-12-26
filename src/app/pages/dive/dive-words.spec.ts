import { describe, expect, it } from 'vite-plus/test';
import { diveTranslations } from './dive-messages';
import { startWork, type Task } from './dive-tasks';
import { DiveWords } from './dive-words';

const en = new DiveWords('en', (n) => n.toLocaleString('en'));
const de = new DiveWords('de', (n) => n.toLocaleString('de'));
const rope = { from: 3000, to: 4000, tick: 100, named: 500 };
const base = { sea: 10000, rope } as const;
const read: Task = { ...base, kind: 'read', at: 3400 };
const near: Task = { ...base, kind: 'near', at: 3470, unit: 100, stations: [3400, 3500] };
const order: Task = { ...base, kind: 'order', at: 4100, depths: [4100, 980, 2300] };
const map: Task = {
  ...base,
  kind: 'map',
  at: 3045,
  parts: [
    { unit: 1, n: 5 },
    { unit: 1000, n: 3 },
    { unit: 10, n: 4 },
  ],
};

describe('the words of the dive', () => {
  it('writes a depth as each country does, on one line', () => {
    expect(en.metres(3400)).toBe('3,400\u00a0m');
    expect(de.metres(3400)).toBe('3.400\u00a0m');
  });
  it('asks what the turn is about', () => {
    expect(en.question({ ...read, kind: 'steer' }, startWork(read))).toContain('3,400');
    expect(en.question(near, startWork(near))).toBe(diveTranslations.en.askNear100);
    const work = startWork(order);
    expect(en.question(order, work)).toBe(diveTranslations.en.askOrderFirst);
    expect(en.question(order, { ...work, placed: [1] })).toBe(diveTranslations.en.askOrderNext);
  });
  it('sums up a finished dive in one line', () => {
    expect(en.sum(near)).toBe('3,470 ≈ 3,500');
    expect(en.sum(order)).toBe('980 < 2,300 < 4,100');
    expect(en.sum(read)).toBe(null);
    expect(en.outcome(read, startWork(read))).toContain('3,400');
  });
  it('asks for the way and for the guests, and sums them up', () => {
    const way: Task = { ...base, kind: 'way', start: 2700, at: 3400 };
    expect(en.sum(way)).toBe('3,400 − 2,700 = 700');
    expect(en.sum({ ...way, start: 3400, at: 2700 })).toBe('3,400 − 2,700 = 700');
    expect(en.outcome(way, startWork(way))).toContain('700');
    const seen = en.scene(way, { boat: 2700, rope });
    expect(seen).toContain('2,700');
    expect(seen).toContain('3,400');
    expect(seen).not.toMatch(/[^,]700/);
    const visit: Task = {
      ...base,
      kind: 'visit',
      at: 3000,
      unit: 1000,
      depths: [3800, 3300, 2600],
    };
    const work = startWork(visit);
    expect(en.question(visit, work)).toContain('3,000');
    expect(en.question(visit, { ...work, placed: [1] })).toContain('else');
    expect(en.sum(visit)).toBe('2,600 · 3,300 ≈ 3,000');
    // Only a few steps: how many there are, not how much one is.
    const few = en.scene({ ...read, at: 3500, rope: { ...rope, tick: 250 } }, { boat: 3500, rope });
    expect(few).toContain('4 steps');
    expect(few).not.toContain('250');
  });
  it('tells a screen reader what can be seen, and gives no answer away', () => {
    const text = en.scene(read, { boat: 3400, rope });
    expect(text).toContain('3,000');
    expect(text).toContain('100');
    expect(text).toContain('4 marks');
    expect(text).not.toContain('3,400');
    expect(en.scene(map, { boat: null, rope })).toContain('5 ones, 3 thousands, 4 tens');
    expect(en.scene(near, { boat: 3470, rope })).toContain('3,470');
  });
  it('has the same slots in every language', () => {
    const slots = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot).sort();
    for (const [locale, messages] of Object.entries(diveTranslations))
      for (const [key, text] of Object.entries(messages))
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(diveTranslations.en[key as keyof typeof diveTranslations.en]),
        );
  });
});
