import { describe, expect, it } from 'vite-plus/test';
import { type Circuit, flow, lit, positions, runs } from './volt-circuit';
import { footAt, houseOf, lampsOf, type Plan, PLANS, switchesOf } from './volt-plans';

const circuit = (plan: Plan, closed = switchesOf(plan), more: Partial<Circuit> = {}): Circuit => ({
  lamps: lampsOf(plan),
  switches: switchesOf(plan),
  cables: plan.cables,
  closed,
  ways: plan.ways ?? [],
  ...more,
});

describe('the current', () => {
  it('needs a way there and a way back', () => {
    const { ONE } = PLANS;
    expect(lit(circuit(ONE))).toEqual([1]);
    for (const cable of ONE.cables) expect(lit({ ...circuit(ONE), cables: [cable] })).toEqual([]);
    // Two cables to the same foot are no way either.
    const same = [{ a: 'b+', b: 'l1a' }, { a: 'b-', b: 'l1a' }]; // prettier-ignore
    expect(flow({ ...circuit(ONE), cables: same })).toMatchObject({ short: true, glow: { 1: 0 } });
  });

  it('runs either way round through a lamp', () => {
    const cables = [{ a: 'b-', b: 'l1b' }, { a: 'l1a', b: 'b+' }]; // prettier-ignore
    expect(lit({ ...circuit(PLANS.ONE), cables })).toEqual([1]);
  });

  it('is weaker in a row, and strong side by side', () => {
    expect(flow(circuit(PLANS.ROW_2)).glow).toEqual({ 1: 0.5, 2: 0.5 });
    expect(flow(circuit(PLANS.SIDE_2)).glow).toEqual({ 1: 1, 2: 1 });
    expect(flow(circuit(PLANS.SIDE_4)).glow).toEqual({ 1: 1, 2: 1, 3: 1, 4: 1 });
    expect(flow(circuit(PLANS.FLOORS_4)).glow).toEqual({ 1: 0.5, 2: 0.5, 3: 0.5, 4: 0.5 });
  });

  it('stops everywhere in a row when one lamp is out, and only there side by side', () => {
    expect(lit(circuit(PLANS.ROW_2, [], { out: [1] }))).toEqual([]);
    expect(lit(circuit(PLANS.SIDE_2, [], { out: [1] }))).toEqual([2]);
    expect(lit(circuit(PLANS.FLOORS_4, [], { out: [3] }))).toEqual([1, 2]);
  });

  it('goes where the switches let it', () => {
    const { ONE_BOTH, SIDE_2_OWN, SIDE_2_ONE, SIDE_4_HALVES, SIDE_4_ALL } = PLANS;
    const both = positions([1, 2]).map((closed) => lit(circuit(ONE_BOTH, closed)).length);
    expect(both).toEqual([0, 0, 0, 1]);
    for (const closed of positions([1, 2]))
      expect(lit(circuit(SIDE_2_OWN, closed))).toEqual(closed);
    expect(lit(circuit(SIDE_2_ONE, []))).toEqual([1]);
    expect(lit(circuit(PLANS.SIDE_2_CROSSED, [1]))).toEqual([2]);
    expect(lit(circuit(PLANS.SIDE_2_MAIN, [2]))).toEqual([]);
    expect(lit(circuit(PLANS.SIDE_2_MAIN, [1]))).toEqual([1]);
    expect(lit(circuit(SIDE_4_HALVES, [1]))).toEqual([1, 3]);
    expect(lit(circuit(SIDE_4_ALL, [1, 4]))).toEqual([1]);
    expect(lit(circuit(SIDE_4_ALL, [1, 2, 4]))).toEqual([1, 2, 4]);
  });

  it('is weaker the more lamps share a way', () => {
    const glow = (plan: Plan, out: readonly number[] = []) => Object.values(flow(circuit(plan, [], { out })).glow); // prettier-ignore
    expect(glow(PLANS.ALONE_LEFT)).toEqual([1, 0.33, 0.33, 0.33]);
    expect(glow(PLANS.ALONE_RIGHT)).toEqual([0.33, 1, 0.33, 0.33]);
    expect(glow(PLANS.ROW_ABOVE)).toEqual([1, 1, 0.5, 0.5]);
    expect(glow(PLANS.ROW_BELOW)).toEqual([0.5, 0.5, 1, 1]);
    expect(glow(PLANS.SIDES_4)).toEqual([0.5, 0.5, 0.5, 0.5]);
    expect(glow(PLANS.SIDES_4, [1])).toEqual([0, 0.5, 0, 0.5]);
    expect(glow(PLANS.FLOORS_4, [1])).toEqual([0, 0, 0.5, 0.5]);
  });

  it('goes one way or the other in a switch with two ways', () => {
    expect(lit(circuit(PLANS.TURN_2, []))).toEqual([1]);
    expect(lit(circuit(PLANS.TURN_2, [1]))).toEqual([2]);
    // On the stairs every single tap changes the light.
    const shine = (...closed: readonly number[]) => lit(circuit(PLANS.STAIRS, closed)).length;
    expect([shine(), shine(1), shine(1, 2), shine(2)]).toEqual([1, 0, 1, 0]);
    expect(runs(circuit(PLANS.STAIRS, []))).toEqual([-1, -1, 0, -1, 1]);
  });

  it('knows from which side it comes into a lamp', () => {
    const turns = (...cables: readonly [string, string][]) =>
      flow({ ...circuit(PLANS.ONE), cables: cables.map(([a, b]) => ({ a, b })) }).turns[1];
    expect(turns(['b+', 'l1a'], ['b-', 'l1b'])).toBe(1);
    expect(turns(['b+', 'l1b'], ['b-', 'l1a'])).toBe(-1);
    expect(turns(['b+', 'l1b'])).toBe(0);
  });

  it('gets hot when there is no lamp on the way', () => {
    const cables = [...PLANS.ONE.cables, { a: 'b+', b: 'b-' }];
    expect(flow({ ...circuit(PLANS.ONE), cables })).toMatchObject({ short: true, glow: { 1: 0 } });
    // A lamp with a cable from one of its feet to the other stays dark, and the others shine.
    const past = { ...circuit(PLANS.ROW_2), cables: [...PLANS.ROW_2.cables, { a: 'l1a', b: 'l1b' }] }; // prettier-ignore
    expect(flow(past)).toMatchObject({ short: false, glow: { 1: 0, 2: 1 } });
  });

  it('runs from + round to −, and only where it can go on', () => {
    // b-, l1a: against the way it is written down; b+, l1b: with it.
    expect(runs(circuit(PLANS.ONE))).toEqual([-1, 1]);
    expect(runs(circuit(PLANS.ONE_SWITCH, []))).toEqual([0, 0, 0]);
    expect(runs(circuit(PLANS.SIDE_2_OWN, [1]))).toEqual([1, -1, 0, -1, -1, 0, 0]);
    const all = runs(circuit(PLANS.SIDE_4_ALL));
    expect(all.every(Boolean)).toBe(true);
    // A short one is no show.
    const cables = [...PLANS.ONE.cables, { a: 'b+', b: 'b-' }];
    expect(runs({ ...circuit(PLANS.ONE), cables })).toEqual([0, 0, 0]);
  });
});

describe('the plans', () => {
  it.each(Object.entries(PLANS))(
    '%s: can light every lamp, with cables that run straight',
    (_, plan) => {
      // With two ways not all of them shine at once, but each of them in one position.
      const some = positions(switchesOf(plan)).flatMap((closed) =>
        lit(circuit(plan, closed, { bridged: true })),
      );
      expect(lampsOf(plan).filter((n) => some.includes(n))).toEqual(lampsOf(plan));
      if (!('ways' in plan))
        expect(lit(circuit(plan, undefined, { bridged: true }))).toEqual(lampsOf(plan));
      const house = houseOf(plan.rooms);
      for (const { a, b, via } of plan.cables) {
        const way = [footAt(house, plan.spots, a, plan.ways), ...(via ?? []), footAt(house, plan.spots, b, plan.ways)]; // prettier-ignore
        for (let n = 1; n < way.length; n++) {
          const [[x1, y1], [x2, y2]] = [way[n - 1]!, way[n]!];
          expect(Math.min(Math.abs(x1 - x2), Math.abs(y1 - y2)), `${a} ${b} ${n}`).toBeLessThan(
            0.01,
          );
        }
      }
    },
  );
});
