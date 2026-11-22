import { describe, expect, it } from 'vite-plus/test';
import { CLEAR_HEIGHT, liftOver, MAX_LIFT, MIN_LIFT, SIGHT_HEIGHT } from './race-camera';

/** Height of the sight line from a camera at `eye` to Lumi, `share` of the way along. */
const sightAt = (eye: number, share: number) => eye + (SIGHT_HEIGHT - eye) * share;

describe('liftOver', () => {
  it('stays down when nothing is in the way', () => {
    expect(liftOver(0, 1.6)).toBe(0);
  });

  it('rises at least a little over any pony in the way', () => {
    expect(liftOver(0.1, 3)).toBe(MIN_LIFT);
  });

  it('clears a rival halfway to Lumi from a low camera at full speed', () => {
    for (const share of [0.3, 0.5, 0.6, 0.65]) {
      const eye = 1.6 + liftOver(share, 1.6);
      expect(sightAt(eye, share)).toBeGreaterThanOrEqual(CLEAR_HEIGHT - 1e-9);
    }
  });

  it('rises higher the nearer the rival is to Lumi, up to a limit', () => {
    expect(liftOver(0.6, 1.6)).toBeGreaterThan(liftOver(0.3, 1.6));
    expect(liftOver(0.95, 1.6)).toBe(MAX_LIFT);
  });
});
