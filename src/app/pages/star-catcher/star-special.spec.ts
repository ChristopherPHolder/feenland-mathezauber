import { describe, expect, it } from 'vite-plus/test';
import {
  createRound,
  encoreItem,
  FINALE_LENGTH,
  landmarkHint,
  lengthOf,
  MIXED_TRICKS,
  numberText,
  PRODUCTS,
  roundLength,
  share,
  StarItem,
  starStages,
  StarTrick,
  sumValue,
  tryCatch,
  WHOLE,
  withEncore,
} from './star-levels';
import { STEP_SIZES } from './star-special';

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

type Placed = Extract<StarItem, { kind: 'place' }>;
const SEEDS = Array.from({ length: 150 }, (_, index) => index * 37 + 5);
const stage = (trick: StarTrick) => starStages.find((s) => s.trick === trick)!;
const rounds = (trick: StarTrick) => SEEDS.map((seed) => createRound(stage(trick), seeded(seed)));
const placed = (items: StarItem[]) => items.filter((i): i is Placed => i.kind === 'place');
const SPECIAL = ['section', 'jumps', 'steps', 'zoom', 'frost', 'fractions', 'mix'] as const;
const values = (item: StarItem) => (item.kind === 'compare' ? item.pair : [item.target]);

/** What every star of any level owes the child, new or come back. */
function check(item: StarItem, trick: StarTrick) {
  const { line } = item;
  const rule = item.as ?? stage(trick);
  expect(lengthOf(line)).toBeGreaterThan(0);
  for (const value of values(item)) {
    expect(Number.isFinite(value)).toBe(true);
    expect(share(line, value)).toBeGreaterThan(0.02);
    expect(share(line, value)).toBeLessThan(0.98);
  }
  if (item.kind === 'place') {
    // The right spot catches, and gold.
    const at = share(line, item.target);
    expect(tryCatch(rule, line, item.target, at, 0, true)).toMatchObject({ golden: true });
  }
  if (item.kind === 'landed') {
    expect(item.options).toContain(item.target);
    expect(item.options).toHaveLength(3);
    const spots = item.options.map((value) => share(line, value)).sort((a, b) => a - b);
    spots.slice(1).forEach((spot, i) => expect(spot - spots[i]).toBeGreaterThan(0.12));
  }
  if (item.kind === 'compare') expect(item.pair[0]).not.toBe(item.pair[1]);
}

describe('every special bridge', () => {
  for (const trick of SPECIAL) {
    it(`gives a full, fair round: ${trick}`, () => {
      for (const items of rounds(trick)) {
        const count = roundLength(stage(trick));
        expect(items).toHaveLength(count + FINALE_LENGTH);
        expect(items.map((item) => item.finale)).toEqual(items.map((_, index) => index >= count));
        items.forEach((item) => check(item, trick));
      }
    });

    it(`brings a missed star back as another one on the same kind of bridge: ${trick}`, () => {
      for (const [index, items] of rounds(trick).entries()) {
        const random = seeded(index + 1);
        for (const item of items) {
          const encore = encoreItem(stage(trick), item, random);
          expect(encore).toMatchObject({ kind: item.kind, encore: true, finale: false });
          expect(encore.line.look).toBe(item.line.look);
          expect(encore.as).toBe(item.as);
          if (item.kind === 'place' && encore.kind === 'place')
            expect([encore.target, encore.from]).not.toEqual([item.target, item.from]);
          check(encore, trick);
        }
      }
    });
  }

  it('has a help of its own that names no answer', () => {
    for (const trick of ['section', 'jumps', 'steps', 'frost', 'fractions'] as const) {
      const item = placed(createRound(stage(trick), seeded(3)))[0];
      const hints = [2, 3, 4].map((misses) => landmarkHint(stage(trick), item.line, misses));
      expect(hints[0]).toMatch(/hint(Piece|Frog|Steps|Frost|Parts)/);
    }
    expect(landmarkHint(stage('times'), createRound(stage('times'))[0].line, 2)).toBe('hintTimes');
  });
});

describe('a piece of the bridge', () => {
  it('never starts at 0, is twenty long and changes with every star', () => {
    for (const items of rounds('section'))
      items.forEach((item, index) => {
        expect(item.line.min).toBeGreaterThanOrEqual(10);
        expect(lengthOf(item.line)).toBe(20);
        expect(item.line.ticks.map((tick) => tick.labelled)).toEqual([true, false, true]);
        if (index) {
          const before = items[index - 1];
          if (before.kind !== 'compare') expect(item.line.min).not.toBe(before.line.min);
        }
        if (item.kind === 'place') expect(item.target % 10).not.toBe(0);
      });
  });
});

describe('the frog', () => {
  it('jumps on from where it landed, often over the ten, and stays on the bridge', () => {
    let over = 0;
    let all = 0;
    for (const items of rounds('jumps').map(placed))
      items.forEach((item, index) => {
        if (index) expect(item.from).toBe(items[index - 1].target);
        const by = item.target - item.from!;
        expect(Math.abs(by)).toBeGreaterThanOrEqual(2);
        expect(Math.abs(by)).toBeLessThanOrEqual(9);
        expect(item.label).toBe(`${by < 0 ? '−' : '+'} ${Math.abs(by)}`);
        // Never straight back to where it came from.
        if (index) expect(item.target).not.toBe(items[index - 1].from);
        all++;
        if ((item.from! - 10) * (item.target - 10) < 0) over++;
      });
    expect(over / all).toBeGreaterThan(0.35);
  });
});

