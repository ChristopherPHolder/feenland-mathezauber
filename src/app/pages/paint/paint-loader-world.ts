import { Group, HemisphereLight, Mesh, MeshBasicMaterial, RingGeometry } from 'three';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { RAINBOW } from './paint-look';
import { PaintTruck } from './paint-truck';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** Once round the circle in this time; the next round paints over it in white. */
export const ROUND_SECONDS = 3.2;
const RADIUS = 1.7;

/** How much of the circle has been painted, from 0 to 1, and whether this round washes it off. */
export function roundAt(t: number): { readonly share: number; readonly washes: boolean } {
  const rounds = t / ROUND_SECONDS;
  return { share: rounds % 1, washes: Math.floor(rounds) % 2 === 1 };
}

/** The loading scene of Wet Paint!: the chameleon paints a rainbow round in a circle. */
export class PaintLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly truck: PaintTruck;
  private readonly pieces: Mesh[] = [];

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, kit } = this;
    sun.position.set(-5, 9, 6);
    sun.intensity = 1.8;
    fill.intensity = 0.8;
    const flat = new Group();
    const add = (
      from: number,
      to: number,
      angle: number,
      wide: number,
      color: string,
      high: number,
    ) => {
      // prettier-ignore
      const mesh = new Mesh(
        new RingGeometry(from, to, wide > 1 ? 72 : 3, 1, angle, wide),
        new MeshBasicMaterial({ color, toneMapped: false }),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = high;
      flat.add(mesh);
      return mesh;
    };
    add(RADIUS - 0.4, RADIUS + 0.4, 0, Math.PI * 2, '#b4b1a8', 0);
    add(RADIUS - 0.34, RADIUS + 0.34, 0, Math.PI * 2, '#ffffff', 0.01);
    const wide = (Math.PI * 2) / 48;
    for (let n = 0; n < 48; n++)
      this.pieces.push(
        add(RADIUS - 0.31, RADIUS + 0.31, n * wide, wide * 1.02, RAINBOW[Math.floor(n / 4)]!, 0.02),
      );
    this.truck = new PaintTruck(kit);
    this.truck.scale.setScalar(1.1);
    scene.add(new HemisphereLight('#ffffff', '#d8d2c4', 2), flat, this.truck);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.86) / 4.6, (floor - height * 0.05) / 4);
    const far = height / 2 / (room * half);
    camera.position.set(0, far * 0.62, far * 0.78);
    camera.lookAt(0, 0.2, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 1.5 - floor, width, height);
  }

  protected update(dt: number, t: number) {
    const { calm, truck, pieces } = this;
    const { share, washes } = calm ? { share: 0.7, washes: false } : roundAt(t);
    const turn = share * Math.PI * 2;
    truck.position.set(Math.cos(turn) * RADIUS, 0.03, -Math.sin(turn) * RADIUS);
    truck.rotation.y = turn + Math.PI / 2;
    const color = washes ? '#ffffff' : RAINBOW[Math.floor(share * RAINBOW.length)]!;
    truck.dip(color, calm ? 1 : Math.min(1, dt * 8));
    truck.pose({ rolled: (t / ROUND_SECONDS) * Math.PI * 2 * RADIUS, t, mood: 'drive', calm });
    pieces.forEach((piece, n) => (piece.visible = n / pieces.length < share !== washes));
  }

  override dispose() {
    super.dispose();
    this.truck.free();
    this.scene.traverse((one) => {
      if (one instanceof Mesh && one.material instanceof MeshBasicMaterial) {
        one.material.dispose();
        one.geometry.dispose();
      }
    });
    this.kit.dispose();
  }
}
