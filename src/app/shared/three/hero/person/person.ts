import type { AvatarBottom, AvatarHat, AvatarSpec, AvatarTop } from '@feenland/ui';
import { mixColour } from '@feenland/ui';
import {
  type AnimationAction,
  AnimationMixer,
  type Bone,
  type DataTexture,
  DoubleSide,
  Euler,
  Group,
  LoopOnce,
  LoopRepeat,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  Raycaster,
  Skeleton,
  SkinnedMesh,
  Vector3,
} from 'three';
import type { Kit } from '../../toy-kit';
import type { AvatarKit, BoneName, KitRig } from '../rig/avatar-kit';
import { createPalette, paintPalette, type Ramp, roleColour, roleColours } from '../rig/palette';
import {
  BARE_HEAD,
  buildBlush,
  buildFreckles,
  buildHairExtra,
  buildLeafCuff,
  buildBrows,
  buildEyes,
  buildMouth,
  buildSkirt,
  HAIR_LOOKS,
  type HairLook,
  type Mouth,
} from './extras';
import { lantern, leafGeometry, ring, wand, WAND_STAR } from './gear';
import { HEAD } from './shapes';
import { buildGlasses, buildHat } from './wear';
import { buildWings } from './wings';

/** How big the kit's figure is drawn: it is modelled 2.2 tall and stands about 1.3. */
export const RIG_SCALE = 0.58;
/** Things made in world units (wings, a wand, a hat) are this much bigger inside the rig. */
const WORLD = 1 / RIG_SCALE;

/** The clips of the kit. */
export type ClipName =
  | 'idle'
  | 'idle2'
  | 'walk'
  | 'run'
  | 'fly'
  | 'sit'
  | 'floor'
  | 'carry'
  | 'wave'
  | 'cheer'
  | 'reach'
  | 'pick'
  | 'use'
  | 'oops'
  | 'land'
  | 'jump'
  | 'spell'
  | 'raise';

/** The top's body and arms, and the skirt a fairy's dress or leaf tunic adds. */
const TOPS: Readonly<Record<AvatarTop, { body: string; arms: string; skirt?: 'petal' | 'leaf' }>> =
  {
    dress: { body: 'body_coat', arms: 'arms_coat', skirt: 'petal' },
    leaves: { body: 'body_tunic', arms: 'arms_tunic', skirt: 'leaf' },
    vest: { body: 'body_vest', arms: 'arms_vest' },
    tunic: { body: 'body_tunic', arms: 'arms_tunic' },
    // Stored as a tee since the first creator; the kit's nearest is a knight's armour.
    tee: { body: 'body_armour', arms: 'arms_armour' },
    hoodie: { body: 'body_hoodie', arms: 'arms_tunic' },
    jacket: { body: 'body_coat', arms: 'arms_coat' },
  };

/** Legs come with their boots: plain, a knight's, or fur. A skirt goes over plain ones. */
const LEGS: Readonly<Record<AvatarBottom, string>> = {
  skirt: 'legs_boots',
  trousers: 'legs_boots',
  leggings: 'legs_armour',
  shorts: 'legs_fur',
};

/** Hats from the kit. Those that cover the head are worn on the bare skull. */
const KIT_HATS: Readonly<
  Partial<Record<AvatarHat, { parts: readonly string[]; covers: boolean }>>
> = {
  wizard: { parts: ['hat_wizard'], covers: false },
  helmet: { parts: ['hat_helmet', 'hat_visor'], covers: true },
  beanie: { parts: ['hat_bear'], covers: true },
  cap: { parts: ['hood'], covers: true },
};

/**
 * The kit's head is a big, wide toy head. Ours is drawn smaller and narrower (about the neck,
 * in the kit's axes), with its hair, hat and face: a child's head and not a ball.
 */
const HEAD_SHAPE = new Vector3(0.8, 0.88, 0.84);
/** Where the head joins the neck, in the kit's units. */
const NECK = new Vector3(0, 1.22, 0);

/** Heights on the kit's head, in its units: the eyes (glasses sit there) and the mouth. */
const EYE_Y = 1.605;
const MOUTH_Y = 1.36;
/** The hand-made hats were modelled for a head this many times smaller. */
const HAT_SCALE = 2.2;
const HAT_DROP = 0.52;
/** How far above the eyes the brows sit. */
const BROW_RISE = 0.145;

