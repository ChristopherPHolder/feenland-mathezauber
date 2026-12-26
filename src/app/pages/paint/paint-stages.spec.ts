import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { paintLayout, plotsOf } from './paint-layout';
import {
  allPainted,
  canBeDone,
  drift,
  isDone,
  isThere,
  meeting,
  solve,
  startOf,
  type Town,
  trapShare,
} from './paint-net';
import { paintStage, paintStages } from './paint-stages';

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
const townsOf = (stage: number) =>
  SEEDS.flatMap((seed) => paintStage(`paint-${stage}`)!.townsOf(seeded(seed * 77)));
/** The corners from which it works. */
const goodStarts = (town: Town) =>
  town.corners.flatMap((_, n) => (canBeDone({ ...startOf(town), at: [n] }) ? [n] : []));

describe('the towns of Wet Paint!', () => {
  it.each(paintStages.map(({ stage }) => stage))(
    'level %i: every town can be done, and none by driving anywhere',
    (stage) => {
      for (const town of townsOf(stage)) {
        expect(canBeDone(startOf(town))).toBe(true);
        expect(trapShare(town, seeded(3), 60)).toBeGreaterThan(0.08);
        // No street is there twice in the same place, and none goes to where it comes from.
        const names = town.streets.map(({ a, b, bend = 0 }) => `${Math.min(a, b)} ${Math.max(a, b)} ${a < b ? bend : -bend}`); // prettier-ignore
        expect(new Set(names).size).toBe(names.length);
        for (const { a, b } of town.streets) expect(a).not.toBe(b);
      }
    },
  );

  it('has dead ends in level 2, and comes home in level 3', () => {
    for (const { streets, corners } of townsOf(2))
      expect(corners.some((_, n) => streets.filter(({ a, b }) => a === n || b === n).length === 1)).toBe(true); // prettier-ignore
    for (const { streets, corners } of townsOf(3))
      for (let n = 0; n < corners.length; n++)
        expect(streets.filter(({ a, b }) => a === n || b === n).length % 2).toBe(0);
  });

  it('works from two of the corners only, where the child chooses', () => {
    for (const town of [...townsOf(4), ...townsOf(5), ...townsOf(6), ...townsOf(12)])
      expect(goodStarts(town)).toHaveLength(2);
    // The house of Santa Claus comes first, and starts at the bottom.
    const [house] = townsOf(5);
    expect(goodStarts(house!)).toEqual([0, 1]);
  });

  it('has exactly one street that is right to build, or to close', () => {
    for (const town of [...townsOf(10), ...townsOf(11)]) {
      const { streets } = town.choice!;
      expect(streets).toHaveLength(3);
      const right = streets.filter((chosen) => canBeDone({ ...startOf(town), chosen }));
      expect(right).toHaveLength(1);
      expect(isThere({ ...startOf(town), chosen: right[0]! }, right[0]!)).toBe(
        town.choice!.kind === 'build',
      );
    }
  });

  it('has arrows that matter, a shop that is needed and work for two trucks', () => {
    for (const town of townsOf(7)) expect(town.streets.some(({ oneWay }) => oneWay)).toBe(true);
    for (const town of [...townsOf(8), ...townsOf(13)])
      expect(canBeDone(startOf({ ...town, shops: [] }))).toBe(false);
    for (const town of townsOf(9))
      for (const start of town.starts)
        expect(canBeDone(startOf({ ...town, starts: [start] }))).toBe(false);
  });

  it('ends with the golden street, and it could be painted too early', () => {
    for (const town of townsOf(15)) {
      const { trail } = solve(startOf(town))!;
      expect(trail.at(-1)!.street).toBe(town.last);
      const plain = { ...town, last: undefined };
      const ends = Array.from({ length: 200 }, (_, n) => drift(plain, seeded(n))).filter(isDone);
      expect(ends.some((one) => one.trail.at(-1)!.street !== town.last)).toBe(true);
    }
  });

  it('has a flag that only one corner leads to', () => {
    const towns = townsOf(16);
    for (const town of towns) {
      expect(goodStarts(town)).toHaveLength(1);
      expect(solve(startOf(town))!.at).toEqual([town.goal]);
    }
    // Sometimes that is the flag itself, but not always.
    const home = towns.filter((town) => goodStarts(town)[0] === town.goal).length;
    expect(home).toBeGreaterThan(0);
    expect(home).toBeLessThan(towns.length);
  });

  it('paints in two colours, always one after the other', () => {
    for (const town of townsOf(17)) {
      const { trail } = solve(startOf(town))!;
      trail.forEach(({ street }, n) => expect(town.colors![street]).toBe(n % 2));
      // Without the colours somebody would have been done another way.
      const { colors } = town;
      const plain = { ...town, colors: undefined };
      const others = Array.from({ length: 200 }, (_, n) => drift(plain, seeded(n))).filter(isDone);
      expect(others.some((one) => one.trail.some(({ street }, n) => colors![street] !== n % 2))).toBe(true); // prettier-ignore
    }
  });

  it('fetches the key before it goes through the gate', () => {
    for (const town of townsOf(18)) {
      const { key, street } = town.gate!;
      expect(town.starts).not.toContain(key);
      const { trail } = solve(startOf(town))!;
      const got = trail.findIndex(({ to }) => to === key);
      expect(got).toBeGreaterThanOrEqual(0);
      expect(trail.findIndex((step) => step.street === street)).toBeGreaterThan(got);
    }
  });

  it('has two halves that only the tunnel joins', () => {
    for (const town of townsOf(19)) {
      const { tunnel } = town;
      const west = (corner: number) => town.corners[corner]!.x < town.river!;
      for (const { a, b } of town.streets) expect(west(a)).toBe(west(b));
      expect(west(tunnel![0])).toBe(true);
      expect(west(tunnel![1])).toBe(false);
      expect(canBeDone(startOf({ ...town, tunnel: undefined }))).toBe(false);
    }
  });

  it('needs the plank, and one is enough', () => {
    for (const town of townsOf(20)) {
      expect(town.planks).toBe(1);
      expect(canBeDone(startOf({ ...town, planks: 0 }))).toBe(false);
      const done = solve(startOf(town))!;
      expect(allPainted(done)).toBe(true);
      expect(done.trail.filter(({ over }) => over)).toHaveLength(1);
      // Four odd corners, or two with the wrong start: that is why one street is driven twice.
      const odd = meeting(town.streets, town.corners.length).filter((n) => n % 2).length;
      expect([2, 4]).toContain(odd);
    }
  });

  it('never lets a house stand in the street or before it', () => {
    for (const { stage } of paintStages)
      for (const town of townsOf(stage).slice(0, 6))
        for (const [width, height] of [
          [1000, 430],
          [370, 560],
        ] as const) {
          const at = paintLayout(width, height, town);
          const plots = plotsOf(town, at.turned);
          expect(plots.length, `${stage}`).toBeGreaterThan(town.lake ? 1 : 6);
          for (const { kind, x, y } of plots) {
            const place = at.place({ x, y });
            for (const corner of at.corners)
              expect(Math.hypot(corner.x - place.x, corner.y - place.y), `${stage} ${kind}`).toBeGreaterThan(at.unit * (kind === 'house' ? 0.3 : 0.13)); // prettier-ignore
          }
        }
  });
});
