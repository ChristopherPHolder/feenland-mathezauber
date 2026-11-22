import { Vector3 } from 'three';
import { dragonflyAt, SNAP_SECONDS, sinceSnap, snapJaw } from './crocodile-loader-world';

describe('crocodile loader beat', () => {
  it('starts and ends the beat with the jaws shut, so the loop has no jump', () => {
    expect(snapJaw(0)).toBe(0);
    expect(snapJaw(SNAP_SECONDS - 0.001)).toBe(0);
    expect(snapJaw(SNAP_SECONDS)).toBe(snapJaw(0));
  });

  it('opens wide before the snap and claps shut on it', () => {
    expect(snapJaw(0.5)).toBe(1);
    expect(snapJaw(0.72)).toBeLessThan(0.05);
  });

  it('never opens past wide or below shut', () => {
    for (let phase = -3; phase < 6; phase += 0.01) {
      const jaw = snapJaw(phase);
      expect(jaw).toBeGreaterThanOrEqual(0);
      expect(jaw).toBeLessThanOrEqual(1);
    }
  });

  it('counts the time since the last snap within one beat', () => {
    expect(sinceSnap(0.72)).toBeCloseTo(0);
    expect(sinceSnap(0.82)).toBeCloseTo(0.1);
    expect(sinceSnap(0.62)).toBeCloseTo(SNAP_SECONDS - 0.1);
  });

  it('teases her with the dragonfly, which is always away before the jaws clap', () => {
    const hover = dragonflyAt(0.5, new Vector3()).clone();
    // Hovering while she opens wide...
    expect(dragonflyAt(0.4, new Vector3()).distanceTo(hover)).toBeLessThan(0.1);
    // ...and well clear by the time they shut.
    expect(dragonflyAt(0.72, new Vector3()).distanceTo(hover)).toBeGreaterThan(0.6);
  });

  it('flies one closed loop per beat, so it zips but never jumps', () => {
    // 0.2 units in 5 ms is a quick dart; a jump across the pond would be ten times that.
    const step = 0.005;
    for (let phase = 0; phase < SNAP_SECONDS; phase += step) {
      const a = dragonflyAt(phase, new Vector3());
      const b = dragonflyAt(phase + step, new Vector3());
      expect(a.distanceTo(b)).toBeLessThan(0.2);
    }
  });
});
