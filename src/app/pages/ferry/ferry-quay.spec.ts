import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { harbourOf } from './ferry-frames';
import { ferrySize, layoutFor, placeAt } from './ferry-layout';
import { ferryStages } from './ferry-levels';
import { lanternFits, QUAY_THINGS, spotsOnQuay } from './ferry-quay';
import { createRound } from './ferry-tasks';

const BOXES = [
  [366, 440],
  [351, 290],
  [520, 300],
  [744, 520],
  [1000, 400],
  [796, 760],
  [1156, 560],
] as const;
const HARBOURS = ferryStages.flatMap((stage) =>
  Array.from({ length: 12 }, (_, n) =>
    createRound(stage, seeded(n * 13 + stage.stage)).tasks.map(harbourOf),
  ).flat(),
);

describe('the things on the quay', () => {
  it('stand where no penguin does, and in the picture', () => {
    for (const [width, height] of BOXES)
      for (const harbour of HARBOURS) {
        const at = layoutFor(width, height, harbour);
        const unit = Math.min(width, height) / 100;
        spotsOnQuay(at, harbour.ashore).forEach((spot, n) => {
          if (!spot) return;
          const { room, high } = QUAY_THINGS[n]!;
          expect(spot.y).toBeLessThanOrEqual(height + 2);
          for (let place = 0; place < harbour.ashore; place++) {
            const bird = placeAt(at, place);
            const beside = Math.abs(bird.x - spot.x) > room * unit;
            const apart = bird.y < spot.y - high * unit + 1 || bird.y - at.p > spot.y - 1;
            expect(beside || apart, `${width}x${height} ${QUAY_THINGS[n]!.name}`).toBe(true);
          }
        });
      }
  });

  it('are there on most quays, so that no screen is a blank page', () => {
    for (const [width, height] of BOXES) {
      const seen = HARBOURS.filter((harbour) =>
        spotsOnQuay(layoutFor(width, height, harbour), harbour.ashore).some(Boolean),
      );
      expect(seen.length / HARBOURS.length, `${width}x${height}`).toBeGreaterThan(0.5);
    }
  });

  it('puts no lantern in front of the seats of a ferry', () => {
    for (const harbour of HARBOURS) {
      const at = layoutFor(366, 440, harbour);
      at.berths.forEach(({ x, q }, n) => {
        const half = (ferrySize(harbour.berths[n]!).width * q) / 2;
        for (const share of [-0.9, 0, 0.9])
          expect(lanternFits(at, x + half * share, at.quay.y, harbour)).toBe(false);
      });
    }
  });
});
