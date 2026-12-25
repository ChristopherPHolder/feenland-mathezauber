import { Color, Group, Mesh, TorusGeometry, Vector3 } from 'three';
import { approach, clamp01, easeOutBack, smooth } from '../../shared/three/motion';
import { ParticleShape, type ParticleSystem } from '../../shared/three/particles';
import type { Kit } from '../../shared/three/toy-kit';
import { duskOf } from './market-dusk';
import { type Olli, roundedBox } from './market-models';

/** Particle slots the evening pins: a halo per lantern, then the fireflies. */
export const EVENING_PINS = 12;
const LANTERNS = [new Vector3(-1.35, 3.3, 0.4), new Vector3(1.75, 3.3, 0.4)];
const WARM = new Color('#ffb347');
const FLY = new Color('#e8ff8a');
/** The rolled up shutter, high over the picture. */
const SHUTTER_UP = 6.6;
/** How deep in the shop the shutter and the bell hang. */
const DEPTH = { shutter: -0.75, bell: 0.35 };

/**
 * The end of a market day, played by the shop: Olli yawns more and more, the wooden shutter
 * rattles down, the lanterns take over from the sun, and at sunset the evening bell swings and
 * Olli puts his nightcap on. The shop stays open all the same.
 */
export class Evening {
  readonly root = new Group();
  private readonly shutter = new Group();
  private readonly bell = new Group();
  private readonly cap: Mesh;
  private readonly mouth: Mesh;
  private readonly lids: Mesh[];
  private yawnAt = 3;
  private setAt = -100;
  private isSet = false;
  private drop = 0;
  /** How far down the shutter comes: a good piece of it shows under the time track. */
  private down = 4.2;
  /** 0 to 1 while Olli yawns: his arms go up with it. */
  yawn = 0;

  constructor(kit: Kit) {
    this.shutter.add(
      kit.bake('shutter', () => {
        const group = new Group();
        for (let slat = 0; slat < 9; slat++) {
          const board = new Mesh(
            roundedBox(7.4, 0.25, 0.08, 0.04),
            kit.mat(slat % 2 ? '#c77f45' : '#b86f39'),
          );
          board.position.set(0.2, 0.13 + slat * 0.26, 0);
          group.add(board);
        }
        const rail = new Mesh(roundedBox(7.5, 0.13, 0.16, 0.05), kit.mat('#7a4a24'));
        rail.position.set(0.2, -0.02, 0);
        group.add(rail);
        return group;
      }),
    );
    this.shutter.position.set(0, SHUTTER_UP, DEPTH.shutter);
    const brass = kit.mat('#f6c945', { metalness: 0.6, roughness: 0.25 });
    const dome = new Mesh(kit.hemisphere, brass);
    dome.scale.set(0.2, 0.26, 0.2);
    dome.position.y = -0.46;
    const lip = new Mesh(new TorusGeometry(0.2, 0.03, 8, 24), brass);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = -0.46;
    this.bell.add(
      kit.rod(kit.mat('#7a4a24'), new Vector3(0, 0.9, 0), new Vector3(0, -0.22, 0), 0.015),
      dome,
      lip,
      kit.blob(kit.mat('#8a5a1c'), 0.06, 0.06, 0.06, 0, -0.52, 0),
    );
    this.bell.position.set(0.28, 3.62, DEPTH.bell);
    this.root.add(this.shutter, this.bell);

    this.cap = kit.bake('nightcap', () => {
      const group = new Group();
      const cloth = kit.mat('#5b6fd0');
      const white = kit.mat('#fdf6ff');
      group.add(kit.blob(white, 0.25, 0.06, 0.23, 0, 0.01, 0));
      group.add(kit.blob(cloth, 0.21, 0.17, 0.19, 0, 0.09, 0));
      group.add(kit.blob(cloth, 0.14, 0.14, 0.13, 0.1, 0.2, 0));
      group.add(kit.blob(cloth, 0.09, 0.12, 0.09, 0.23, 0.2, 0.02));
      group.add(kit.blob(white, 0.07, 0.07, 0.07, 0.3, 0.08, 0.04));
      return group;
    });
    this.cap.position.set(0, 0.17, 0);
    this.cap.visible = false;
    this.mouth = kit.blob(kit.mat('#7a2f35'), 1, 1, 1, 0, -0.15, 0.32);
    this.lids = [-1, 1].map((side) =>
      kit.blob(kit.mat('#7a4c2c'), 1, 1, 1, side * 0.12, 0.09, 0.245),
    );
  }

