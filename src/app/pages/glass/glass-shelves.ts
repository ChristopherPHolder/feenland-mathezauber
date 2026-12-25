import { BoxGeometry, Group, Mesh, Vector3 } from 'three';
import type { Kit } from '../../shared/three/toy-kit';
import { GLASS } from './glass-frame';

/** The workshop's right side starts here, past the window and the showpieces next to it. */
export const SHELF_FROM = 3;
const WOOD = '#a8794c';
const DARK_WOOD = '#7d5836';
/** What stands on the high shelf, from left to right: a colour of glass and a shape. */
const HIGH = [
  [3, 'flask'],
  [1, 'vase'],
  [2, 'jar'],
  [4, 'flask'],
  [5, 'vase'],
  [3, 'jar'],
  [1, 'flask'],
  [4, 'jar'],
  [2, 'vase'],
] as const;
const HIGH_Y = 4.85;
const RACK = { from: 3.3, to: 8.6, height: 1.15, z: 0.55 } as const;

/**
 * The rest of the workshop: a high shelf of coloured glass and a rack of glass sheets along the
 * wall, right of the window. A wide screen looks there behind the controls.
 */
export function buildShelves(kit: Kit): Mesh {
  return kit.bake('shelves', () => {
    const room = new Group();
    const wood = kit.mat(WOOD);
    const dark = kit.mat(DARK_WOOD);
    const plank = (w: number, h: number, d: number, x: number, y: number, z: number, of = wood) => {
      const board = new Mesh(new BoxGeometry(w, h, d), of);
      board.position.set(x, y, z);
      room.add(board);
      return board;
    };

    const width = HIGH.length * 0.66 + 0.2;
    plank(width, 0.1, 0.5, SHELF_FROM + width / 2, HIGH_Y, 0.27);
    for (const x of [0.4, width / 2, width - 0.4])
      plank(0.09, 0.3, 0.34, SHELF_FROM + x, HIGH_Y - 0.2, 0.18, dark);
    HIGH.forEach(([colour, shape], n) => {
      const glass = kit.mat(GLASS[colour]);
      const cork = kit.mat('#d9b98c');
      const x = SHELF_FROM + 0.43 + n * 0.66;
      const foot = HIGH_Y + 0.05;
      const up = (from: number, to: number, wide: number, narrow: number, of = glass) =>
        room.add(
          kit.rod(
            of,
            new Vector3(x, foot + from, 0.27),
            new Vector3(x, foot + to, 0.27),
            wide,
            narrow,
          ),
        );
      if (shape === 'flask') {
        room.add(kit.blob(glass, 0.21, 0.2, 0.21, x, foot + 0.19, 0.27));
        up(0.3, 0.6, 0.075, 0.065);
        up(0.58, 0.68, 0.075, 0.08, cork);
      } else if (shape === 'vase') {
        up(0, 0.4, 0.11, 0.2);
        up(0.4, 0.56, 0.2, 0.09);
        up(0.56, 0.66, 0.09, 0.15);
      } else {
        up(0, 0.42, 0.18, 0.18);
        up(0.42, 0.5, 0.14, 0.14, cork);
      }
    });

    // The rack: sheets of glass stand in it like books.
    const { from, to, height, z } = RACK;
    plank(to - from, 0.1, 0.7, (from + to) / 2, 0.14, z);
    plank(to - from, 0.08, 0.08, (from + to) / 2, height, z + 0.3, dark);
    for (let x = from; x <= to + 0.01; x += (to - from) / 3)
      plank(0.1, height + 0.12, 0.7, x, (height + 0.12) / 2, z, dark);
    let n = 0;
    for (let x = from + 0.24; x < to - 0.1; x += 0.23, n++) {
      if (n % 8 === 7) continue;
      const tall = 0.86 + ((n * 7) % 5) * 0.09;
      const sheet = plank(
        0.06,
        tall,
        0.56,
        x,
        0.19 + tall / 2,
        z,
        kit.mat(GLASS[1 + ((n * 3) % 5)]),
      );
      sheet.rotation.z = -0.1;
    }
    return room;
  });
}