const IDENTITY = new Matrix4();
const SCRATCH_MATRIX = new Matrix4();
/** How far into a gesture's clip its pose is held for a child who asked for calm. */
const CALM_MOMENT = 0.4;
/** Where in its clip the flinch is held, in seconds. */
const OOPS_MOMENT = 0.25;
const BASES: readonly ClipName[] = ['idle', 'idle2', 'walk', 'run', 'fly', 'sit', 'floor'];

/**
 * The avatar as a person (issues #514, #533): a rigged, animated child from the avatar kit,
 * about 1.3 tall with their feet at the origin, facing +z.
 *
 * - `set(spec)` dresses them, and re-dresses them in place while they keep moving;
 * - `base` picks the loop underneath (standing, walking, flying, sitting), `blend` lays
 *   gestures over it by weight, `once` plays a clip through;
 * - `update` moves everything on by `dt` seconds.
 */
export class Person {
  /** Move, turn and scale this. */
  readonly body = new Group();
  /** An extra turn of the head on top of the clip's: set its rotation. */
  readonly head = new Object3D();
  /** Fairy wings, hinged at the back: index < 2 are on the −x side. Empty for a rider. */
  wings: Mesh[] = [];
  /** True when the +x hand holds a wand. */
  wandHand = false;
  /** Where magic leaves the +x hand: on the wand's star, else in the hand. Read its world place. */
  readonly tip = new Object3D();
  spec!: AvatarSpec;

  private readonly rig: KitRig;
  private readonly mixer: AnimationMixer;
  private readonly palette: DataTexture;
  private readonly material: MeshStandardMaterial;
  private readonly shell: MeshStandardMaterial;
  private readonly spaces = new Map<BoneName, Group>();
  private readonly dressed: Object3D[] = [];
  private readonly actions = new Map<ClipName, AnimationAction>();
  private readonly weights = new Map<ClipName, number>();
  private readonly headBone: Bone;
  private readonly headPure = new Quaternion();
  private readonly bends = new Map<
    BoneName,
    { bone: Bone; pure: Quaternion; turn: Quaternion; share: number }
  >();
  private baseClip: ClipName = 'idle';
  private gestures: Partial<Record<ClipName, number>> = {};
  private shot: { name: ClipName; at: number; length: number } | null = null;
  private eyes: Group | null = null;
  private brows: Group | null = null;
  private browY = 0;
  private mouth: Mouth | null = null;
  private clock = 0;
  private nextBlink = 1.2;
  private blinkAt = -1;
  private doubled = false;

  constructor(
    private readonly kit: Kit,
    private readonly parts: AvatarKit,
    spec: AvatarSpec,
  ) {
    this.rig = parts.rig();
    this.rig.root.scale.setScalar(RIG_SCALE);
    this.body.add(this.rig.root);
    this.mixer = new AnimationMixer(this.rig.root);
    this.palette = createPalette(parts.roles);
    this.material = new MeshStandardMaterial({ map: this.palette, roughness: 0.74, metalness: 0 });
    // Hair and hats are shells: seen from inside too, a gap at the hairline shows hair.
    this.shell = new MeshStandardMaterial({
      map: this.palette,
      roughness: 0.8,
      metalness: 0,
      side: DoubleSide,
    });
    this.headBone = this.rig.bone('head');
    this.headPure.copy(this.headBone.quaternion);
    this.set(spec);
    this.update(0, true);
  }

