import {
  DROP_END,
  DROP_FRONT,
  DROP_HEIGHT,
  DROP_HOLD,
  DROP_LAND,
  DropPose,
  dropPose,
  numberGlow,
  numberScale,
  rippleGlow,
  rippleHop,
  settleDip,
  WOBBLE,
  WobblePose,
  wobblePose,
  wobbleTint,
} from './wall-motion';

const pose = (): DropPose => ({ y: 0, z: 0, scaleY: 1, scaleXZ: 1, tilt: 0 });
const wobble = (): WobblePose => ({ x: 0, y: 0, z: 0, roll: 0 });

describe('Magic wall brick motion', () => {
  it('starts a placed brick high in front of the wall and rests it in its gap', () => {
    const start = dropPose(0, pose());
    expect(start.y).toBeCloseTo(DROP_HEIGHT, 1);
    expect(start.z).toBeCloseTo(DROP_FRONT, 5);
    const rest = dropPose(DROP_END, pose());
    expect(rest).toEqual({ y: 0, z: 0, scaleY: 1, scaleXZ: 1, tilt: 0 });
  });

  it('gathers itself before falling: a small squat while it hangs in the air', () => {
    const squat = dropPose(DROP_HOLD * 0.95, pose());
    expect(squat.scaleY).toBeLessThan(1);
    expect(squat.scaleXZ).toBeGreaterThan(squat.scaleY);
  });

  it('falls faster and faster, stretched, and never through a brick above', () => {
    const steps = 30;
    let lastY = Infinity;
    let lastSpeed = 0;
    for (let i = 0; i <= steps; i++) {
      const age = DROP_HOLD + ((DROP_LAND - DROP_HOLD) * i) / steps;
      const { y, z } = dropPose(age, pose());
      if (i > 0) {
        const speed = lastY - y;
        expect(speed).toBeGreaterThanOrEqual(lastSpeed - 1e-9);
        lastSpeed = speed;
      }
      lastY = y;
      // Once it is lower than a brick height above its gap it must already be in front of a
      // brick that may sit over the gap (bricks are 0.9 deep), until it is nearly in.
      if (y < 0.95 && y > 0.15) expect(z).toBeGreaterThan(0.45);
    }
    expect(dropPose(DROP_LAND - 0.03, pose()).scaleY).toBeGreaterThan(1.05);
  });

  it('squashes on landing, bulging sideways, then rings back to its shape', () => {
    const hit = dropPose(DROP_LAND + 0.005, pose());
    expect(hit.scaleY).toBeLessThan(0.8);
    expect(hit.scaleXZ).toBeGreaterThan(1.1);
    // Stays on the ground while it squashes: its bottom does not lift or sink.
    expect(hit.y + (0.95 / 2) * (1 - hit.scaleY)).toBeCloseTo(0, 2);
    const late = dropPose(DROP_END - 0.05, pose());
    expect(Math.abs(late.scaleY - 1)).toBeLessThan(0.01);
  });

  it('drops gently in calm motion, without squash or stretch', () => {
    for (let age = 0; age < DROP_END; age += 0.05) {
      const calm = dropPose(age, pose(), true);
      expect(calm.scaleY).toBe(1);
      expect(calm.y).toBeLessThanOrEqual(0.5);
    }
  });

  it('settles neighbours with a dip that dies away', () => {
    expect(settleDip(-0.1)).toBe(0);
    expect(settleDip(0.08)).toBeLessThan(-0.4);
    expect(settleDip(0.8)).toBe(0);
  });

  it('shows the number when the brick lands, with a glow that fades', () => {
    expect(numberScale(DROP_LAND - 0.1)).toBe(0);
    expect(numberGlow(DROP_LAND - 0.1)).toBe(0);
    expect(numberGlow(DROP_LAND + 0.08)).toBeGreaterThan(0.7);
    expect(numberGlow(DROP_LAND + 1.5)).toBeLessThan(0.05);
    expect(numberScale(DROP_LAND + 1)).toBeCloseTo(1, 5);
    expect(numberScale(0, true)).toBe(1);
  });

  it('wobbles a wrong brick out and back the same way whatever was typed', () => {
    const out = wobblePose(WOBBLE * 0.4, wobble());
    expect(out.z).toBeGreaterThan(0.4);
    expect(wobblePose(WOBBLE, wobble())).toEqual({ x: 0, y: 0, z: 0, roll: 0 });
    expect(wobblePose(0.3, wobble(), true)).toEqual({ x: 0, y: 0, z: 0, roll: 0 });
    // A soft flush rather than a blink: it rises once and falls once.
    let rising = true;
    let last = 0;
    for (let age = 0; age <= WOBBLE; age += 0.02) {
      const tint = wobbleTint(age);
      if (tint < last - 1e-9) rising = false;
      else if (!rising) expect(tint).toBeLessThanOrEqual(last + 1e-9);
      last = tint;
    }
    expect(wobbleTint(WOBBLE)).toBe(0);
  });

  it('runs the light through bricks in order and keeps a steady glow', () => {
    expect(rippleGlow(0.1, 0.2, 0.4)).toBe(0);
    expect(rippleGlow(0.27, 0.2, 0.4)).toBeGreaterThan(0.6);
    expect(rippleGlow(3, 0.2, 0.4)).toBeCloseTo(0.4, 2);
    expect(rippleGlow(3, 0.2, 0)).toBeLessThan(0.01);
    expect(rippleHop(0.37, 0.2)).toBeGreaterThan(0.1);
    expect(rippleHop(1, 0.2)).toBe(0);
  });
});
