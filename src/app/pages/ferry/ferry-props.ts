import {
  CanvasTexture,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MirroredRepeatWrapping,
  Shape,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import { seeded } from '../../core/random';
import type { Kit } from '../../shared/three/toy-kit';

/*
 * The things round the harbour, about one unit big, feet at 0, their front towards the child.
 */

const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);
/** Snow seen from above needs some blue, or it is a blank page. */
const SNOW = '#f6fbff';

/** The paint of the wooden houses on the far shore. */
export const HOUSE_PAINT = ['#d9503f', '#eeb13b', '#2f8f9a', '#c8568b'] as const;

/** A wooden house with a snowy roof and warm windows. */
export function makeHouse(kit: Kit, paint: number): Mesh {
  return kit.bake(`house${paint}`, () => {
    const group = new Group();
    const gable = (color: string, half: number, eaves: number, top: number, deep: number) => {
      const shape = new Shape();
      shape.moveTo(-half, 0);
      shape.lineTo(half, 0);
      shape.lineTo(half, eaves);
      shape.lineTo(0, top);
      shape.lineTo(-half, eaves);
      shape.closePath();
      const mesh = new Mesh(
        new ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false }),
        kit.mat(color),
      );
      mesh.position.z = -deep / 2;
      group.add(mesh);
    };
    gable(HOUSE_PAINT[paint]!, 0.72, 0.8, 1.42, 1.3);
    for (const side of [-1, 1]) {
      const roof = new Mesh(new ExtrudeGeometry(roofShape(side), ROOF), kit.mat(SNOW));
      roof.position.z = -0.8;
      group.add(roof);
    }
    group.add(block(kit, '#6e4630', 0.34, 0.56, 0.05, 0, 0.28, 0.67));
    for (const side of [-1, 1])
      group.add(
        block(kit, '#ffffff', 0.32, 0.32, 0.04, side * 0.46, 0.5, 0.66),
        block(kit, '#ffd873', 0.24, 0.24, 0.05, side * 0.46, 0.5, 0.67),
      );
    group.add(block(kit, '#8f5a42', 0.2, 0.5, 0.2, 0.4, 1.42, -0.2));
    group.add(block(kit, SNOW, 0.25, 0.08, 0.25, 0.4, 1.7, -0.2));
    return group;
  });
}
const ROOF = { depth: 1.6, bevelEnabled: false } as const;
function roofShape(side: number): Shape {
  const shape = new Shape();
  shape.moveTo(0, 1.4);
  shape.lineTo(side * 0.92, 0.62);
  shape.lineTo(side * 0.92, 0.78);
  shape.lineTo(0, 1.6);
  shape.closePath();
  return shape;
}
function block(
  kit: Kit,
  color: string,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
): Mesh {
  const shape = new Shape();
  shape.moveTo(-w / 2, -h / 2);
  shape.lineTo(w / 2, -h / 2);
  shape.lineTo(w / 2, h / 2);
  shape.lineTo(-w / 2, h / 2);
  shape.closePath();
  const mesh = new Mesh(
    new ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }),
    kit.mat(color),
  );
  mesh.position.set(x, y, z - d / 2);
  return mesh;
}

