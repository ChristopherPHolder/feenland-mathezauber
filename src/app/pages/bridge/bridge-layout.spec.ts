import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import {
  CAMERA,
  cameraPlace,
  DECK,
  LOG,
  LOG_RULER,
  overlayFor,
  project,
  rulerHeight,
  RULER_WIDTH,
  SIGN,
  signHeight,
  stepX,
  viewFor,
} from './bridge-layout';

/** A phone upright and on its side, a tablet both ways, and the default. */
const SIZES: readonly (readonly [number, number])[] = [
  [366, 229],
  [390, 300],
  [470, 274],
  [796, 531],
  [1156, 516],
  [800, 420],
];

const GAPS = [
  { span: 10, gapAt: 1, placed: 0, length: 8 },
  { span: 20, gapAt: 4, placed: 0, length: 9 },
  { span: 20, gapAt: 0, placed: 9, length: 11 },
  { span: 30, gapAt: 3, placed: 0, length: 27 },
  { span: 50, gapAt: 26, placed: 0, length: 24 },
];

describe('bridge layout', () => {
  it('puts the ruler zero at the left and its end at the right of the world', () => {
    expect(stepX(20, 0)).toBe(-RULER_WIDTH / 2);
    expect(stepX(20, 20)).toBe(RULER_WIDTH / 2);
    expect(stepX(10, 5)).toBe(0);
  });

  it.each(SIZES)('keeps the rulers, the log and the sign inside a %i × %i scene', (w, h) => {
    for (const gap of GAPS) {
      const overlay = overlayFor(gap, w, h);
      const end = overlay.log.zero + gap.span * overlay.log.step;
      expect(overlay.log.zero).toBeGreaterThanOrEqual(0);
      expect(end).toBeLessThanOrEqual(w);
      expect(overlay.log.step).toBeGreaterThan(0);
      // Top to bottom: the sign, the deck with its ruler, the log, the ruler under the log.
      expect(overlay.sign.y - signHeight(w)).toBeGreaterThanOrEqual(0);
      expect(overlay.sign.y).toBeLessThan(overlay.gap.deck);
      expect(overlay.gap.deck).toBeLessThan(overlay.log.logTop);
      expect(overlay.log.logTop).toBeLessThan(overlay.log.logBottom);
      expect(overlay.log.logBottom).toBeLessThanOrEqual(overlay.log.top + 1);
      expect(overlay.log.top + rulerHeight(w)).toBeLessThanOrEqual(h);
      // The gap lies between the scene's edges.
      const far = overlay.gap.post + (gap.placed + gap.length) * overlay.gap.step;
      expect(overlay.gap.post).toBeGreaterThanOrEqual(0);
      expect(far).toBeLessThanOrEqual(w);
    }
  });

  it.each(SIZES)(
    'shows a step on the bridge a little smaller than on the log at %i × %i',
    (w, h) => {
      const overlay = overlayFor(GAPS[1], w, h);
      expect(overlay.gap.step).toBeLessThanOrEqual(overlay.log.step);
      expect(overlay.gap.step).toBeGreaterThan(overlay.log.step * 0.92);
    },
  );

  it('uses the width on a phone and the height on a wide tablet', () => {
    const phone = overlayFor(GAPS[1], 366, 229);
    expect(phone.log.step * 20).toBeGreaterThan(366 * 0.8);
    // Much wider than tall: the sign's top reaches the scene's top and the ruler leaves room
    // at the sides.
    const wide = overlayFor(GAPS[1], 1400, 420);
    expect(wide.sign.y - signHeight(1400)).toBeLessThan(12);
    expect(wide.log.zero).toBeGreaterThan(100);
  });

  it('lays out for the default size before the scene is measured', () => {
    expect(overlayFor(GAPS[0], 0, 0)).toEqual(overlayFor(GAPS[0]));
    expect(viewFor(0, 0)).toEqual(viewFor());
  });

  it.each(SIZES)('projects like the Three.js camera at %i × %i', (w, h) => {
    const view = viewFor(w, h);
    const at = cameraPlace(view);
    const camera = new PerspectiveCamera(CAMERA.fov, w / h, 1, 600);
    camera.position.set(at.x, at.y, at.z);
    camera.lookAt(0, view.y, 0);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    const points: readonly (readonly [number, number, number])[] = [
      [stepX(20, 0), LOG_RULER.y, LOG_RULER.z],
      [stepX(20, 20), LOG.y + LOG.radius, LOG.z],
      [stepX(20, 7), DECK.top, DECK.front],
      [stepX(20, 13), DECK.top - 2 * DECK.radius, DECK.back],
      [0, SIGN.y, SIGN.z],
    ];
    for (const [x, y, z] of points) {
      const ndc = new Vector3(x, y, z).project(camera);
      const mine = project(view, x, y, z, w, h);
      expect(Math.abs(mine.x - ((ndc.x + 1) / 2) * w)).toBeLessThan(0.5);
      expect(Math.abs(mine.y - ((1 - ndc.y) / 2) * h)).toBeLessThan(0.5);
    }
  });
});
