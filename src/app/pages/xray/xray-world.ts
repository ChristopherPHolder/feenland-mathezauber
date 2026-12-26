import {
  Color,
  CylinderGeometry,
  Group,
  HemisphereLight,
  type Mesh,
  Mesh as Solid,
  MeshBasicMaterial,
  MeshStandardMaterial,
} from 'three';
import { made, solid } from '../../shared/bits/bits-solid';
import { roundRect } from '../../shared/three/heap';
import { aimFarCamera } from '../../shared/three/far-camera';
import { LightPool } from '../../shared/three/light-pool';
import { approach } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { followGone } from '../../shared/three/time-gone';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import type { XrayFrame } from './xray-frame';
import { FLOOR, toScreen, xrayLayout, type XrayLayout } from './xray-layout';
import { ROOM } from './xray-looks';
import { roomDark, wallLight } from './xray-sleepy';
import { chartBits, cloudBits, lampBits, plantBits, shelfBits, windowBits } from './xray-room';

/** What the room has to know: the patient itself is drawn over it, sharp to the pixel. */
export type XrayState = Pick<XrayFrame, 'near' | 'mood' | 'tired' | 'sleepy' | 'light'> & {
  readonly timed: boolean;
};

/** So many units of the patient's sheet are one unit of the room. */
const SHEET = 10;
const PITCH = 0.2;
const DISTANCE = 60;
const WALL = -5.5;
const CONFETTI = ['#ffc21a', '#e7609c', '#8b5cd6', '#5fc6e8', '#8fd05a'];

/**
 * The clinic behind the patient: a room with a window, a shelf and a round podium. The same few lines
 * (`xrayLayout`) say where the podium and the feet of the patient are.
 */
