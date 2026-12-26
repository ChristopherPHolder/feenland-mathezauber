import {
  AdditiveBlending,
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import type { Kit } from '../../shared/three/toy-kit';
import { PLACE_LOOKS, PUPPET_LOOKS, shade, thingArt, TRAY_LOOKS } from './theatre-art';
import type { Place, PuppetKind } from './theatre-plays';
import { type BoardSpot, pilesOf, type TraySpot } from './theatre-script';
import { folded } from './theatre-puppets';
import { turned } from './theatre-things';

export const VELVET = '#b3203f';
export const GOLD = '#f2bf4b';
const at = (x: number, y: number, z: number) => new Vector3(x, y, z);

// ---- Painted textures ----------------------------------------------------------------------------

function painting(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return texture;
}

/** Repeatable noise, so a painting is the same each time. */
function dice(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function hill(
  c: CanvasRenderingContext2D,
  color: string,
  points: readonly number[],
  w: number,
  h: number,
) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, h);
  c.lineTo(0, points[0]! * h);
  const step = w / (points.length - 1);
  for (let index = 1; index < points.length; index++) {
    const x = index * step;
    const middle = x - step / 2;
    c.bezierCurveTo(
      middle,
      points[index - 1]! * h,
      middle,
      points[index]! * h,
      x,
      points[index]! * h,
    );
  }
  c.lineTo(w, h);
  c.fill();
}

function cloud(c: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  for (const [dx, dy, r] of [
    [-1.1, 0.1, 0.5],
    [-0.45, -0.25, 0.7],
    [0.35, -0.1, 0.62],
    [1.05, 0.15, 0.45],
  ]) {
    c.moveTo(x + (dx + r) * s, y + dy * s);
    c.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
  }
  c.rect(x - 1.1 * s, y + 0.1 * s, 2.15 * s, 0.5 * s);
  c.fill();
}

