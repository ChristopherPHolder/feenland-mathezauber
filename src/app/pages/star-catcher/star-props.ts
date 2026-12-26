import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Points,
  PointsMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  type Texture,
} from 'three';
import { TextLabel } from '../../shared/three/labels';
import { clamp01 } from '../../shared/three/motion';
import type { StarFrame } from './star-frame';

/** What the props need to know of the bridge, in world units. */
export interface BridgeSize {
  readonly length: number;
  readonly thick: number;
  readonly postH: number;
  /** How tall Nova is; the frog is measured against her. */
  readonly nova: number;
  /** The x that shows something at (y, z) straight above or below a spot of the bridge. */
  readonly alignX: (x: number, y: number, z: number) => number;
}

/** How long a hop takes and how high it goes, as a share of its length. */
const HOP = 0.7;
const FLAKES = 70;
/** The frog sits a little in front of the walkway's middle, clear of the posts. */
const FROG_Z = 0.06;

/**
 * What makes a special bridge look special: fog where a piece goes on, ice and snow on the half
 * below zero, and the frog with the number it sits on. Each shows only on its own bridge.
 */
export class StarProps {
  readonly root = new Group();
  private readonly fog = new Group();
  private readonly ice = new Group();
  private readonly frog = new Group();
  private readonly frogBody = new Group();
  private readonly sign: TextLabel;
  private readonly signSprite: Sprite;
  private readonly flakes: Points;
  private readonly slab: Mesh;
  private readonly lit: MeshStandardMaterial;
  private readonly unlit: MeshStandardMaterial;
  private readonly icicles: Mesh[] = [];
  private readonly ends: Mesh[] = [];
  private readonly clouds: Sprite[] = [];
  /** The parts of the bridge from 0 to 1, lit once a fraction is caught. */
  private readonly slabs: Mesh[] = [];
  private size?: BridgeSize;
  private look: StarFrame['look'];
  /** The frog's hop: where from, where to (0 to 1 along the bridge) and since when. */
  private from = 0.5;
  private to = 0.5;
  private hopAt = -10;
  private elapsed = 0;