/** A snowman with a hat and a red scarf. */
export const makeSnowman = (kit: Kit): Mesh =>
  kit.bake('snowman', () => {
    const group = new Group();
    const snow = kit.mat('#ffffff');
    const coal = kit.mat('#2b3150');
    group.add(kit.blob(snow, 0.62, 0.55, 0.6, 0, 0.45, 0));
    group.add(kit.blob(snow, 0.44, 0.42, 0.43, 0, 1.15, 0));
    group.add(kit.blob(snow, 0.33, 0.32, 0.32, 0, 1.7, 0));
    for (const side of [-1, 1]) {
      group.add(kit.blob(coal, 0.045, 0.05, 0.04, side * 0.12, 1.78, 0.29));
      group.add(
        kit.rod(kit.mat('#7a5236'), v(side * 0.36, 1.2, 0), v(side * 0.95, 1.5, 0.1), 0.04),
      );
    }
    for (const y of [1.02, 1.24]) group.add(kit.blob(coal, 0.05, 0.05, 0.04, 0, y, 0.42));
    const nose = new Mesh(new ConeGeometry(0.07, 0.4, 10), kit.mat('#f28a2e'));
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 1.68, 0.48);
    group.add(nose);
    const scarf = new Mesh(new TorusGeometry(0.31, 0.09, 8, 20), kit.mat('#d9503f'));
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.44;
    group.add(scarf, kit.blob(kit.mat('#d9503f'), 0.09, 0.26, 0.06, 0.2, 1.2, 0.38));
    group.add(kit.can(coal, 0.38, 0.05, 0, 1.96, 0), kit.can(coal, 0.25, 0.34, 0, 2.13, 0));
    group.add(kit.can(kit.mat('#eeb13b'), 0.256, 0.08, 0, 2.02, 0));
    return group;
  });

/** Fish crates and a barrel, ready to go aboard. */
export const makeCargo = (kit: Kit): Mesh =>
  kit.bake('cargo', () => {
    const group = new Group();
    const crate = (x: number, y: number, z: number, w: number, turn: number) => {
      const one = new Group();
      one.add(block(kit, '#c98f4e', w, 0.5, w, 0, 0.25, 0));
      for (const h of [0.1, 0.4]) one.add(block(kit, '#e0ad6b', w + 0.05, 0.12, w + 0.05, 0, h, 0));
      one.position.set(x, y, z);
      one.rotation.y = turn;
      group.add(one);
    };
    crate(-0.45, 0, 0, 0.8, 0.12);
    crate(-0.4, 0.5, -0.05, 0.62, -0.2);
    const wood = kit.mat('#a8683c');
    group.add(kit.can(wood, 0.36, 0.7, 0.52, 0.35, 0.05));
    for (const y of [0.14, 0.56])
      group.add(kit.can(kit.mat('#5d6478'), 0.375, 0.07, 0.52, y, 0.05));
    // Fish look out of the barrel.
    group.add(kit.can(kit.mat('#dff1fa'), 0.3, 0.04, 0.52, 0.7, 0.05));
    [-0.12, 0.1].forEach((x, n) => {
      const fish = kit.mat(n ? '#6fb3d6' : '#8f9fc9');
      group.add(kit.blob(fish, 0.09, 0.22, 0.06, 0.52 + x, 0.84, 0.05));
      for (const side of [-1, 1])
        group.add(kit.blob(fish, 0.08, 0.1, 0.03, 0.52 + x + side * 0.07, 1.08, 0.05));
    });
    return group;
  });

/** A red sledge with a rug and a parcel on it. */
export const makeSledge = (kit: Kit): Mesh =>
  kit.bake('sledge', () => {
    const group = new Group();
    const red = kit.mat('#d9503f');
    const wood = kit.mat('#d99f5c');
    for (const z of [-0.32, 0.32]) {
      group.add(kit.rod(red, v(-0.9, 0.06, z), v(0.75, 0.06, z), 0.05));
      group.add(kit.rod(red, v(0.75, 0.06, z), v(1.02, 0.4, z), 0.05));
      for (const x of [-0.6, 0.45]) group.add(kit.rod(red, v(x, 0.06, z), v(x, 0.32, z), 0.045));
    }
    for (const z of [-0.3, -0.1, 0.1, 0.3])
      group.add(block(kit, '#d99f5c', 1.7, 0.07, 0.16, -0.05, 0.35, z));
    group.add(kit.rod(wood, v(1.02, 0.4, -0.34), v(1.02, 0.4, 0.34), 0.05));
    group.add(block(kit, '#7f6bd6', 0.6, 0.45, 0.52, -0.35, 0.6, 0));
    group.add(block(kit, '#ffd873', 0.62, 0.46, 0.1, -0.35, 0.6, 0));
    group.add(block(kit, '#ffd873', 0.1, 0.46, 0.54, -0.35, 0.6, 0));
    return group;
  });

