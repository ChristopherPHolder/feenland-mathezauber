import {
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';
import { clamp01, easeOutBack } from '../../shared/three/motion';
import type { Kit } from '../../shared/three/toy-kit';

const CORN = 46;
/** This many are thrown before the time is over; the rest when it is. */
const EARLY = 12;
/** From this share of the time on, the first popcorn flies. */
const THROWS = 0.72;
const FLY = 0.85;
const DOWN = 0.45;
const BUBBLES = 7;

/** Repeatable numbers between 0 and 1, so the popcorn lies the same way each time. */
const lot = (n: number) => {
  const x = Math.sin(n * 91.7 + 3.1) * 43758.5453;
  return x - Math.floor(x);
};

/** What somebody bored thinks: a yawn, dots, a growl. */
function bubbleTexture(kind: number): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d')!;
  c.lineCap = c.lineJoin = 'round';
  c.fillStyle = '#ffffff';
  c.strokeStyle = '#6d1730';
  c.lineWidth = 6;
  c.beginPath();
  c.ellipse(64, 52, 56, 42, 0, 2.05, 1.6 + Math.PI * 2);
  c.lineTo(52, 122);
  c.closePath();
  c.fill();
  c.stroke();
  c.beginPath();
  c.lineWidth = 9;
  if (kind === 0) {
    c.moveTo(32, 34);
    c.lineTo(58, 34);
    c.lineTo(32, 70);
    c.lineTo(58, 70);
    c.moveTo(74, 42);
    c.lineTo(94, 42);
    c.lineTo(74, 66);
    c.lineTo(94, 66);
    c.stroke();
  } else if (kind === 1) {
    c.fillStyle = '#6d1730';
    for (const x of [36, 64, 92]) {
      c.beginPath();
      c.arc(x, 53, 8, 0, Math.PI * 2);
      c.fill();
    }
  } else {
    c.moveTo(24, 56);
    for (const [x, y] of [
      [36, 34],
      [48, 68],
      [60, 34],
      [72, 68],
      [84, 34],
      [100, 60],
    ])
      c.lineTo(x, y);
    c.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function planeGeometry(): BufferGeometry {
  const geometry = new BufferGeometry();
  // Two wings and a keel, nose to +x.
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(
      [
        0.6, 0, 0, -0.5, 0.08, 0.36, -0.42, 0, 0.03, 0.6, 0, 0, -0.42, 0, -0.03, -0.5, 0.08, -0.36,
        0.6, 0, 0, -0.42, 0, 0, -0.46, -0.2, 0,
      ],
      3,
    ),
  );
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * What a bored audience does: bubbles come up over the heads, a paper plane sails over the stage,
 * popcorn flies, and when the patience is over, a whole rain of it. The popcorn stays on the
 * boards until the story is solved.
 */
export class Crowd extends Group {
  private readonly corn: InstancedMesh;
  private readonly at: Float32Array = new Float32Array(CORN).fill(-1);
  private readonly bubbles: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  private readonly textures = [0, 1, 2].map(bubbleTexture);
  private readonly card = new PlaneGeometry(1, 1);
  private readonly paper = planeGeometry();
  private readonly sheet = new MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.8,
    side: DoubleSide,
  });
  private readonly plane = new Mesh(this.paper, this.sheet);
  private readonly dummy = new Object3D();
  private swept = 0;

  constructor(kit: Kit) {
    super();
    const flake = kit.bake('popcorn', () => {
      const group = new Group();
      const cream = kit.mat('#fff6dc');
      for (const [x, y, z, r] of [
        [0, 0, 0, 0.6],
        [0.5, 0.2, 0.1, 0.5],
        [-0.45, 0.25, 0.15, 0.52],
        [0.05, 0.55, -0.1, 0.55],
        [0.1, 0.1, 0.5, 0.45],
      ]) {
        const puff = new Mesh(kit.smallBall, cream);
        puff.scale.setScalar(r);
        puff.position.set(x, y, z);
        group.add(puff);
      }
      group.add(kit.blob(kit.mat('#f2b544'), 0.3, 0.2, 0.3, 0, -0.42, 0.2));
      return group;
    });
    this.corn = new InstancedMesh(flake.geometry, kit.painted, CORN);
    this.corn.frustumCulled = false;
    this.corn.castShadow = true;
    this.corn.visible = false;
    for (let n = 0; n < BUBBLES; n++) {
      const bubble = new Mesh(
        this.card,
        new MeshBasicMaterial({
          map: this.textures[n % 3]!,
          transparent: true,
          depthTest: false,
          toneMapped: false,
        }),
      );
      bubble.renderOrder = 20;
      bubble.visible = false;
      this.bubbles.push(bubble);
    }
    this.plane.visible = false;
    this.add(this.corn, this.plane, ...this.bubbles);
  }

  /**
   * `gone` is the share of the patience that is used up (1: over), 0 without a timer or once the
   * story is solved; `heads` are the places of the audience. On a `tight` picture the heads are
   * right before the stage, so only those at the sides think aloud, and low.
   */
  play(
    dt: number,
    t: number,
    gone: number,
    heads: readonly Object3D[],
    tight: boolean,
    calm: boolean,
  ) {
    this.throwCorn(dt, t, gone, calm);
    this.think(t, gone, heads, tight, calm);
    // The first plane after half the time, then one after the other.
    const turn = calm || gone < 0.45 ? 1 : ((t * 0.3) % 1) / 0.62;
    this.plane.visible = turn < 1;
    if (turn < 1) {
      const away = Math.floor(t * 0.3) % 2 ? -1 : 1;
      this.plane.position.set(
        away * (-6.4 + turn * 13),
        0.7 + Math.sin(turn * Math.PI) * 2.1 + Math.sin(turn * 15) * 0.1,
        2.4,
      );
      this.plane.rotation.set(
        0.55 + Math.sin(turn * 11) * 0.3,
        away > 0 ? 0 : Math.PI,
        Math.cos(turn * Math.PI) * 0.4 * away,
      );
    }
  }

  private throwCorn(dt: number, t: number, gone: number, calm: boolean) {
    const { corn, at, dummy } = this;
    const lying = gone >= THROWS;
    // Solved: the boards are swept, all of it flies off to the sides.
    this.swept = lying ? 0 : calm ? 1 : Math.min(1, this.swept + dt / 0.6);
    if (this.swept >= 1) {
      if (corn.visible) at.fill(-1);
      corn.visible = false;
      return;
    }
    corn.visible = true;
    for (let n = 0; n < CORN; n++) {
      const due = n < EARLY ? gone >= THROWS + (n / EARLY) * (0.98 - THROWS) : gone >= 1;
      if (due && at[n]! < 0) at[n] = calm ? t - 9 : t + (n < EARLY ? 0 : lot(n + 7) * DOWN);
      const k = at[n]! < 0 ? 0 : clamp01((t - at[n]!) / FLY);
      const size = k <= 0 ? 0 : 0.11 + lot(n + 60) * 0.05;
      const side = (lot(n) - 0.5) * 8.6;
      const from = side * 0.8 + (lot(n + 20) - 0.5) * 3;
      const deep = 0.95 + lot(n + 40) * 0.65;
      // After it lands, it hops once.
      const hop = clamp01((t - at[n]! - FLY) / 0.25);
      const off = this.swept * this.swept * 7 * Math.sign(side || 1);
      dummy.position.set(
        from + (side - from) * k + off,
        size * 0.5 + Math.sin(k * Math.PI) * (2.6 + lot(n + 80)) + Math.sin(hop * Math.PI) * 0.16,
        4.6 + (deep - 4.6) * k,
      );
      const spin = k < 1 ? t * 9 : 0;
      dummy.rotation.set(lot(n + 3) * 6 + spin, lot(n + 5) * 6, spin + off);
      dummy.scale.setScalar(Math.max(0.0001, size * (1 - this.swept)));
      dummy.updateMatrix();
      corn.setMatrixAt(n, dummy.matrix);
    }
    corn.instanceMatrix.needsUpdate = true;
  }

  private think(
    t: number,
    gone: number,
    heads: readonly Object3D[],
    tight: boolean,
    calm: boolean,
  ) {
    this.bubbles.forEach((bubble, n) => {
      const head = heads[n];
      // One after the other they start; at the end everybody thinks something at once.
      const starts = 0.3 + ((n * 3) % BUBBLES) * 0.09;
      const beat = (t * (0.28 + gone * 0.3) + n * 0.37) % 1;
      const aside = !tight || Math.abs(n - 3) > 1;
      const on = !!head && aside && gone >= starts && (calm || gone >= 1 || beat < 0.62);
      bubble.visible = on;
      if (!on) return;
      const grown = calm || gone >= 1 ? 1 : easeOutBack(beat / 0.14);
      const up = tight ? 0.62 : 0.92;
      bubble.position.set(head.position.x + 0.46, head.position.y + up, head.position.z + 0.1);
      bubble.scale.setScalar(Math.max(0.001, (tight ? 0.58 : 0.72) * grown));
      const mood = gone >= 0.8 ? 2 : n % 2;
      const map = this.textures[mood]!;
      if (bubble.material.map !== map) bubble.material.map = map;
      if (!calm) bubble.rotation.z = Math.sin(t * (gone >= 1 ? 17 : 3) + n) * 0.08;
    });
  }

  override dispose() {
    super.dispose();
    for (const texture of this.textures) texture.dispose();
    for (const { material } of this.bubbles) material.dispose();
    this.card.dispose();
    this.paper.dispose();
    this.sheet.dispose();
    this.corn.dispose();
  }
}