  constructor(soft: Texture, stone: MeshStandardMaterial) {
    // The bridge goes on past both ends, into the fog.
    const box = new BoxGeometry(1, 1, 0.8);
    for (const side of [-1, 1]) {
      const more = new Mesh(box, stone);
      more.userData['side'] = side;
      this.ends.push(more);
      this.fog.add(more);
      for (const [dx, y, size, opacity] of [
        [0.72, 0.1, 1.9, 0.9],
        [1.1, 0.5, 2.3, 0.95],
        [1.1, -0.5, 2.2, 0.95],
      ]) {
        const cloud = new Sprite(
          new SpriteMaterial({
            map: soft,
            color: '#aab4ee',
            transparent: true,
            opacity,
            depthWrite: false,
            depthTest: false,
          }),
        );
        cloud.renderOrder = 14;
        cloud.userData = { side, dx, y, size };
        this.clouds.push(cloud);
        this.fog.add(cloud);
      }
    }

    // Below zero: a slab of ice on the left half, icicles under it and snow in the air.
    const frozen = new MeshStandardMaterial({
      color: '#f1fbff',
      emissive: '#8fd4ff',
      emissiveIntensity: 0.35,
      roughness: 0.2,
    });
    this.slab = new Mesh(new BoxGeometry(1, 1, 0.84), frozen);
    this.ice.add(this.slab);
    const cone = new ConeGeometry(0.5, 1, 7);
    for (let index = 0; index < 13; index++) {
      const icicle = new Mesh(cone, frozen);
      icicle.rotation.x = Math.PI;
      this.icicles.push(icicle);
      this.ice.add(icicle);
    }
    const spots = new Float32Array(FLAKES * 3);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(spots, 3));
    this.flakes = new Points(
      geometry,
      new PointsMaterial({
        map: soft,
        color: '#ffffff',
        size: 7,
        sizeAttenuation: false,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
    );
    this.flakes.frustumCulled = false;
    this.ice.add(this.flakes);

    const plate = new BoxGeometry(1, 0.05, 0.76);
    this.lit = new MeshStandardMaterial({
      color: '#ffd9f4',
      emissive: '#ff6fcb',
      emissiveIntensity: 0.75,
      roughness: 0.3,
    });
    this.unlit = new MeshStandardMaterial({ color: '#3d4aa0', roughness: 0.6 });
    for (let index = 0; index < 8; index++) {
      const slab = new Mesh(plate, this.lit);
      slab.visible = false;
      this.slabs.push(slab);
      this.root.add(slab);
    }

    // The frog, with its number on its belly.
    const skin = new MeshStandardMaterial({
      color: '#6fd35c',
      roughness: 0.55,
      emissive: '#2b7a2e',
      emissiveIntensity: 0.45,
    });
    const white = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 });
    const dark = new MeshBasicMaterial({ color: '#1b2340' });
    const ball = new SphereGeometry(0.5, 20, 14);
    const part = (
      material: MeshStandardMaterial | MeshBasicMaterial,
      at: readonly [number, number, number],
      scale: readonly [number, number, number],
    ) => {
      const mesh = new Mesh(ball, material);
      mesh.position.set(...at);
      mesh.scale.set(...scale);
      this.frogBody.add(mesh);
    };
    part(skin, [0, 0.36, 0], [0.92, 0.72, 0.7]);
    for (const side of [-1, 1]) {
      part(skin, [side * 0.42, 0.18, 0.02], [0.4, 0.42, 0.55]);
      part(skin, [side * 0.44, 0.05, 0.26], [0.42, 0.1, 0.34]);
      part(skin, [side * 0.22, 0.74, 0.08], [0.32, 0.32, 0.3]);
      part(white, [side * 0.22, 0.77, 0.17], [0.22, 0.24, 0.18]);
      part(dark, [side * 0.21, 0.77, 0.25], [0.11, 0.14, 0.08]);
    }
    this.sign = new TextLabel('', {
      fill: '#f4ffe6',
      border: '#2e7d32',
      ink: '#16321a',
      width: 160,
      height: 120,
      radius: 0.45,
    });
    this.signSprite = new Sprite(
      new SpriteMaterial({ map: this.sign.texture, transparent: true, depthTest: false }),
    );
    this.signSprite.renderOrder = 16;
    this.signSprite.position.set(0, 0.36, 0.42);
    this.signSprite.scale.set(0.88, 0.66, 1);
    this.frogBody.add(this.signSprite);
    this.frog.add(this.frogBody);