export class XrayWorld extends Stage implements StateWorld<XrayState> {
  private readonly kit = new Kit();
  private readonly room = new Group();
  private readonly cloud: Mesh;
  private readonly lamp: Mesh;
  private readonly plant: Mesh;
  private readonly shade: MeshBasicMaterial;
  private readonly glow: MeshBasicMaterial;
  private readonly wall = new MeshStandardMaterial({ color: ROOM.wall, roughness: 0.95 });
  private readonly wallGoal = new Color(ROOM.wall);
  private readonly spray = new ParticleSystem({ capacity: 220 });
  private readonly sky = new HemisphereLight('#ffffff', '#e9d3b4', 1.7);
  /** The light of the doctor on the wall: the more tired it is, the smaller. */
  private readonly pool = new LightPool({ dark: '#0c2a3a', warm: '#ffe38a', soft: 0.6 });
  private readonly lit = { x: 0, y: 0 };
  private at?: XrayLayout;
  private sleepy = 0;
  private state?: XrayState;
  private sized = false;
  private needs = '';
  private bright = 1;
  private nextBits = 0;
  /** Half of what is to be seen, and how far up. */
  private half = 6;
  private high = 11;
  private around3: { readonly cloudAt: number } = { cloudAt: 0 };

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: ROOM.wall, toneMapping: 'neutral', shadows: true });
    const { scene, sun, fill, kit } = this;
    sun.position.set(-7, 16, 13);
    sun.intensity = 1.9;
    sun.color.set('#fff3dc');
    fill.intensity = 0.5;
    Object.assign(sun.shadow.camera, {
      left: -16,
      right: 16,
      top: 16,
      bottom: -10,
      near: 1,
      far: 60,
    });
    sun.shadow.bias = -0.0015;
    sun.shadow.normalBias = 0.03;
    this.shade = new MeshBasicMaterial({
      color: '#1d4a50',
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      toneMapped: false,
    });
    this.glow = new MeshBasicMaterial({ color: '#fff3b8', toneMapped: false });
    this.cloud = made(kit, 'cloud', () => cloudBits);
    this.lamp = made(kit, 'lamp', () => lampBits);
    this.plant = made(kit, 'plant', () => plantBits, true);
    scene.add(this.sky, this.room, this.spray, this.pool);
  }

  protected override layout() {
    this.sized = true;
    if (this.state) this.build(this.state);
  }
  setState(state: XrayState) {
    this.state = state;
    if (this.sized && this.needs !== keyOf(state)) this.build(state);
  }

  private slab(color: string, w: number, h: number, thick: number, r: number): Mesh {
    const key = `slab ${color} ${w.toFixed(2)} ${h.toFixed(2)} ${thick} ${r}`;
    const mesh = this.kit.bake(key, () => {
      const one = new Solid(solid(roundRect(w, h, r), thick, 0.04), this.kit.mat(color));
      return new Group().add(one);
    });
    mesh.receiveShadow = true;
    return mesh;
  }

  private build(state: XrayState) {
    const { width, height, kit, room, around, cloud, lamp, plant } = this;
    this.needs = keyOf(state);
    const at = xrayLayout(width, height, state);
    this.at = at;
    this.pool.around = around;
    const scale = at.scale * SHEET;
    const cx = at.left + 60 * at.scale;
    const cy = at.top + FLOOR * at.scale;
    aimFarCamera(
      this.camera,
      { width, height, scale, cx, cy },
      { pitch: PITCH, distance: DISTANCE },
    );
    const half = (this.half = width / 2 / scale);
    this.high = cy / scale;
    // The room goes on beyond the scene, behind the header and the controls.
    const wide = ((width + around.left + around.right) / scale) * 1.3 + 8;
    const tall = ((height + around.top + around.bottom) / scale) * 1.4 + 14;

    room.clear();
    const wall = new Solid(kit.plane, this.wall);
    wall.scale.set(wide, tall * 2, 1);
    wall.position.set(0, 0, WALL);
    wall.receiveShadow = true;
    const low = this.slab(ROOM.low, Math.ceil(wide), 3.4, 0.16, 0.02);
    low.position.set(0, 1.7, WALL);
    const rail = this.slab(ROOM.trim, Math.ceil(wide), 0.32, 0.34, 0.1);
    rail.position.set(0, 3.45, WALL);
    const skirt = this.slab('#fffdf6', Math.ceil(wide), 0.44, 0.3, 0.08);
    skirt.position.set(0, 0.2, WALL);
    const floor = kit.bake(`floor ${Math.ceil(wide)} ${Math.ceil(tall)}`, () => {
      const all = new Group();
      const deep = Math.ceil(tall) * 2;
      const plain = new Solid(kit.plane, kit.mat(ROOM.floor));
      plain.scale.set(Math.ceil(wide), deep, 1);
      all.add(plain);
      const size = 2.4;
      const across = Math.ceil(wide / size / 2);
      for (let x = -across; x <= across; x++)
        for (let y = 0; y < Math.min(12, deep / size); y++) {
          if ((x + y) % 2) continue;
          const tile = new Solid(kit.plane, kit.mat(ROOM.tile));
          tile.scale.set(size, size, 1);
          tile.position.set(x * size, deep / 2 - (y + 0.5) * size, 0.01);
          all.add(tile);
        }
      return all;
    });
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -0.62, WALL + Math.ceil(tall));
    floor.receiveShadow = true;

    // The podium, with a rounded edge of its own colour.
    const round = (color: string, radius: number, high: number, y: number) => {
      const shape = kit.shape(`round ${radius}`, () => new CylinderGeometry(radius, radius, high, 72)); // prettier-ignore
      const mesh = new Solid(shape, kit.mat(color));
      mesh.position.y = y;
      return mesh;
    };
    const ring = round(ROOM.ring, 5.75, 0.36, -0.44);
    const top = round(ROOM.podium, 5.4, 0.34, -0.17);
    for (const one of [ring, top]) {
      one.receiveShadow = true;
      one.castShadow = true;
    }
    const shadow = new Solid(kit.disc, this.shade);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(4.3, 1.5, 1);
    shadow.position.set(0, 0.012, 0.1);
    room.add(wall, low, rail, skirt, floor, ring, top, shadow);

    // What hangs on the wall hangs where the patient does not stand; if there is no room, half behind.
    const hang = (mesh: Mesh, x: number, y: number, size: number, z = 0.02) => {
      mesh.scale.setScalar(size);
      mesh.position.set(x, y, WALL + z);
      room.add(mesh);
      return mesh;
    };
    const size = Math.min(1.5, Math.max(0.95, half / 7));
    const up = Math.max(7.4, Math.min(9.6, this.high * 0.76));
    const side = Math.max(4.6, half - 2.5 * size);
    const window = made(kit, 'window', () => windowBits, true);
    hang(window, -side, up, size);
    this.around3 = { cloudAt: -side };
    hang(cloud, -side, up + 0.75 * size, size, 0.1);
    hang(
      made(kit, 'shelf', () => shelfBits, true),
      side,
      up - 0.6,
      size,
    );
    hang(lamp, 0, Math.max(this.high + 0.4, 11.6), 1.2, 3);
    if (half > 11)
      hang(
        made(kit, 'chart', () => chartBits, true),
        side - 5.4 * size,
        up,
        size,
      );
    if (half > 8.4) {
      plant.scale.setScalar(1.5);
      plant.position.set(Math.min(half - 1.6, 11.5), -0.6, -3.2);
      room.add(plant);
    }
  }

  protected update(dt: number, t: number) {
    const { state, calm, cloud, plant, lamp, spray } = this;
    if (!state) return;
    // The room is a little darker while the doctor sleeps.
    this.bright = calm
      ? state.tired
        ? 0.72
        : 1
      : approach(this.bright, state.tired ? 0.72 : 1, 3, dt);
    this.sun.intensity = 1.9 * this.bright;
    this.sky.intensity = 1.7 * this.bright;
    this.wall.color.copy(this.wallGoal);
    this.evening(state, dt, t);
    if (!calm) {
      cloud.position.x = this.around3.cloudAt + Math.sin(t * 0.16) * 0.8 * cloud.scale.x;
      plant.rotation.z = Math.sin(t * 0.9) * 0.025;
      lamp.rotation.z = Math.sin(t * 0.7) * 0.02;
    }
    if (state.mood === 'party' && !calm && t > this.nextBits) {
      this.nextBits = t + 0.06;
      const spec = spray.spec.reset();
      spec.shape = ParticleShape.Crumb;
      spec.cover = 1;
      spec.life = 3.4;
      spec.size = 0.32;
      spec.fall = 1.1;
      spec.drag = 0.6;
      spec.curl = 0.8;
      spec.curlRate = 1.3;
      spec.color.set(CONFETTI[Math.floor(Math.random() * CONFETTI.length)]!);
      const x = (Math.random() - 0.5) * Math.min(26, this.half * 2);
      spray.emit(x, this.high + 0.6, -2, (Math.random() - 0.5) * 0.6, -1.6, 0.3);
    }
    spray.update(dt);
  }

  /** The room gets dark round the light of the tired doctor. The patient is drawn over it. */
  private evening({ sleepy: goal, light }: XrayState, dt: number, t: number) {
    const { at, pool, lit, calm } = this;
    this.sleepy = followGone(this.sleepy, goal, dt, calm);
    const { sleepy } = this;
    if (!at) return;
    const [x, y] = toScreen(at, light.at);
    const fresh = calm || !pool.visible;
    lit.x = fresh ? x : approach(lit.x, x, 9, dt);
    lit.y = fresh ? y : approach(lit.y, y, 9, dt);
    const breath = calm ? 1 : 1 + Math.sin(t * 2.2) * 0.02;
    pool.light(0, lit.x, lit.y, Math.hypot(at.width, at.height) * wallLight(sleepy) * breath);
    pool.shine(roomDark(sleepy) * 1.15, Math.min(0.3, sleepy * 2));
  }

  override dispose() {
    super.dispose();
    this.spray.dispose();
    this.pool.geometry.dispose();
    this.pool.material.dispose();
    this.shade.dispose();
    this.glow.dispose();
    this.wall.dispose();
    this.kit.dispose();
  }
}
const keyOf = ({ near, timed }: XrayState) => `${near} ${timed}`;
