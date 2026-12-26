import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { sizeOf } from './robots-parts';
import { type Belly, fillings, fullMask, inTwo, optionsOf } from './robots-solver';
import {
  BELLIES,
  CROOKED_BELLIES,
  doubled,
  HALF_BELLIES,
  openRound,
  robotsStage,
  robotsStages,
  TWO_BELLIES,
} from './robots-stages';
import { TOTAL_STAGES } from './robots-cards';

describe('the levels of The Sleepy Robots', () => {
  it('has a stage for every level', () => {
    expect(TOTAL_STAGES).toBe(20);
    expect(robotsStages).toHaveLength(TOTAL_STAGES);
    expect(robotsStages.map(({ stage }) => stage).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 20 }, (_, n) => n + 1),
    );
    expect(robotsStages.every(({ robots }) => robots.length > 0)).toBe(true);
    expect(robotsStage('robots-3')?.stage).toBe(3);
    expect(robotsStage('robots-99')).toBeUndefined();
  });

  it('has bellies in one piece that fit on a phone', () => {
    for (const belly of [...BELLIES, ...CROOKED_BELLIES]) {
      const { cells, width, height } = belly;
      expect(width).toBeLessThanOrEqual(5);
      expect(height).toBeLessThanOrEqual(5);
      const has = (x: number, y: number) => cells.some(([cx, cy]) => cx === x && cy === y);
      const even = cells.every(([x, y]) => has(width - 1 - x, y));
      expect(even, cells.join(' ')).toBe(BELLIES.includes(belly));
      const seen = new Set([cells[0]!.join()]);
      for (const at of seen) {
        const [x, y] = at.split(',').map(Number) as [number, number];
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const)
          if (has(x + dx, y + dy)) seen.add(`${x + dx},${y + dy}`);
      }
      expect(seen.size).toBe(cells.length);
    }
  });

  it('has robots with two bellies, and robots whose two sides are alike', () => {
    const has = ({ cells }: Belly, x: number, y: number) =>
      cells.some(([cx, cy]) => cx === x && cy === y);
    for (const belly of [...TWO_BELLIES, ...HALF_BELLIES.map(doubled)]) {
      expect(Math.max(belly.width, belly.height)).toBeLessThanOrEqual(5);
      expect(inTwo(belly), belly.cells.join(' ')).toBe(!belly.mirror);
      if (belly.mirror)
        for (const [x, y] of belly.cells) expect(has(belly, belly.width - 1 - x, y)).toBe(true);
    }
    // Two of them, and never a third with nobody to go in.
    for (const { cells } of TWO_BELLIES) {
      const left = new Set(cells.map((cell) => cell.join()));
      const sizes: number[] = [];
      while (left.size) {
        const near = new Set([left.values().next().value!]);
        for (const at of near) {
          const [x, y] = at.split(',').map(Number) as [number, number];
          for (const next of [`${x + 1},${y}`, `${x - 1},${y}`, `${x},${y + 1}`, `${x},${y - 1}`])
            if (left.has(next)) near.add(next);
        }
        for (const at of near) left.delete(at);
        sizes.push(near.size);
      }
      expect(sizes).toHaveLength(2);
      expect(Math.min(...sizes)).toBeGreaterThanOrEqual(3);
    }
  });

  it.each(robotsStages.map(({ stage }) => stage))(
    'level %i: every robot can be filled, and not in too many ways',
    (stage) => {
      const level = robotsStage(`robots-${stage}`)!;
      const { robots } = level;
      for (let seed = 1; seed <= 30; seed++) {
        const round = openRound(level, seeded(seed * 31 + stage));
        expect(round.at(-1)!.robot).toBe(stage);
        expect(new Set(round.map(({ robot }) => robot)).size).toBe(round.length);
        for (const [n, { belly, pieces, freedom, spare }] of round.entries()) {
          const rules = robots[n]!;
          expect(rules.squares).toContain(belly.cells.length);
          expect(pieces).toHaveLength(rules.parts + spare);
          // Only the mirror robot has a part twice, and it has every part twice.
          const twice = rules.bellies === 'mirror' ? 2 : 1;
          expect(new Set(pieces.map(({ part }) => part)).size).toBe(pieces.length / twice);
          expect(inTwo(belly)).toBe(rules.bellies === 'two');
          expect(!!belly.mirror).toBe(rules.bellies === 'mirror');
          const rusty = pieces.filter((one) => one.rusty);
          expect(rusty).toHaveLength(rules.rusty);
          const sockets = belly.sockets ?? [];
          expect(sockets).toHaveLength(rules.sockets);
          for (const { part, cell } of sockets) {
            // The picture shows a part that is on the bench, in its own colour.
            expect(pieces.filter((one) => one.part === part && !one.rusty)).toHaveLength(1);
            expect(belly.cells).toContainEqual(cell);
          }
          const most = rules.ways + 1;
          const ways = fillings(optionsOf(belly, pieces, freedom), fullMask(belly), { most });
          expect(ways.length).toBeGreaterThan(0);
          expect(ways.length).toBeLessThanOrEqual(rules.ways);
          for (const way of ways) {
            for (const { cell, part } of sockets)
              expect(
                way.find(({ mask }) => mask & (1 << belly.cells.indexOf(cell)))?.part ?? part,
              ).toBe(part);
            // A rusty part lies in every one of them the way it lies on the bench.
            for (const { piece, pose } of way)
              if (pieces[piece]!.rusty) expect(pose).toEqual(pieces[piece]!.pose);
          }
          if (rules.bellies === 'mirror') {
            const lies = ({ mask }: { mask: number }) =>
              belly.cells.filter((_, k) => mask & (1 << k)).map((cell) => cell.join());
            const over = (list: readonly string[]) =>
              list
                .map((at) => at.split(',').map(Number))
                .map(([x, y]) => `${belly.width - 1 - x!},${y}`)
                .sort()
                .join(' ');
            const all = fillings(optionsOf(belly, pieces, freedom), fullMask(belly), {
              most: rules.ways,
            });
            // One of the ways is the same on both sides.
            expect(
              all.some((way) => {
                const spots = way.map((one) => lies(one).sort().join(' '));
                return way.every((one) => spots.includes(over(lies(one))));
              }),
            ).toBe(true);
          }
          // Nothing is over unless something is meant to be over.
          const squares = pieces.reduce((sum, { part }) => sum + sizeOf(part), 0);
          if (spare) expect(squares).toBeGreaterThan(belly.cells.length);
          else expect(squares).toBe(belly.cells.length);
          // Turning over is needed where the level is about it.
          if (freedom === 'flip' && !spare && rules.parts < 5)
            expect(
              fillings(optionsOf(belly, pieces, 'turn'), fullMask(belly), { most: 1 }),
            ).toEqual([]);
          if (freedom === 'turn' && !spare)
            expect(
              fillings(optionsOf(belly, pieces, 'still'), fullMask(belly), { most: 1 }),
            ).toEqual([]);
        }
      }
    },
  );
});
