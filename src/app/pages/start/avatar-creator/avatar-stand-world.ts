import { type AvatarSpec, avatarKey } from '@feenland/ui';
import {
  AdditiveBlending,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Points,
  PointsMaterial,
  TorusGeometry,
  Vector3,
  DirectionalLight,
} from 'three';
import { clamp01, smooth } from '../../../shared/three/motion';
import type { DragonModel } from '../../../shared/three/dragons/dragon-model';
import { buildBuddy } from '../../../shared/three/hero/person/buddy';
import { buildPerson, type Person } from '../../../shared/three/hero/person/person';
import { disposeTree, Stage } from '../../../shared/three/stage';
import type { StateWorld } from '../../../shared/three/three-stage';
import { Kit } from '../../../shared/three/toy-kit';

/**
 * What the camera looks at: the whole child, their face up close, their back (to show a
 * fairy's wings) or the rider's baby dragon too.
 */
export type StandFocus = 'full' | 'face' | 'back' | 'dragon';

/** What the creator's stand shows. */
export interface StandState {
  readonly spec: AvatarSpec;
  /** Goes up on every change; each new value makes the child hop and laugh. */
  readonly hop: number;
  /** How far the child has turned the stand by dragging it, in radians. */
  readonly spin: number;
  readonly focus: StandFocus;
}

/** Each framing: the middle of what to show and how tall and wide a box must fit. */
const FRAMES: Readonly<
  Record<StandFocus, { x: number; y: number; z: number; h: number; w: number }>
> = {
  full: { x: 0, y: 0.8, z: 0, h: 1.75, w: 1.3 },
  face: { x: 0, y: 1.19, z: 0, h: 0.62, w: 0.6 },
  back: { x: 0, y: 0.85, z: 0, h: 1.75, w: 1.5 },
  dragon: { x: 0.25, y: 0.62, z: 0.05, h: 1.45, w: 1.7 },
};
/** Three-quarter view, turned toward the child. */
const FACING = 0.32;
const SWAY = 0.28;
const SWAY_SECONDS = 10;
const HOP_SECONDS = 1.1;
/** Where the rider's baby dragon sits: on the stand beside the child, turned half toward them. */
const DRAGON_AT = new Vector3(0.52, 0, 0.12);
const DRAGON_TURN = -0.45;
const DRAGON_SCALE = 0.62;
const SPARKS = 46;
const WHITE = new Color('#ffffff');

/**
 * The avatar creator's 3D stand: the child the player is making, on a round pastel stand that
 * sways slowly so every side shows. They breathe, blink and look about; every change makes them
 * hop with a laugh and a wave. A fairy hovers on fluttering wings in a cloud of fairy lights; a
 * dragon rider stands with their baby dragon sitting beside them. The camera moves in on the face for the face,
 * hair and hat, and takes in the baby dragon too. Under calm motion it holds still and does not hop.
 */
