import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { paintLayout, plotsOf } from './paint-layout';
import { canBeDone, isThere, startOf, type Town, trapShare } from './paint-net';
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