  /** Dresses the person; call it again when their avatar changes. */
  set(spec: AvatarSpec) {
    this.spec = spec;
    this.undress();
    paintPalette(this.palette, this.parts.roles, spec);
    const colours = roleColours(spec);

    const top = TOPS[spec.top] ?? TOPS.tunic;
    this.skinned(top.body);
    this.skinned(top.arms);
    this.skinned(LEGS[spec.bottom] ?? LEGS.trousers);
    if (spec.cape !== 'none') this.skinned('cape');
    if (spec.gear) this.skinned('quiver');

    this.dressHead(spec, colours);

    const hips = this.space('hips');
    const skirt = top.skirt ?? (spec.bottom === 'skirt' ? 'cloth' : null);
    if (skirt) {
      const colour = roleColour(skirt === 'cloth' ? colours.bottom : colours.top);
      this.wear(
        hips,
        this.kit.bake(`skirt|${skirt}|${colour}`, () => buildSkirt(this.kit, skirt, colour)),
      );
    }
    if (spec.shoes === 'leafBoots' && spec.bottom !== 'leggings')
      for (const [bone, x] of [
        ['lowerleg_l', 0.17],
        ['lowerleg_r', -0.17],
      ] as const)
        this.wear(
          this.space(bone),
          this.kit.bake(`cuff|${x}`, () => buildLeafCuff(this.kit, '#5fbf6a', x)),
        );
    if (spec.cape === 'leafCape') {
      // A collar of leaves over the cape.
      const leaf = this.kit.shape('leaf', leafGeometry);
      const green = roleColour(colours.cape);
      const collar = this.kit.bake(`collar|${green}`, () =>
        ring(
          leaf,
          [this.kit.mat(green, { roughness: 0.7 }), this.kit.mat(mixColour(green, '#fffefb', 0.3))],
          9,
          1.27,
          0.2,
          0.3,
          1.05,
          0.9,
        ),
      );
      this.wear(this.space('chest'), collar);
    }

    // What the +x hand holds: a wand points up out of the fist, a lantern hangs from it.
    this.wandHand = spec.held === 'wand';
    this.bend('lowerarm_r', this.wandHand ? WAND_ELBOW : null);
    this.tip.removeFromParent();
    this.tip.position.set(0, 0, 0);
    if (spec.held !== 'none') {
      const item = spec.held === 'wand' ? wand(this.kit) : lantern(this.kit);
      const holder = new Group();
      holder.scale.setScalar(WORLD);
      if (spec.held === 'wand') holder.rotation.set(-Math.PI / 2, 0, 0);
      else holder.position.set(0, -0.02, 0.02);
      holder.add(item);
      if (spec.held === 'wand') {
        this.tip.position.z = WAND_STAR;
        item.add(this.tip);
      }
      this.wear(this.rig.bone('handslot_r'), holder);
    }
    if (!this.tip.parent) this.rig.bone('handslot_r').add(this.tip);

    this.wings = [];
    if (spec.kind === 'fairy') {
      const holder = new Group();
      holder.position.set(0, 1.16, -0.2);
      holder.scale.setScalar(WORLD * 1.12);
      this.wings = buildWings(this.kit, spec.wings, spec.wingColour, holder, 0);
      this.wear(this.space('chest'), holder);
    }

    for (const object of this.dressed)
      object.traverse((child) => {
        const mesh = child as Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = !(mesh.material as { transparent?: boolean }).transparent;
      });
  }

  /** The loop underneath everything else; a change fades over a quarter of a second. */
  base(name: ClipName) {
    this.baseClip = name;
  }

  /** Gestures on top of the base loop, each 0 to 1; what is left out fades away. */
  blend(gestures: Partial<Record<ClipName, number>>) {
    this.gestures = gestures;
  }

  /**
   * Turns a bone further than the clips do, by `turn` in the bone's own space: an elbow bent to
   * hold a wand up, thighs apart to sit astride. `share` (0 to 1) fades it; 0 takes it away.
   */
  bend(name: BoneName, turn: Quaternion | null, share = 1) {
    const known = this.bends.get(name);
    if (!turn || share <= 0) {
      if (known) {
        known.bone.quaternion.copy(known.pure);
        this.bends.delete(name);
      }
      return;
    }
    if (known) {
      known.turn.copy(turn);
      known.share = share;
      return;
    }
    const bone = this.rig.bone(name);
    this.bends.set(name, { bone, pure: bone.quaternion.clone(), turn: turn.clone(), share });
  }

  /** Plays a clip through once, over everything else. */
  once(name: ClipName) {
    const clip = this.parts.clips.get(name);
    if (!clip) return;
    const action = this.action(name);
    action?.reset();
    this.shot = { name, at: 0, length: clip.duration };
  }

  /**
   * Moves the person on by `dt` seconds. `joy` (0 to 1) opens the smile into a laugh. Under
   * `calm` they hold their pose: nothing sways and the eyes stay open.
   */
  update(dt: number, calm: boolean, joy = 0) {
    const step = calm ? 0 : dt;
    this.clock += step;
    this.mix(dt, calm);
    // The clips own the bones; whatever was added last frame comes off first.
    this.headBone.quaternion.copy(this.headPure);
    for (const bend of this.bends.values()) bend.bone.quaternion.copy(bend.pure);
    this.mixer.update(step);
    this.headPure.copy(this.headBone.quaternion);
    this.headBone.quaternion.multiply(this.head.quaternion);
    for (const bend of this.bends.values()) {
      bend.pure.copy(bend.bone.quaternion);
      bend.bone.quaternion.multiply(SCRATCH.identity().slerp(bend.turn, Math.min(1, bend.share)));
    }
    this.face(calm, joy);
  }

