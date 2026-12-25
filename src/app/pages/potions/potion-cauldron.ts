import {
  AdditiveBlending,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Matrix4,
  TorusGeometry,
  Vector2,
} from 'three';
import { LiquidMotion, PotionLiquid } from './potion-liquid';
import { mergeStatic } from './potion-merge';

const FLAMES = 5;

/** Height of the potion's surface inside the cauldron. */
export const SURFACE_Y = 1.55;
/** Radius of the potion's surface. */
export const SURFACE_RADIUS = 1.2;
export const BREW_COLOR = '#8a5cc7';

export interface Cauldron {
  readonly group: Group;
  /** The potion: it sloshes, bubbles and takes the colour it is painted. */
  readonly liquid: PotionLiquid;
  /** Five flames under the pot, drawn as two instanced meshes (the tongues and their hearts). */
  readonly flames: { readonly outer: InstancedMesh; readonly inner: InstancedMesh };
}

/** Olli's cauldron: a round iron pot with handles, on three legs over a log fire, full of potion. */
export function buildCauldron(): Cauldron {
  const group = new Group();
  const profile = [
    [0, 0.25],
    [0.7, 0.3],
    [1.15, 0.6],
    [1.38, 1.0],
    [1.3, 1.45],
    [1.2, 1.62],
    [1.3, 1.7],
  ].map(([x, y]) => new Vector2(x, y));
  const iron = new MeshStandardMaterial({
    color: '#2d2a3e',
    metalness: 0.5,
    roughness: 0.55,
    side: DoubleSide,
  });
  const pot = new Mesh(new LatheGeometry(profile, 48), iron);
  pot.castShadow = true;
  const trim = new MeshStandardMaterial({ color: '#4a4560', metalness: 0.6, roughness: 0.4 });
  const rim = new Mesh(new TorusGeometry(1.27, 0.09, 12, 48), trim);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.7;
  // A band round the belly and two ring handles.
  const band = new Mesh(new TorusGeometry(1.37, 0.05, 8, 48), trim);
  band.rotation.x = Math.PI / 2;
  band.position.y = 1.05;
  const handleShape = new TorusGeometry(0.2, 0.045, 8, 20);
  for (const side of [-1, 1]) {
    const handle = new Mesh(handleShape, trim);
    handle.position.set(side * 1.42, 1.3, 0);
    handle.rotation.y = Math.PI / 2;
    group.add(handle);
  }
  const liquid = new PotionLiquid(SURFACE_RADIUS, SURFACE_Y);
  liquid.paint(liquid.material.color.set(BREW_COLOR), 0.75);
  group.add(pot, rim, band, liquid.group);
  const leg = new CylinderGeometry(0.1, 0.07, 0.5);
  for (let index = 0; index < 3; index++) {
    const angle = (index / 3) * Math.PI * 2 + 0.5;
    const mesh = new Mesh(leg, iron);
    mesh.position.set(Math.cos(angle) * 0.75, 0.2, Math.sin(angle) * 0.75);
    group.add(mesh);
  }
  // Two crossed logs under the pot.
  const log = new CylinderGeometry(0.08, 0.09, 1.1, 10);
  const bark = new MeshStandardMaterial({ color: '#6b4226', roughness: 0.9 });
  for (const turn of [0.6, -0.6]) {
    const mesh = new Mesh(log, bark);
    mesh.rotation.set(0, turn, Math.PI / 2);
    mesh.position.y = 0.08;
    group.add(mesh);
  }
  // Each flame: an orange tongue with a hot yellow heart, glowing rather than lit.
  const outer = new MeshBasicMaterial({
    color: '#ff7a1a',
    transparent: true,
    opacity: 0.9,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const inner = new MeshBasicMaterial({ color: '#ffd54a' });
  const flameShape = new ConeGeometry(0.16, 0.5, 10);
  flameShape.translate(0, 0.25, 0);
  const heartShape = new ConeGeometry(0.08, 0.28, 8);
  heartShape.translate(0, 0.14, 0);
  // The pot, legs, trim and logs never move apart: bake them into one mesh per material.
  mergeStatic(group);
  const flames = {
    outer: new InstancedMesh(flameShape, outer, FLAMES),
    inner: new InstancedMesh(heartShape, inner, FLAMES),
  };
  flames.outer.frustumCulled = flames.inner.frustumCulled = false;
  group.add(flames.outer, flames.inner);
  const cauldron = { group, liquid, flames };
  lickFlames(cauldron, 0, true);
  return cauldron;
}

const flameMatrix = new Matrix4();
const flameTurn = new Matrix4();

/** Sets each flame's height and sway. */
function lickFlames(cauldron: Cauldron, t: number, calm: boolean) {
  for (let index = 0; index < FLAMES; index++) {
    const lick = calm ? 0 : Math.sin(t * 11 + index * 1.7) * 0.25 + Math.sin(t * 17 + index) * 0.1;
    const sway = calm ? 0 : Math.sin(t * 7 + index * 2.1) * 0.12;
    flameMatrix
      .makeScale(1 - lick * 0.3, 0.9 + lick, 1 - lick * 0.3)
      .premultiply(flameTurn.makeRotationZ(sway))
      .setPosition((index - 2) * 0.22, 0.02, ((index % 2) - 0.5) * 0.2);
    cauldron.flames.outer.setMatrixAt(index, flameMatrix);
    cauldron.flames.inner.setMatrixAt(index, flameMatrix);
  }
  cauldron.flames.outer.instanceMatrix.needsUpdate = true;
  cauldron.flames.inner.instanceMatrix.needsUpdate = true;
}

/** The potion moves on and the flames lick; under calm motion the flames hold still. */
export function simmer(cauldron: Cauldron, dt: number, t: number, motion: LiquidMotion, fire = 1) {
  cauldron.liquid.update(dt, t, motion);
  // A hotter fire stands higher and wider under the pot.
  for (const flame of [cauldron.flames.outer, cauldron.flames.inner])
    flame.scale.set(1 + (fire - 1) * 0.55, fire, 1 + (fire - 1) * 0.9);
  if (!motion.calm || cauldron.flames.outer.userData['licking'] !== false) {
    lickFlames(cauldron, t, motion.calm);
    cauldron.flames.outer.userData['licking'] = !motion.calm;
  }
}
