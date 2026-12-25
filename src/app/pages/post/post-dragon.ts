import { ExtrudeGeometry, Group, type Material, Mesh, Shape } from 'three';
import { INK } from '../../shared/archipelago/figures';
import { approach, FollowChain, Spring } from '../../shared/three/motion';
import type { Kit } from '../../shared/three/toy-kit';
import { shaded } from './post-houses';
import { SoftParts } from '../../shared/archipelago/soft-parts';

const BODY = '#2cc0b3';
const DEEP = '#1d9a90';
const BELLY = '#ffedbe';
const AMBER = '#ffb23e';
const BONE = '#e88c1c';
const NAVY = '#2b4aa0';
const GOLD = '#ffd23f';

/** One wing, spread to +x in the ground plane, with its scalloped edge to the back. */
function wingShape(from: number, to: number): Shape {
  // Front edge and scalloped back edge of the whole wing, cut at `from` and `to`.
  const front = (x: number) => 0.2 + 0.34 * Math.sin(Math.min(1, x / 0.9) * 1.9) - x * 0.22;
  const back = (x: number) =>
    -0.34 + x * 0.12 + 0.13 * Math.abs(Math.sin((x / 1.12) * Math.PI * 3));
  const shape = new Shape();
  const steps = 14;
  for (let step = 0; step <= steps; step++) {
    const x = from + ((to - from) * step) / steps;
    if (step) shape.lineTo(x - from, front(x));
    else shape.moveTo(0, front(x));
  }
  for (let step = steps; step >= 0; step--) {
    const x = from + ((to - from) * step) / steps;
    shape.lineTo(x - from, Math.min(front(x) - 0.02, back(x)));
  }
  shape.closePath();
  return shape;
}

function wingPart(kit: Kit, key: string, from: number, to: number): Mesh {
  return shaded(
    kit.bake(key, () => {
      const p = new SoftParts(kit);
      const skin = new ExtrudeGeometry(wingShape(from, to), {
        depth: 0.012,
        bevelEnabled: true,
        bevelSize: 0.012,
        bevelThickness: 0.012,
        bevelSegments: 1,
      });
      // The shape's y is the way forward (+z).
      skin.rotateX(Math.PI / 2);
      p.group.add(new Mesh(skin, kit.mat(AMBER)));
      const long = to - from;
      if (from === 0) p.rod(BODY, [0, 0.01, 0.18], [long, 0.01, 0.4], 0.055, 0.045);
      else {
        p.rod(BODY, [0, 0.01, 0.4], [long * 0.98, 0.01, 0.14], 0.045, 0.02);
        for (const x of [0.12, 0.34])
          p.rod(BONE, [0, 0.02, 0.38], [x, 0.02, -0.22 + x * 0.1], 0.022, 0.012);
        p.ball('#fff3cf', [0, 0.02, 0.45], [0.04, 0.04, 0.07]);
      }
      return p.group;
    }),
  );
}

/** What the rig does this frame. Everything eases, so a world may switch from one to another. */
export interface DragonPose {
  /** Wing beats per second; 0 folds the wings. */
  readonly beat: number;
  /** How far the wings swing, 0 to 1. */
  readonly swing: number;
  /** 1 spreads the wings, 0 folds them along the back. */
  readonly spread: number;
  /** Nose up (+) or down (−), and leaning to its right (+) or left (−). */
  readonly pitch: number;
  readonly roll: number;
  /** Head: up and down, side to side, tilted like a question. */
  readonly nod: number;
  readonly look: number;
  readonly tilt: number;
  /** Eyes squeezed shut in a laugh or a splash. */
  readonly shut: boolean;
  /** The legs hang back in flight and stand on the ground. */
  readonly standing: boolean;
}

/**
 * The post dragon: a small round one with amber wings, a navy postman's cap and a satchel on its
 * side. About 1.5 long, facing +z, with its feet at the origin when it stands.
 */
export class PostDragon {
  readonly root = new Group();
  /** Rolls and pitches round the middle of the body. */
  readonly body = new Group();
  private readonly head = new Group();
  private readonly lids: Mesh[] = [];
  private readonly wings: { inner: Group; outer: Group; side: number }[] = [];
  private readonly legs: { group: Group; back: boolean }[] = [];
  private readonly tail: Group[] = [];
  private readonly sway = new FollowChain(5, { frequency: 2.6, damping: 0.35, falloff: 0.88 });
  private readonly nod = new Spring(0, { frequency: 2.4, damping: 0.45 });
  private readonly look = new Spring(0, { frequency: 2.4, damping: 0.5 });
  private readonly tilt = new Spring(0, { frequency: 2.2, damping: 0.45 });
  /** The letter it carries in its paws. */
  readonly letter = new Group();
  /** A yellow rain hat over the postman's cap. */
  private readonly hat = new Group();
  private phase = 0;
  private spread = 0;
  private pitch = 0;
  private roll = 0;
  private stand = 1;

