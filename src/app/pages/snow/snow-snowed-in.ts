import { Color, Group, InstancedMesh, Matrix4, Mesh, Shape, ShapeGeometry } from 'three';
import { solids } from '../../shared/bits/bits-solid';
import type { Kit } from '../../shared/three/toy-kit';
import {
  type Bank,
  BANKS,
  bankUp,
  bankWave,
  driftsAt,
  MOST_DRIFTS,
  poleBits,
  POLES,
  besideAt,
  TALL,
} from './snow-drifts';
import type { Grid } from './snow-field';
import type { SnowLayout } from './snow-layout';
import { SNOW } from './snow-looks';

/** The snow that piles up while the time runs out: banks before the village, drifts round the field. */
export class SnowedIn {
  /** Goes where the village stands, and is as big as it. */
  readonly banks = new Group();
  /** Lies on the board. */
  readonly drifts: InstancedMesh;
  private readonly poles: Mesh;
  /** Beside the field. */
  readonly tall: readonly Mesh[];
  private readonly waves: readonly Mesh[];
  private readonly m = new Matrix4();
  private laid = '';

  constructor(kit: Kit) {
    this.poles = kit.bake('snow poles', () => {
      const all = new Group();
      for (const x of POLES) solids(kit, poleBits(x), all);
      return all;
    });
    this.poles.position.z = -0.62;
    this.tall = [0, 1].map(() =>
      kit.bake('tall pole', () => {
        const pole = new Group();
        for (let n = 0; n < 7; n++)
          pole.add(
            kit.can(
              kit.mat(n % 2 ? '#ffffff' : '#e03e52'),
              0.11,
              TALL / 7,
              0,
              ((n + 0.5) * TALL) / 7,
            ),
          );
        pole.add(kit.blob(kit.mat('#ffffff'), 0.13, 0.09, 0.13, 0, TALL, 0));
        return pole;
      }),
    );
    this.waves = BANKS.map((bank, n) => {
      const mesh = new Mesh(
        kit.shape(`bank ${bank}`, () => bankShape(bank)),
        kit.mat(n ? SNOW.crust : BACK),
      );
      mesh.position.z = -0.52 + n * 0.12;
      return mesh;
    });
    this.banks.add(this.poles, ...this.waves);
    this.drifts = new InstancedMesh(kit.ball, kit.mat(SNOW.crust), MOST_DRIFTS);
    this.drifts.frustumCulled = false;
    const tint = new Color();
    for (let n = 0; n < MOST_DRIFTS; n++)
      this.drifts.setColorAt(n, tint.setScalar(0.94 + (n % 3) * 0.03));
    this.banks.visible = this.drifts.visible = false;
    for (const pole of this.tall) pole.visible = false;
  }

  /** `gone` is null while there is no clock at all: then nothing of this is there. */
  show(gone: number | null, at: SnowLayout, grid: Grid, spare: number) {
    this.banks.visible = gone !== null;
    this.drifts.visible = !!gone;
    const beside = gone === null ? [] : besideAt(at, grid);
    this.tall.forEach((pole, n) => {
      const place = beside[n];
      pole.visible = !!place;
      if (place) pole.position.set(place.x, 0, -place.y);
    });
    if (gone === null) return;
    for (const wave of this.waves) wave.position.y = bankUp(gone);
    const key = `${gone.toFixed(3)} ${at.width} ${at.height} ${at.cell} ${grid.columns} ${spare}`;
    if (key === this.laid) return;
    this.laid = key;
    const drifts = driftsAt(at, grid, gone, spare);
    this.drifts.count = Math.min(MOST_DRIFTS, drifts.length);
    drifts.slice(0, MOST_DRIFTS).forEach(({ x, y, wide, high }, n) => {
      this.m.makeScale(wide, high, wide * 0.72).setPosition(x, -0.04, -y);
      this.drifts.setMatrixAt(n, this.m);
    });
    this.drifts.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    this.drifts.dispose();
  }
}
const BACK = '#cddcf2';

function bankShape(bank: Bank) {
  const points = new Shape();
  points.moveTo(-14, -0.6);
  for (let x = -14; x <= 14.01; x += 0.1) points.lineTo(x, bankWave(bank, x));
  points.lineTo(14, -0.6);
  points.closePath();
  return new ShapeGeometry(points);
}
