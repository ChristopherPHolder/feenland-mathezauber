import { Group, Mesh, MeshBasicMaterial, PMREMGenerator, Sprite, Vector3 } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { BALLOON_COLORS } from './fair-art';
import {
  haloMaterial,
  makeHills,
  makeNight,
  makeRides,
  makeStars,
  makeString,
} from './fair-park-models';
import { FAIR_PARTS, type FairPart } from './fair-things';

export interface ParkState {
  readonly lit: readonly FairPart[];
}

/** Where each part stands on the fairground: across, back to front, and how big. */
export const PLACES: Readonly<Record<FairPart, readonly [number, number, number]>> = {
  slide: [-8, -4.6, 3.9],
  tent: [-4.2, -4.4, 3.7],
  fireworks: [-0.9, -6, 2.6],
  theatre: [1.9, -4.6, 3],
  ferris: [5.4, -4.8, 5.6],
  lanterns: [9.3, -4, 3.7],
  carousel: [-0.7, -0.6, 3.5],
  candy: [-7, 0.9, 2.5],
  gate: [-3.9, 3, 2.9],
  balloons: [3, 1.6, 2.7],
  icecream: [5.9, 2.4, 2.6],
  train: [8.9, 0.8, 2.7],
  swings: [-6.3, -2, 3.1],
  pirate: [2.7, -1.6, 3],
  crystal: [-2.3, -2.6, 2.5],
  teacups: [-0.9, 3, 2.4],
  popcorn: [-5.4, 2.9, 2],
  cans: [6.6, -1, 2.4],
  pretzels: [1.2, 2.9, 2],
  swans: [8, 3.4, 2.4],
};
/** A wide picture looks across the fair, a tall one from higher up at rows further apart. */
const VIEWS = {
  wide: { tilt: (15 * Math.PI) / 180, across: 1, deep: 1, middle: 1.9 },
  tall: { tilt: (27 * Math.PI) / 180, across: 0.8, deep: 2, middle: 1 },
  // A phone on its side: a street of rides.
  flat: { tilt: (9 * Math.PI) / 180, across: 1.75, deep: 0.8, middle: 2 },
} as const;
/** What has to be on the picture: the ground's corners and the highest ride. */
const EDGES: readonly Vector3[] = [
  new Vector3(-9.4, 0, 3.6),
  new Vector3(9.8, 0, 3.6),
  new Vector3(-9.4, 3.9, -4.6),
  new Vector3(5.4, 5.9, -4.8),
  new Vector3(10.9, 3.2, -4),
];