  /**
   * Holds one moment of the clips that are playing, `time` seconds in: for a picture, or for a
   * child who asked for calm.
   */
  still(time: number) {
    for (const [name, action] of this.actions) {
      const clip = this.parts.clips.get(name);
      if (clip) action.time = time % clip.duration;
    }
    this.update(0, true);
  }

  /** How high the hips are above the feet's ground right now, in `body`'s units. */
  hipHeight(): number {
    this.body.updateMatrixWorld(true);
    const hips = this.rig.bone('hips').getWorldPosition(new Vector3());
    return this.body.worldToLocal(hips).y;
  }

  /** Frees what belongs to this person alone; the kits keep their shapes. */
  dispose() {
    this.undress();
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.rig.root);
    this.material.dispose();
    this.shell.dispose();
    this.palette.dispose();
    this.body.removeFromParent();
  }

  private mix(dt: number, calm: boolean) {
    // Base loops cross-fade into the one that is wanted.
    const rate = calm ? 1 : Math.min(1, dt / 0.25);
    for (const name of BASES) {
      const have = this.weights.get(name) ?? (name === this.baseClip ? 1 : 0);
      const want = name === this.baseClip ? 1 : 0;
      const next = have + Math.sign(want - have) * Math.min(Math.abs(want - have), rate);
      this.weights.set(name, next);
    }
    const over = new Map<ClipName, number>();
    for (const [name, weight] of Object.entries(this.gestures) as [ClipName, number][])
      if (weight > 0.001) over.set(name, Math.min(1, weight));
    if (this.shot) {
      const shot = this.shot;
      shot.at += calm ? 0 : dt;
      const left = shot.length - shot.at;
      if (left <= 0) {
        this.shot = null;
        this.action(shot.name)?.stop();
      } else {
        const ease = Math.min(1, shot.at / 0.15, left / 0.25);
        over.set(shot.name, Math.max(over.get(shot.name) ?? 0, ease));
      }
    }
    let total = 0;
    for (const weight of over.values()) total += weight;
    const share = total > 1 ? 1 / total : 1;
    const under = 1 - Math.min(1, total);
    const playing = new Map<ClipName, number>();
    for (const name of BASES) {
      const weight = (this.weights.get(name) ?? 0) * under;
      if (weight > 0.001) playing.set(name, weight);
    }
    for (const [name, weight] of over) playing.set(name, (playing.get(name) ?? 0) + weight * share);
    for (const [name, action] of this.actions)
      // Scheduled, not running: a pose held with its clock stopped is not "running".
      if (!playing.has(name) && action.isScheduled()) action.stop();
    for (const [name, weight] of playing) {
      const action = this.action(name);
      if (!action) continue;
      if (!action.isScheduled()) {
        action.play();
        // Stopping an action winds it back; the flinch is held a little way into its clip.
        if (name === 'oops') action.time = OOPS_MOMENT;
      }
      // Asked for calm, a gesture is shown as one telling moment of its clip.
      if (calm && over.has(name) && name !== 'oops')
        action.time = action.getClip().duration * CALM_MOMENT;
      action.setEffectiveWeight(weight);
    }
  }

  private action(name: ClipName): AnimationAction | null {
    const known = this.actions.get(name);
    if (known) return known;
    const clip = this.parts.clips.get(name);
    if (!clip) return null;
    const action = this.mixer.clipAction(clip);
    const through = name === 'land' || name === 'jump' || name === 'pick' || name === 'use';
    action.setLoop(through ? LoopOnce : LoopRepeat, through ? 1 : Infinity);
    action.clampWhenFinished = through;
    // The flinch is held as a pose: looped, it would look like being hit again and again.
    if (name === 'oops') {
      action.timeScale = 0;
      action.time = OOPS_MOMENT;
    }
    this.actions.set(name, action);
    return action;
  }

  private face(calm: boolean, joy: number) {
    const t = this.clock;
    // Blinks come every few seconds, now and then twice.
    if (!calm && t > this.nextBlink) {
      this.blinkAt = t;
      this.doubled = !this.doubled && Math.sin(t * 13.7) > 0.5;
      this.nextBlink = t + (this.doubled ? 0.28 : 2.2 + Math.abs(Math.sin(t * 7.1)) * 2.6);
    }
    const since = t - this.blinkAt;
    const blink = calm || since < 0 || since > 0.16 ? 0 : Math.sin((since / 0.16) * Math.PI);
    // A happy squint while laughing.
    const shut = Math.max(blink, joy * 0.3);
    if (this.eyes) this.eyes.scale.y = 1 - shut * 0.92;
    if (this.brows) this.brows.position.y = this.browY + joy * 0.035;
    this.mouth?.open(joy);
  }

  private dressHead(spec: AvatarSpec, colours: Readonly<Record<string, Ramp>>) {
    const head = this.space('head');
    const kitHat = KIT_HATS[spec.hat];
    const look: HairLook = kitHat?.covers ? BARE_HEAD : (HAIR_LOOKS[spec.hair] ?? HAIR_LOOKS.short);
    for (const name of look.parts)
      this.wear(
        head,
        new Mesh(this.parts.solid(name), name === 'skull' ? this.material : this.shell),
      );
    const hair = colours['hair']!;
    if (look.extra) {
      const extra = look.extra;
      const tie = roleColour(colours['cape']!);
      this.wear(
        head,
        this.kit.bake(`hair|${extra}|${hair.join()}|${tie}`, () =>
          buildHairExtra(this.kit, extra, hair, tie),
        ),
      );
    }

    // The face: eyes that blink, brows, a smile.
    const lift = look.lift;
    const girl = spec.figure !== 'boy';
    const face = this.parts.solid(look.parts[0]!);
    const frontZ = (x: number, y: number) => this.front(face, x, y);
    const eyeY = EYE_Y + lift;
    const eyes = new Group();
    eyes.position.y = eyeY;
    eyes.add(
      this.kit.bake(`eyes|${spec.eyes}|${girl}|${lift}`, () =>
        buildEyes(this.kit, spec.eyes, girl, eyeY, frontZ),
      ),
    );
    this.wear(head, eyes);
    this.eyes = eyes;
    this.browY = 0;
    const browY = eyeY + BROW_RISE;
    const brows = new Group();
    brows.add(
      this.kit.bake(`brows|${spec.hairColour}|${girl}|${lift}`, () =>
        buildBrows(this.kit, spec.hairColour, girl, browY, frontZ),
      ),
    );
    this.wear(head, brows);
    this.brows = brows;
    this.mouth = buildMouth(this.kit, spec.skin, MOUTH_Y + lift, frontZ);
    this.wear(head, this.mouth.group);
    if (spec.freckles)
      this.wear(
        head,
        this.kit.bake(`freckles|${look.parts[0]}|${spec.skin}|${lift}`, () =>
          buildFreckles(this.kit, spec.skin, 1.5 + lift, frontZ),
        ),
      );
    if (girl) this.wear(head, buildBlush(this.kit, 1.46 + lift, frontZ));

    // Hats: the kit's own are worn as they are, the hand-made ones sit on the hair.
    if (kitHat) {
      const tall = kitHat.covers ? 0 : Math.max(0, look.top - 2.16);
      for (const name of kitHat.parts) {
        const hat = new Mesh(this.parts.solid(name), this.shell);
        hat.position.y = tall * 0.9;
        this.wear(head, hat);
      }
    } else if (spec.hat !== 'none') {
      // The old head was an egg; the kit's hair is wider and flatter. The hat's own idea of
      // the head is centred `HAT_DROP` under the top of the hair and grown out to its sides.
      const grow = Math.max(0, look.wide / HAT_SCALE - HEAD.rx * 0.8);
      const hat = buildHat(this.kit, spec, { top: HAT_DROP / HAT_SCALE, grow });
      if (hat) {
        const holder = new Group();
        // Goggles have a strap that must reach round the hair; clips sit down in it.
        const scale = spec.hat === 'goggles' ? look.wide / 0.232 : HAT_SCALE;
        const sink = spec.hat === 'leaf' || spec.hat === 'bow' || spec.hat === 'star' ? 0.09 : 0;
        const forward = spec.hat === 'goggles' ? (look.brow ?? 0) : 0;
        holder.position.set(
          0,
          look.top - (HAT_DROP * scale) / HAT_SCALE - sink + lift,
          forward - 0.03,
        );
        holder.scale.setScalar(scale);
        holder.add(hat);
        this.wear(head, holder);
      }
    }
    const frame = spec.glasses === 'star' ? '#ff6fae' : mixColour(spec.topColour, '#1a1424', 0.55);
    const glasses = buildGlasses(this.kit, spec.glasses, frame);
    if (glasses) {
      const holder = new Group();
      // The kit's eyes are wider apart and lower on the face than the old head's.
      holder.position.set(0, EYE_Y + lift + 0.055, 0.035);
      holder.scale.set(2.35, 2.1, HAT_SCALE);
      holder.add(glasses);
      this.wear(head, holder);
    }
  }

  /** How far forward the face is at (x, y), in the kit's units. */
  private front(face: Mesh['geometry'], x: number, y: number): number {
    const cache = (face.userData['front'] ??= new Map<string, number>()) as Map<string, number>;
    const key = `${x.toFixed(3)}|${y.toFixed(3)}`;
    const known = cache.get(key);
    if (known !== undefined) return known;
    PROBE.geometry = face;
    RAY.set(new Vector3(x, y, 3), TOWARDS);
    const hit = RAY.intersectObject(PROBE, false)[0];
    const z = hit ? hit.point.z : 0.42;
    cache.set(key, z);
    return z;
  }

  /** A part that bends with the skeleton. */
  private skinned(name: string) {
    const part = this.parts.parts.get(name);
    if (!part) return;
    const mesh = new SkinnedMesh(part.geometry, this.material);
    mesh.name = name;
    // Its bounds are those of the rest pose; the figure is small and always in view.
    mesh.frustumCulled = false;
    mesh.bind(new Skeleton(this.rig.bones, part.inverses as Matrix4[]), IDENTITY);
    this.wear(this.rig.root, mesh);
  }

  /** A group on a bone whose children are placed in the kit's units, as the figure rests. */
  private space(name: BoneName): Group {
    let group = this.spaces.get(name);
    if (!group) {
      group = new Group();
      group.matrixAutoUpdate = false;
      group.matrix.copy(this.parts.restInverse(name));
      if (name === 'head')
        group.matrix
          .multiply(SCRATCH_MATRIX.makeTranslation(NECK))
          .multiply(SCRATCH_MATRIX.makeScale(HEAD_SHAPE.x, HEAD_SHAPE.y, HEAD_SHAPE.z))
          .multiply(SCRATCH_MATRIX.makeTranslation(-NECK.x, -NECK.y, -NECK.z));
      this.rig.bone(name).add(group);
      this.spaces.set(name, group);
    }
    return group;
  }

  private wear(on: Object3D, piece: Object3D) {
    on.add(piece);
    this.dressed.push(piece);
  }

  private undress() {
    for (const piece of this.dressed) {
      piece.removeFromParent();
      piece.traverse((child) => {
        if ((child as SkinnedMesh).isSkinnedMesh) (child as SkinnedMesh).skeleton.dispose();
      });
    }
    this.dressed.length = 0;
    this.eyes = null;
    this.brows = null;
    this.mouth = null;
  }
}

/** The elbow bent to hold a wand up in front. */
const WAND_ELBOW = new Quaternion().setFromEuler(new Euler(0, 0, 1.3));
const SCRATCH = new Quaternion();
const RAY = new Raycaster();
const TOWARDS = new Vector3(0, 0, -1);
const PROBE = new Mesh();

/** Builds the person; `parts` is the avatar kit (see `avatarKit`). */
export function buildPerson(kit: Kit, parts: AvatarKit, spec: AvatarSpec): Person {
  return new Person(kit, parts, spec);
}

const THIGHS_APART = 0.42;

/**
 * Sits the person astride something with their hips at the origin of whatever holds their
 * `body`: the sitting clip underneath, thighs apart.
 */
export function seat(person: Person) {
  person.base('sit');
  for (const [bone, side] of [
    ['upperleg_l', 1],
    ['upperleg_r', -1],
  ] as const)
    person.bend(bone, new Quaternion().setFromEuler(new Euler(0, 0, side * THIGHS_APART)));
  person.body.position.set(0, 0, 0);
  person.still(0);
  person.body.position.y = -person.hipHeight();
}
