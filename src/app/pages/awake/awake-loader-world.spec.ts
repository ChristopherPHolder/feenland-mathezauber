import { describe, expect, it } from 'vite-plus/test';
import { drawnAt, NIGHT_SECONDS } from './awake-loader-world';

describe('the loading scene of Who Is Still Awake?', () => {
  it('puts out the lights of the house one by one, again and again', () => {
    for (let id = 0; id < 4; id++) {
      const night = Array.from({ length: 200 }, (_, n) => drawnAt((n / 200) * NIGHT_SECONDS, id));
      for (const drawn of night) {
        expect(drawn).toBeGreaterThanOrEqual(0);
        expect(drawn).toBeLessThanOrEqual(1);
      }
      for (let t = 0; t < NIGHT_SECONDS; t += 0.1)
        expect(drawnAt(t + NIGHT_SECONDS * 2, id)).toBeCloseTo(drawnAt(t, id));
    }
  });
});
