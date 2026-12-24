import { Group, Mesh, Shape } from 'three';
import type { Xyz } from '../../shared/archipelago/parts';
import { arch, SoftParts } from '../../shared/archipelago/soft-parts';
import type { Kit } from '../../shared/three/toy-kit';
import { CAR, CAR_FRONT, PITCH, WAGON } from './express-layout';

const FLAT: Xyz = [Math.PI / 2, 0, 0];
const IRON = '#3b2b28';
const BRASS = '#f2b632';
const CREAM = '#fff3dc';
const WOOD = '#8a5530';
const RED = '#c8372d';
const GREEN = '#2f7f6a';

export function shaded<T extends Mesh>(mesh: T): T {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A spoked wheel in its own middle, facing the child. */
export function buildWheel(kit: Kit, radius: number, spokes: number, color: string): Mesh {
  return shaded(
    kit.bake(`wheel-${radius}-${color}`, () => {
      const p = new SoftParts(kit);
      p.ring(IRON, [0, 0, 0], radius - 0.025, 0.036);
      p.ring(color, [0, 0, 0.004], radius - 0.066, 0.022);
      for (let spoke = 0; spoke < spokes; spoke++) {
        const turn = (spoke / spokes) * Math.PI * 2;
        const out = radius - 0.05;
        p.rod(color, [0, 0, 0], [Math.cos(turn) * out, Math.sin(turn) * out, 0], 0.017);
      }
      p.can(BRASS, [0, 0, 0.02], radius * 0.24, 0.07, FLAT);
      p.can(IRON, [0, 0, 0.055], radius * 0.1, 0.03, FLAT);
      return p.group;
    }),
  );
}

/** Wheels of one vehicle, on both sides, that turn together. */
export interface Rolling {
  readonly root: Group;
  /** Turns the wheels by the way the train has gone. */
  roll(way: number): void;
}

function wheels(kit: Kit, at: readonly number[], radius: number, spokes: number, color: string) {
  return at.flatMap((x) =>
    [-0.39, 0.39].map((z) => {
      const wheel = buildWheel(kit, radius, spokes, color);
      wheel.position.set(x, radius, z);
      if (z < 0) wheel.rotation.y = Math.PI;
      return wheel;
    }),
  );
}
function turn(list: readonly Mesh[], radius: number, way: number) {
  for (const wheel of list) wheel.rotation.z = (wheel.position.z < 0 ? -way : way) / radius;
}

export interface EngineModel extends Rolling {
  /** Where the smoke comes out, in the engine's own space. */
  readonly chimney: Xyz;
  readonly whistle: Xyz;
  readonly boiler: Group;
}

const DRIVERS = [-0.56, -0.06, 0.52] as const;
const DRIVER = 0.26;

/** The steam engine, two units long, its lamp towards -x. */
export function buildEngine(kit: Kit): EngineModel {
  const root = new Group();
  const boiler = new Group();
  root.add(boiler);
  const along: Xyz = [0, 0, Math.PI / 2];
  const deep = 0.36;

  root.add(
    shaded(
      kit.bake('engine-frame', () => {
        const p = new SoftParts(kit);
        p.block(IRON, [-0.02, 0.36, 0], [1.72, 0.1, 0.52]);
        p.block(RED, [-0.02, 0.47, 0], [1.8, 0.09, 0.84], undefined, 0.03);
        p.block(BRASS, [-0.02, 0.425, 0], [1.82, 0.025, 0.86], undefined, 0.01);
        // The buffer beam, two buffers and the bars that keep the line clear.
        p.block(RED, [-0.9, 0.38, 0], [0.07, 0.22, 0.86], undefined, 0.02);
        for (const z of [-0.28, 0.28]) {
          p.can(IRON, [-0.96, 0.4, z], 0.04, 0.1, along);
          p.can(BRASS, [-1.02, 0.4, z], 0.085, 0.03, along);
        }
        for (let bar = -3; bar <= 3; bar++)
          p.rod(BRASS, [-0.9, 0.3, bar * 0.11], [-1.08, 0.06, bar * 0.08], 0.022);
        p.rod(BRASS, [-1.08, 0.06, -0.26], [-1.08, 0.06, 0.26], 0.026);
        // Splashers over the driving wheels, and steps up to the cab.
        for (const z of [-0.4, 0.4]) {
          for (const x of DRIVERS) p.ring(GREEN, [x, 0.3, z], 0.285, 0.026, undefined, 0.5);
          p.block(IRON, [0.82, 0.16, z], [0.2, 0.03, 0.12], undefined, 0.01);
          p.rod(IRON, [0.74, 0.16, z], [0.74, 0.44, z], 0.014);
          p.rod(IRON, [0.9, 0.16, z], [0.9, 0.44, z], 0.014);
          // The cylinder that drives the wheels.
          p.can(GREEN, [-0.86, 0.27, z * 1.02], 0.095, 0.26, along);
          p.can(BRASS, [-0.99, 0.27, z * 1.02], 0.075, 0.03, along);
        }
        return p.group;
      }),
    ),
  );

  boiler.add(
    shaded(
      kit.bake('engine-boiler', () => {
        const p = new SoftParts(kit);
        p.can(GREEN, [-0.2, 0.895, 0], 0.335, 1, along);
        // The smokebox and its round door with a brass rim, hinges and a handle.
        p.can('#2b3236', [-0.72, 0.895, 0], 0.35, 0.2, along);
        p.ball('#39434a', [-0.8, 0.895, 0], [0.07, 0.285, 0.285]);
        p.ring(BRASS, [-0.815, 0.895, 0], 0.285, 0.018, [0, Math.PI / 2, 0]);
        p.rod(BRASS, [-0.875, 0.83, -0.08], [-0.875, 0.96, 0.08], 0.018);
        p.ball(BRASS, [-0.872, 0.895, 0], 0.042);
        for (const x of [-0.6, -0.26, 0.08])
          p.ring(BRASS, [x, 0.895, 0], 0.338, 0.016, [0, Math.PI / 2, 0]);
        // Handrails on both sides.
        for (const z of [-0.35, 0.35]) {
          p.rod(BRASS, [-0.62, 1.02, z], [0.24, 1.02, z], 0.013);
          for (const x of [-0.56, -0.16, 0.2]) p.ball(BRASS, [x, 1.02, z * 0.97], 0.026);
        }
        // Chimney with its flared crown, brass dome, safety valve and whistle.
        p.can(IRON, [-0.52, 1.25, 0], 0.13, 0.08);
        p.rod(RED, [-0.52, 1.24, 0], [-0.52, 1.6, 0], 0.1, 0.12);
        p.rod(RED, [-0.52, 1.6, 0], [-0.52, 1.74, 0], 0.12, 0.19);
        p.ring(BRASS, [-0.52, 1.74, 0], 0.175, 0.026, FLAT);
        p.can('#1b1413', [-0.52, 1.735, 0], 0.16, 0.02);
        p.can(BRASS, [-0.12, 1.24, 0], 0.17, 0.1);
        p.dome('#ffd35c', [-0.12, 1.28, 0], [0.155, 0.17, 0.155]);
        p.ball(BRASS, [-0.12, 1.46, 0], 0.035);
        p.rod(BRASS, [0.14, 1.2, 0], [0.14, 1.42, 0], 0.028);
        p.can('#ffd35c', [0.14, 1.46, 0], 0.05, 0.09);
        p.ball('#ffd35c', [0.14, 1.52, 0], 0.036);
        // The lamp on top of the smokebox.
        p.block(RED, [-0.78, 1.3, 0], [0.16, 0.2, 0.18], undefined, 0.03);
        p.can(BRASS, [-0.87, 1.3, 0], 0.085, 0.04, along);
        p.cone(BRASS, [-0.78, 1.44, 0], 0.09, 0.1);
        return p.group;
      }),
    ),
  );
  const lamp = new Mesh(
    kit.ball,
    kit.mat('#fff3b0', { emissive: '#ffcf4a', emissiveIntensity: 0.9, roughness: 0.3 }),
  );
  lamp.scale.set(0.03, 0.065, 0.065);
  lamp.position.set(-0.89, 1.3, 0);
  boiler.add(lamp);

  root.add(
    shaded(
      kit.bake('engine-cab', () => {
        const p = new SoftParts(kit);
        // Sides with an arched window each; front and back stay open under the roof.
        for (const z of [-deep, deep]) {
          const side = new Shape();
          side.moveTo(0.24, 0.5);
          side.lineTo(0.88, 0.5);
          side.lineTo(0.88, 1.64);
          side.lineTo(0.24, 1.64);
          side.closePath();
          side.holes.push(moved(arch(0.36, 0.44), 0.55, 1.1));
          p.slab(RED, side, 0.06, [0, 0, z], undefined, 0.012);
          p.block(BRASS, [0.56, 0.99, z * 1.08], [0.52, 0.028, 0.02], undefined, 0.008);
          p.block(BRASS, [0.56, 0.6, z * 1.08], [0.52, 0.028, 0.02], undefined, 0.008);
          p.star(BRASS, [0.56, 0.79, z * 1.1], 0.09);
        }
        p.block(RED, [0.26, 0.86, 0], [0.05, 0.72, 0.7], undefined, 0.02);
        // Coal at the back.
        p.block(GREEN, [0.86, 0.68, 0], [0.06, 0.36, 0.7], undefined, 0.02);
        for (const [x, y, z, r] of [
          [0.72, 0.86, -0.15, 0.12],
          [0.76, 0.88, 0.1, 0.13],
          [0.62, 0.82, 0.02, 0.11],
          [0.7, 0.94, -0.02, 0.09],
        ] as const)
          p.gem('#2a2326', [x, y, z], r, [x * 9, y * 7, z * 11]);
        p.slab('#2b3236', vault(0.94, 0.1, 0.1), 0.9, [0.56, 1.64, 0], undefined, 0.02);
        p.slab(BRASS, vault(0.97, 0.035, 0.1), 0.93, [0.56, 1.635, 0], undefined, 0.01);
        // The coupling to the first carriage.
        p.rod(IRON, [0.88, 0.36, 0], [1.02, 0.36, 0], 0.035);
        return p.group;
      }),
    ),
  );

  const rolling = wheels(kit, DRIVERS, DRIVER, 8, RED);
  root.add(...rolling);
  const rods = [-1, 1].map((side) => {
    const rod = shaded(
      kit.bake('engine-rod', () => {
        const p = new SoftParts(kit);
        p.block('#d9dee2', [-0.02, 0, 0], [1.16, 0.055, 0.03], undefined, 0.02);
        for (const x of DRIVERS) p.can(BRASS, [x, 0, 0.01], 0.04, 0.05, FLAT);
        return p.group;
      }),
    );
    rod.position.z = side * 0.465;
    root.add(rod);
    return rod;
  });
  const roll = (way: number) => {
    turn(rolling, DRIVER, way);
    rods.forEach((rod, index) => {
      const angle = way / DRIVER + (index ? 0 : Math.PI / 2);
      rod.position.x = Math.cos(angle) * 0.12;
      rod.position.y = DRIVER + Math.sin(angle) * 0.12;
    });
  };
  roll(0);
  return { root, boiler, roll, chimney: [-0.52, 1.78, 0], whistle: [0.14, 1.56, 0] };
}

function moved(shape: Shape, x: number, y: number): Shape {
  const hole = new Shape();
  hole.setFromPoints(
    shape.getPoints(10).map((point) => point.clone().set(point.x + x, point.y + y)),
  );
  return hole;
}

/** The outline of a curved roof: `rise` higher in the middle than at its eaves. */
function vault(width: number, thick: number, rise: number): Shape {
  const half = width / 2;
  const shape = new Shape();
  shape.moveTo(-half, 0);
  shape.quadraticCurveTo(0, rise * 2, half, 0);
  shape.lineTo(half, thick);
  shape.quadraticCurveTo(0, rise * 2 + thick, -half, thick);
  shape.closePath();
  return shape;
}

const CAR_WHEELS = [-0.3, 0.3] as const;
const CAR_WHEEL = 0.17;

/** An open summer carriage: low walls, a bench, posts and a canopy, so everybody can be seen. */
export function buildCar(kit: Kit, color: string, dark: string): Rolling {
  const root = new Group();
  const { width, depth, floor, wall, roof } = CAR;
  const half = width / 2;
  root.add(
    shaded(
      kit.bake(`car-${color}`, () => {
        const p = new SoftParts(kit);
        p.block(IRON, [0, 0.24, 0], [width - 0.1, 0.07, 0.5]);
        p.block(WOOD, [0, floor - 0.13, 0], [width, 0.07, depth], undefined, 0.02);
        // Side walls with a moulded frame round the middle, where numbers and notes go.
        for (const z of [-1, 1]) {
          const face = z * (CAR_FRONT - 0.03);
          p.block(color, [0, (floor - 0.1 + wall) / 2, face], [width, wall - floor + 0.1, 0.06]);
          p.block(CREAM, [0, wall + 0.012, face], [width + 0.04, 0.045, 0.1], undefined, 0.02);
          p.block(BRASS, [0, floor - 0.1, face + z * 0.02], [width, 0.022, 0.04], undefined, 0.01);
          for (const x of [-1, 1])
            p.block(BRASS, [x * (half - 0.03), 0.53, face + z * 0.035], [0.022, 0.34, 0.012]);
        }
        for (const x of [-1, 1]) {
          p.block(dark, [x * (half - 0.03), 0.53, 0], [0.06, 0.42, depth - 0.08]);
          // Posts of turned wood with a brass foot, and a bracket under the roof.
          for (const z of [-1, 1]) {
            const at = [x * (half - 0.05), z * (CAR_FRONT - 0.05)] as const;
            p.rod(CREAM, [at[0], wall, at[1]], [at[0], roof - 0.06, at[1]], 0.024);
            p.ball(BRASS, [at[0], wall + 0.06, at[1]], 0.036);
            p.rod(
              CREAM,
              [at[0], roof - 0.24, at[1]],
              [at[0] - x * 0.16, roof - 0.05, at[1]],
              0.016,
            );
          }
          p.can(IRON, [x * (half + 0.035), 0.3, 0], 0.035, 0.1, [0, 0, Math.PI / 2]);
        }
        // The bench.
        p.block(WOOD, [0, floor + 0.02, -0.06], [width - 0.2, 0.05, 0.42], undefined, 0.02);
        p.block(WOOD, [0, 0.84, -0.33], [width - 0.16, 0.26, 0.04], undefined, 0.02);
        // The canopy with a scalloped edge.
        p.slab(color, vault(width + 0.1, 0.07, 0.07), depth + 0.1, [0, roof - 0.1, 0]);
        p.slab(
          CREAM,
          vault(width + 0.13, 0.03, 0.07),
          depth + 0.13,
          [0, roof - 0.115, 0],
          undefined,
          0.01,
        );
        const drops = 7;
        for (let drop = 0; drop < drops; drop++) {
          const x = (drop - (drops - 1) / 2) * ((width + 0.02) / drops);
          const lift = 0.07 * (1 - (x / half) ** 2);
          for (const z of [-1, 1])
            p.ball(
              drop % 2 ? CREAM : color,
              [x, roof - 0.13 + lift, z * (CAR_FRONT + 0.045)],
              [0.082, 0.085, 0.022],
            );
        }
        return p.group;
      }),
    ),
  );
  const rolling = wheels(kit, CAR_WHEELS, CAR_WHEEL, 6, dark);
  root.add(...rolling);
  return { root, roll: (way) => turn(rolling, CAR_WHEEL, way) };
}

const WAGON_WHEELS = [-1.6, -1.05, 1.05, 1.6] as const;
const WAGON_WHEEL = 0.21;

/** The freight wagon: a trussed bed with four crates in a square and a sign on each side. */
export function buildWagon(kit: Kit): Rolling {
  const root = new Group();
  const { width, bed, crate, sign } = WAGON;
  root.add(
    shaded(
      kit.bake('wagon', () => {
        const p = new SoftParts(kit);
        p.block(WOOD, [0, bed - 0.07, 0], [width, 0.14, 1.06], undefined, 0.03);
        for (let plank = 0; plank < 13; plank++)
          p.block(
            '#a56a3c',
            [(plank - 6) * 0.313, bed - 0.003, 0],
            [0.28, 0.02, 1.08],
            undefined,
            0.008,
          );
        p.block(RED, [0, 0.42, 0], [width - 0.2, 0.09, 0.6], undefined, 0.02);
        for (const z of [-0.36, 0.36]) {
          for (const x of [-1, 1]) {
            p.rod(IRON, [x * 1.9, bed - 0.14, z], [x * 0.6, 0.44, z], 0.028);
            p.rod(IRON, [x * 0.6, bed - 0.14, z], [x * 0.6, 0.44, z], 0.028);
            p.rod(IRON, [x * 1.32, 0.3, z], [x * 1.32, bed - 0.14, z], 0.05);
            p.block(IRON, [x * 1.32, 0.27, z], [0.86, 0.09, 0.08], undefined, 0.02);
          }
        }
        for (const x of [-1, 1]) {
          p.can(IRON, [x * (width / 2 + 0.03), 0.42, 0], 0.045, 0.14, [0, 0, Math.PI / 2]);
          // A stake at each corner.
          for (const z of [-0.46, 0.46])
            p.rod(IRON, [x * 1.95, bed, z], [x * 1.95, bed + 0.3, z], 0.03);
        }
        return p.group;
      }),
    ),
  );
  for (const [x, y] of [
    [-0.5, 1.5],
    [0.5, 1.5],
    [-0.5, 0.5],
    [0.5, 0.5],
  ] as const) {
    const box = buildCrate(kit);
    box.position.set(x * crate, bed + y * crate, 0);
    root.add(box);
  }
  const far = crate + sign / 2 + 0.1;
  for (const [x, y, z, post] of [
    [0, bed + 2 * crate + sign / 2 + 0.02, 0.44, 'none'],
    [far, bed + crate, 0.44, 'foot'],
    [0, bed - sign / 2 - 0.05, 0.56, 'none'],
    [-far, bed + crate, 0.44, 'foot'],
  ] as const) {
    const board = buildBoard(kit);
    board.position.set(x, y, z);
    root.add(board);
    if (post === 'foot') {
      const foot = shaded(
        kit.bake('sign-foot', () => {
          const p = new SoftParts(kit);
          p.rod(CREAM, [0, -crate, 0], [0, -0.2, 0], 0.035);
          p.ball(BRASS, [0, -crate + 0.05, 0], 0.06);
          return p.group;
        }),
      );
      foot.position.set(x, y, z - 0.05);
      root.add(foot);
    }
  }
  const rolling = wheels(kit, WAGON_WHEELS, WAGON_WHEEL, 6, RED);
  root.add(...rolling);
  return { root, roll: (way) => turn(rolling, WAGON_WHEEL, way) };
}

/** A crate of one unit; its front is calm, because its number stands there. */
function buildCrate(kit: Kit): Mesh {
  return shaded(
    kit.bake('crate', () => {
      const p = new SoftParts(kit);
      const light = '#e3b273';
      p.block('#c98a4b', [0, 0, 0], [0.93, 0.93, 0.93], undefined, 0.03);
      for (const z of [-0.47, 0.47]) {
        for (let plank = 0; plank < 4; plank++)
          p.block(light, [0, (plank - 1.5) * 0.2, z], [0.78, 0.185, 0.03], undefined, 0.01);
        for (const at of [-1, 1]) {
          p.block(WOOD, [0, at * 0.44, z * 1.03], [0.95, 0.09, 0.05], undefined, 0.02);
          p.block(WOOD, [at * 0.44, 0, z * 1.03], [0.09, 0.95, 0.05], undefined, 0.02);
          for (const y of [-0.44, 0.44])
            p.ball(IRON, [at * 0.44, y, z * 1.09], [0.02, 0.02, 0.012]);
        }
      }
      for (const x of [-0.47, 0.47]) {
        p.block(light, [x, 0, 0], [0.03, 0.8, 0.8], undefined, 0.01);
        for (const at of [-1, 1]) p.block(WOOD, [x * 1.02, at * 0.44, 0], [0.04, 0.09, 0.9]);
      }
      return p.group;
    }),
  );
}
function buildBoard(kit: Kit): Mesh {
  return shaded(
    kit.bake('sign-board', () => {
      const p = new SoftParts(kit);
      const { sign } = WAGON;
      p.block('#7d4b00', [0, 0, 0], [sign * 1.2, sign, 0.07], undefined, 0.03);
      p.block('#fffaf0', [0, 0, 0.02], [sign * 1.08, sign * 0.87, 0.07], undefined, 0.03);
      return p.group;
    }),
  );
}

/** The gap between two carriages: a chain, drawn once per joint. */
export function buildCoupling(kit: Kit): Mesh {
  return shaded(
    kit.bake('coupling', () => {
      const p = new SoftParts(kit);
      const gap = PITCH - CAR.width;
      for (const x of [-0.25, 0.25]) p.ring(IRON, [x * gap, 0.29, 0], 0.03, 0.012);
      return p.group;
    }),
  );
}
