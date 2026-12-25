import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  RingGeometry,
  TorusGeometry,
} from 'three';
import type { Fraction } from './fractions';
import { ball, paint } from '../../shared/three/animals/critter';
import { CLOCK, JUG } from './picnic-vessels';

/** A measure on the blanket: a jug or a clock that fills to its fraction. */
export interface MeasureModel {
  readonly root: Group;
  /** How much of its fraction shows, from 0 to 1. */
  readonly fill: (amount: number) => void;
}

/** A glass lemonade jug that holds one litre, with a ring at every equal part. */
export function buildJug({ n, d }: Fraction): MeasureModel {
  const root = new Group();
  const { radius, floor, height, lip: rimAt } = JUG;
  const juice = new Mesh(
    new CylinderGeometry(radius * 0.94, radius * 0.94, 1, 32),
    paint('#ffd23f', { roughness: 0.25, emissive: '#7a5200', emissiveIntensity: 0.18 }),
  );
  juice.castShadow = true;
  const glass = new Mesh(
    new CylinderGeometry(radius, radius, height + rimAt, 32, 1, true),
    paint('#d8f0ff', { transparent: true, opacity: 0.28, roughness: 0.08, depthWrite: false }),
  );
  glass.position.y = floor + (height + rimAt) / 2;
  glass.renderOrder = 2;
  const rim = paint('#8fc6ec', { roughness: 0.2 });
  const foot = new Mesh(new CylinderGeometry(radius * 1.02, radius * 1.08, floor, 32), rim);
  foot.position.y = floor / 2;
  const lip = new Mesh(new TorusGeometry(radius, 0.035, 8, 36), rim);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = floor + height + rimAt;
  const handle = new Mesh(new TorusGeometry(0.42, 0.07, 10, 24, Math.PI), rim);
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(radius, floor + height * 0.55, 0);
  root.add(juice, glass, foot, lip, handle);
  const line = paint('#3f5f78');
  for (let part = 1; part <= d; part++) {
    // Lines across the front of the glass, the litre line longer.
    const arc = part === d ? 1.7 : 1.1;
    const mark = new Mesh(new TorusGeometry(radius + 0.012, 0.017, 6, 24, arc), line);
    mark.rotation.x = Math.PI / 2;
    // Torus arcs start at +x; laid flat, a quarter turn brings the middle to the front.
    mark.rotation.z = Math.PI / 2 - arc / 2;
    mark.position.y = floor + (height * part) / d;
    root.add(mark);
  }
  const full = (height * n) / d;
  const fill = (amount: number) => {
    const level = Math.max(0.001, full * amount);
    juice.scale.y = level;
    juice.position.y = floor + level / 2;
  };
  fill(1);
  return { root, fill };
}

/** A round picnic clock leaning towards the child, with a fraction of its hour coloured. */
export function buildClock({ n, d }: Fraction): MeasureModel {
  const root = new Group();
  const face = new Group();
  const { radius } = CLOCK;
  const wood = paint('#8a5a34');
  const back = new Mesh(new CylinderGeometry(radius + 0.1, radius + 0.1, 0.14, 40), wood);
  back.rotation.x = Math.PI / 2;
  back.position.z = -0.08;
  back.castShadow = true;
  const dial = new Mesh(new CircleGeometry(radius, 40), paint('#fffdf6'));
  const pink = new MeshStandardMaterial({ color: '#ff9fb6', roughness: 0.7 });
  const time = new Mesh(new RingGeometry(0.001, radius * 0.97, 48), pink);
  time.position.z = 0.012;
  face.add(back, dial, time);
  const ink = paint('#5b4a2c');
  for (let hour = 0; hour < 12; hour++) {
    // The four quarters have their numbers written on them.
    if (hour % 3 === 0) continue;
    const angle = (hour / 12) * Math.PI * 2;
    const dot = ball(ink, 0.035, 0, 0, 0.03, [1, 1, 0.4], 10);
    dot.position.set(Math.sin(angle) * radius * 0.86, Math.cos(angle) * radius * 0.86, 0.03);
    face.add(dot);
  }
  for (let part = 0; part < d; part++) {
    const angle = (part / d) * Math.PI * 2;
    const spoke = new Mesh(new BoxGeometry(0.022, radius * 0.66, 0.012), ink);
    spoke.geometry.translate(0, radius * 0.33, 0);
    spoke.rotation.z = -angle;
    spoke.position.z = 0.022;
    face.add(spoke);
  }
  const hand = new Mesh(new BoxGeometry(0.06, radius * 0.6, 0.03), paint('#c0325a'));
  hand.geometry.translate(0, radius * 0.3, 0);
  hand.position.z = 0.05;
  face.add(hand, ball(paint('#c0325a'), 0.08, 0, 0, 0.05, [1, 1, 0.5], 12));
  face.rotation.x = -CLOCK.lean;
  face.position.y = CLOCK.middle;
  const stand = new Mesh(new BoxGeometry(0.7, 0.1, 0.8), wood);
  stand.position.set(0, 0.05, -0.1);
  root.add(face, stand);
  const fill = (amount: number) => {
    const turn = Math.max(0.0005, (n / d) * amount) * Math.PI * 2;
    time.geometry.dispose();
    // Rings run anticlockwise from +x: end at the top and reach back clockwise.
    time.geometry = new RingGeometry(0.001, radius * 0.97, 48, 1, Math.PI / 2 - turn, turn);
    hand.rotation.z = -turn;
  };
  let shown = -1;
  const once = (amount: number) => {
    if (amount === shown) return;
    shown = amount;
    fill(amount);
  };
  once(1);
  return { root, fill: once };
}
