import { Group, Mesh } from 'three';
import { SoftParts } from '../../shared/archipelago/soft-parts';
import { clamp01, smooth } from '../../shared/three/motion';
import { Kit } from '../../shared/three/toy-kit';
import type { SpriteId } from './duel';
import { DUEL_PLACES, type DuelPlace } from './duel-places';

/** Where they sit: between the two fighters, and in a bunch on either side. x, z, size, look. */
const SEATS: readonly (readonly [number, number, number, number])[] = [
  [-0.42, -1.75, 0.95, 0],
  [0.06, -1.95, 1.1, 1],
  [0.5, -1.72, 0.9, 2],
  [-2.55, -1.35, 1, 2],
  [-3.05, -0.95, 1.1, 0],
  [-3.6, -1.3, 1, 1],
  [2.6, -1.4, 1, 1],
  [3.1, -1, 1.1, 2],
  [3.7, -1.35, 1, 0],
];

/**
 * The small creatures that live in the place and watch the duel. They jump at a hit, higher for
 * a big one, duck while the sprite's bolt is nearly ready, and hop all through a win. Under calm
 * motion they only duck.
 */
export class DuelCrowd {
  readonly root = new Group();
  private readonly kit = new Kit();
  private readonly seats: Mesh[];
  private cheerAt = -10;
  private cheerSize = 0;
  private duck = 0;

  constructor(id: SpriteId) {
    const place = DUEL_PLACES[id];
    this.seats = SEATS.map(([x, z, size, look]) => {
      const mesh = this.kit.bake(`watcher-${look}`, () => {
        const parts = new SoftParts(this.kit);
        watcher(parts, place.crowd[look], place.ears);
        return parts.group;
      });
      mesh.position.set(x, 0, z);
      mesh.scale.setScalar(size);
      mesh.rotation.y = x < -1 ? 0.55 : x > 1 ? -0.55 : 0;
      mesh.castShadow = true;
      this.root.add(mesh);
      return mesh;
    });
  }

  cheer(t: number, size = 1) {
    this.cheerAt = t;
    this.cheerSize = size;
  }

  update(t: number, dt: number, afraid: boolean, won: boolean, calm: boolean) {
    this.duck += ((afraid ? 1 : 0) - this.duck) * Math.min(1, dt * 9);
    this.seats.forEach((seat, index) => {
      const size = SEATS[index][2];
      const since = t - this.cheerAt - (index % 3) * 0.06;
      let hop = 0;
      if (!calm) {
        if (won) hop = Math.abs(Math.sin(t * 5 + index * 0.9)) * 0.22;
        else if (since > 0 && since < 0.7)
          hop = Math.abs(Math.sin((since / 0.7) * Math.PI * 2)) * 0.26 * this.cheerSize;
      }
      // Ducked, they are flat and wide; in the air a little longer.
      const low = smooth(clamp01(this.duck)) * 0.45;
      const sway = calm ? 0 : Math.sin(t * 2 + index * 1.7) * 0.02;
      seat.position.y = hop * (1 - this.duck);
      seat.scale.set(size * (1 + low * 0.35), size * (1 - low + hop * 0.4 + sway), size);
    });
  }

  dispose() {
    this.kit.dispose();
  }
}

function watcher(p: SoftParts, coat: string, ears: DuelPlace['ears']) {
  p.ball(coat, [0, 0.19, 0], [0.2, 0.22, 0.18]);
  p.ball('#fff6e6', [0, 0.14, 0.1], [0.13, 0.13, 0.1]);
  for (const side of [-1, 1]) {
    p.ball(coat, [side * 0.1, 0.03, 0.1], [0.06, 0.035, 0.08]);
    // Arms up: they cheer all the time.
    p.ball(coat, [side * 0.22, 0.25, 0.04], [0.04, 0.09, 0.04], [0, 0, side * -0.7]);
    const high = ears === 'eyes' ? 0.44 : 0.28;
    if (ears === 'eyes') p.ball(coat, [side * 0.09, high, 0.05], 0.075);
    p.ball('#ffffff', [side * 0.075, high, 0.13], [0.052, 0.06, 0.04]);
    p.ball('#2a2148', [side * 0.072, high, 0.162], [0.028, 0.036, 0.02]);
    if (ears === 'round') p.ball(coat, [side * 0.13, 0.41, 0], [0.07, 0.07, 0.035]);
    if (ears === 'long')
      p.ball(coat, [side * 0.08, 0.52, 0], [0.045, 0.16, 0.035], [0, 0, side * -0.16]);
    if (ears === 'leaf')
      p.ball(coat, [side * 0.17, 0.42, 0], [0.05, 0.13, 0.03], [0, 0, side * -0.75]);
  }
  if (ears === 'tuft') {
    p.ball('#ff8a3d', [0, 0.23, 0.2], [0.04, 0.025, 0.05]);
    for (const lean of [-0.4, 0, 0.4])
      p.ball(coat, [lean * 0.12, 0.45, 0], [0.025, 0.07, 0.025], [0, 0, -lean]);
  } else p.ball('#7a2f4a', [0, 0.2, 0.17], [0.045, 0.028, 0.02]);
}
