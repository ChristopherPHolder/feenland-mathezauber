import {
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  type MeshStandardMaterial,
  type Scene,
  Vector3,
} from 'three';
import { approach, clamp01, smooth } from '../../shared/three/motion';
import { ParticleShape, type ParticleSystem } from '../../shared/three/particles';
import type { Kit } from '../../shared/three/toy-kit';
import type { WhalePlace } from './dive-layout';

/** How far behind the rope she swims: in front of the sun's rays and the shoal. */
export const WHALE_Z = -4;
/** She is this long from the nose to the tail, before she is scaled. */
const LONG = 4.6;
const NOSE = -2.2;
/** Her song goes on this long, in seconds. */
const SONG = 2.6;

export interface WhaleFrame {
  /** Her place now, in units of the world. */
  readonly place: WhalePlace;
  /** The bubble has popped. */
  readonly popped: boolean;
  /** She swims home. */
  readonly home: boolean;
  /** The colour of the water round her. */
  readonly water: Color;
}

/**
 * Wanda, the whale who brings the bubble. She comes nearer as the time runs out, out of the blue
 * and with a bubble that grows on her nose. When it pops she sings, and later swims home again.
 */
export class DiveWhale {
  private readonly root = new Group();
  private readonly turning = new Group();
  private readonly tail = new Group();
  private readonly fin = new Group();
  private readonly skin: MeshStandardMaterial;
  private readonly bubble: Group;
  private readonly film: MeshStandardMaterial;
  private readonly shine = new MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  private turn = 0;
  private poppedAt = -10;
  private was = false;
  private due = 0;

  constructor(
    kit: Kit,
    scene: Scene,
    private readonly fx: ParticleSystem,
  ) {
    // Her own paint, so that she can come out of the blue without touching the others.
    this.skin = kit.painted.clone();
    const [body, tail, fin] = [buildBody(kit), buildTail(kit), buildFin(kit)];
    for (const part of [body, tail, fin]) part.material = this.skin;
    this.tail.add(tail);
    this.tail.position.set(1.55, 0.12, 0);
    this.fin.add(fin);
    this.fin.position.set(-0.55, -0.45, 0.82);
    this.turning.add(body, this.tail, this.fin);

    this.film = kit.mat('#d8f6ff', { roughness: 0.05 }).clone();
    this.film.transparent = true;
    this.film.opacity = 0.42;
    this.film.depthWrite = false;
    this.film.emissive.set('#5fb6d8');
    this.film.emissiveIntensity = 0.5;
    const ball = new Mesh(kit.ball, this.film);
    const glint = new Mesh(kit.smallBall, this.shine);
    glint.scale.set(0.2, 0.13, 0.05);
    glint.position.set(-0.36, 0.5, 0.75);
    glint.rotation.z = 0.6;
    this.bubble = new Group();
    this.bubble.add(ball, glint);
    this.root.add(this.turning);
    this.root.visible = this.bubble.visible = false;
    scene.add(this.root, this.bubble);
  }

  /** Where the bubble's middle is: it pops there. */
  readonly tip = new Vector3();

  /** Draws her for this moment. True in the moment the bubble pops. */
  update({ place, popped, home, water }: WhaleFrame, dt: number, t: number, calm: boolean) {
    const { root, turning, tail, fin, skin, bubble, tip } = this;
    const pops = popped && !this.was && root.visible;
    if (pops) this.poppedAt = t;
    this.was = popped;
    root.visible = !!place.long;
    bubble.visible = root.visible && !popped && !home;
    if (!root.visible) return false;

    const size = place.long / LONG;
    const beat = calm ? 0 : t;
    const bob = calm ? 0 : Math.sin(t * 0.9) * 0.06 * size;
    this.turn = calm ? (home ? 1 : 0) : approach(this.turn, home ? 1 : 0, 5, dt);
    root.position.set(place.x - NOSE * size, place.y + bob, WHALE_Z);
    root.scale.setScalar(size);
    turning.rotation.y = smooth(this.turn) * Math.PI;
    const sings = popped && !calm ? clamp01((SONG - (t - this.poppedAt)) / 0.5) : 0;
    turning.rotation.z = Math.sin(beat * 0.9 + 1) * 0.03 - 0.12 * sings;
    tail.rotation.z = Math.sin(beat * (home ? 7 : 1.9)) * 0.22;
    fin.rotation.x = 0.35 + Math.sin(beat * 1.9 + 0.8) * 0.2;

    // Far away she is hardly more than a shadow in the water.
    skin.color.setScalar(0.45 + 0.55 * place.near);
    skin.emissive.copy(water).multiplyScalar(0.55 * (1 - place.near));

    const breath = calm ? 0 : Math.sin(t * 2.6) * 0.03;
    tip.set(place.x - place.bubble * 0.92, place.y + bob - 0.02 * size, WHALE_Z + 1.2);
    bubble.position.copy(tip);
    bubble.scale.set(
      place.bubble * (1 + breath),
      place.bubble * (1 - breath),
      Math.max(0.01, place.bubble),
    );
    if (sings > 0.1) this.sing(dt, size);
    return pops;
  }