/** The child's whole fair by night, seen from a little hill: what is lit shines and turns. */
export class FairParkWorld extends Stage implements StateWorld<ParkState> {
  private readonly kit = new Kit();
  private readonly halo = haloMaterial();
  private readonly rides = makeRides(this.kit, this.halo);
  private readonly fx = new ParticleSystem({ capacity: 220 });
  private readonly sky = makeNight();
  private readonly stars = makeStars(120, 1, 1);
  private readonly moon = new Group();
  private readonly hills = makeHills(this.kit);
  private readonly lamps = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  private readonly probe = new Vector3();
  /** What lies on the ground and stretches with the rows. */
  private readonly grounds = new Group();
  private lit: readonly FairPart[] | null = null;
  private burstIn = 0.8;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, {
      fov: 24,
      shadows: true,
      shadowSoftness: 3,
      toneMapping: 'neutral',
      background: '#2b2350',
    });
    const { kit, scene } = this;
    this.camera.far = 260;
    this.fill.color.set('#bdb4ff');
    this.fill.intensity = 0.9;
    this.sun.color.set('#ffe2bd');
    this.sun.intensity = 2;
    this.sun.position.set(-7, 15, 12);
    this.sun.shadow.normalBias = 0.04;
    const shade = this.sun.shadow.camera;
    shade.left = shade.bottom = -13;
    shade.right = shade.top = 13;
    shade.far = 50;
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.4;
    studio.dispose();

    const ground = new Mesh(kit.disc, kit.mat('#41587a', { roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.scale.set(60, 32, 1);
    ground.position.set(0, -0.01, 21);
    ground.receiveShadow = true;
    scene.add(ground);
    // A sandy way from the gate past every ride.
    const way = kit.bake('way', () => {
      const group = new Group();
      const sand = kit.mat('#7f719a');
      const points: [number, number][] = [
        [-3.9, 6],
        [-3.9, 3],
        [-3.6, 0.6],
        [-3.4, -1.9],
        [-7.4, -2],
        [2.1, -2.2],
        [2, 0.4],
        [4.6, 0],
        [7.4, -1.4],
      ];
      const links: [number, number][] = [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [3, 5],
        [5, 6],
        [6, 7],
        [7, 8],
      ];
      for (const [a, b] of links) {
        const [from, to] = [points[a], points[b]];
        const steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.4);
        for (let n = 0; n <= steps; n++)
          group.add(
            kit.blob(
              sand,
              0.62,
              0.03,
              0.5,
              from[0] + ((to[0] - from[0]) * n) / steps,
              0,
              from[1] + ((to[1] - from[1]) * n) / steps,
            ),
          );
      }
      return group;
    });
    way.receiveShadow = true;
    this.grounds.add(way);
    scene.add(this.grounds);

    const face = new Mesh(kit.disc, new MeshBasicMaterial({ color: '#fff3cf', toneMapped: false }));
    const shine = new Sprite(this.halo.clone());
    shine.material.color.set('#ffe9b0');
    shine.material.opacity = 0.35;
    shine.scale.setScalar(3.2);
    this.moon.add(shine, face);
    this.sky.renderOrder = -3;
    this.stars.renderOrder = -2;
    this.hills.position.set(0, -0.6, -15);
    this.hills.scale.setScalar(0.75);
    for (const [x, z, turn] of [
      [-6, -2.4, 0.1],
      [3.6, -2.6, -0.1],
    ]) {
      const line = makeString(kit, 'park', 6.4, 0.7, 15);
      line.material = this.lamps as unknown as typeof line.material;
      line.position.set(x, 3.5, z);
      line.rotation.y = turn;
      this.grounds.add(line);
      for (const side of [-1, 1])
        this.grounds.add(
          kit.rod(
            kit.mat('#54478c'),
            new Vector3(x + side * 3.2, 0, z - side * turn * 3.2),
            new Vector3(x + side * 3.2, 3.6, z - side * turn * 3.2),
            0.05,
          ),
        );
    }
    for (const id of FAIR_PARTS) {
      const [x, , size] = PLACES[id];
      const { root } = this.rides.get(id)!;
      root.scale.setScalar(size);
      root.rotation.y = -x * 0.025;
      root.traverse((part) => (part.castShadow = part instanceof Mesh));
      scene.add(root);
    }
    scene.add(this.sky, this.stars, this.moon, this.hills, this.fx);
  }

  setState({ lit }: ParkState) {
    const before = this.lit;
    for (const id of FAIR_PARTS)
      this.rides
        .get(id)!
        .set(lit.includes(id), !!before && lit.includes(id) && !before.includes(id));
    this.lit = lit;
  }

  protected override layout(aspect: number) {
    super.layout(aspect);
    const { camera, probe } = this;
    const { tilt, across, deep, middle } =
      VIEWS[aspect < 1.4 ? 'tall' : aspect > 3 ? 'flat' : 'wide'];
    for (const id of FAIR_PARTS)
      this.rides.get(id)!.root.position.set(PLACES[id][0] * across, 0, PLACES[id][1] * deep);
    this.grounds.scale.set(across, 1, deep);
    let distance = 18;
    const fits = () => {
      camera.position.set(
        0.5 * across,
        middle + Math.sin(tilt) * distance,
        Math.cos(tilt) * distance,
      );
      camera.lookAt(0.5 * across, middle, 0);
      camera.updateMatrixWorld();
      return EDGES.every((edge) => {
        const { x, y } = probe.set(edge.x * across, edge.y, edge.z * deep).project(camera);
        return Math.abs(x) < 0.97 && Math.abs(y) < 0.93;
      });
    };
    while (!fits() && distance < 120) distance *= 1.04;
    // The sky hangs square to the camera, far behind everything.
    const far = 130;
    const high = 2 * Math.tan((camera.fov * Math.PI) / 360) * far;
    const hang = (
      object: { position: Vector3; quaternion: typeof camera.quaternion },
      x: number,
      y: number,
      z: number,
    ) => {
      object.quaternion.copy(camera.quaternion);
      object.position.set(x, y, -z).applyMatrix4(camera.matrixWorld);
    };
    hang(this.sky, 0, 0, far);
    this.sky.scale.set(high * aspect * 1.05, high * 1.05, 1);
    hang(this.stars, 0, high * 0.12, far - 2);
    this.stars.scale.set(high * aspect, high * 0.38, 1);
    this.hills.scale.set(0.75 * Math.max(1, aspect * 0.55), 0.75, 0.75);
    hang(this.moon, high * aspect * -0.1, high * 0.38, far - 4);
    this.moon.scale.setScalar(high * 0.045);
  }

  protected update(dt: number, t: number) {
    const calm = this.calm;
    for (const ride of this.rides.values()) ride.update(dt, t, calm);
    this.fx.update(dt);
    if (calm || !this.lit?.includes('fireworks')) return;
    this.burstIn -= dt;
    if (this.burstIn > 0) return;
    this.burstIn = 1.5;
    const [x, z] = PLACES.fireworks;
    const at = { x: x + (Math.random() - 0.5) * 9, y: 6 + Math.random() * 1.6 };
    const tone = BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)];
    for (let n = 0; n < 30; n++) {
      const spec = this.fx.spec.reset();
      spec.shape = n % 2 ? ParticleShape.Sparkle : ParticleShape.Glow;
      spec.life = 1.2 + (n % 3) * 0.2;
      spec.size = 0.42;
      spec.drag = 2;
      spec.fall = 1;
      spec.color.set(tone);
      const a = (n / 30) * Math.PI * 2;
      const speed = 3.2 + (n % 3);
      this.fx.emit(at.x, at.y, z - 2, Math.cos(a) * speed, Math.sin(a) * speed, 0);
    }
  }

  override dispose() {
    this.scene.environment?.dispose();
    super.dispose();
    for (const ride of this.rides.values()) ride.dispose();
    this.halo.map?.dispose();
    this.halo.dispose();
    this.lamps.dispose();
    this.kit.dispose();
  }
}