  constructor(kit: Kit) {
    const { body, head } = this;
    this.root.add(body);
    body.position.y = 0.42;
    body.add(
      shaded(
        kit.bake('dragon-body', () => {
          const p = new SoftParts(kit);
          p.ball(BODY, [0, 0, 0], [0.31, 0.3, 0.42]);
          p.ball(BELLY, [0, -0.07, 0.05], [0.25, 0.245, 0.375]);
          p.ball(BODY, [0, 0.16, 0.3], [0.2, 0.24, 0.2]);
          for (const [y, z, r] of [
            [0.31, 0.06, 0.075],
            [0.3, -0.1, 0.085],
            [0.24, -0.26, 0.075],
          ] as const)
            p.cone(AMBER, [0, y, z], r, 0.17, [-0.35, 0, 0]);
          // The satchel on its right side, with a letter peeping out and the strap round the neck.
          p.block('#a45f2c', [-0.33, -0.05, -0.04], [0.15, 0.25, 0.32], [0, 0, -0.12], 0.05);
          p.block('#c27a3d', [-0.385, 0.02, -0.04], [0.08, 0.17, 0.33], [0, 0, -0.12], 0.035);
          p.ball(GOLD, [-0.43, -0.03, -0.04], 0.032);
          p.block('#fffdf4', [-0.32, 0.12, -0.03], [0.035, 0.15, 0.22], [0.1, 0, -0.12], 0.012);
          p.ring('#8a4e22', [0, 0.05, 0.08], 0.3, 0.026, [0, 0.35, 0.1]);
          return p.group;
        }),
      ),
    );

    head.position.set(0, 0.3, 0.34);
    body.add(head);
    head.add(
      shaded(
        kit.bake('dragon-head', () => {
          const p = new SoftParts(kit);
          p.ball(BODY, [0, 0.14, 0.06], [0.34, 0.31, 0.32]);
          p.ball(BODY, [0, 0.03, 0.31], [0.235, 0.165, 0.2]);
          p.ball(BELLY, [0, -0.035, 0.29], [0.2, 0.125, 0.185]);
          for (const side of [-1, 1]) {
            p.ball(DEEP, [side * 0.085, 0.12, 0.475], [0.028, 0.022, 0.02]);
            p.ball('#ffffff', [side * 0.185, 0.23, 0.27], [0.105, 0.125, 0.09]);
            p.ball(INK, [side * 0.18, 0.23, 0.335], [0.06, 0.08, 0.045]);
            p.ball('#ffffff', [side * 0.16, 0.265, 0.373], [0.024, 0.028, 0.014]);
            p.ball('#ff9fb0', [side * 0.255, 0.075, 0.27], [0.055, 0.035, 0.04]);
            p.cone('#fff0c9', [side * 0.23, 0.44, -0.1], 0.065, 0.28, [-0.5, 0, -side * 0.45]);
            // Frilled ears.
            p.ball(
              AMBER,
              [side * 0.39, 0.16, -0.05],
              [0.15, 0.1, 0.03],
              [0.2, side * 0.6, side * 0.5],
            );
            p.ball(
              BODY,
              [side * 0.34, 0.14, -0.02],
              [0.09, 0.05, 0.04],
              [0, side * 0.6, side * 0.5],
            );
          }
          p.ball(INK, [0, -0.005, 0.485], [0.075, 0.011, 0.02]);
          // The postman's cap.
          p.can(NAVY, [0, 0.445, 0.05], 0.21, 0.12, [0.12, 0, 0]);
          p.can('#c8202f', [0, 0.405, 0.055], 0.217, 0.045, [0.12, 0, 0]);
          p.ball(NAVY, [0, 0.51, 0.035], [0.265, 0.07, 0.25], [0.12, 0, 0]);
          p.ball('#1b2f6b', [0, 0.385, 0.22], [0.17, 0.02, 0.11], [0.3, 0, 0]);
          p.ball(GOLD, [0, 0.465, 0.255], [0.05, 0.05, 0.022]);
          return p.group;
        }),
      ),
    );
    this.hat.add(
      shaded(
        kit.bake('dragon-rain-hat', () => {
          const p = new SoftParts(kit);
          p.ball('#ffd23f', [0, 0.08, 0], [0.29, 0.21, 0.28]);
          p.ball('#f0b400', [0, -0.035, 0], [0.31, 0.05, 0.3]);
          p.ball('#ffd23f', [0, -0.06, -0.04], [0.44, 0.035, 0.45], [-0.12, 0, 0]);
          return p.group;
        }),
      ),
    );
    this.hat.position.set(0, 0.44, 0.03);
    this.hat.rotation.x = 0.1;
    this.hat.visible = false;
    head.add(this.hat);
    for (const side of [-1, 1]) {
      const lid = kit.blob(kit.mat(DEEP), 0.115, 0.135, 0.1, side * 0.185, 0.23, 0.275);
      lid.visible = false;
      head.add(lid);
      this.lids.push(lid);
    }

    for (const side of [-1, 1]) {
      const inner = new Group();
      inner.position.set(side * 0.2, 0.2, 0.02);
      const outer = new Group();
      outer.position.x = 0.5;
      inner.scale.x = side;
      inner.add(wingPart(kit, 'dragon-wing-in', 0, 0.5), outer);
      outer.add(wingPart(kit, 'dragon-wing-out', 0.5, 1.12));
      body.add(inner);
      this.wings.push({ inner, outer, side });
    }

    for (const [x, z, back] of [
      [-0.19, 0.2, false],
      [0.19, 0.2, false],
      [-0.2, -0.2, true],
      [0.2, -0.2, true],
    ] as const) {
      const group = new Group();
      group.position.set(x, -0.18, z);
      group.add(
        shaded(
          kit.bake(`dragon-leg-${back}`, () => {
            const p = new SoftParts(kit);
            const r = back ? 0.11 : 0.085;
            p.ball(BODY, [0, -0.05, 0], [r, 0.13, r * 1.1]);
            p.ball(BODY, [0, -0.18, 0.05], [r * 0.9, 0.065, r * 1.35]);
            for (const toe of [-0.04, 0, 0.04])
              p.ball('#fff0c9', [toe, -0.2, 0.05 + r * 1.2], [0.018, 0.018, 0.03]);
            return p.group;
          }),
        ),
      );
      body.add(group);
      this.legs.push({ group, back });
    }

    let parent: Group = body;
    for (let link = 0; link < 5; link++) {
      const joint = new Group();
      joint.position.set(0, link ? 0 : -0.02, link ? -0.165 : -0.34);
      const thick = 0.17 - link * 0.028;
      joint.add(
        shaded(
          kit.bake(`dragon-tail-${link}`, () => {
            const p = new SoftParts(kit);
            p.ball(BODY, [0, 0, -0.07], [thick, thick * 0.95, 0.14]);
            p.ball(BELLY, [0, -thick * 0.3, -0.07], [thick * 0.75, thick * 0.72, 0.125]);
            if (link < 4) p.cone(AMBER, [0, thick + 0.03, -0.08], 0.05, 0.12, [-0.4, 0, 0]);
            else
              p.slab(
                AMBER,
                [
                  [0, 0.1],
                  [0.17, -0.08],
                  [0.06, -0.09],
                  [0, -0.26],
                  [-0.06, -0.09],
                  [-0.17, -0.08],
                ],
                0.05,
                [0, 0, -0.16],
                [Math.PI / 2, 0, 0],
                0.015,
              );
            return p.group;
          }),
        ),
      );
      parent.add(joint);
      parent = joint;
      this.tail.push(joint);
    }

    const { letter } = this;
    letter.add(buildEnvelope(kit));
    letter.scale.setScalar(0.62);
    letter.position.set(0, -0.36, 0.3);
    letter.rotation.x = -1.1;
    body.add(letter);
  }