/** A hole in the ice with a fishing rod and a bucket. */
export const makeHole = (kit: Kit): Mesh =>
  kit.bake('hole', () => {
    const group = new Group();
    const rim = new Mesh(new TorusGeometry(0.62, 0.13, 8, 22), kit.mat('#ffffff'));
    rim.rotation.x = Math.PI / 2;
    rim.scale.z = 0.6;
    group.add(rim, kit.can(kit.mat('#3b93c4'), 0.6, 0.03, 0, 0.03, 0));
    group.add(kit.can(kit.mat('#2d7fb0'), 0.42, 0.03, 0.02, 0.036, 0.03));
    group.add(kit.rod(kit.mat('#8a5a34'), v(0.95, 0, 0.1), v(0.15, 1.15, 0), 0.05, 0.02));
    group.add(kit.rod(kit.mat('#ffffff'), v(0.15, 1.15, 0), v(0.05, 0.1, 0), 0.012));
    group.add(kit.blob(kit.mat('#e2553d'), 0.09, 0.09, 0.09, 0.05, 0.12, 0));
    const pail = new Mesh(new CylinderGeometry(0.26, 0.2, 0.4, 16), kit.mat('#2f8f9a'));
    pail.position.set(-0.95, 0.2, 0.15);
    group.add(pail, kit.can(kit.mat('#dff1fa'), 0.23, 0.02, -0.95, 0.4, 0.15));
    group.add(kit.blob(kit.mat('#f0955b'), 0.07, 0.2, 0.05, -0.95, 0.5, 0.15));
    return group;
  });

/** A lantern on a post, 1.9 high. */
export const makeLantern = (kit: Kit): Mesh =>
  kit.bake('lantern', () => {
    const group = new Group();
    const wood = kit.mat('#6e4630');
    group.add(kit.can(wood, 0.07, 1.5, 0, 0.75, 0), kit.can(wood, 0.16, 0.1, 0, 0.05, 0));
    group.add(kit.can(kit.mat('#2b3150'), 0.17, 0.05, 0, 1.52, 0));
    group.add(kit.can(kit.mat('#ffe08a'), 0.13, 0.3, 0, 1.69, 0));
    const lid = new Mesh(new ConeGeometry(0.23, 0.18, 10), kit.mat('#2b3150'));
    lid.position.y = 1.92;
    group.add(lid, kit.blob(kit.mat(SNOW), 0.16, 0.06, 0.16, 0, 1.98, 0));
    return group;
  });

/** What the ropes go round at the edge of the jetty. */
export const makeBollard = (kit: Kit): Mesh =>
  kit.bake('bollard', () => {
    const group = new Group();
    group.add(kit.can(kit.mat('#4a5273'), 0.2, 0.42, 0, 0.21, 0));
    group.add(kit.can(kit.mat('#5f688c'), 0.29, 0.13, 0, 0.45, 0));
    const rope = new Mesh(new TorusGeometry(0.23, 0.05, 6, 16), kit.mat('#e9cf9a'));
    rope.rotation.x = Math.PI / 2;
    rope.position.y = 0.2;
    group.add(rope);
    return group;
  });