  /** Notes and air out of the hole on top of her head. */
  private sing(dt: number, size: number) {
    this.due += dt * 7;
    while (this.due > 1) {
      this.due -= 1;
      const { x, y } = this.root.position;
      const note = Math.random() < 0.6;
      const spec = this.fx.spec.reset();
      spec.shape = note ? ParticleShape.Note : ParticleShape.Disc;
      spec.life = 1.7;
      spec.size = size * (note ? 0.55 : 0.3);
      spec.cover = note ? 1 : 0.4;
      spec.alpha = note ? 1 : 0.6;
      spec.swell = 0.3;
      spec.curl = 0.5;
      spec.curlRate = 0.8;
      spec.fall = -0.5;
      spec.color.set(note ? (Math.random() < 0.5 ? '#fff2a8' : '#ffd0e6') : '#d8f6ff');
      this.fx.emit(
        x - size * (0.7 + Math.random() * 0.3),
        y + size * 0.95,
        1,
        (Math.random() - 0.7) * 1.4,
        0.8 + Math.random() * 0.8,
        0,
      );
    }
  }

  dispose() {
    this.skin.dispose();
    this.film.dispose();
    this.shine.dispose();
  }
}

const BLUE = '#4f8fd0';
const DARK = '#3a73b4';
const PALE = '#e8f4ff';

/** Big and round, the nose at x -2.2, with a pale furrowed belly and a smile. */
function buildBody(kit: Kit): Mesh {
  return kit.bake('whale body', () => {
    const parts = new Group();
    const blue = kit.mat(BLUE);
    const pale = kit.mat(PALE);
    const line = kit.mat('#a9c9e8');
    parts.add(
      kit.blob(blue, 1.55, 0.92, 0.95, -0.62, 0.05, 0),
      kit.blob(blue, 1.35, 0.62, 0.66, 0.55, 0.12, 0),
      kit.blob(pale, 1.42, 0.66, 0.92, -0.68, -0.26, 0.04),
      kit.blob(blue, 0.26, 0.2, 0.09, 0.75, 0.72, 0),
      kit.blob(kit.mat(DARK), 0.2, 0.06, 0.16, -0.85, 0.94, 0),
    );
    // Furrows along the belly.
    for (const [y, x0, x1] of [
      [-0.42, -1.75, 0.05],
      [-0.57, -1.55, -0.1],
      [-0.72, -1.25, -0.3],
    ] as const) {
      const at = (x: number) => {
        const [u, v] = [(x + 0.68) / 1.42, (y + 0.26) / 0.66];
        return new Vector3(x, y, 0.92 * Math.sqrt(Math.max(0, 1 - u * u - v * v)) + 0.04);
      };
      for (let n = 0; n < 6; n++) {
        const step = (x1 - x0) / 6;
        parts.add(kit.rod(line, at(x0 + step * n), at(x0 + step * (n + 1)), 0.022));
      }
    }
    // A big kind eye with its glint, a rosy cheek and the smile.
    parts.add(
      kit.blob(kit.mat('#ffffff'), 0.17, 0.19, 0.08, -1.3, 0.1, 0.84),
      kit.blob(kit.mat('#1c2440'), 0.12, 0.145, 0.07, -1.32, 0.09, 0.88),
      kit.blob(kit.mat('#ffffff'), 0.04, 0.045, 0.03, -1.36, 0.15, 0.945),
      kit.blob(kit.mat('#ffb3c8'), 0.15, 0.09, 0.05, -1.12, -0.17, 0.88),
    );
    const smile = kit.mat('#274f80');
    const points = [
      new Vector3(-1.98, -0.02, 0.48),
      new Vector3(-1.8, -0.13, 0.65),
      new Vector3(-1.58, -0.16, 0.8),
      new Vector3(-1.38, -0.12, 0.88),
      new Vector3(-1.26, -0.03, 0.91),
    ];
    points.slice(1).forEach((to, n) => parts.add(kit.rod(smile, points[n]!, to, 0.028)));
    return parts;
  });
}
function buildTail(kit: Kit): Mesh {
  return kit.bake('whale tail', () => {
    const parts = new Group();
    const blue = kit.mat(BLUE);
    const dark = kit.mat(DARK);
    parts.add(kit.blob(blue, 0.62, 0.2, 0.24, 0.3, 0.14, 0));
    for (const side of [-1, 1]) {
      const fluke = kit.blob(dark, 0.42, 0.13, 0.2, 0.98, 0.32 + side * 0.24, side * 0.12);
      fluke.rotation.z = side * 0.75;
      parts.add(fluke);
    }
    return parts;
  });
}
function buildFin(kit: Kit): Mesh {
  return kit.bake('whale fin', () => {
    const parts = new Group();
    const fin = kit.blob(kit.mat(DARK), 0.24, 0.52, 0.08, 0.2, -0.38, 0.06);
    fin.rotation.z = 0.55;
    parts.add(fin);
    return parts;
  });
}