    this.root.add(this.fog, this.ice, this.frog);
    this.fog.visible = this.ice.visible = this.frog.visible = false;
  }

  /** The bridge runs on past its ends, so its end towers make way. */
  get goesOn() {
    return this.fog.visible;
  }

  layout(size: BridgeSize) {
    this.size = size;
    const { length, thick, alignX } = size;
    for (const more of this.ends) {
      const side = more.userData['side'] as number;
      more.scale.set(3, thick, 1);
      more.position.set(side * (length / 2 + 2), -thick / 2, -0.39);
    }
    for (const cloud of this.clouds) {
      const { side, dx, y, size: wide } = cloud.userData as Record<string, number>;
      cloud.position.set(alignX(side * (length / 2 + dx), y, 0.2), y, 0.2);
      cloud.scale.set(wide, wide * 0.85, 1);
    }
    const half = length / 2 + 0.5;
    this.slab.scale.set(half, 0.09, 1);
    this.slab.position.set(-half / 2, 0.01, -0.38);
    this.icicles.forEach((icicle, index) => {
      const x = -length / 2 + 0.3 + (index * (length / 2 - 0.45)) / (this.icicles.length - 1);
      const tall = thick * (0.7 + 0.8 * Math.abs(Math.sin(index * 2.3)));
      const y = -thick * 0.1 - tall / 2;
      icicle.scale.set(0.12, tall, 0.12);
      icicle.position.set(alignX(x, y, 0.05), y, 0.05);
    });
    this.frog.scale.setScalar(size.nova * 0.52);
  }

  setFrame(frame: StarFrame, first: boolean) {
    this.look = frame.look;
    this.fog.visible = frame.look === 'piece' || frame.look === 'zoom';
    this.ice.visible = frame.look === 'frost';
    this.cut(frame.parts);
    const had = this.frog.visible;
    this.frog.visible = !!frame.frog;
    if (!frame.frog) return;
    this.sign.update(frame.frog.label);
    if (frame.frog.at === this.to && had) return;
    this.from = had && !first ? this.to : frame.frog.at;
    this.to = frame.frog.at;
    this.hopAt = this.from === this.to ? -10 : this.elapsed;
  }

  /** Cuts the walkway into equal parts, the walked ones glowing. */
  private cut(parts: StarFrame['parts']) {
    const size = this.size;
    this.slabs.forEach((slab, index) => {
      slab.visible = !!parts && !!size && index < parts.cut;
      if (!parts || !size) return;
      const wide = size.length / parts.cut;
      slab.scale.x = wide - 0.1;
      slab.position.set((index + 0.5) * wide - size.length / 2, 0.04, -0.37);
      slab.material = index < parts.lit ? this.lit : this.unlit;
    });
  }

  update(t: number, calm: boolean) {
    this.elapsed = t;
    const size = this.size;
    if (!size) return;
    if (this.ice.visible) this.snow(calm ? 0 : t, size);
    if (this.fog.visible)
      this.clouds.forEach((cloud, index) => {
        const { side, dx } = cloud.userData as Record<string, number>;
        const drift = calm ? 0 : Math.sin(t * 0.5 + index * 1.9) * 0.08;
        cloud.position.x = size.alignX(side * (size.length / 2 + dx) + drift, 0, 0.2);
      });
    if (this.frog.visible) this.hop(t, calm, size);
  }

  private snow(t: number, size: BridgeSize) {
    const spots = this.flakes.geometry.getAttribute('position') as BufferAttribute;
    const tall = 4.2;
    for (let index = 0; index < FLAKES; index++) {
      const seed = index * 0.618034;
      const fall = (seed * 7 + t * (0.09 + (index % 5) * 0.015)) % 1;
      const x = -((seed % 1) * (size.length / 2 + 0.6)) - 0.05;
      spots.setXYZ(
        index,
        x + Math.sin(t * 0.8 + index) * 0.12,
        tall * (1 - fall),
        -0.7 - (index % 3) * 0.4,
      );
    }
    spots.needsUpdate = true;
  }

  private hop(t: number, calm: boolean, size: BridgeSize) {
    const part = calm ? 1 : clamp01((t - this.hopAt) / HOP);
    const at = this.from + (this.to - this.from) * part;
    const far = Math.abs(this.to - this.from) * size.length;
    const y = Math.sin(part * Math.PI) * Math.min(1.6, 0.5 + far * 0.3);
    const x = (at - 0.5) * size.length;
    this.frog.position.set(size.alignX(x, y, FROG_Z), y, FROG_Z);
    // Stretched on the way up, squashed as it lands, breathing while it waits.
    const land = calm ? 0 : Math.max(0, 1 - Math.abs(t - this.hopAt - HOP) / 0.16);
    const air = Math.sin(part * Math.PI) * 0.16;
    const breath = calm ? 0 : Math.sin(t * 3) * 0.02;
    const tall = 1 + air - land * 0.22 + breath;
    this.frogBody.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall));
  }

  dispose() {
    this.sign.texture.dispose();
    this.lit.dispose();
    this.unlit.dispose();
    this.root.traverse((child) => {
      if (child instanceof Mesh || child instanceof Points) {
        child.geometry.dispose();
        (child.material as MeshBasicMaterial).dispose();
      } else if (child instanceof Sprite) child.material.dispose();
    });
  }
}
