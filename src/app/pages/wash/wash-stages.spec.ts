import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { easiestWay, isRow, isSet, kindOf, LEAST, MOST } from './wash-lines';
import { openWash, washStage, washStages } from './wash-stages';
import { TOTAL_STAGES } from './wash-levels';

describe('the washes of Washing Day', () => {
  it('has a stage for every level', () => {
    expect(washStages).toHaveLength(TOTAL_STAGES);
    expect(washStage('wash-3')?.stage).toBe(3);
    expect(washStage('wash-99')).toBeUndefined();
    expect(washStage(null)).toBeUndefined();
  });

  it.each(washStages.map(({ stage, washes }) => [stage, washes] as const))(
    'level %i: every wash can be hung and keeps its rules',
    (stage, washes) => {
      for (const [n, rules] of washes.entries())
        for (let seed = 1; seed <= 12; seed++) {
          const name = `level ${stage}, wash ${n + 1}, seed ${seed}`;
          const wash = openWash(rules, seeded(stage * 1000 + n * 100 + seed));
          const { lines, basket, step, lift } = wash;
          const hanging = lines.filter((line) => line.length);
          const all = [...lines.flat(), ...basket];
          // One line more than it takes, and what hangs already is right.
          expect(lines, name).toHaveLength(rules.lines + 1);
          expect(hanging, name).toHaveLength(rules.hung);
          for (const line of hanging) {
            expect(isRow(line, step) || isSet(line), name).toBe(true);
            expect(line.length).toBeGreaterThanOrEqual(LEAST);
            expect(line.length).toBeLessThanOrEqual(MOST);
          }
          expect(basket.length, name).toBeGreaterThanOrEqual(rules.basket[0]);
          expect(basket.length, name).toBeLessThanOrEqual(rules.basket[1]);
          expect(lift, name).toBeGreaterThanOrEqual(rules.lift[0]);
          expect(lift, name).toBeLessThanOrEqual(rules.lift[1]);
          expect(easiestWay(lines, basket, step)?.lift, name).toBe(lift);
          // Numbers and colours of the level, and at most two of a kind.
          expect(new Set(all.map(({ id }) => id)).size, name).toBe(all.length);
          const kinds = new Map<number, number>();
          for (const sock of all) {
            expect(sock.n, name).toBeGreaterThanOrEqual(rules.from);
            expect(sock.n, name).toBeLessThanOrEqual(rules.to);
            expect((sock.n - rules.from) % step, name).toBe(0);
            expect(sock.hue, name).toBeLessThan(rules.hues);
            kinds.set(kindOf(sock), (kinds.get(kindOf(sock)) ?? 0) + 1);
          }
          expect(Math.max(...kinds.values()), name).toBeLessThanOrEqual(2);
        }
    },
  );

  it('begins with what hangs already, and later makes the child take something down', () => {
    const lifts = washStages.map(({ washes }) => Math.max(...washes.map(({ lift }) => lift[1])));
    expect(lifts.slice(0, 5)).toEqual([0, 0, 0, 0, 0]);
    expect(lifts[5]).toBeGreaterThan(0);
    expect(lifts.at(-1)).toBe(Math.max(...lifts));
  });
});