  /** The nightcap, the yawn and the heavy eyelids belong to Olli's head. */
  dress(olli: Olli) {
    olli.head.add(this.cap, this.mouth, ...this.lids);
  }

  /** Hangs the shutter and the bell under the top edge, which `top` tells for a depth. */
  hang(top: (depth: number) => number) {
    this.down = Math.min(4.2, top(DEPTH.shutter) - 0.32);
    this.bell.position.y = Math.min(3.62, top(DEPTH.bell) - 0.05);
  }

  update(sunset: number, timed: boolean, calm: boolean, fx: ParticleSystem, dt: number, t: number) {
    this.root.visible = timed;
    const set = timed && sunset >= 1;
    if (set && !this.isSet) this.setAt = t;
    this.isSet = set;
    const since = t - this.setAt;
    const dusk = timed ? duskOf(sunset) : 0;

    // The shutter comes down slat by slat, and the last bit with a rattle.
    const goal = set ? 1 : smooth(clamp01((sunset - 0.55) / 0.45)) * 0.72;
    this.drop = calm ? goal : approach(this.drop, goal, set ? 7 : 3, dt);
    this.shutter.position.y = SHUTTER_UP + (this.down - SHUTTER_UP) * this.drop;
    this.shutter.rotation.z =
      calm || !set || since > 0.9 ? 0 : Math.sin(since * 42) * 0.012 * (1 - since / 0.9);
    this.bell.rotation.z =
      calm || !set || since > 4 ? 0 : Math.sin(since * 7.5) * 0.65 * (1 - since / 4) ** 1.4;

    // Olli gets sleepy. After sunset he only blinks awake now and then.
    const sleepy = clamp01((sunset - 0.45) / 0.55);
    if (sleepy > 0 && !calm && t > this.yawnAt + 2) this.yawnAt = t + 5.5 - sleepy * 3;
    const breath = clamp01((t - this.yawnAt) / 1.9);
    this.yawn = sleepy > 0 && !calm && breath > 0 && breath < 1 ? Math.sin(breath * Math.PI) : 0;
    const gape = smooth(this.yawn);
    this.mouth.visible = gape > 0.02;
    this.mouth.scale.set(0.03 + gape * 0.05, 0.01 + gape * 0.085, 0.045);
    const tired = Math.max(gape, set ? 0.62 : sleepy * 0.45);
    for (const lid of this.lids) {
      lid.visible = tired > 0.05;
      lid.scale.set(0.055, 0.058 * tired, 0.032);
      lid.position.y = 0.125 - 0.045 * tired;
    }
    this.cap.visible = set;
    this.cap.scale.setScalar(calm ? 1 : Math.max(0.01, easeOutBack(clamp01((since - 0.5) / 0.5))));

    LANTERNS.forEach(({ x, y, z }, n) =>
      fx.pin(
        n,
        x,
        y,
        z,
        1.5 + dusk * 1.5,
        WARM,
        dusk * (0.6 + (calm ? 0 : Math.sin(t * 3 + n * 2) * 0.05)),
      ),
    );
    for (let n = 0; n < EVENING_PINS - 2; n++) {
      // Fireflies come in through the window and hover over the shelves.
      const at = calm ? n : t * 0.35 + n * 1.9;
      const blink = calm ? 0.7 : 0.55 + Math.sin(t * 2 + n * 2.4) * 0.45;
      fx.pin(
        n + 2,
        -2.6 + ((n * 0.61) % 1) * 5.4 + Math.sin(at * 1.3) * 0.5,
        2.75 + ((n * 0.37) % 1) * 1.1 + Math.cos(at * 1.7) * 0.2,
        -0.4 + Math.sin(at) * 0.4,
        0.2,
        FLY,
        clamp01((sunset - 0.7) / 0.3) * blink,
      );
    }
    if (!set || calm || since > 2.2 || Math.random() > dt * 9) return;
    // The bell's notes float off.
    const spec = fx.spec.reset();
    spec.shape = ParticleShape.Note;
    spec.life = 1.4;
    spec.size = 0.3;
    spec.grow = 0.2;
    spec.color.set('#ffe07a');
    fx.emit(
      0.28,
      this.bell.position.y - 0.42,
      0.5,
      (Math.random() - 0.5) * 1.6,
      0.3 + Math.random() * 0.5,
      0,
    );
  }
}
