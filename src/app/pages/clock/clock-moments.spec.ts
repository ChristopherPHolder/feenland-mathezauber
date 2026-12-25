import { Box3, Vector3 } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { EVENTS, MIDNIGHT } from './clock-levels';
import { Kit } from './clock-models';
import { floatAt, Moment, momentRise, MOMENT_DELAY } from './clock-moments';

describe('the village answers the bell', () => {
  it('has a small scene for every event, narrow enough for the strip beside the tower', () => {
    const kit = new Kit();
    for (const { id } of [...EVENTS, MIDNIGHT]) {
      const moment = new Moment(kit, id);
      for (const age of [0.4, 1.2, 2.4, 5]) expect(moment.update(age, 0.016, false)).toBe(true);
      moment.root.updateWorldMatrix(true, true);
      const size = new Box3().setFromObject(moment.root, true).getSize(new Vector3());
      expect(size.x, id).toBeGreaterThan(0.3);
      expect(size.x, id).toBeLessThan(0.95);
      moment.dispose();
    }
    kit.dispose();
  });

  it('waits for the bell, pops up, and sinks once the turn is over', () => {
    expect(momentRise(MOMENT_DELAY, false)).toBeCloseTo(0);
    expect(momentRise(MOMENT_DELAY + 1, false)).toBeCloseTo(1);
    const kit = new Kit();
    const moment = new Moment(kit, 'tea');
    moment.update(2, 0.016, false);
    moment.leave();
    expect(moment.update(2, 0.2, false)).toBe(true);
    expect(moment.update(2, 0.5, false)).toBe(false);
    kit.dispose();
  });

  it('stands still under calm motion', () => {
    expect(momentRise(0, true)).toBe(1);
    const kit = new Kit();
    const moment = new Moment(kit, 'swim');
    const shape = () => {
      const spots: number[] = [];
      moment.root.traverse((object) => spots.push(...object.position, object.rotation.z));
      return spots;
    };
    moment.update(0.5, 0.016, true);
    const before = shape();
    moment.update(3.1, 0.016, true);
    expect(shape()).toEqual(before);
    kit.dispose();
  });

  it('lets the small things drift up one after another', () => {
    expect(floatAt(0, 0, 3).size).toBe(0);
    const heights = [0, 1, 2].map((index) => floatAt(2.3, index, 3).height);
    expect(heights[0]).toBeGreaterThan(heights[1]);
    expect(heights[1]).toBeGreaterThan(heights[2]);
  });
});
