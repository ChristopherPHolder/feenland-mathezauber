import { Group, Vector3 } from 'three';
import { ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { Bubbles } from './dive-bubbles';
import { makeAnimal, makeBoat } from './dive-models';

const DEG = Math.PI / 180;
/** Once up and down the rope. */
export const LOOP_SECONDS = 5;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** Half of what has to be in the picture. */
const HALF_WIDTH = 2.9;

/** Where the boat is at this share of its round: down and up again, nose first. */
export function dipAt(share: number): { x: number; y: number; lean: number } {
  const a = share * Math.PI * 2;
  return {
    x: 0.35 + Math.sin(a) * 0.25,
    y: 0.95 + Math.cos(a) * 0.5,
    lean: Math.sin(a) * -0.2,
  };
}

/**
 * The loading scene of the dive: Okta's boat goes down and up along its rope, and a small fish
 * swims round it. Under calm motion the boat stays where it is.
 */
export class DiveLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly fx = new ParticleSystem({ capacity: 4, pinned: 1 });
  private readonly boat = makeBoat(this.kit);
  private readonly fish = makeAnimal(this.kit, 'clownfish');
  private readonly glow = this.kit.mat('#ffe9a0').color;
  private readonly air = new Bubbles(this.kit.smallBall, 24, '#7cc4e4');

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 28, toneMapping: 'neutral' });
    const { kit, scene, sun, fill, boat, fish } = this;
    sun.position.set(-4, 7, 6);
    sun.color.set('#fffbe8');
    fill.color.set('#dff4ff');
    fill.intensity = 1.5;
    const rope = new Group();
    rope.add(
      kit.bake('loader rope', () => {
        const parts = new Group();
        const line = kit.mat('#c79a55');
        parts.add(kit.rod(line, new Vector3(0, -0.25, 0), new Vector3(0, 2.15, 0), 0.05));
        for (let n = 0; n <= 6; n++) {
          const y = 0.1 + n * 0.3;
          const half = n % 3 ? 0.13 : 0.24;
          const mat = kit.mat(n % 3 ? '#fff3d6' : '#ffc22e');
          parts.add(kit.rod(mat, new Vector3(-half, y, 0), new Vector3(half, y, 0), 0.045));
        }
        // The buoy it hangs from.
        parts.add(
          kit.blob(kit.mat('#e8573f'), 0.34, 0.24, 0.34, 0, 2.2, 0),
          kit.can(kit.mat('#ffffff'), 0.35, 0.09, 0, 2.2, 0),
        );
        return parts;
      }),
    );
    rope.position.x = -1.75;
    scene.add(rope, boat.root, fish.root, this.air, this.fx);
    boat.arm.visible = false;
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.8) / (HALF_WIDTH * 2), (floor - height * 0.08) / 3.2);
    const distance = height / 2 / (room * half);
    camera.position.set(0, 0.9, distance);
    camera.lookAt(0, 0.9, 0);
    // Its lower edge ends right above the pill.
    camera.setViewOffset(width, height, 0, height / 2 + room * 1.5 - floor, width, height);
  }

  protected update(dt: number, t: number) {
    const { calm, boat, fish, fx, air } = this;
    const { x, y, lean } = dipAt(calm ? 0.25 : (t / LOOP_SECONDS) % 1);
    boat.root.position.set(x, y, 0);
    boat.root.rotation.z = calm ? 0 : lean;
    const a = calm ? 0.4 : t * 1.1;
    fish.root.position.set(
      x + Math.cos(a) * 1.9,
      y + 0.15 + Math.sin(a * 2) * 0.25,
      Math.sin(a) * 1.3,
    );
    // Its nose goes first, all the way round.
    fish.root.rotation.y = Math.PI / 2 - a - Math.PI;
    fish.root.scale.setScalar(0.42);
    if (fish.tail) fish.tail.rotation.y = calm ? 0 : Math.sin(t * 10) * 0.5;
    if (!calm) {
      boat.screw.rotation.x += dt * 9;
      if (Math.random() < 0.12) {
        air.blow(x - 1.25, y + 0.1, 0.2, 0.07 + Math.random() * 0.06, -0.3);
      }
    }
    if (!calm) air.step(dt);
    fx.pin(0, x + 1.28, y, 0.2, 1, this.glow, 0.6);
    fx.update(dt);
  }

  override dispose() {
    this.fish.skin.dispose();
    this.air.dispose();
    super.dispose();
    this.kit.dispose();
  }
}