/** The painted cloth at the back: sky, weather and hills, or a kitchen wall. */
export function backdropTexture(place: Place): CanvasTexture {
  const w = 1536;
  const h = 768;
  const look = PLACE_LOOKS[place];
  return painting(w, h, (c) => {
    const random = dice(place.length * 7919 + 13);
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(
      0,
      place === 'night' ? '#141c46' : shade(look.sky, place === 'kitchen' ? 0 : -0.1),
    );
    sky.addColorStop(0.75, place === 'night' ? '#4a59a8' : shade(look.sky, 0.45));
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    if (place === 'kitchen') {
      // Wallpaper, tiles, a window with a view and shelves with jars.
      c.fillStyle = '#ffdfa6';
      for (let x = 0; x < w; x += 96) c.fillRect(x, 0, 48, h);
      c.fillStyle = '#ffffff66';
      for (let row = 0; row < 9; row++)
        for (let x = row % 2 ? 24 : 72; x < w; x += 96) {
          c.beginPath();
          c.arc(x, row * 64 + 30, 6, 0, Math.PI * 2);
          c.fill();
        }
      const tile = 48;
      for (let row = 0; row < 5; row++)
        for (let x = 0; x < w; x += tile) {
          c.fillStyle = (x / tile + row) % 2 ? '#fffaf0' : '#d8ecef';
          c.fillRect(x + 1.5, h - (row + 1) * tile + 1.5, tile - 3, tile - 3);
        }
      c.fillStyle = '#c98a4b';
      c.fillRect(0, h - 5 * tile - 14, w, 16);
      const [wx, wy, ww, wh] = [w / 2 - 190, 96, 380, 268];
      c.fillStyle = '#fff6df';
      c.beginPath();
      c.roundRect(wx - 20, wy - 20, ww + 40, wh + 46, 14);
      c.fill();
      c.save();
      c.beginPath();
      c.rect(wx, wy, ww, wh);
      c.clip();
      c.fillStyle = '#bfe6f5';
      c.fillRect(wx, wy, ww, wh);
      cloud(c, wx + 90, wy + 74, 34, '#ffffff');
      cloud(c, wx + 285, wy + 48, 24, '#ffffff');
      c.fillStyle = '#9fd48a';
      c.beginPath();
      c.ellipse(wx + 120, wy + wh + 20, 260, 110, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#7fc06c';
      c.beginPath();
      c.ellipse(wx + 330, wy + wh + 40, 190, 110, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
      c.fillStyle = '#fff6df';
      c.fillRect(wx + ww / 2 - 7, wy, 14, wh);
      c.fillRect(wx, wy + wh / 2 - 7, ww, 14);
      // Gathered curtains on a rail.
      for (const side of [-1, 1]) {
        c.fillStyle = '#e56a90';
        c.beginPath();
        const edge = w / 2 + side * 226;
        c.moveTo(edge, wy - 34);
        c.lineTo(w / 2 + side * 40, wy - 34);
        c.quadraticCurveTo(w / 2 + side * 60, wy + 110, edge - side * 10, wy + 190);
        c.fill();
        c.strokeStyle = '#c94a74';
        c.lineWidth = 4;
        for (const fold of [70, 110, 150, 186]) {
          c.beginPath();
          c.moveTo(w / 2 + side * fold, wy - 30);
          c.quadraticCurveTo(w / 2 + side * (fold + 20), wy + 60, edge - side * 24, wy + 160);
          c.stroke();
        }
      }
      c.fillStyle = '#a9713f';
      c.fillRect(w / 2 - 250, wy - 44, 500, 14);
      for (const sx of [70, 1110])
        for (const sy of [170, 320]) {
          c.fillStyle = '#b0733d';
          c.fillRect(sx, sy, 360, 16);
          c.fillStyle = '#8a5628';
          c.fillRect(sx, sy + 16, 360, 5);
          let x = sx + 18;
          while (x < sx + 310) {
            const jar = 34 + random() * 26;
            const tall = 44 + random() * 44;
            c.fillStyle = ['#7fc4d8', '#f0a83c', '#d9688a', '#8dbb63', '#fff6df', '#b593d6'][
              Math.floor(random() * 6)
            ]!;
            c.beginPath();
            c.roundRect(x, sy - tall, jar, tall, 9);
            c.fill();
            c.fillStyle = '#8a5628';
            c.fillRect(x + 4, sy - tall - 8, jar - 8, 11);
            c.fillStyle = '#ffffff88';
            c.fillRect(x + 6, sy - tall + 12, 5, tall - 24);
            x += jar + 14;
          }
        }
      return;
    }
    if (place === 'night') {
      for (let star = 0; star < 90; star++) {
        const x = random() * w;
        const y = random() * h * 0.6;
        c.fillStyle = `rgba(255, 240, 190, ${0.35 + random() * 0.65})`;
        c.beginPath();
        c.arc(x, y, 1.5 + random() * 3.2, 0, Math.PI * 2);
        c.fill();
      }
      const glow = c.createRadialGradient(880, 250, 40, 880, 250, 190);
      glow.addColorStop(0, '#fff3c066');
      glow.addColorStop(1, '#fff3c000');
      c.fillStyle = glow;
      c.fillRect(660, 0, 460, 400);
      c.fillStyle = '#fff0b8';
      c.beginPath();
      c.arc(880, 250, 74, 0.7, Math.PI * 2 - 0.75);
      c.arc(915, 232, 62, Math.PI * 2 - 1.05, 0.86, true);
      c.fill();
    } else {
      // A smiling paper sun.
      const [sx, sy] = [886, 258];
      c.fillStyle = '#ffd75e';
      for (let ray = 0; ray < 14; ray++) {
        const a = (ray / 14) * Math.PI * 2;
        c.beginPath();
        c.moveTo(sx + Math.cos(a - 0.12) * 80, sy + Math.sin(a - 0.12) * 80);
        c.lineTo(sx + Math.cos(a) * 118, sy + Math.sin(a) * 118);
        c.lineTo(sx + Math.cos(a + 0.12) * 80, sy + Math.sin(a + 0.12) * 80);
        c.fill();
      }
      c.beginPath();
      c.arc(sx, sy, 72, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#d9902a';
      c.lineWidth = 6;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(sx, sy + 6, 30, 0.35, Math.PI - 0.35);
      c.moveTo(sx - 26, sy - 14);
      c.arc(sx - 32, sy - 14, 6, 0, -Math.PI, true);
      c.moveTo(sx + 38, sy - 14);
      c.arc(sx + 32, sy - 14, 6, 0, -Math.PI, true);
      c.stroke();
      cloud(c, 330, 150, 62, '#ffffffd9');
      cloud(c, 560, 120, 40, '#ffffffbf');
      cloud(c, 1440, 330, 40, '#ffffffbf');
    }
    hill(
      c,
      place === 'night' ? '#36447f' : shade(look.far, 0.35),
      [0.62, 0.5, 0.64, 0.52, 0.66, 0.5, 0.6],
      w,
      h,
    );
    hill(
      c,
      place === 'night' ? '#2a3770' : look.far,
      [0.7, 0.66, 0.74, 0.62, 0.72, 0.68, 0.76],
      w,
      h,
    );
    if (place === 'garden') {
      // Rows of beds on the hill.
      c.strokeStyle = shade(look.far, -0.12);
      c.lineWidth = 7;
      for (let row = 0; row < 6; row++) {
        c.beginPath();
        c.moveTo(40 + row * 60, h);
        c.quadraticCurveTo(220 + row * 34, h * 0.86, 330 + row * 20, h * 0.75);
        c.stroke();
      }
    }
    if (place === 'pond') {
      const water = c.createLinearGradient(0, h * 0.8, 0, h);
      water.addColorStop(0, '#a5dcee');
      water.addColorStop(1, '#5fb4d8');
      c.fillStyle = water;
      c.beginPath();
      c.ellipse(w / 2, h, w * 0.6, h * 0.22, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#ffffff99';
      c.lineWidth = 5;
      for (let line = 0; line < 14; line++) {
        const x = 160 + random() * (w - 320);
        const y = h * (0.85 + random() * 0.14);
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + 26, y - 8, x + 52 + random() * 30, y);
        c.stroke();
      }
    }
    // Brushed dots, as if somebody dabbed the meadow with a sponge.
    for (let dab = 0; dab < 240; dab++) {
      const y = h * (0.78 + random() * 0.22);
      c.fillStyle = place === 'night' ? '#4a5aa03a' : random() > 0.5 ? '#ffffff20' : '#2f6f3518';
      c.beginPath();
      c.arc(random() * w, y, 4 + random() * 10, 0, Math.PI * 2);
      c.fill();
    }
  });
}

/** The planks of the stage, running to the back. */
function plankTexture() {
  return painting(1024, 512, (c) => {
    const random = dice(4711);
    const planks = 16;
    const w = 1024 / planks;
    for (let plank = 0; plank < planks; plank++) {
      c.fillStyle = ['#c58a52', '#bb8049', '#cd945c', '#b57a44'][Math.floor(random() * 4)]!;
      c.fillRect(plank * w, 0, w, 512);
      c.strokeStyle = '#8f5c2e55';
      c.lineWidth = 2;
      for (let grain = 0; grain < 5; grain++) {
        const x = (plank + 0.12 + random() * 0.76) * w;
        c.beginPath();
        c.moveTo(x, 0);
        c.bezierCurveTo(x + 5, 170, x - 6, 330, x + 3, 512);
        c.stroke();
      }
      c.fillStyle = '#7a4a22';
      c.fillRect(plank * w - 1.5, 0, 3, 512);
      const joint = 60 + random() * 390;
      c.fillRect(plank * w, joint, w, 3);
      for (const dx of [10, w - 12])
        for (const dy of [-12, 14]) {
          c.beginPath();
          c.arc(plank * w + dx, joint + dy, 2.6, 0, Math.PI * 2);
          c.fill();
        }
    }
  });
}

/** Dark red wallpaper with golden sprigs, for the walls beside the stage. */
function wallTexture() {
  return painting(512, 512, (c) => {
    c.fillStyle = '#7c1836';
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#8a1d3f';
    for (let x = 0; x < 512; x += 128) c.fillRect(x, 0, 64, 512);
    c.fillStyle = '#c98a3e';
    for (let row = 0; row < 4; row++)
      for (let column = 0; column < 4; column++) {
        const x = column * 128 + (row % 2 ? 96 : 32);
        const y = row * 128 + 64;
        for (let petal = 0; petal < 5; petal++) {
          const a = -Math.PI / 2 + (petal - 2) * 0.62;
          c.beginPath();
          c.ellipse(x + Math.cos(a) * 17, y + Math.sin(a) * 17, 13, 5, a, 0, Math.PI * 2);
          c.fill();
        }
        c.beginPath();
        c.arc(x, y + 4, 5, 0, Math.PI * 2);
        c.fill();
      }
  });
}

// ---- The scenery ---------------------------------------------------------------------------------

/** A flat cut from board, as paper theatres have: painted front, pale cut edge. */
function cutout(kit: Kit, color: string, z: number, draw: (shape: Shape) => void): Mesh {
  const shape = new Shape();
  draw(shape);
  const flat = new Mesh(
    new ExtrudeGeometry(shape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.015,
      bevelSegments: 1,
      curveSegments: 10,
    }),
    kit.mat(color),
  );
  flat.position.z = z;
  return flat;
}

function bush(kit: Kit, color: string, x: number, z: number, width: number, height: number) {
  return cutout(kit, color, z, (shape) => {
    shape.moveTo(x - width / 2, -0.05);
    const bumps = 4;
    for (let bump = 0; bump < bumps; bump++) {
      const from = x - width / 2 + (width / bumps) * bump;
      const lift = height * (0.62 + 0.38 * Math.sin(((bump + 0.6) / bumps) * Math.PI));
      shape.quadraticCurveTo(
        from + width / bumps / 2,
        lift * 1.6,
        from + width / bumps,
        bump === bumps - 1 ? -0.05 : lift * 0.62,
      );
    }
    shape.closePath();
  });
}

function tree(kit: Kit, x: number, z: number, size: number, colors: readonly [string, string]) {
  const group = new Group();
  group.add(
    cutout(kit, '#8a5a33', z - 0.02, (shape) => {
      shape.moveTo(x - 0.1 * size, 0);
      shape.lineTo(x + 0.1 * size, 0);
      shape.lineTo(x + 0.07 * size, 0.7 * size);
      shape.lineTo(x - 0.07 * size, 0.7 * size);
    }),
  );
  for (let tier = 0; tier < 3; tier++) {
    const y = (0.45 + tier * 0.52) * size;
    const half = (0.72 - tier * 0.16) * size;
    group.add(
      cutout(kit, colors[tier % 2]!, z + tier * 0.03, (shape) => {
        shape.moveTo(x - half, y);
        shape.quadraticCurveTo(x - half * 0.5, y - 0.1 * size, x, y - 0.02);
        shape.quadraticCurveTo(x + half * 0.5, y - 0.1 * size, x + half, y);
        shape.lineTo(x, y + 0.92 * size);
        shape.closePath();
      }),
    );
  }
  return group;
}

/** The standing scenery of a place, on two rails behind the puppets. */
export function makeScenery(kit: Kit, place: Place): Mesh {
  const mesh = kit.bake(`scenery-${place}`, () => {
    const group = new Group();
    const look = PLACE_LOOKS[place];
    switch (place) {
      case 'forest':
        group.add(
          tree(kit, -4.5, -1.7, 1.5, ['#3f8a55', '#57a566']),
          tree(kit, -3.0, -1.95, 1.15, ['#5aa56a', '#74bb7c']),
          tree(kit, 4.5, -1.7, 1.55, ['#3f8a55', '#57a566']),
          tree(kit, 3.15, -1.95, 1.2, ['#5aa56a', '#74bb7c']),
          tree(kit, 0.9, -2.02, 0.8, ['#86c48a', '#9ad39a']),
          bush(kit, '#6fb85e', -3.6, -1.4, 2.4, 0.42),
          bush(kit, '#63ad55', 3.4, -1.4, 2.6, 0.46),
          bush(kit, '#82c66c', 0, -1.6, 3.4, 0.3),
        );
        break;
      case 'garden':
        for (let post = 0; post < 15; post++) {
          const x = -5.2 + post * 0.74;
          group.add(
            cutout(kit, '#fff6e2', -1.7, (shape) => {
              shape.moveTo(x - 0.14, 0);
              shape.lineTo(x + 0.14, 0);
              shape.lineTo(x + 0.14, 0.92);
              shape.lineTo(x, 1.1);
              shape.lineTo(x - 0.14, 0.92);
            }),
          );
        }
        for (const y of [0.32, 0.72]) {
          const rail = new Mesh(new BoxGeometry(10.9, 0.12, 0.05), kit.mat('#f1e2c3'));
          rail.position.set(0, y, -1.75);
          group.add(rail);
        }
        group.add(
          bush(kit, '#5fae54', -4.1, -1.35, 1.9, 0.5),
          bush(kit, '#6fbb5e', 4.2, -1.35, 2.1, 0.5),
        );
        for (const [x, y, color] of [
          [-4.6, 0.42, '#ef6a8c'],
          [-4.1, 0.58, '#ffd35c'],
          [-3.6, 0.4, '#ffffff'],
          [3.7, 0.44, '#ffd35c'],
          [4.2, 0.6, '#ef6a8c'],
          [4.75, 0.42, '#b98be0'],
        ] as const) {
          for (let petal = 0; petal < 5; petal++) {
            const a = (petal / 5) * Math.PI * 2;
            group.add(
              kit.blob(
                kit.mat(color),
                0.06,
                0.06,
                0.03,
                x + Math.cos(a) * 0.07,
                y + Math.sin(a) * 0.07,
                -1.25,
              ),
            );
          }
          group.add(kit.blob(kit.mat('#f0a02c'), 0.045, 0.045, 0.035, x, y, -1.22));
        }
        break;
      case 'pond':
        for (const [side, base] of [
          [-1, -2.95],
          [1, 3.15],
        ] as const)
          for (let reed = 0; reed < 6; reed++) {
            const x = base + (reed - 2.5) * 0.22;
            const tall = 0.75 + ((reed * 37) % 5) * 0.13;
            group.add(
              kit.rod(
                kit.mat('#4f9a55'),
                at(x, 0, -1.6),
                at(x + side * 0.12, tall, -1.6),
                0.035,
                0.02,
              ),
            );
            if (reed % 2 === 0)
              group.add(
                kit.blob(kit.mat('#8a5530'), 0.075, 0.21, 0.075, x + side * 0.12, tall + 0.1, -1.6),
              );
            else
              group.add(
                kit.rod(
                  kit.mat('#67b266'),
                  at(x, 0, -1.55),
                  at(x - side * 0.3, tall * 0.8, -1.55),
                  0.05,
                  0.008,
                ),
              );
          }
        for (let wave = 0; wave < 2; wave++)
          group.add(
            cutout(kit, wave ? '#7cc7e2' : '#a2dbed', -1.9 + wave * 0.35, (shape) => {
              shape.moveTo(-5.4, -0.05);
              shape.lineTo(-5.4, 0.3 - wave * 0.1);
              for (let crest = 0; crest < 12; crest++) {
                const x = -5.4 + crest * 0.9 + wave * 0.2;
                shape.quadraticCurveTo(x + 0.45, 0.5 - wave * 0.12, x + 0.9, 0.3 - wave * 0.1);
              }
              shape.lineTo(5.6, -0.05);
            }),
          );
        break;
      case 'kitchen': {
        // A low cupboard along the wall, with a stove and a jug.
        const wood = kit.mat('#dfa65e');
        const top = kit.mat('#a9713f');
        for (const x of [-4.3, 4.3]) {
          const box = new Mesh(new BoxGeometry(2.3, 0.92, 0.5), wood);
          box.position.set(x, 0.46, -1.75);
          const slab = new Mesh(new BoxGeometry(2.45, 0.1, 0.6), top);
          slab.position.set(x, 0.96, -1.73);
          group.add(box, slab);
          for (const dx of [-0.56, 0.56]) {
            const door = new Mesh(new BoxGeometry(0.94, 0.68, 0.04), kit.mat('#edbd7c'));
            door.position.set(x + dx, 0.45, -1.48);
            group.add(door, kit.blob(kit.mat(GOLD), 0.05, 0.05, 0.05, x + dx * 0.3, 0.5, -1.44));
          }
        }
        group.add(
          new Mesh(
            turned([
              [0, 1.01],
              [0.24, 1.01],
              [0.3, 1.16],
              [0.24, 1.42],
              [0.17, 1.54],
              [0.22, 1.64],
            ]).translate(-4.55, 0, -1.7),
            kit.mat('#5f9fd6'),
          ),
        );
        group.add(
          new Mesh(
            turned([
              [0, 1.01],
              [0.36, 1.01],
              [0.4, 1.3],
              [0.38, 1.36],
              [0, 1.37],
            ]).translate(4.45, 0, -1.7),
            kit.mat('#e2574c'),
          ),
        );
        const handle = new Mesh(new TorusGeometry(0.16, 0.035, 8, 18, Math.PI), kit.mat('#7a2030'));
        handle.position.set(4.45, 1.38, -1.7);
        group.add(handle);
        break;
      }
      case 'night':
        group.add(
          tree(kit, -4.5, -1.7, 1.5, ['#33508f', '#4263a6']),
          tree(kit, 4.6, -1.7, 1.45, ['#33508f', '#4263a6']),
          bush(kit, '#3f5fa3', -3.2, -1.45, 2.6, 0.42),
          bush(kit, '#385694', 3.3, -1.45, 2.8, 0.46),
          bush(kit, '#4a69ab', 0, -1.65, 3.6, 0.3),
        );
        break;
    }
    // A low board of grass in front hides the feet of the scenery.
    if (place !== 'kitchen')
      group.add(
        cutout(kit, place === 'pond' ? '#86c77a' : look.near, -1.2, (shape) => {
          shape.moveTo(-5.4, -0.05);
          shape.lineTo(-5.4, 0.1);
          for (let tuft = 0; tuft < 27; tuft++) {
            const x = -5.4 + tuft * 0.4;
            shape.lineTo(x + 0.1, 0.2 + ((tuft * 7) % 4) * 0.025);
            shape.lineTo(x + 0.2, 0.1);
            shape.lineTo(x + 0.3, 0.17);
            shape.lineTo(x + 0.4, 0.1);
          }
          shape.lineTo(5.4, -0.05);
        }),
      );
    return group;
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ---- The house ------------------------------------------------------------------------------------

/** Inner edge of the pillars; the stage between them is what the script calls the stage. */
export const ARCH = 5.5;
const CEILING = 4.62;

/** Velvet hanging in deep folds from `x0` to `x1`, its lower edge at `low(x)`. */
export function drape(
  x0: number,
  x1: number,
  top: number,
  low: (x: number) => number,
  pitch: number,
  depth: number,
): BufferGeometry {
  const columns = Math.max(12, Math.round(((x1 - x0) / pitch) * 9));
  const rows = 14;
  const geometry = new PlaneGeometry(1, 1, columns, rows);
  const position = geometry.getAttribute('position');
  for (let index = 0; index < position.count; index++) {
    const u = position.getX(index) + 0.5;
    const v = 0.5 - position.getY(index);
    const x = x0 + (x1 - x0) * u;
    const y = top + (low(x) - top) * v;
    const fold = Math.sin((x / pitch) * Math.PI * 2);
    position.setXYZ(
      index,
      x,
      y,
      depth * (fold + 0.3 * Math.sin((x / pitch) * Math.PI * 4 + 1)) * (0.45 + 0.55 * v),
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

export interface House {
  readonly root: Group;
  /** The two halves of the main curtain; `x` scale 1 closes them. */
  readonly halves: readonly [Group, Group];
  readonly backdrop: MeshStandardMaterial;
  readonly bulbs: MeshStandardMaterial;
  /** Free what the kit does not own. */
  dispose(): void;
}

/** Closed, each half hangs from the pillar to a little past the middle. */
const HALF = 5.75;
/** Drawn aside, it is this share of its width. */
export const GATHERED = 0.17;

export function makeHouse(kit: Kit): House {
  const root = new Group();
  const textures: CanvasTexture[] = [];
  const materials: (MeshStandardMaterial | MeshBasicMaterial)[] = [];
  const geometries: BufferGeometry[] = [];
  const own = <M extends MeshStandardMaterial>(material: M) => {
    materials.push(material);
    return material;
  };
  const mesh = (geometry: BufferGeometry, material: MeshStandardMaterial) => {
    geometries.push(geometry);
    const made = new Mesh(geometry, material);
    made.receiveShadow = true;
    return made;
  };

  const planks = plankTexture();
  textures.push(planks);
  const floor = mesh(
    new BoxGeometry(12.6, 0.12, 4.6),
    own(new MeshStandardMaterial({ map: planks, roughness: 0.62 })),
  );
  floor.position.set(0, -0.06, -0.2);
  root.add(floor);

  // The front of the stage: panels with golden beading.
  root.add(
    kit.bake('front', () => {
      const group = new Group();
      const box = (
        color: string,
        w: number,
        h: number,
        d: number,
        x: number,
        y: number,
        z: number,
      ) => {
        const part = new Mesh(new BoxGeometry(w, h, d), kit.mat(color));
        part.position.set(x, y, z);
        group.add(part);
      };
      box('#6d1730', 30, 3, 0.3, 0, -1.62, 1.95);
      box('#d9a24a', 30, 0.12, 0.5, 0, -0.06, 2.02);
      box('#8b2443', 30, 0.1, 0.36, 0, -0.17, 1.98);
      for (let panel = -6; panel <= 6; panel++) {
        box('#d9a24a', 1.72, 0.05, 0.05, panel * 2.05, -0.42, 2.12);
        box('#d9a24a', 1.72, 0.05, 0.05, panel * 2.05, -1.5, 2.12);
        box('#d9a24a', 0.05, 1.1, 0.05, panel * 2.05 - 0.85, -0.96, 2.12);
        box('#d9a24a', 0.05, 1.1, 0.05, panel * 2.05 + 0.85, -0.96, 2.12);
        group.add(kit.blob(kit.mat('#e9b85c'), 0.16, 0.16, 0.05, panel * 2.05, -0.96, 2.12));
      }
      return group;
    }),
  );

  // Lamps along the front edge, each in a little shell.
  const bulbs = own(
    new MeshStandardMaterial({
      color: '#fff3c4',
      emissive: '#ffd97a',
      emissiveIntensity: 1.3,
      roughness: 0.3,
    }),
  );
  for (let lamp = -4; lamp <= 4; lamp++) {
    const x = lamp * 1.12;
    const bulb = new Mesh(kit.smallBall, bulbs);
    bulb.scale.setScalar(0.12);
    bulb.position.set(x, 0.15, 1.86);
    root.add(bulb);
  }
  root.add(
    kit.bake('shells', () => {
      const group = new Group();
      for (let lamp = -4; lamp <= 4; lamp++) {
        const shell = new Mesh(
          turned(
            [
              [0.02, 0],
              [0.13, 0.02],
              [0.2, 0.09],
              [0.22, 0.17],
            ],
            18,
          ),
          kit.mat('#d9a24a'),
        );
        shell.geometry.scale(1, 1, 0.55);
        shell.position.set(lamp * 1.12, 0, 1.95);
        group.add(shell);
      }
      return group;
    }),
  );

  // The painted cloth at the back.
  const backdrop = own(new MeshStandardMaterial({ roughness: 0.95 }));
  const cloth = mesh(new PlaneGeometry(12.4, 6.2), backdrop);
  cloth.position.set(0, 2.75, -2.35);
  root.add(cloth);

  // The arch: two turned pillars and a carved beam with a crest.
  const arch = kit.bake('arch', () => {
    const group = new Group();
    const cream = kit.mat('#f6dfb4');
    const gold = kit.mat(GOLD);
    for (const side of [-1, 1]) {
      const x = side * (ARCH + 0.36);
      group.add(
        new Mesh(
          folded(
            [
              [0.27, 0.35],
              [0.25, 2.4],
              [0.235, 4.5],
            ],
            10,
            () => 0.07,
          ).translate(x, 0, 1.75),
          cream,
        ),
      );
      for (const [r, h, y] of [
        [0.42, 0.18, 0.09],
        [0.36, 0.12, 0.24],
        [0.31, 0.08, 0.34],
        [0.31, 0.08, 4.5],
        [0.36, 0.12, 4.6],
        [0.44, 0.14, 4.72],
      ])
        group.add(kit.can(gold, r, h, x, y, 1.75));
      for (let bead = 0; bead < 3; bead++)
        group.add(kit.blob(gold, 0.075, 0.075, 0.075, x, 3.9 - bead * 0.17, 2.0));
    }
    const beam = new Mesh(new BoxGeometry(13.2, 0.62, 0.7), cream);
    beam.position.set(0, 5.1, 1.75);
    group.add(beam);
    for (const [y, h, z] of [
      [4.82, 0.1, 2.12],
      [5.4, 0.14, 2.14],
    ]) {
      const strip = new Mesh(new BoxGeometry(13.3, h, 0.12), gold);
      strip.position.set(0, y, z);
      group.add(strip);
    }
    for (let bead = -12; bead <= 12; bead++)
      group.add(
        kit.blob(bead % 2 ? gold : kit.mat('#e2574c'), 0.1, 0.1, 0.06, bead * 0.52, 5.1, 2.12),
      );
    // The crest: two waves of plaster and a star between them.
    group.add(
      cutout(kit, '#f6dfb4', 1.72, (shape) => {
        shape.moveTo(-3.4, 5.4);
        shape.bezierCurveTo(-2.4, 5.5, -2.1, 6.1, -1.2, 5.9);
        shape.bezierCurveTo(-0.9, 6.7, 0.9, 6.7, 1.2, 5.9);
        shape.bezierCurveTo(2.1, 6.1, 2.4, 5.5, 3.4, 5.4);
      }),
      cutout(kit, '#c93350', 1.79, (shape) => {
        shape.absarc(0, 5.98, 0.42, 0, Math.PI * 2, false);
      }),
      cutout(kit, GOLD, 1.86, (shape) => {
        for (let point = 0; point < 10; point++) {
          const r = point % 2 ? 0.13 : 0.3;
          const a = Math.PI / 2 + (point * Math.PI) / 5;
          const [x, y] = [Math.cos(a) * r, 5.98 + Math.sin(a) * r];
          if (point) shape.lineTo(x, y);
          else shape.moveTo(x, y);
        }
      }),
    );
    for (const side of [-1, 1])
      group.add(
        kit.blob(gold, 0.13, 0.13, 0.1, side * 1.55, 5.82, 1.86),
        kit.blob(gold, 0.09, 0.09, 0.08, side * 2.15, 5.66, 1.86),
      );
    return group;
  });
  arch.receiveShadow = true;
  root.add(arch);

  // The walls of the house beside the arch, for wide screens.
  const paper = wallTexture();
  paper.wrapS = paper.wrapT = 1000;
  paper.repeat.set(3, 4);
  textures.push(paper);
  const wall = own(new MeshStandardMaterial({ map: paper, roughness: 0.95 }));
  for (const side of [-1, 1]) {
    const panel = mesh(new PlaneGeometry(9, 12), wall);
    panel.position.set(side * (ARCH + 0.5 + 4.5), 3.4, 1.55);
    root.add(panel);
  }

  // The valance, and the main curtain in two halves.
  const velvet = own(
    new MeshStandardMaterial({ color: VELVET, roughness: 0.78, side: DoubleSide }),
  );
  const scallop = (x: number) => {
    const u = (((x / 1.25) % 1) + 1) % 1;
    return CEILING - 0.02 - 0.42 * Math.sin(u * Math.PI);
  };
  const valance = mesh(drape(-5.7, 5.7, 5.2, scallop, 0.31, 0.055), velvet);
  valance.position.z = 1.62;
  root.add(valance);
  root.add(
    kit.bake('fringe', () => {
      const group = new Group();
      const gold = kit.mat('#ffd35c');
      for (let tassel = 0; tassel <= 152; tassel++) {
        const x = -5.7 + tassel * 0.075;
        const y = scallop(x);
        group.add(kit.can(gold, 0.022, 0.13, x, y - 0.05, 1.66));
      }
      return group;
    }),
  );
  const hang = () => 0.02;
  const halves = [-1, 1].map((side) => {
    const group = new Group();
    const from = side < 0 ? 0 : -HALF;
    const half = mesh(drape(from, from + HALF, 5.1, hang, 0.62, 0.13), velvet);
    const hem = mesh(
      drape(from, from + HALF, 0.34, hang, 0.62, 0.145),
      kit.mat('#f2bf4b', { side: DoubleSide }),
    );
    hem.position.z = 0.02;
    group.position.set(side * (HALF - 0.05), 0, 1.32);
    group.add(half, hem);
    root.add(group);
    return group;
  }) as [Group, Group];

  root.traverse((object) => {
    if (object instanceof Mesh) object.receiveShadow = true;
  });
  return {
    root,
    halves,
    backdrop,
    bulbs,
    dispose() {
      for (const texture of textures) texture.dispose();
      for (const material of materials) material.dispose();
      for (const geometry of geometries) geometry.dispose();
    },
  };
}

// ---- Boards, trays and cloths --------------------------------------------------------------------

/** Set pieces the things stand on: a painted board with a frame and a ledge for each row. */
export function makeTray(kit: Kit, tray: TraySpot): Mesh {
  const { fill, edge } = TRAY_LOOKS[tray.kind];
  const { width: w, height: h, rows } = tray;
  const mesh = kit.bake(`tray-${tray.kind}-${w.toFixed(2)}-${h.toFixed(2)}-${rows}`, () => {
    const group = new Group();
    const panel = (
      color: string,
      width: number,
      height: number,
      depth: number,
      radius: number,
      z: number,
    ) => {
      const shape = new Shape();
      const [x, y] = [width / 2, height];
      const r = Math.min(radius, height / 2);
      shape.moveTo(-x, 0);
      shape.lineTo(x, 0);
      shape.lineTo(x, y - r);
      shape.quadraticCurveTo(x, y, x - r, y);
      shape.lineTo(-x + r, y);
      shape.quadraticCurveTo(-x, y, -x, y - r);
      const part = new Mesh(
        new ExtrudeGeometry(shape, {
          depth,
          bevelEnabled: true,
          bevelSize: 0.025,
          bevelThickness: 0.025,
          bevelSegments: 2,
          curveSegments: 8,
        }),
        kit.mat(color),
      );
      part.position.set(0, (h - height) / 2, z);
      group.add(part);
    };
    panel(edge, w, h, 0.07, 0.2, 0);
    panel(fill, w - 0.17, h - 0.17, 0.02, 0.14, 0.1);
    // Ledges, one for each row of five.
    for (let row = 0; row < rows; row++) {
      const ledge = new Mesh(new BoxGeometry(w - 0.24, 0.045, 0.26), kit.mat(shade(fill, -0.16)));
      ledge.position.set(0, 0.205 + row * 0.47, 0.24);
      group.add(ledge);
    }
    for (const side of [-1, 1])
      group.add(
        kit.blob(
          kit.mat(shade(edge, 0.25)),
          0.05,
          0.05,
          0.04,
          side * (w / 2 - 0.09),
          h - 0.09,
          0.12,
        ),
      );
    return group;
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A striped cloth on a rail that comes down in front of what nobody knows. */
export function clothGeometry(width: number, height: number): BufferGeometry {
  const stripes = Math.max(3, Math.round(width / 0.29) | 1);
  const each = 8;
  const columns = stripes * each;
  const geometry = new PlaneGeometry(width, height, columns, 10).toNonIndexed();
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  const red = [0.56, 0.015, 0.1];
  const cream = [0.93, 0.78, 0.52];
  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index);
    const v = 0.5 - position.getY(index) / height;
    const wave = Math.sin((x / width) * stripes * Math.PI);
    const hem = 0.05 * Math.cos((x / width) * stripes * Math.PI * 2) * v;
    position.setXYZ(index, x, height * (1 - v) + hem, 0.075 * wave * (0.35 + 0.65 * v));
  }
  for (let face = 0; face < position.count; face += 6) {
    let middle = 0;
    for (let corner = 0; corner < 6; corner++) middle += position.getX(face + corner) / 6;
    const stripe = Math.floor(((middle / width + 0.5) * stripes) % stripes);
    const color = stripe % 2 ? cream : red;
    for (let corner = 0; corner < 6; corner++) colors.set(color, (face + corner) * 3);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function makeRail(kit: Kit, width: number): Mesh {
  const mesh = kit.bake(`rail-${width.toFixed(2)}`, () => {
    const group = new Group();
    const x = width / 2 + 0.09;
    group.add(kit.rod(kit.mat('#8a5a33'), at(-x, 0, 0), at(x, 0, 0), 0.05));
    for (const side of [-1, 1]) {
      group.add(kit.blob(kit.mat(GOLD), 0.095, 0.095, 0.095, side * x, 0, 0));
      group.add(
        kit.rod(
          kit.mat('#e9d3a4'),
          at(side * (x - 0.16), 0, 0),
          at(side * (x - 0.16), 7, 0),
          0.018,
        ),
      );
    }
    return group;
  });
  mesh.castShadow = true;
  return mesh;
}

/** The front of a number board: what is counted, the number, and what happens with them. */
export function boardTexture(board: BoardSpot, text: string, bare = false): CanvasTexture {
  const { icon, tint, wedge, before, value, arrow, times } = board;
  return painting(384, 256, (c) => {
    c.save();
    c.translate(192, 128);
    c.scale(2.9, 2.9);
    if (bare) {
      // Only the sign: it stands on the badge of a cloth.
    } else if (!before) {
      const grain = c.createLinearGradient(0, -40, 0, 40);
      const golden = board.y < 3 || !!board.text;
      grain.addColorStop(0, golden ? '#ffeaa0' : '#fffaf0');
      grain.addColorStop(1, golden ? '#ffd45e' : '#f8e7c4');
      c.fillStyle = grain;
      c.fillRect(-70, -46, 140, 92);
    } else {
      c.fillStyle = '#ffffff';
      c.fillRect(-70, -46, 140, 92);
    }
    const lift = wedge || arrow || times ? -9 : 0;
    if (icon) {
      c.save();
      c.translate(-29, lift);
      c.scale(1.12, 1.12);
      for (const shape of thingArt(icon, tint)) {
        const path = new Path2D(shape.d);
        c.globalAlpha = shape.opacity ?? 1;
        if (shape.fill !== 'none') {
          c.fillStyle = shape.fill;
          c.fill(path);
        }
        if (shape.stroke) {
          c.strokeStyle = shape.stroke;
          c.lineWidth = shape.width ?? 1;
          c.stroke(path);
        }
      }
      c.restore();
    }
    c.fillStyle = value === null && !board.text ? '#a01c4e' : '#2a1b14';
    const size = board.text ? 32 : bare ? (text.length > 2 ? 40 : 70) : text.length > 2 ? 34 : 50;
    c.font = `600 ${size}px Fredoka, system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, icon ? 23 : 0, lift + 3);
    c.fillStyle = '#c4285f';
    c.strokeStyle = '#c4285f';
    if (times) for (const x of pilesOf(board)) c.fillRect(x, 17, 12, 14);
    if (wedge) {
      c.beginPath();
      const tall = wedge === 'left' ? -46 : 46;
      c.moveTo(tall, 17);
      c.lineTo(-tall, 33);
      c.lineTo(tall, 33);
      c.fill();
    }
    if (arrow) {
      const dir = arrow === 'in' ? -1 : 1;
      c.lineWidth = 7;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-dir * 34, 27);
      c.lineTo(dir * 34, 27);
      c.moveTo(dir * 23, 18);
      c.lineTo(dir * 34, 27);
      c.lineTo(dir * 23, 36);
      c.stroke();
    }
    c.restore();
  });
}

/** A board's frame with its ropes; the painted front goes into it. */
export function makeBoardFrame(kit: Kit, board: BoardSpot): Mesh {
  const kind = board.before
    ? 'cloud'
    : board.value === null && !board.text
      ? 'ask'
      : board.y < 3 || board.text
        ? 'gold'
        : 'wood';
  const mesh = kit.bake(`board-${kind}`, () => {
    const group = new Group();
    const color = { cloud: '#8aa0c8', ask: '#c4285f', gold: '#d9962a', wood: '#9b6230' }[kind];
    for (const side of [-1, 1])
      group.add(
        kit.rod(kit.mat('#e9d3a4'), at(side * 0.42, 0.36, -0.02), at(side * 0.42, 6, -0.02), 0.018),
      );
    if (kind === 'cloud') {
      for (const [x, y, r] of [
        [-0.55, -0.06, 0.32],
        [-0.36, 0.24, 0.3],
        [0.02, 0.33, 0.3],
        [0.4, 0.22, 0.3],
        [0.57, -0.08, 0.31],
        [0.3, -0.28, 0.27],
        [-0.12, -0.32, 0.27],
        [-0.42, -0.26, 0.25],
      ])
        group.add(
          kit.blob(kit.mat(color), r + 0.045, r + 0.045, 0.05, x, y, -0.05),
          kit.blob(kit.mat('#ffffff'), r, r, 0.06, x, y, -0.03),
        );
      group.add(
        kit.blob(kit.mat('#ffffff'), 0.1, 0.08, 0.05, -0.72, -0.6, 0),
        kit.blob(kit.mat('#ffffff'), 0.06, 0.05, 0.04, -0.9, -0.78, 0),
      );
      return group;
    }
    for (const [w, h, x, y] of [
      [1.5, 0.11, 0, 0.45],
      [1.5, 0.11, 0, -0.45],
      [0.11, 0.9, -0.7, 0],
      [0.11, 0.9, 0.7, 0],
    ]) {
      const strip = new Mesh(new BoxGeometry(w, h, 0.11), kit.mat(color));
      strip.position.set(x, y, 0.02);
      group.add(strip);
    }
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        group.add(
          kit.blob(kit.mat(shade(color, 0.3)), 0.075, 0.075, 0.05, sx * 0.7, sy * 0.45, 0.07),
        );
    const back = new Mesh(new BoxGeometry(1.42, 0.88, 0.05), kit.mat(shade(color, -0.2)));
    back.position.z = -0.03;
    group.add(back);
    return group;
  });
  return mesh;
}

/** A cone of light from the ceiling, for the golden spotlight. */
export function makeBeam(): Mesh<BufferGeometry, MeshBasicMaterial> {
  const texture = painting(64, 256, (c) => {
    const fade = c.createLinearGradient(0, 0, 0, 256);
    fade.addColorStop(0, 'rgba(255, 236, 170, 0.75)');
    fade.addColorStop(1, 'rgba(255, 236, 170, 0.04)');
    c.fillStyle = fade;
    c.fillRect(0, 0, 64, 256);
    const side = c.createLinearGradient(0, 0, 64, 0);
    side.addColorStop(0, 'rgba(0,0,0,1)');
    side.addColorStop(0.35, 'rgba(0,0,0,0)');
    side.addColorStop(0.65, 'rgba(0,0,0,0)');
    side.addColorStop(1, 'rgba(0,0,0,1)');
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = side;
    c.fillRect(0, 0, 64, 256);
  });
  const geometry = new PlaneGeometry(1, 1, 1, 1);
  const position = geometry.getAttribute('position');
  // Narrow at the lamp, wide on the boards.
  for (let index = 0; index < position.count; index++)
    if (position.getY(index) > 0) position.setX(index, position.getX(index) * 0.22);
  return new Mesh(
    geometry,
    new MeshBasicMaterial({
      map: texture,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      opacity: 0,
    }),
  );
}

/** One of the audience, seen from behind on its chair: a head with its ears, and two paws. */
export function makeGuest(kit: Kit, kind: PuppetKind): { root: Group; paws: Mesh[] } {
  const root = new Group();
  // The house is dark, so the audience stays behind what happens on the stage.
  const look = PUPPET_LOOKS[kind];
  const dim = (color: string) => shade(color, -0.42);
  const [fur, dark, coat] = [dim(look.fur), dim(look.dark), dim(look.coat)];
  const back = kit.bake(`guest-${kind}`, () => {
    const group = new Group();
    const body = shade(coat, -0.12);
    group.add(
      kit.blob(kit.mat(body), 0.6, 0.62, 0.45, 0, -0.62, 0),
      kit.blob(kit.mat(shade(fur, -0.06)), 0.5, 0.46, 0.46, 0, 0, 0),
    );
    for (const side of [-1, 1]) {
      if (kind === 'rabbit') {
        const ear = kit.blob(kit.mat(shade(fur, -0.06)), 0.13, 0.4, 0.08, side * 0.19, 0.6, 0);
        ear.rotation.z = -side * 0.16;
        group.add(ear);
      } else if (kind === 'fox' || kind === 'owl') {
        const ear = kit.rod(
          kit.mat(shade(fur, -0.06)),
          at(side * 0.28, 0.26, 0),
          at(side * 0.4, 0.66, 0),
          0.17,
          0.02,
        );
        group.add(ear);
      } else if (kind === 'frog')
        group.add(kit.blob(kit.mat(shade(fur, -0.06)), 0.2, 0.2, 0.18, side * 0.25, 0.38, 0));
      else if (kind === 'hedgehog')
        group.add(kit.blob(kit.mat(fur), 0.1, 0.1, 0.06, side * 0.38, 0.28, -0.1));
      else
        group.add(
          kit.blob(
            kit.mat(shade(fur, -0.06)),
            kind === 'mouse' ? 0.28 : 0.19,
            kind === 'mouse' ? 0.28 : 0.19,
            0.09,
            side * 0.4,
            0.36,
            0,
          ),
        );
    }
    if (kind === 'hedgehog')
      for (let ring = 0; ring < 5; ring++)
        for (let index = 0; index < 11; index++) {
          const turn = (index / 10 - 0.5) * Math.PI;
          const lift = -0.4 + ring * 0.38;
          const out = at(
            Math.sin(turn) * Math.cos(lift),
            Math.sin(lift),
            Math.cos(turn) * Math.cos(lift),
          );
          group.add(
            kit.rod(
              kit.mat(index % 2 ? dark : shade(dark, 0.2)),
              out.clone().multiplyScalar(0.44),
              out.clone().multiplyScalar(0.64),
              0.06,
              0.01,
            ),
          );
        }
    // The back of a theatre chair.
    const chair = new Shape();
    chair.moveTo(-0.72, -2.2);
    chair.lineTo(-0.72, -0.75);
    chair.quadraticCurveTo(0, -0.28, 0.72, -0.75);
    chair.lineTo(0.72, -2.2);
    const seat = new Mesh(
      new ExtrudeGeometry(chair, {
        depth: 0.12,
        bevelEnabled: true,
        bevelSize: 0.05,
        bevelThickness: 0.05,
        bevelSegments: 2,
      }),
      kit.mat('#5d1128'),
    );
    seat.position.z = 0.5;
    group.add(seat);
    return group;
  });
  root.add(back);
  const paws = [-1, 1].map((side) => {
    const paw = kit.bake(`paw-${kind}`, () => {
      const group = new Group();
      group.add(
        kit.rod(kit.mat(shade(coat, -0.12)), at(0, -0.6, 0), at(0, -0.12, 0), 0.13, 0.12),
        kit.blob(kit.mat(shade(fur, -0.06)), 0.15, 0.15, 0.13, 0, 0, 0),
      );
      return group;
    });
    paw.position.set(side * 0.62, -0.75, -0.3);
    root.add(paw);
    return paw;
  });
  return { root, paws };
}