export class AvatarStandWorld extends Stage implements StateWorld<StandState> {
  private readonly kit = new Kit();
  private readonly stand = new Group();
  private readonly figure = new Group();
  private person?: Person;
  private buddy?: DragonModel;
  private built?: StandState;
  private personKey = '';
  private buddyKey = '';
  private seenHop?: number;
  private hopAt = -10;
  private spin = 0;
  private shownSpin = 0;
  /** Turned half round for the back, eased there. */
  private facing = 0;
  private focus: StandFocus = 'full';
  private aspect = 1;
  private readonly look = new Vector3(0, 0.8, 0);
  private readonly where = new Vector3(0, 1, 5);
  private framed = false;
  private readonly sparks: Points;
  private readonly sparkSeeds: Float32Array;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 28, shadows: true, toneMapping: 'neutral', exposure: 1.05 });
    this.sun.position.set(2.5, 6, 5);
    this.sun.intensity = 2.3;
    const shadow = this.sun.shadow.camera;
    shadow.left = -2;
    shadow.right = 2;
    shadow.top = 2.6;
    shadow.bottom = -1;
    this.fill.intensity = 0.55;
    this.scene.add(new HemisphereLight('#fff8fd', '#cfe8d8', 1.35));
    // A cool rim from behind so hair and wings glow at their edges.
    const rim = new DirectionalLight('#d6c8ff', 1.4);
    rim.position.set(-3, 3, -4);
    this.scene.add(rim);

    const glow = new Mesh(
      new CircleGeometry(1.55, 48),
      new MeshBasicMaterial({ color: '#6d4a9a', transparent: true, opacity: 0.1 }),
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = -0.17;
    this.scene.add(glow);
    const drum = new Mesh(
      new CylinderGeometry(1.0, 1.06, 0.16, 56),
      new MeshLambertMaterial({ color: '#d9c8ff' }),
    );
    drum.position.y = -0.08;
    const top = new Mesh(
      new CircleGeometry(0.95, 56),
      new MeshLambertMaterial({ color: '#c8f0d6' }),
    );
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.002;
    top.receiveShadow = true;
    const ring = new Mesh(
      new TorusGeometry(0.975, 0.032, 8, 72),
      new MeshLambertMaterial({ color: '#ffb6d0' }),
    );
    ring.rotation.x = Math.PI / 2;
    this.stand.add(drum, top, ring);
    // Little flowers round the edge of the stand.
    const petals = ['#ffffff', '#ffd1e6', '#fff1a8', '#d9ccff'];
    for (let index = 0; index < 14; index++) {
      const angle = (index / 14) * Math.PI * 2 + 0.2;
      const bloom = this.kit.blob(
        this.kit.mat(petals[index % petals.length]!, { roughness: 0.7 }),
        0.035,
        0.014,
        0.035,
        Math.sin(angle) * 0.85,
        0.012,
        Math.cos(angle) * 0.85,
      );
      const middle = this.kit.blob(
        this.kit.mat('#ffcf4d'),
        0.012,
        0.01,
        0.012,
        bloom.position.x,
        0.022,
        bloom.position.z,
      );
      this.stand.add(bloom, middle);
    }
    this.stand.add(this.figure);
    this.scene.add(this.stand);

    // Fairy lights: soft glowing specks drifting round the child.
    const positions = new Float32Array(SPARKS * 3);
    this.sparkSeeds = Float32Array.from({ length: SPARKS * 3 }, () => Math.random());
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    this.sparks = new Points(
      geometry,
      new PointsMaterial({
        color: '#fff2a8',
        size: 0.045,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    this.scene.add(this.sparks);
  }

  setState(state: StandState) {
    const key = avatarKey(state.spec);
    if (key !== this.personKey) this.buildPerson(state.spec, key);
    const dragonKey =
      state.spec.kind === 'rider' ? `${state.spec.dragon}|${state.spec.dragonColour}` : '';
    if (dragonKey !== this.buddyKey) this.buildBuddy(state.spec, dragonKey);
    if (this.seenHop !== undefined && state.hop !== this.seenHop) {
      this.hopAt = this.elapsed;
      this.buddy?.cheer(this.elapsed);
    }
    this.seenHop = state.hop;
    this.spin = state.spin;
    this.focus = state.spec.kind === 'fairy' && state.focus === 'dragon' ? 'full' : state.focus;
    this.built = state;
    this.animate(0, this.elapsed);
    this.draw();
  }

  protected update(dt: number, t: number) {
    this.animate(dt, t);
  }

  protected override layout(aspect: number) {
    this.aspect = aspect;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.frame(1);
  }

  override dispose() {
    if (this.buddy) {
      this.buddy.root.removeFromParent();
      disposeTree(this.buddy.root);
    }
    this.person?.body.removeFromParent();
    super.dispose();
    this.kit.dispose();
  }

  private buildPerson(spec: AvatarSpec, key: string) {
    this.person?.body.removeFromParent();
    this.person = buildPerson(this.kit, spec);
    this.figure.add(this.person.body);
    this.personKey = key;
    this.sparks.visible = spec.kind === 'fairy';
  }

  private buildBuddy(spec: AvatarSpec, key: string) {
    if (this.buddy) {
      this.buddy.root.removeFromParent();
      disposeTree(this.buddy.root);
    }
    this.buddy = undefined;
    this.buddyKey = key;
    if (!key) return;
    this.buddy = buildBuddy(spec);
    this.buddy.root.position.copy(DRAGON_AT);
    this.buddy.root.rotation.y = DRAGON_TURN;
    this.buddy.root.scale.setScalar(DRAGON_SCALE);
    this.stand.add(this.buddy.root);
  }

  /** Moves the camera toward the frame for the focus, `share` of the way (1 jumps there). */
  private frame(share: number) {
    const box = FRAMES[this.focus];
    const camera = this.camera;
    const halfTan = Math.tan((camera.fov * Math.PI) / 360);
    const distance = 1.12 * Math.max(box.h / 2 / halfTan, box.w / 2 / (halfTan * this.aspect));
    const lift = this.focus === 'face' ? 0.05 : 0.22;
    const target = new Vector3(box.x, box.y, box.z);
    const position = new Vector3(box.x, box.y + distance * lift, box.z + distance);
    if (!this.framed || share >= 1) {
      this.look.copy(target);
      this.where.copy(position);
      this.framed = true;
    } else {
      this.look.lerp(target, share);
      this.where.lerp(position, share);
    }
    camera.position.copy(this.where);
    camera.lookAt(this.look);
  }

  private animate(dt: number, t: number) {
    const calm = this.calm;
    const person = this.person;
    if (!person) return;
    this.frame(calm ? 1 : Math.min(1, dt * 4));
    // A drag turns the stand straight away; the slow sway carries on round it.
    this.shownSpin += (this.spin - this.shownSpin) * (calm ? 1 : Math.min(1, dt * 16));
    const facing = this.focus === 'back' ? Math.PI - FACING * 2 : 0;
    this.facing += (facing - this.facing) * (calm ? 1 : Math.min(1, dt * 5));
    this.stand.rotation.y =
      FACING +
      this.facing +
      this.shownSpin +
      (calm ? 0 : Math.sin((t / SWAY_SECONDS) * Math.PI * 2) * SWAY);

    const fairy = this.built?.spec.kind === 'fairy';
    const since = t - this.hopAt;
    const hopping = !calm && since >= 0 && since < HOP_SECONDS;
    // The hop: a quick crouch, a jump with arms up, a little squash on landing.
    const x = clamp01(since / HOP_SECONDS);
    const crouch = hopping && x < 0.15 ? Math.sin((x / 0.15) * Math.PI) : 0;
    const air = hopping && x >= 0.15 && x < 0.65 ? Math.sin(((x - 0.15) / 0.5) * Math.PI) : 0;
    const joy = hopping ? Math.sin(x * Math.PI) : 0;
    const breath = calm ? 0 : Math.sin(t * 2.2);
    const hover = fairy && !calm ? 0.06 + Math.sin(t * 1.9) * 0.025 : 0;
    person.body.position.y = hover + air * 0.16 - crouch * 0.03;
    person.body.scale.set(1 + crouch * 0.04, 1 - crouch * 0.05 + breath * 0.006, 1 + crouch * 0.04);
    person.body.rotation.z = calm ? 0 : Math.sin(t * 0.8) * 0.025;

    // Arms: hanging relaxed with a little swing; up and waving in a hop.
    const wave = hopping
      ? smooth(Math.min(1, x * 4)) * (1 - smooth(Math.max(0, x - 0.7) / 0.3))
      : 0;
    const swing = calm ? 0 : Math.sin(t * 1.1) * 0.04;
    person.arms.forEach((arm, index) => {
      const side = index ? 1 : -1;
      const up = index ? wave * 2.5 : air * 1.2;
      const waggle = index && hopping ? Math.sin(t * 14) * 0.3 * wave : 0;
      const holding = index && person.wandHand ? 0.35 * (1 - wave) : 0;
      arm.rotation.set(swing * side - holding, 0, side * (0.16 + up + waggle));
    });
    person.elbows.forEach((elbow, index) => {
      // A wand is held up in front, except while waving with it.
      const wand = index && person.wandHand ? 1.1 * (1 - wave) : 0;
      elbow.rotation.x = -0.15 - (index ? wave * 0.5 : 0) - wand;
    });
    // Legs tuck in the air; a fairy's trail when she hovers.
    person.legs.forEach((leg, index) => {
      leg.rotation.x = fairy && !calm ? (index ? -0.05 : 0.12) : -air * 0.4;
    });
    person.knees.forEach((knee, index) => {
      knee.rotation.x = (fairy && !calm ? (index ? 0.15 : 0.35) : 0) + air * 0.8;
    });

    // The head looks about now and then, and at the child in a hop.
    const glance = calm ? 0 : Math.sin(t * 0.45) * 0.35 + Math.sin(t * 1.3) * 0.08;
    person.head.rotation.y = hopping ? 0 : glance * 0.5;
    person.head.rotation.x = calm ? 0 : Math.sin(t * 0.6) * 0.04 - joy * 0.1;
    person.head.rotation.z = calm ? 0 : Math.sin(t * 0.5) * 0.05;
    person.live(t, calm, joy, { x: hopping ? 0 : glance, y: calm ? 0 : Math.sin(t * 0.33) * 0.2 });

    const flap = calm ? 0.1 : 0.32 * Math.sin(t * (13 + joy * 10));
    person.wings.forEach((wing, index) => {
      wing.rotation.y = (index < 2 ? -1 : 1) * (0.5 + flap);
    });

    if (this.buddy) {
      // The baby dragon looks up at its rider now and then, and out at the child the rest.
      const peek = calm ? 0 : Math.sin(t * 0.37 + 1);
      this.buddy.look(peek > 0.6 ? 0.45 : -0.1, peek > 0.6 ? 0.2 : 0, t, 0.5);
      this.buddy.update(t, true, calm);
    }

    // Fairy lights drift up round the fairy and fade at the top.
    if (this.sparks.visible) {
      const position = this.sparks.geometry.getAttribute('position');
      const seeds = this.sparkSeeds;
      const spin = this.stand.rotation.y;
      for (let index = 0; index < SPARKS; index++) {
        const a =
          seeds[index * 3]! * Math.PI * 2 +
          (calm ? 0 : t * (0.2 + seeds[index * 3 + 1]! * 0.3)) +
          spin;
        const rise = calm
          ? seeds[index * 3 + 2]!
          : (seeds[index * 3 + 2]! + t * 0.08 * (0.5 + seeds[index * 3 + 1]!)) % 1;
        const r = 0.45 + seeds[index * 3 + 1]! * 0.45 + joy * 0.25;
        position.setXYZ(index, Math.sin(a) * r, 0.1 + rise * 1.6, Math.cos(a) * r);
      }
      position.needsUpdate = true;
      const material = this.sparks.material as PointsMaterial;
      material.size = 0.04 + joy * 0.03;
      material.color.set(this.built?.spec.wingColour ?? '#fff2a8').lerp(WHITE, 0.55);
    }
  }
}
