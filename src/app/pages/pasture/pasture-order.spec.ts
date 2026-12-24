import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { layoutFor } from './pasture-layout';
import { pastureStages } from './pasture-levels';
import { orderSigns, signsBox, signSize } from './pasture-order';
import { createRound } from './pasture-tasks';

/** The board's size on every kind of screen, small phones and browser bars included. */
const BOARDS = {
  phone: [366, 434],
  'small phone': [343, 322],
  'phone with its browser bars': [351, 302],
  sideways: [511, 260],
  'small phone sideways': [400, 250],
  portrait: [796, 760],
  landscape: [1156, 580],
} as const;

describe('the order in the bubble', () => {
  it.each(Object.entries(BOARDS))('fits on a %s, whatever is asked', (_, [width, height]) => {
    for (const stage of pastureStages)
      for (let seed = 0; seed < 6; seed++)
        for (const task of createRound(stage, seeded(seed)).tasks) {
          const { bubble } = layoutFor(width, height, task.grid);
          const signs = orderSigns(task, [], true);
          const size = signSize(signs, bubble);
          const box = signsBox(signs, size, bubble.width - 30);
          const what = `level ${stage.stage}: ${JSON.stringify(signs)}`;
          expect(box.width, what).toBeLessThanOrEqual(bubble.width - 30);
          expect(box.height, what).toBeLessThanOrEqual(bubble.height - 24);
          expect(size, what).toBeGreaterThanOrEqual(18);
        }
  });
});
