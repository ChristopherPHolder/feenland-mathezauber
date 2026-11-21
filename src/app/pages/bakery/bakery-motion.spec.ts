import { describe, expect, it } from 'vite-plus/test';
import {
  CHOP_IMPACT,
  CHOP_TIME,
  cheerJump,
  chopSquash,
  glance,
  knifeChop,
  ovenFlicker,
  pieceHop,
  popIn,
  puzzled,
  TURN_TIME,
  turnLeft,
} from './bakery-motion';
import { lineAt, trayGeometry } from './tray-geometry';

const times = (end: number) => Array.from({ length: 201 }, (_, index) => (index / 200) * end);

describe('the knife chop', () => {
  it('winds up before it strikes, presses into the dough at impact and comes to rest', () => {
    expect(knifeChop(CHOP_IMPACT * 0.6).lift).toBeGreaterThan(0.3);
    expect(knifeChop(CHOP_IMPACT * 0.6).tilt).toBeGreaterThan(0.2);
    expect(knifeChop(CHOP_IMPACT).lift).toBeLessThan(0);
    expect(knifeChop(CHOP_TIME)).toEqual({ lift: 0, tilt: 0 });
    expect(knifeChop(-0.1)).toEqual({ lift: 0, tilt: 0 });
  });

  it('never leaps: the blade moves smoothly through the whole chop', () => {
    const lifts = times(CHOP_TIME).map((t) => knifeChop(t).lift);
    for (let index = 1; index < lifts.length; index++)
      expect(Math.abs(lifts[index] - lifts[index - 1])).toBeLessThan(0.08);
  });

  it('squashes the cookies only once the blade lands, and lets them go round again', () => {
    expect(chopSquash(CHOP_IMPACT - 0.01)).toBe(0);
    expect(chopSquash(CHOP_IMPACT + 0.01)).toBeGreaterThan(0.8);
    expect(Math.abs(chopSquash(CHOP_IMPACT + 0.44))).toBeLessThan(0.02);
    expect(chopSquash(CHOP_IMPACT + 1)).toBe(0);
  });
});

describe('the pieces after a cut', () => {
  it('hop up with an eased start, come down and settle with a little squash', () => {
    expect(pieceHop(0).lift).toBe(0);
    expect(pieceHop(0.28).lift).toBeCloseTo(1, 1);
    expect(pieceHop(0.5).squash).toBeGreaterThan(0);
    expect(pieceHop(0.71)).toEqual({ lift: 0, squash: 0 });
    for (const t of times(0.7)) expect(pieceHop(t).lift).toBeLessThanOrEqual(1);
  });
});

describe('the quarter turn', () => {
  it('starts a full quarter turn away and lands square, with a small overshoot', () => {
    expect(turnLeft(0)).toBeCloseTo(1);
    expect(turnLeft(TURN_TIME)).toBeCloseTo(0);
    expect(turnLeft(TURN_TIME * 2)).toBeCloseTo(0);
    expect(Math.min(...times(TURN_TIME).map(turnLeft))).toBeLessThan(0);
    expect(Math.min(...times(TURN_TIME).map(turnLeft))).toBeGreaterThan(-0.15);
  });
});

describe('the characters', () => {
  it('crouch before they jump for joy, stretch on the way up and squash on landing', () => {
    expect(cheerJump(0.1).stretch).toBeLessThan(0);
    expect(cheerJump(0.1).lift).toBe(0);
    expect(cheerJump(0.35).lift).toBeGreaterThan(0.9);
    expect(cheerJump(0.63).stretch).toBeLessThan(-0.08);
    expect(cheerJump(1.2)).toEqual({ lift: 0, stretch: 0 });
  });

  it('look puzzled at once after a slip, hold it while the help is read, then let it go', () => {
    expect(puzzled(0.3)).toBe(1);
    expect(puzzled(1)).toBe(1);
    expect(puzzled(2)).toBe(0);
    expect(puzzled(-1)).toBe(0);
  });

  it('glance at the tray now and then, and are back looking at the child in between', () => {
    const looks = times(12).map((t) => glance(t));
    expect(Math.max(...looks)).toBe(1);
    expect(looks.filter((look) => look === 0).length).toBeGreaterThan(looks.length / 2);
    expect(glance(1, 0)).not.toBe(glance(1, 1));
  });
});

describe('the bakery around the tray', () => {
  it('keeps the oven fire flickering around full brightness, never dark', () => {
    const flicker = times(20).map(ovenFlicker);
    expect(Math.min(...flicker)).toBeGreaterThan(0.75);
    expect(Math.max(...flicker)).toBeLessThan(1.25);
  });

  it('pops the box and the cake in with an overshoot', () => {
    expect(popIn(-0.1)).toBe(0);
    expect(Math.max(...times(0.45).map((t) => popIn(t)))).toBeGreaterThan(1);
    expect(popIn(0.45)).toBeCloseTo(1);
  });
});

describe('the lit row under the finger', () => {
  const tray = trayGeometry({ rows: 4, cols: 9 });

  it('finds the row (or column) of cookies under a point on the tray', () => {
    expect(lineAt(tray, 3, tray.rowY[2], 'rows')).toBe(2);
    expect(lineAt(tray, tray.colX[6], 1, 'cols')).toBe(6);
  });

  it('lights nothing off the tray, in the margin or in the gap between two pieces', () => {
    expect(lineAt(tray, -1, tray.rowY[0], 'rows')).toBeNull();
    expect(lineAt(tray, 3, 0.1, 'rows')).toBeNull();
    const cut = trayGeometry({ rows: 4, cols: 9, dir: 'rows', cuts: [2] });
    expect(lineAt(cut, 3, cut.rowGaps[1], 'rows')).toBeNull();
    expect(lineAt(cut, 3, cut.rowY[2], 'rows')).toBe(2);
  });

  it('never lights the ghost row Bruno adds', () => {
    const ghost = trayGeometry({ rows: 4, cols: 9, ghost: 'rows' });
    expect(lineAt(ghost, 3, ghost.rowY[4], 'rows')).toBeNull();
  });
});
