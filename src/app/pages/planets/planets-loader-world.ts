import { Group, HemisphereLight, Vector3 } from 'three';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { PATH } from './planets-looks';
import { BodyModel, makeShine, makeZip, PathLine, PlanetParts } from './planets-models';
import type { Planet } from './planets-sky';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** The picture leans back a little, so that the paths look like rings on a table. */
const LEAN = 1.12;

const RIDERS: readonly { planet: Planet; path: number; size: number; year: number }[] = [
  { planet: 'mars', path: 1.35, size: 0.25, year: 3.6 },
  { planet: 'earth', path: 2.1, size: 0.34, year: 6 },
  { planet: 'saturn', path: 3, size: 0.42, year: 10 },
];
/** Zip comes round the whole system in this time. */
export const ZIP_SECONDS = 5;

/** Where on a path of this radius somebody is, seen from the side: in front below, behind above. */
export function rideAt(path: number, year: number, t: number, into = new Vector3()): Vector3 {
  const a = (t / year) * Math.PI * 2 + path * 2;
  return into.set(
    Math.cos(a) * path,
    Math.sin(a) * path * Math.cos(LEAN),
    -Math.sin(a) * path * Math.sin(LEAN),
  );
}

/**
 * The loading scene of The Runaway Planets: three planets go round the Sun, the inner one fastest,
 * and Zip races round them all. Under calm motion everybody waits in a good place.
 */
export class PlanetsLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly parts = new PlanetParts();
  private readonly star = new BodyModel(this.kit, this.parts, 'sun');
  private readonly riders = RIDERS.map((one) => ({
    ...one,
    model: new BodyModel(this.kit, this.parts, one.planet),
  }));
  private readonly lines = RIDERS.map(() => new PathLine(0.8));
  private readonly zip = makeZip(this.kit, this.parts.glow);

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill } = this;
    sun.position.set(-3, 6, 9);
    sun.intensity = 1.8;
    fill.intensity = 1;
    const shine = makeShine(this.parts.glow, 2.6);
    shine.position.z = -0.6;
    this.star.root.visible = true;
    this.star.root.scale.setScalar(0.72);
    const table = new Group();
    table.rotation.x = -LEAN;
    this.lines.forEach((line, n) => {
      line.material.color.set(PATH);
      line.draw(RIDERS[n]!.path, 0.05);
      table.add(line);
    });
    this.zip.scale.setScalar(0.5);
    scene.add(new HemisphereLight('#f2ecff', '#8d84d8', 1.4), shine, table, this.star.root);
    scene.add(this.zip, ...this.riders.map(({ model }) => model.root));
    for (const { model, size } of this.riders) {
      model.root.visible = true;
      model.root.scale.setScalar(size);
    }
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.86) / 7.6, (floor - height * 0.04) / 4);
    camera.position.set(0, 0, height / 2 / (room * half));
    camera.lookAt(0, 0, 0);
    // The front of the outer path lies right above the pill.
    camera.setViewOffset(width, height, 0, height / 2 + room * 1.9 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const now = this.calm ? 0.8 : t;
    this.star.pose(now * 0.2, 'fine');
    for (const { model, path, year } of this.riders) {
      rideAt(path, year, now, model.root.position);
      model.pose(now * 0.8, 'fine');
    }
    // Against the traffic, of course.
    const a = this.calm ? 1.1 : -(t / ZIP_SECONDS) * Math.PI * 2;
    const { zip } = this;
    zip.position.set(Math.cos(a) * 3.5, Math.sin(a) * 1.5, -Math.sin(a) * 3);
    // Its nose goes first: mirrored on the way to the left.
    zip.scale.x = Math.sin(a) < 0 ? -0.5 : 0.5;
  }

  override dispose() {
    super.dispose();
    this.star.dispose();
    for (const { model } of this.riders) model.dispose();
    this.parts.dispose();
    this.kit.dispose();
  }
}
