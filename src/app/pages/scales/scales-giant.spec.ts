import { Vector3 } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { FOREARM, reach, UPPER_ARM } from './scales-giant';

describe('Bramble’s reach', () => {
  const shoulder = new Vector3(1.75, 4.55, -4.1);
  const pole = new Vector3(1, -0.8, 0.2);

  it('keeps both bones their length and puts the hand on a target in reach', () => {
    const elbow = new Vector3();
    const wrist = new Vector3();
    const target = new Vector3(1.6, 3, -0.4);
    reach(shoulder, target, pole, elbow, wrist);
    expect(elbow.distanceTo(shoulder)).toBeCloseTo(UPPER_ARM, 5);
    expect(elbow.distanceTo(wrist)).toBeCloseTo(FOREARM, 5);
    expect(wrist.distanceTo(target)).toBeCloseTo(0, 5);
  });

  it('bends the elbow toward the pole', () => {
    const elbow = new Vector3();
    const wrist = new Vector3();
    reach(shoulder, new Vector3(1, 2.4, -1.8), pole, elbow, wrist);
    const middle = shoulder.clone().add(wrist).multiplyScalar(0.5);
    expect(elbow.clone().sub(middle).dot(pole)).toBeGreaterThan(0);
  });

  it('stretches straight toward a target out of reach', () => {
    const elbow = new Vector3();
    const wrist = new Vector3();
    const target = new Vector3(-6, 4.55, -4.1);
    reach(shoulder, target, pole, elbow, wrist);
    expect(wrist.distanceTo(shoulder)).toBeCloseTo(UPPER_ARM + FOREARM, 1);
    expect(wrist.y).toBeCloseTo(4.55, 1);
  });
});