  /** Puts the rain hat on, 0 to 1: it drops onto the head. */
  wearHat(on: number) {
    this.hat.visible = on > 0.02;
    this.hat.scale.setScalar(Math.max(0.01, 0.4 + 0.6 * on));
    this.hat.position.y = 0.44 + (1 - on) * 0.7;
  }

  /** Turns this dragon into a see-through one: where the cards laid so far would take it. */
  haunt(opacity: number) {
    const clear = new Map<Material, Material>();
    this.root.traverse((part) => {
      if (!(part instanceof Mesh)) return;
      const solid = part.material as Material;
      let glass = clear.get(solid);
      if (!glass) {
        glass = solid.clone();
        glass.transparent = true;
        glass.opacity = opacity;
        clear.set(solid, glass);
        this.own.push(glass);
      }
      part.material = glass;
      part.castShadow = false;
    });
    this.letter.visible = false;
  }
  private readonly own: Material[] = [];
  dispose() {
    for (const material of this.own) material.dispose();
  }

  /** Snaps the soft parts to where they rest, for a dragon that appears anew. */
  settle(heading: number) {
    this.sway.snap(heading);
    for (const spring of [this.nod, this.look, this.tilt]) spring.snap(0);
  }

  animate(dt: number, t: number, heading: number, pose: DragonPose, calm: boolean) {
    this.phase += dt * pose.beat * Math.PI * 2;
    this.spread = approach(this.spread, pose.spread, 9, dt);
    this.pitch = approach(this.pitch, pose.pitch, 8, dt);
    this.roll = approach(this.roll, pose.roll, 8, dt);
    this.stand = approach(this.stand, pose.standing ? 1 : 0, 9, dt);
    const { body, head, spread } = this;
    body.rotation.set(-this.pitch, 0, this.roll);

    const beat = calm ? 0.25 : Math.sin(this.phase) * pose.swing;
    const late = calm ? 0.1 : Math.sin(this.phase - 0.9) * pose.swing;
    for (const { inner, outer, side } of this.wings) {
      // Folded: up and back along the body. Spread: flat, beating up and down.
      const up = spread * (0.16 + beat * 0.75) + (1 - spread) * 0.62;
      const size = 0.76 + 0.24 * spread;
      inner.scale.set(side * size, size, size);
      inner.rotation.set(0, side * (1 - spread) * 1.12, side * up, 'YXZ');
      outer.rotation.set(
        0,
        (1 - spread) * 0.7,
        spread * (0.05 + late * 0.55) + (1 - spread) * 0.35,
      );
    }
    for (const { group, back } of this.legs) {
      const hang = back ? 1.15 : 0.75;
      group.rotation.x = (1 - this.stand) * (hang + (calm ? 0 : Math.sin(this.phase * 0.5) * 0.08));
    }

    head.rotation.set(
      -this.nod.step(dt, pose.nod) + this.pitch * 0.55,
      this.look.step(dt, pose.look),
      this.tilt.step(dt, pose.tilt) - this.roll * 0.45,
    );
    const blink = !calm && (t % 3.7 < 0.13 || (t + 1.9) % 6.1 < 0.12);
    for (const lid of this.lids) lid.visible = pose.shut || blink;

    const wag = calm ? 0 : Math.sin(t * 2.2) * 0.14;
    const bends = this.sway.step(dt, heading);
    this.tail.forEach((joint, link) => {
      joint.rotation.y =
        Math.max(-0.7, Math.min(0.7, (bends[link] ?? 0) * 0.9)) + wag * (0.5 + link * 0.25);
      joint.rotation.x =
        0.1 - link * 0.075 - (calm ? 0 : Math.sin(t * 3 - link * 0.6) * 0.05 * spread);
    });
  }
}

/** An envelope lying in the x–y plane, about 0.8 wide, with a red seal and a stamp. */
export function buildEnvelope(kit: Kit, express = false): Mesh {
  return shaded(
    kit.bake(`envelope-${express}`, () => {
      const p = new SoftParts(kit);
      const paper = express ? '#ffe27a' : '#fffdf6';
      const fold = express ? '#e9b52c' : '#e4d9c3';
      p.block(paper, [0, 0, 0], [0.84, 0.56, 0.07], undefined, 0.03);
      for (const z of [-0.04, 0.04]) {
        p.slab(
          fold,
          [
            [-0.39, 0.25],
            [0.39, 0.25],
            [0, -0.06],
          ],
          0.03,
          [0, 0, z],
          undefined,
          0.01,
        );
        p.slab(
          paper,
          [
            [-0.35, 0.25],
            [0.35, 0.25],
            [0, -0.025],
          ],
          0.034,
          [0, 0.012, z],
          undefined,
          0.01,
        );
        p.can('#d8323f', [0, -0.03, z * 1.5], 0.085, 0.03, [Math.PI / 2, 0, 0]);
      }
      return p.group;
    }),
  );
}
