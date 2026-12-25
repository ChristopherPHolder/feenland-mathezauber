import { describe, expect, it } from 'vite-plus/test';
import { apart, type Label } from './globe-labels';

const label = (key: string, x: number, y: number, kind: Label['kind'] = 'tip'): Label => ({
  key,
  text: key,
  kind,
  x,
  y,
  turn: null,
  fade: 1,
});

describe('the labels on the globe', () => {
  it('leaves those alone that do not touch', () => {
    const far = [label('Spain', 40, 200), label('Finland', 260, 40), label('Italy', 150, 200)];
    expect(apart(far, 300)).toEqual(far);
  });

  it('pushes neighbours apart, each still at its place from left to right', () => {
    const near = [
      label('Denmark', 150, 100),
      label('Germany', 150, 112),
      label('Ireland', 90, 106),
    ];
    const spread = apart(near, 300);
    expect(spread.map(({ x }) => x)).toEqual([150, 150, 90]);
    const ys = spread.map(({ y }) => y).sort((a, b) => a - b);
    for (const n of [1, 2]) expect(ys[n]! - ys[n - 1]!).toBeGreaterThan(25);
  });

  it('lets the guide cover the name of a wrong landing', () => {
    const all = [label('Sweden', 150, 102, 'miss'), label('Denmark', 150, 100)];
    expect(apart(all, 300).map(({ key }) => key)).toEqual(['Denmark']);
  });
});
