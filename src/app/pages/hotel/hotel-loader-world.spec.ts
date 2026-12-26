import { describe, expect, it } from 'vite-plus/test';
import { floatsAt, rings, ROUND_SECONDS } from './hotel-loader-world';

describe('the loading scene of The Ghost Hotel', () => {
  it('floats once round the bell, and the bell rings when the ghost is in front', () => {
    const [x, z] = floatsAt(0);
    expect(x).toBeCloseTo(0);
    expect(z).toBeCloseTo(1);
    expect(floatsAt(ROUND_SECONDS / 2)[1]).toBeCloseTo(-1);
    expect(floatsAt(ROUND_SECONDS)[1]).toBeCloseTo(1);
    expect(rings(ROUND_SECONDS * 2)).toBeCloseTo(0);
    expect(rings(ROUND_SECONDS * 0.5)).toBeCloseTo(0.5);
  });
});
