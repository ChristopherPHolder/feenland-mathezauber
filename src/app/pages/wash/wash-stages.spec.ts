import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { easiestWay, isRow, isSet, kindOf, LEAST, lookAt, MOST, stepOn } from './wash-lines';
import { openWash, placeOf, type Wash, washStage, washStages } from './wash-stages';
import { TOTAL_STAGES } from './wash-levels';

describe('the washes of Washing Day', () => {
  it('has a stage for every level', () => {
    expect(TOTAL_STAGES).toBe(20);
    expect(washStages).toHaveLength(TOTAL_STAGES);
    expect(new Set(washStages.map(({ stage }) => stage)).size).toBe(TOTAL_STAGES);
    expect(washStage('wash-3')?.stage).toBe(3);
    expect(placeOf(15)).toBe(3);
    expect(washStages.at(-1)!.stage).toBe(14);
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
          const { lines, basket, lift } = wash;
          const hanging = lines.filter((line) => line.length);
          const all = [...lines.flat(), ...basket];
          // One line more than it takes, unless its pegs are counted, and what hangs is right.
          expect(lines, name).toHaveLength(rules.lines + (rules.pegs ? 0 : 1));
          expect(hanging, name).toHaveLength(rules.hung);
          for (const [at, line] of lines.entries()) {
            if (!line.length) continue;
            expect(isRow(line, stepOn(wash, at)) || isSet(line), name).toBe(true);
            expect(line.length).toBeGreaterThanOrEqual(LEAST);
            expect(line.length).toBeLessThanOrEqual(wash.pegs?.[at] ?? MOST);
          }
          expect(basket.length, name).toBeGreaterThanOrEqual(rules.basket[0]);
          expect(basket.length, name).toBeLessThanOrEqual(rules.basket[1]);
          expect(lift, name).toBeGreaterThanOrEqual(rules.lift[0]);
          expect(lift, name).toBeLessThanOrEqual(rules.lift[1]);
          expect(easiestWay(lines, basket, wash)?.lift, name).toBe(lift);
          // Numbers and colours of the level, and at most two of a kind.
          expect(new Set(all.map(({ id }) => id)).size, name).toBe(all.length);
          const kinds = new Map<number, number>();
          for (const sock of all) {
            if (sock.wild) continue;
            expect(sock.n, name).toBeGreaterThanOrEqual(rules.from);
            expect(sock.n, name).toBeLessThanOrEqual(rules.to);
            if (!rules.steps) expect((sock.n - rules.from) % rules.step, name).toBe(0);
            expect(sock.hue, name).toBeLessThan(rules.hues);
            kinds.set(kindOf(sock), (kinds.get(kindOf(sock)) ?? 0) + 1);
          }
          expect(Math.max(...kinds.values()), name).toBeLessThanOrEqual(2);
          // The twists of a level are there, and nothing of another one.
          expect(all.filter(({ wild }) => wild).length, name).toBe(rules.wild ? 1 : 0);
          expect(
            basket.some(({ wild }) => wild),
            name,
          ).toBe(rules.wild === 'basket');
          expect(lines.flat().filter(({ ice }) => ice).length, name).toBe(rules.ice ?? 0);
          expect(
            basket.some(({ ice }) => ice),
            name,
          ).toBe(false);
          expect(
            wash.pegs?.reduce((sum, one) => sum + one, 0),
            name,
          ).toBe(rules.pegs ? all.length : undefined);
          expect(!!wash.steps, name).toBe(!!rules.steps);
          const faces = all.filter(({ face }) => face);
          if (rules.faces) expect(faces.length, name).toBeGreaterThan(1);
          else expect(faces, name).toEqual([]);
          for (const { face, n: number } of faces) {
            if (face === 'dots') expect(number, name).toBeLessThanOrEqual(9);
            else {
              expect(face![0]! + +face![1]!, name).toBe(number);
              expect(Math.max(+face![0]!, +face![1]!), name).toBeLessThanOrEqual(9);
              expect(Math.min(+face![0]!, +face![1]!), name).toBeGreaterThan(0);
            }
          }
        }
    },
  );

  it('begins with what hangs already, and later makes the child take something down', () => {
    const lifts = washStages.map(({ washes }) => Math.max(...washes.map(({ lift }) => lift[1])));
    const first = placeOf(6) - 1;
    expect(Math.max(...lifts.slice(0, first))).toBe(0);
    expect(lifts[first]).toBeGreaterThan(0);
    expect(lifts.at(-1)).toBe(Math.max(...lifts));
  });

  const many = (stage: number, count = 30): readonly Wash[] =>
    washStage(`wash-${stage}`)!.washes.flatMap((rules, n) =>
      Array.from({ length: count }, (_, seed) => openWash(rules, seeded(n * 100 + seed + 7))),
    );
  it('frozen socks are in the way: without the frost it would be easier', () => {
    for (const wash of many(18)) {
      const thawed = wash.lines.map((line) => line.map((sock) => ({ ...sock, ice: false })));
      expect(easiestWay(thawed, wash.basket, wash)!.lift).toBeLessThan(wash.lift);
    }
  });
  it('a line shows in the end that its pegs are full and its board is right', () => {
    for (const wash of [...many(19), ...many(20)]) {
      if (wash.pegs) expect(new Set(wash.pegs).size).toBeGreaterThan(1);
      const way = easiestWay(wash.lines, wash.basket, wash)!;
      const all = [...wash.lines.flat(), ...wash.basket];
      const hung = way.becomes.map((at) =>
        at === null ? [] : way.plan[at]!.map((kind) => all.find((sock) => kindOf(sock) === kind)!),
      );
      for (const state of lookAt(hung, wash)) expect(['good', 'empty']).toContain(state);
      expect(way.plan.flat()).toHaveLength(all.length);
    }
  });
  it('with boards one colour comes in two steps, so the boards have to be read', () => {
    const washes = many(19);
    const read = washes.filter(({ lines, basket, steps }) => {
      const way = easiestWay(lines, basket, { step: 1, steps })!;
      const rows = way.plan.filter((line) => Math.floor(line[0]! / 4) !== Math.floor(line[1]! / 4));
      return new Set(rows.map((line) => line[0]! % 4)).size < rows.length;
    });
    expect(read.length / washes.length).toBeGreaterThan(0.6);
  });
});