/** An ice floe: three shapes, flat, a little snow on top. */
export const FLOES = 3;
export function makeFloe(kit: Kit, look: number): Mesh {
  return kit.bake(`floe${look}`, () => {
    const random = seeded(look * 7 + 3);
    const corners = 7 + look;
    const reach = Array.from({ length: corners }, () => 0.72 + random() * 0.28);
    const outline = (grow: number): Shape => {
      const shape = new Shape();
      reach.forEach((r, n) => {
        const angle = (n / corners) * Math.PI * 2;
        const x = Math.cos(angle) * (r + grow);
        const y = Math.sin(angle) * (r + grow) * 0.85;
        if (n) shape.lineTo(x, y);
        else shape.moveTo(x, y);
      });
      shape.closePath();
      return shape;
    };
    const group = new Group();
    for (const [color, grow, from, to] of [
      ['#8fd6ee', 0.1, -0.2, 0.02],
      ['#c9ecf9', 0.03, 0.02, 0.1],
      [SNOW, -0.05, 0.1, 0.15],
    ] as const) {
      const slab = new Mesh(
        new ExtrudeGeometry(outline(grow), { depth: to - from, bevelEnabled: false }),
        kit.mat(color),
      );
      slab.rotation.x = -Math.PI / 2;
      slab.position.y = from;
      group.add(slab);
    }
    return group;
  });
}

/** A seal that looks out of the water, its head at 0.6. */
export const makeSeal = (kit: Kit): Mesh =>
  kit.bake('seal', () => {
    const group = new Group();
    const fur = kit.mat('#8791ab');
    const pale = kit.mat('#cdd4e4');
    const dark = kit.mat('#232a45');
    group.add(kit.blob(fur, 0.5, 0.75, 0.46, 0, 0, 0));
    group.add(kit.blob(fur, 0.44, 0.42, 0.42, 0, 0.6, 0.05));
    group.add(kit.blob(pale, 0.2, 0.15, 0.16, -0.1, 0.5, 0.42));
    group.add(kit.blob(pale, 0.2, 0.15, 0.16, 0.1, 0.5, 0.42));
    group.add(kit.blob(dark, 0.09, 0.065, 0.06, 0, 0.6, 0.55));
    for (const side of [-1, 1]) {
      group.add(kit.blob(dark, 0.085, 0.1, 0.05, side * 0.2, 0.74, 0.38));
      group.add(kit.blob(kit.mat('#ffffff'), 0.03, 0.03, 0.02, side * 0.18, 0.78, 0.43));
      for (const y of [0.46, 0.53])
        group.add(kit.rod(dark, v(side * 0.22, y, 0.5), v(side * 0.5, y + 0.03, 0.46), 0.01));
    }
    return group;
  });

/** Snow with soft blue hollows and bright humps, to be laid over the ice again and again. */
export function snowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#e6f1fa';
  pen.fillRect(0, 0, 512, 512);
  const random = seeded(11);
  for (let n = 0; n < 46; n++) {
    const x = random() * 512;
    const y = random() * 512;
    const r = 30 + random() * 80;
    const soft = pen.createRadialGradient(x, y, 0, x, y, r);
    const tone = n % 2 ? '255,255,255' : '186,214,236';
    soft.addColorStop(0, `rgba(${tone},${n % 2 ? 0.55 : 0.34})`);
    soft.addColorStop(1, `rgba(${tone},0)`);
    pen.fillStyle = soft;
    pen.save();
    pen.translate(0, y * 0.5);
    pen.scale(1, 0.5);
    pen.fillRect(x - r, y - r, 2 * r, 2 * r);
    pen.restore();
  }
  // Wind has drawn thin lines into it.
  pen.lineCap = 'round';
  for (let n = 0; n < 26; n++) {
    const x = random() * 480;
    const y = random() * 500;
    const long = 24 + random() * 60;
    pen.strokeStyle = `rgba(158,196,224,${0.2 + random() * 0.2})`;
    pen.lineWidth = 2.5;
    pen.beginPath();
    pen.moveTo(x, y);
    pen.quadraticCurveTo(x + long / 2, y - 7, x + long, y + 2);
    pen.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = MirroredRepeatWrapping;
  // The outline of the ice is in units of the world.
  texture.repeat.setScalar(1 / 5);
  return texture;
}