describe('tables in the sky', () => {
  it('asks tables from 2 to 10 along the whole bridge, and compares two of them', () => {
    let pairs = 0;
    for (const items of rounds('times')) {
      const places = placed(items);
      for (const item of places) {
        const [a, b] = item.label.split(' × ').map(Number);
        expect(a * b).toBe(item.target);
        for (const factor of [a, b]) {
          expect(factor).toBeGreaterThanOrEqual(2);
          expect(factor).toBeLessThanOrEqual(10);
        }
      }
      expect(new Set(places.map((item) => item.target)).size).toBe(places.length);
      expect(places.some((item) => item.target > 60)).toBe(true);
      for (const item of items)
        if (item.kind === 'compare') {
          pairs++;
          expect(item.labels!.map(sumValue)).toEqual(item.pair);
        }
    }
    expect(pairs).toBeGreaterThan(100);
    expect(PRODUCTS).not.toContain(13);
  });
});

describe('posts without numbers', () => {
  it('can always be worked out from the end, in steps that are not tens', () => {
    for (const items of rounds('steps'))
      for (const { line, ...item } of items) {
        const unit = line.ticks[1].value;
        expect(STEP_SIZES).toContain(unit);
        expect(line.ticks.filter((tick) => tick.labelled).map((tick) => tick.value)).toEqual([
          0,
          line.max,
        ]);
        expect(line.ticks.length - 1).toBe(line.max / unit);
        const target = 'target' in item ? item.target : 0;
        expect(target % (item.kind === 'place' && unit % 2 === 0 ? unit / 2 : unit)).toBe(0);
      }
  });
});

describe('the telescope', () => {
  it('asks each number on the long bridge and at once again up close', () => {
    for (const items of rounds('zoom').map(placed)) {
      items.forEach((item, index) => {
        if (!item.closer) {
          expect(lengthOf(item.line)).toBe(1000);
          return;
        }
        expect(item.target).toBe(items[index - 1].target);
        expect(item.line.min).toBeLessThan(item.target);
        expect(item.line.max).toBeGreaterThan(item.target);
        expect(lengthOf(item.line)).toBeLessThan(lengthOf(items[index - 1].line));
      });
      expect(items.map((item) => lengthOf(item.line)).slice(-3)).toEqual([1000, 100, 10]);
      expect(new Set(items.map((item) => item.target)).size).toBe(6);
    }
  });

  it('never lets a star come back between a number and its close-up', () => {
    for (const items of rounds('zoom'))
      for (let index = 0; index < 10; index++) {
        const encore = encoreItem(stage('zoom'), items[index], seeded(index + 1));
        const next = withEncore(items, index, encore);
        const at = next.indexOf(encore);
        const after = next[at + 1];
        expect(after.kind === 'place' && after.closer).toBeFalsy();
        expect(at).toBeLessThanOrEqual(10);
      }
  });
});

describe('below zero', () => {
  it('is mostly about numbers with a minus, with the mirror number among the buttons', () => {
    let below = 0;
    let all = 0;
    for (const items of rounds('frost'))
      for (const item of items) {
        expect([item.line.min, item.line.max]).toEqual([-10, 10]);
        if (item.kind === 'compare') expect(Math.min(...item.pair)).toBeLessThan(0);
        else expect(item.target).not.toBe(0);
        if (item.kind === 'landed' && Math.abs(item.target) >= 2)
          expect(item.options).toContain(-item.target);
        if (item.kind !== 'place') continue;
        all++;
        if (item.target < 0) below++;
      }
    expect(below / all).toBeGreaterThan(0.6);
    expect(below / all).toBeLessThan(0.9);
    const { line } = createRound(stage('frost'), seeded(1))[0];
    expect(numberText(line, -4)).toBe('−4');
    expect(share(line, -5)).toBe(0.25);
  });

  it('keeps the post next door out of the net', () => {
    const { line } = createRound(stage('frost'), seeded(1))[0];
    expect(tryCatch(stage('frost'), line, -4, share(line, -3), 0).caught).toBe(false);
  });
});

describe('parts of one', () => {
  it('puts every fraction where its name says, some of them under a second name', () => {
    let twins = 0;
    for (const items of rounds('fractions')) {
      for (const item of placed(items)) {
        const [top, bottom] = item.label.split('/').map(Number);
        expect(top).toBeLessThan(bottom);
        expect(bottom).toBeLessThanOrEqual(8);
        expect(share(item.line, item.target)).toBeCloseTo(top / bottom, 10);
        if (numberText(item.line, item.target) !== item.label) twins++;
      }
      expect(['1/2', '1/4', '3/4']).toContain(placed(items)[0].label);
    }
    expect(twins).toBeGreaterThan(100);
    const { line } = createRound(stage('fractions'), seeded(1))[0];
    expect([0, WHOLE, WHOLE / 3, (WHOLE * 5) / 8].map((v) => numberText(line, v))).toEqual([
      '0',
      '1',
      '1/3',
      '5/8',
    ]);
  });
});

describe('a new bridge every time', () => {
  it('never shows the same kind twice running and has them all', () => {
    for (const items of rounds('mix')) {
      const tricks = items.map((item) => item.as!.trick);
      tricks.slice(1).forEach((trick, index) => expect(trick).not.toBe(tricks[index]));
      expect(new Set(tricks.slice(0, 10)).size).toBe(MIXED_TRICKS.length);
      expect(items.filter((item) => item.kind !== 'place').length).toBeLessThanOrEqual(2);
    }
  });
});
