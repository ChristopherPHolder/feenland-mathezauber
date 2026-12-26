import {
  Color,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Shape,
} from 'three';
import type { Kit } from '../../../shared/three/toy-kit';
import { tube } from '../../../shared/three/toy-shapes';

/** What a freed creature turns into: a big butterfly in its colour, looking along +z. */
export class Butterfly {
  readonly root = new Group();
  private readonly body = new Group();
  private readonly wings: Group[] = [];
  private readonly wing = new MeshStandardMaterial({
    side: DoubleSide,
    roughness: 0.6,
    emissiveIntensity: 0.35,
  });

  constructor(kit: Kit) {
    const upper = kit.shape('butterfly-upper', () => {
      const shape = new Shape();
      shape.moveTo(0, 0.02);
      shape.bezierCurveTo(0.08, 0.34, 0.5, 0.52, 0.56, 0.3);
      shape.bezierCurveTo(0.6, 0.12, 0.36, -0.06, 0, -0.02);
      return sheet(shape, 0);
    });
    const lower = kit.shape('butterfly-lower', () => {
      const shape = new Shape();
      shape.moveTo(0, -0.01);
      shape.bezierCurveTo(0.3, -0.02, 0.48, -0.16, 0.38, -0.32);
      shape.bezierCurveTo(0.26, -0.46, 0.08, -0.3, 0, -0.06);
      return sheet(shape, 0.004);
    });
    const spots = kit.shape('butterfly-spots', () => {
      const spot = kit.blob(kit.mat('#fff3b8'), 1, 1, 1);
      return spot.geometry.clone();
    });
    for (const side of [-1, 1]) {
      const wing = new Group();
      wing.scale.x = side;
      wing.add(new Mesh(upper, this.wing), new Mesh(lower, this.wing));
      for (const [x, z, r] of [
        [0.4, 0.27, 0.07],
        [0.24, 0.2, 0.045],
        [0.27, -0.22, 0.055],
      ] as const) {
        const spot = new Mesh(spots, kit.mat('#fff3b8', { emissive: '#ffe27a' }));
        spot.scale.set(r, 0.016, r);
        spot.position.set(x, 0, z);
        wing.add(spot);
      }
      this.wings.push(wing);
      this.body.add(wing);
    }
    this.body.add(
      kit.bake('butterfly-body', () => {
        const parts = new Group();
        const ink = kit.mat('#4b2f63');
        parts.add(
          kit.blob(ink, 0.045, 0.05, 0.13, 0, 0, -0.06),
          kit.blob(ink, 0.05, 0.055, 0.08, 0, 0.005, 0.08),
          kit.blob(kit.mat('#6a478a'), 0.055, 0.055, 0.05, 0, 0.02, 0.18),
        );
        for (const side of [-1, 1])
          parts.add(
            kit.blob(kit.mat('#ffffff'), 0.02, 0.022, 0.016, side * 0.03, 0.04, 0.215),
            tube(
              ink,
              [
                [side * 0.02, 0.05, 0.2],
                [side * 0.06, 0.13, 0.27],
                [side * 0.12, 0.17, 0.32],
              ],
              0.007,
            ),
            kit.blob(kit.mat('#ffd84d'), 0.018, 0.018, 0.018, side * 0.12, 0.17, 0.32),
          );
        return parts;
      }),
    );
    this.root.add(this.body);
  }

  wear(colour: string) {
    this.wing.color.set(colour).lerp(new Color('#ffffff'), 0.12);
    this.wing.emissive.set(colour);
  }

  /** Wings beat by `t` seconds; every few beats it rests them for a moment and sinks. */
  flap(t: number) {
    const rest = 0.5 + 0.5 * Math.sin(t * 2.3);
    const beat = Math.sin(t * 19) * (0.45 + 0.55 * rest);
    this.wings.forEach((wing, n) => (wing.rotation.z = (n ? 1 : -1) * (0.35 + beat * 0.85)));
    this.body.position.y = -beat * 0.07;
    this.body.rotation.x = -0.5 + beat * 0.06;
  }

  dispose() {
    this.wing.dispose();
  }
}

function sheet(shape: Shape, lift: number) {
  const wing = new ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: false, curveSegments: 10 });
  wing.translate(0, 0, lift);
  return wing.rotateX(Math.PI / 2);
}
