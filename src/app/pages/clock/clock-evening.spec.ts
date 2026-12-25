import { AmbientLight, Color, DirectionalLight, MeshBasicMaterial, Scene, Vector3 } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { ClockEvening, NOD, nodAt, waxShare } from './clock-evening';
import { Kit, PIP_LID, PipModel } from './clock-models';

function tower(calm = false, stars = 0) {
  const kit = new Kit();
  const sun = new DirectionalLight('#ffffff', 2.4);
  const sky = new MeshBasicMaterial();
  const panes = [new Vector3(), new Vector3(1, 0, 0)];
  const evening = new ClockEvening(kit, new Scene(), sun, new AmbientLight(), sky, panes);
  const pip = new PipModel(kit);
  const hour = { sun: 2.4, fill: 1.6, fillColor: new Color('#dfe9ff'), stars };
  let t = 0;
  const go = (seconds: number, burn: number, solved = false, turn = 0) => {
    for (const end = t + seconds; t < end; t += 1 / 30) {
      evening.update(1 / 30, t, calm, { burn, solved, turn }, hour);
      evening.sleep(pip, 1 / 30, t, calm, solved ? -1 : burn, 10);
    }
  };
  const lit = () => [0, 1].map((nr) => evening.windowLit(nr, t, calm));
  const [candle, , snores] = evening.root.children;
  return { evening, sun, sky, pip, go, lit, candle: candle!, snores: snores! };
}

describe("the candle's evening over the Clock Tower", () => {
  it.each([false, true])('gets dark with the candle and light again (calm: %s)', (calm) => {
    const { evening, sun, sky, pip, go, lit, candle, snores } = tower(calm);
    go(1, 0.1);
    expect([evening.dark, sun.intensity, sky.color.getHexString()]).toEqual([0, 2.4, 'ffffff']);
    go(3, 0.95);
    expect(evening.dark).toBeGreaterThan(0.4);
    expect([pip.cap.visible, snores.visible]).toEqual([false, false]);
    go(4, 1);
    expect(evening.dark).toBeCloseTo(1, 2);
    expect([pip.cap.visible, snores.visible, pip.lids[0]!.scale.y]).toEqual([true, true, PIP_LID]);
    // Dark, but never so dark that the tower cannot be seen.
    expect(sun.intensity).toBeGreaterThan(0.8);
    expect(lit()).toEqual([false, false]);
    go(4, 1, true);
    expect([pip.cap.visible, snores.visible]).toEqual([false, false]);
    expect(lit()).toEqual([true, true]);
    expect(sun.intensity).toBeCloseTo(2.4, 1);
    go(1, 0, false, 1);
    expect(lit()).toEqual([false, false]);
    expect(candle.visible).toBe(true);
  });

  it('changes nothing without a candle', () => {
    const { evening, sun, sky, pip, go, lit, candle, snores } = tower();
    go(2, -1);
    go(2, -1, true);
    expect([evening.dark, sun.intensity, sky.color.getHexString()]).toEqual([0, 2.4, 'ffffff']);
    expect([candle.visible, snores.visible, pip.cap.visible]).toEqual([false, false, false]);
    expect(lit()).toEqual([false, false]);
  });

  it('keeps the village lights to the right times while the candle is young', () => {
    const { go, lit } = tower();
    go(1, 0.2);
    go(3, 0.2, true);
    expect(lit()).toEqual([false, false]);
  });

  it('leaves a stub of wax, and lets Pip start awake after every nod', () => {
    expect([waxShare(-1), waxShare(0), waxShare(1)]).toEqual([1, 1, 0.14]);
    expect(nodAt(0)).toBe(0);
    expect(nodAt(NOD * 0.8)).toBeCloseTo(1);
    expect(nodAt(NOD * 0.999)).toBeLessThan(0.05);
  });
});
