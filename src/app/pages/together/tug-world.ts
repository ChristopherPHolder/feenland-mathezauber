import {
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  RingGeometry,
  SphereGeometry,
  Vector3,
} from 'three';
import { DragonModel } from '../../shared/three/dragons/dragon-model';
import {
  approach,
  clamp01,
  easeOut,
  EventCounter,
  impactSquash,
  shake,
  smooth,
  Spring,
  squashStretch,
} from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { ball, paint, SpriteModel, spriteScale } from '../../shared/three/sprites/sprite-model';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import type { Puller, TugFrame } from './tug-frame';
import { TugRope } from './tug-rope';

/** Every form stands about as tall as the others at the rope. */
const FORM_SCALE = [1, 0.84, 0.7];
/** Against each other: how far from the middle they stand, and how far the rope can carry them. */
const STAND = 2;
const REACH = 1.2;
const PUDDLE = 0.78;
/** Against Grumble: the children's dragons in front, Grumble at the back, the puddle between. */
const TEAM_X = 1.12;
const TEAM_Z = 1.15;
const GRUMBLE_Z = -1.75;
const TEAM_REACH = 0.95;
/** Who pulls moves less than who is pulled, so nobody walks out of the picture. */
const TEAM_GIVE = 0.35;
const TEAM_PUDDLE_Z = -0.25;
/** A dragon that slipped sits down this long. */
const SLIP = 1.1;
const FLOP = 0.55;
const CONFETTI = ['#ff6f91', '#ffd43f', '#7ddf9b', '#7cc7ff', '#b79bff'];

interface Dragons {
  model: DragonModel;
  key: string;
  pulledAt: number;
  slippedAt: number;
  /** Blobs of mud, shown after a fall and until the next round. */
  readonly mud: Group;
}

/**
 * The rope pull. Against each other, the two dragons face one another over a mud puddle with
 * the rope in their mouths. Against Grumble, both pull towards the child, the ropes over their
 * shoulders, and the storm cloud is dragged along at the back. Every right answer is a jerk on
 * the rope with dust under the feet; a slip sits the dragon down for a moment; and whoever is
 * pulled in lands in the mud with a splash and shakes it off laughing. With calm motion the
 * idle sway, the shaking camera and the confetti stay away; pulls, slips and the splash play.
 */
export class TugWorld extends Stage implements StateWorld<TugFrame> {
  private frame?: TugFrame;
  private readonly dragons: (Dragons | undefined)[] = [undefined, undefined];
  private readonly grumble = new SpriteModel('grumble');
  /** The rope between the dragons, or the left child's rope to Grumble. */
  private readonly rope = new TugRope(0.05, '#e8385f');
  private readonly second = new TugRope(0.05);
  private readonly fx = new ParticleSystem({ capacity: 420 });
  private readonly puddle = new Group();
  private readonly ripples: Mesh[] = [];
  private readonly crowd: Group[] = [];
  private readonly pulls = [new EventCounter(), new EventCounter()];
  private readonly slips = [new EventCounter(), new EventCounter()];
  private readonly heaves = new EventCounter();
  private readonly at = new Spring(0, { frequency: 2.1, damping: 0.42 });
  private mode: TugFrame['mode'] | undefined;
  private phase: TugFrame['phase'] = 'setup';
  private quiver = 0;
  private wonAt = -10;
  private splashed = false;
  private shakeAt = -10;
  private shakeStrength = 0;
  private cheers = 0;
  private track = 0;
  private narrow = 0;
  private readonly eye = new Vector3();
  private readonly target = new Vector3();
  private readonly hand = [new Vector3(), new Vector3(), new Vector3()];
  private readonly tmp = new Vector3();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { shadows: true, fov: 32 });
    this.fill.intensity = 0.55;
    this.scene.add(new HemisphereLight('#f4fbff', '#8dbb7c', 1.35));
    this.sun.position.set(3, 7, 5);
    const shadow = this.sun.shadow.camera;
    shadow.left = -4.4;
    shadow.right = 4.4;
    shadow.top = 3.6;
    shadow.bottom = -3;
    this.sun.shadow.radius = 4;
    this.buildMeadow();
    this.buildPuddle();
    this.buildCrowd();
    this.scene.add(this.rope.root, this.second.root, this.grumble.root, this.fx);
  }

  setState(frame: TugFrame) {
    const before = this.frame;
    this.frame = frame;
    const t = this.elapsed;
    frame.pullers.forEach((puller, seat) => this.seat(puller, seat, t));
    if (frame.mode !== this.mode) {
      this.mode = frame.mode;
      this.grumble.root.visible = this.second.root.visible = frame.mode === 'team';
      this.puddle.position.z = frame.mode === 'team' ? TEAM_PUDDLE_Z : 0.1;
      this.at.snap(0);
      this.layout(this.width / this.height);
    }
    if (frame.phase !== this.phase) {
      this.phase = frame.phase;
      if (frame.phase === 'won') {
        this.wonAt = t;
        this.splashed = false;
        this.cheers = 0;
      }
    }
    // A new round: everybody walks back, nobody flies there.
    if (before && before.winner !== null && frame.winner === null) this.at.velocity = 0;
    for (const seat of [0, 1]) {
      const dragon = this.dragons[seat]!;
      if (this.pulls[seat].take(frame.pulls[seat])) this.pulled(dragon, seat, t);
      if (this.slips[seat].take(frame.slips[seat])) dragon.slippedAt = t;
    }
    if (this.heaves.take(frame.together)) this.heaved(t);
  }

  /** Puts a dragon at a rope end; a newly chosen one arrives with a hop. */
  private seat({ dragon, form, outfit }: Puller, seat: number, t: number) {
    const key = `${dragon.id} ${form} ${outfit.head ?? ''} ${outfit.neck ?? ''}`;
    const now = this.dragons[seat];
    if (now?.key === key) return;
    if (now) {
      this.scene.remove(now.model.root);
      now.model.root.traverse((part) => {
        if (part instanceof Mesh) part.geometry.dispose();
      });
    }
    const model = new DragonModel(dragon, form, outfit);
    model.root.rotation.order = 'YXZ';
    const mud = muddy();
    model.root.add(mud);
    this.scene.add(model.root);
    this.dragons[seat] = { model, key, pulledAt: -10, slippedAt: -10, mud };
    if (now) model.cheer(t);
  }

  private pulled(dragon: Dragons, seat: number, t: number) {
    dragon.pulledAt = t;
    this.quiver = 0.05;
    const { x, z } = dragon.model.root.position;
    this.dust(x, z, 9);
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.7;
    spec.size = 0.26;
    spec.drag = 1.6;
    spec.color.set(dragon.model.dragon.accent);
    const { x: hx, y: hy, z: hz } = this.hand[seat];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      this.fx.emit(hx, hy, hz + 0.1, Math.cos(angle) * 1.5, Math.sin(angle) * 1.5, 0.3);
    }
  }

  /** Both children at once: the whole meadow feels it. */
  private heaved(t: number) {
    this.quiver = 0.1;
    this.jolt(0.07, t);
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Star;
    spec.life = 1;
    spec.size = 0.34;
    spec.drag = 1.2;
    spec.fall = 1.5;
    for (let i = 0; i < 22; i++) {
      spec.color.set(CONFETTI[i % CONFETTI.length]);
      const angle = (i / 22) * Math.PI * 2;
      this.fx.emit(0, 1, 0.6, Math.cos(angle) * 2.6, 1 + Math.sin(angle) * 2, 0.5);
    }
  }

  private jolt(strength: number, t: number) {
    this.shakeAt = t;
    this.shakeStrength = strength;
  }

  private dust(x: number, z: number, count: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Smoke;
    spec.cover = 0.8;
    spec.life = 0.6;
    spec.size = 0.2;
    spec.swell = 2;
    spec.drag = 2.5;
    spec.alpha = 0.55;
    spec.color.set('#d8c39a');
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      this.fx.emit(x + Math.cos(angle) * 0.25, 0.08, z + 0.15, Math.cos(angle) * 1.1, 0.5, 0.5);
    }
  }

  private splash(x: number, z: number, t: number) {
    this.jolt(0.09, t);
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.cover = 1;
    spec.life = 0.95;
    spec.size = 0.2;
    spec.fall = 9;
    for (let i = 0; i < 60; i++) {
      spec.color.set(i % 3 ? '#8a5f3c' : '#6f4a2e');
      spec.size = 0.1 + (i % 5) * 0.04;
      const angle = i * 2.4;
      const out = 0.8 + ((i * 7) % 10) * 0.17;
      this.fx.emit(
        x,
        0.15,
        z,
        Math.cos(angle) * out,
        3 + ((i * 3) % 7) * 0.4,
        Math.sin(angle) * out,
      );
    }
  }

  protected override layout(aspect: number) {
    const team = this.mode === 'team';
    const tan = Math.tan((this.camera.fov * Math.PI) / 360);
    // A narrow arena (a phone held upright) follows the rope instead of showing all of it.
    this.narrow = team ? 0 : smooth((1.35 - aspect) / 0.5);
    const wide = team ? 4.9 : 7.5 - this.narrow * 1.75;
    const tall = team ? 4.3 : 3;
    const distance = Math.max(wide / (2 * tan * aspect), tall / (2 * tan));
    // With room above and below, look down more, so the meadow fills it instead of the sky.
    const down = 0.3 + smooth((1.6 - aspect) / 1) * 0.16 + (team ? 0.12 : 0);
    // The pullers stand a little under the middle; the words of the page lie on the grass below.
    const lift = team ? 0.05 : 0.1 + smooth((1.5 - aspect) / 0.8) * 0.5;
    this.target.set(0, (team ? 0.6 : 0.62) + lift, team ? -0.1 : 0);
    this.eye.set(0, this.target.y + Math.sin(down) * distance, Math.cos(down) * distance);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.aim(0);
  }

  private aim(t: number) {
    const { camera, eye, target } = this;
    camera.position.copy(eye);
    camera.position.x += this.track;
    if (!this.calm) {
      camera.position.x += shake(t, this.shakeAt, 0.45, this.shakeStrength);
      camera.position.y += shake(t + 0.013, this.shakeAt, 0.45, this.shakeStrength * 0.7);
    }
    camera.lookAt(this.tmp.copy(target).setX(this.track));
  }

  protected override update(dt: number, t: number) {
    const { frame, calm } = this;
    if (!frame) return;
    const playful = frame.phase === 'setup' && !calm ? Math.sin(t * 1.5) * 0.14 : 0;
    const rope = this.at.step(dt, frame.rope + playful);
    this.quiver = approach(this.quiver, 0, 5, dt);
    const flop = frame.phase === 'won' ? t - this.wonAt - 0.15 : -1;
    this.track = approach(this.track, rope * REACH * 0.75 * this.narrow, 4, dt);

    if (frame.mode === 'rivals') this.poseRivals(frame, rope, flop, t);
    else this.poseTeam(frame, rope, flop, t);

    if (flop >= FLOP && !this.splashed) {
      this.splashed = true;
      this.splash(0, this.puddle.position.z, t);
    }
    if (flop > 0.4 && flop < 2.6 && !calm) this.confetti(dt);
    this.ripples.forEach((ring, index) => {
      const age = splashAge(flop, index);
      ring.visible = age > 0 && age < 1;
      ring.scale.setScalar(0.3 + easeOut(clamp01(age)) * 0.9);
    });
    this.crowd.forEach((bird, index) => {
      const lively = flop > 0 ? 1 : frame.phase === 'pulling' ? 0.35 : 0.12;
      const hop = calm ? 0 : Math.max(0, Math.sin(t * (5 + (index % 3)) + index * 1.7));
      bird.position.y = hop * lively * 0.3;
    });
    this.fx.update(dt);
    this.aim(t);
  }

  /** How far a dragon leans back: a steady pull, a jerk with every right answer. */
  private lean(dragon: Dragons, t: number, steady: number) {
    const since = t - dragon.pulledAt;
    const jerk =
      since < 0.6
        ? Math.sin(Math.min(1, since / 0.18) * Math.PI * 0.5) * (1 - smooth(since / 0.6))
        : 0;
    return steady + jerk * 0.34;
  }

  /** 0 on its feet, 1 sitting down after a slip. */
  private sitting(dragon: Dragons, t: number) {
    const since = t - dragon.slippedAt;
    if (since < 0 || since > SLIP) return 0;
    return since < 0.18 ? smooth(since / 0.18) : 1 - smooth((since - SLIP + 0.3) / 0.3);
  }

  private poseRivals(frame: TugFrame, rope: number, flop: number, t: number) {
    const pulling = frame.phase === 'pulling' || frame.phase === 'ready' ? 0.2 : 0.1;
    for (const seat of [0, 1]) {
      const dragon = this.dragons[seat]!;
      const side = seat === 0 ? -1 : 1;
      const { root } = dragon.model;
      const lost = flop >= 0 && frame.winner !== seat;
      const won = flop >= 0 && frame.winner === seat;
      const sit = this.sitting(dragon, t);
      const lean = this.lean(dragon, t, won ? 0 : pulling);
      const x = side * STAND + rope * REACH - side * sit * 0.16 + side * lean * 0.18;
      this.stand(dragon, x, 0, -side * 1.02, lean, sit, t);
      if (lost) this.fall(dragon, x, 0, 0, this.puddle.position.z, flop, t);
      if (won) this.cheer(dragon, flop, t);
      root.updateMatrixWorld();
      // The rope goes to its mouth, on the side of the other dragon.
      this.hand[seat].set(root.position.x - side * 0.5, root.position.y + 0.62 - sit * 0.2, 0.22);
    }
    const slack = flop > FLOP ? Math.min(0.42, (flop - FLOP) * 1.2) : 0.04;
    this.rope.span(this.hand[0], this.hand[1], slack, this.quiver, t);
    const { flag } = this.rope;
    this.rope.point(0.5, slack, this.quiver, t, flag.position);
    flag.rotation.set(0, 0, this.at.velocity * -0.12);
  }

  private poseTeam(frame: TugFrame, rope: number, flop: number, t: number) {
    const forward = -rope * TEAM_REACH;
    const theirs = forward * (forward > 0 ? TEAM_GIVE : 1);
    const pulling = frame.phase === 'pulling' || frame.phase === 'ready' ? 0.2 : 0.08;
    const heave = frame.phase === 'pulling' && frame.grumbling === 'heave' ? 1 : 0;
    for (const seat of [0, 1]) {
      const dragon = this.dragons[seat]!;
      const side = seat === 0 ? -1 : 1;
      const lost = flop >= 0 && frame.winner === 1;
      const sit = this.sitting(dragon, t);
      const lean = this.lean(dragon, t, flop >= 0 ? 0 : pulling);
      const x = side * TEAM_X;
      const z = TEAM_Z + theirs + lean * 0.2 - sit * 0.16;
      // They pull towards the child, so they lean forward with the rope over the shoulder.
      this.stand(dragon, x, z, side * 0.24, -lean, sit, t);
      if (lost) this.fall(dragon, x, z, side * 0.42, TEAM_PUDDLE_Z + 0.1, flop, t);
      else if (flop >= 0) this.cheer(dragon, flop, t);
      const { position } = dragon.model.root;
      this.hand[seat].set(
        position.x - side * 0.3,
        position.y + 0.66 - sit * 0.2,
        position.z - 0.05,
      );
    }
    this.poseGrumble(frame, forward * (forward < 0 ? TEAM_GIVE : 1), heave, flop, t);
    const slack = flop > FLOP ? Math.min(0.3, (flop - FLOP) * 1.2) : 0.03;
    const quiver = this.quiver + heave * 0.012;
    this.rope.span(this.hand[2], this.hand[0], slack, quiver, t);
    this.second.span(this.hand[2], this.hand[1], slack, quiver, t);
    // The pennant shows where the rope stands over the puddle.
    this.rope.flag.position.copy(this.hand[2]).add(this.tmp.set(0, -0.05, 0.25));
    this.rope.flag.rotation.set(0, 0, 0);
  }

  private poseGrumble(frame: TugFrame, forward: number, heave: number, flop: number, t: number) {
    const { grumble, calm } = this;
    const { root, body } = grumble;
    const breath = frame.phase === 'pulling' && frame.grumbling === 'breath' ? 1 : 0;
    const lost = flop >= 0 && frame.winner === 0;
    const scale = spriteScale('grumble');
    const swell = 1 + breath * 0.16;
    body.scale.setScalar(approach(body.scale.x, swell, 6, 1 / 60));
    root.rotation.set(-0.1 - heave * 0.24, 0, calm ? 0 : Math.sin(t * 2.3) * 0.04);
    const bob = calm ? 0 : Math.sin(t * 2) * 0.05;
    root.position.set(0, 0.12 + bob, GRUMBLE_Z + forward - heave * 0.1);
    if (lost) {
      const x = clamp01(flop / FLOP);
      root.position.z += (TEAM_PUDDLE_Z - root.position.z) * smooth(x);
      root.position.y = Math.sin(x * Math.PI) * 0.7 - smooth(x) * 0.12;
      const squash = impactSquash(flop, FLOP, 0.3, 0.6);
      root.scale.set(scale / Math.sqrt(squash), scale * squash, scale / Math.sqrt(squash));
    } else root.scale.setScalar(scale);
    grumble.blink(lost && flop > FLOP ? flop % 1.2 < 0.7 : !calm && t % 4.1 < 0.12);
    grumble.update(t, calm, heave);
    this.hand[2].set(root.position.x, root.position.y + 0.62, root.position.z + 0.55);
  }

  /** On its feet at the rope: turned, leaning and maybe sitting after a slip. */
  private stand(
    dragon: Dragons,
    x: number,
    z: number,
    turn: number,
    lean: number,
    sit: number,
    t: number,
  ) {
    const { model } = dragon;
    model.update(t, true, this.calm);
    if (this.phase !== 'won') dragon.mud.visible = false;
    const { root } = model;
    root.position.set(x, 0, z);
    // Down on the bottom with a wobble from side to side, then up again.
    const wobble = sit * Math.sin((t - dragon.slippedAt) * 16) * 0.12;
    root.rotation.set(-lean - sit * 0.5, turn, wobble);
    squashStretch(1 - sit * 0.12, root.scale);
    root.scale.multiplyScalar(FORM_SCALE[model.stage] ?? 1);
  }

  /** Off its feet, through the air and into the mud, where it shakes itself and laughs. */
  private fall(
    dragon: Dragons,
    fromX: number,
    fromZ: number,
    toX: number,
    toZ: number,
    flop: number,
    t: number,
  ) {
    const { model } = dragon;
    const { root } = model;
    const x = clamp01(flop / FLOP);
    root.position.set(
      fromX + (toX - fromX) * smooth(x),
      Math.sin(x * Math.PI) * 0.75 - smooth(x) * 0.13,
      fromZ + (toZ - fromZ) * smooth(x),
    );
    root.rotation.x = Math.sin(x * Math.PI) * 0.5;
    // Facing the child in the end, so everybody sees it laugh.
    root.rotation.y *= 1 - 0.75 * smooth(x);
    squashStretch(impactSquash(flop, FLOP, 0.35, 0.6), root.scale);
    root.scale.multiplyScalar(FORM_SCALE[model.stage] ?? 1);
    if (flop > FLOP && !dragon.mud.visible) {
      dragon.mud.visible = true;
      model.wiggle(t + 0.4);
    }
  }

  private cheer(dragon: Dragons, flop: number, t: number) {
    const beat = Math.floor((flop - 0.4) / 1.3);
    if (beat < 0 || beat < this.cheers || (this.calm && beat > 0)) return;
    if (dragon === this.dragons[1] || this.mode === 'rivals') this.cheers = beat + 1;
    dragon.model.cheer(t);
  }

  private confetti(dt: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.cover = 1;
    spec.life = 2.4;
    spec.size = 0.13;
    spec.fall = 1.1;
    spec.drag = 1.2;
    spec.curl = 0.5;
    spec.curlRate = 5;
    const count = Math.random() < dt * 60 ? 2 : 0;
    for (let i = 0; i < count; i++) {
      spec.color.set(CONFETTI[Math.floor(Math.random() * CONFETTI.length)]);
      this.fx.emit(this.track - 2.6 + Math.random() * 5.2, 3, -0.6 + Math.random() * 1.6, 0, -0.5);
    }
  }

  private buildMeadow() {
    const grass = new Mesh(new CircleGeometry(26, 64), paint('#93d487', { roughness: 0.95 }));
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    this.scene.add(grass);
    // A trodden strip under the pullers.
    const strip = new Mesh(new CircleGeometry(1, 48), paint('#c5dd95', { roughness: 1 }));
    strip.rotation.x = -Math.PI / 2;
    strip.scale.set(4.3, 1.9, 1);
    strip.position.set(0, 0.004, 0.1);
    strip.receiveShadow = true;
    this.scene.add(strip);
    // Soft hills all round the back.
    for (const [x, z, r, color] of [
      [-9, -15, 6.5, '#a8dc97'],
      [2, -18, 8, '#b7e3a3'],
      [11, -15, 6, '#9fd68f'],
    ] as const) {
      const hill = new Mesh(new SphereGeometry(r, 32, 16), paint(color, { roughness: 1 }));
      hill.position.set(x, -r * 0.62, z);
      hill.scale.y = 0.9;
      this.scene.add(hill);
    }
    const leaves = ['#5bb860', '#4fa45a', '#79c46f'];
    for (const [x, z, size] of [
      [-6, -4.4, 1.2],
      [-4.4, -5.6, 1.4],
      [-2.4, -6.4, 1.1],
      [2.6, -6.2, 1.2],
      [4.6, -5.4, 1.45],
      [6.1, -4.2, 1.1],
      [-7.6, -2.6, 1.3],
      [7.7, -2.4, 1.3],
    ]) {
      const tree = new Group();
      const trunk = new Mesh(new CylinderGeometry(0.1, 0.14, 0.9, 8), paint('#a57a4f'));
      trunk.position.y = 0.45;
      const color = leaves[Math.abs(Math.round(x * 3)) % leaves.length];
      tree.add(trunk, ball(paint(color, { roughness: 0.85 }), 0.72, 0, 1.35, 0));
      tree.add(ball(paint(color, { roughness: 0.85 }), 0.45, 0.42, 1.05, 0.15));
      tree.scale.setScalar(size);
      tree.position.set(x, 0, z);
      this.scene.add(tree);
    }
    this.buildBunting();
    const petals = ['#ff8cbf', '#ffd43f', '#b79bff', '#fffefc'];
    for (let i = 0; i < 22; i++) {
      const x = -4.4 + ((i * 1.93) % 8.8);
      const z = i % 2 ? 1.7 + ((i * 0.67) % 1.6) : -2.9 - ((i * 0.41) % 1.4);
      this.scene.add(ball(paint(petals[i % 4]), 0.07, x, 0.07, z, [1, 0.6, 1]));
    }
  }

  /** Pennants on a line between two poles: it is a fair day. */
  private buildBunting() {
    const wood = paint('#c99a63');
    const from = new Vector3(-4.1, 2.5, -2.9);
    const to = new Vector3(4.1, 2.5, -2.9);
    for (const { x, z } of [from, to]) {
      const pole = new Mesh(new CylinderGeometry(0.06, 0.08, 2.6, 10), wood);
      pole.position.set(x, 1.3, z);
      pole.castShadow = true;
      this.scene.add(pole, ball(paint('#ffd43f'), 0.13, x, 2.65, z));
    }
    const colors = ['#ff6f91', '#ffd43f', '#7cc7ff', '#7ddf9b', '#b79bff'];
    const count = 17;
    for (let i = 1; i < count; i++) {
      const share = i / count;
      const flag = new Mesh(
        new ConeGeometry(0.15, 0.32, 3),
        paint(colors[i % colors.length], { flatShading: true }),
      );
      flag.scale.z = 0.12;
      flag.rotation.set(Math.PI, 0, 0);
      flag.position.lerpVectors(from, to, share);
      flag.position.y -= 0.75 * 4 * share * (1 - share) + 0.16;
      this.scene.add(flag);
    }
    const line = new TugRope(0.018);
    line.span(from, to, 0.75, 0, 0);
    this.scene.add(line.root);
  }

  private buildPuddle() {
    const mud = new MeshStandardMaterial({ color: '#8a5f3c', roughness: 0.25 });
    const rim = new Mesh(
      new CircleGeometry(PUDDLE * 1.12, 48),
      paint('#a97c50', { roughness: 0.9 }),
    );
    const pool = new Mesh(new CircleGeometry(PUDDLE, 48), mud);
    const shine = new Mesh(
      new CircleGeometry(PUDDLE * 0.24, 24),
      paint('#b98e64', { roughness: 0.2 }),
    );
    rim.position.y = 0.012;
    pool.position.y = 0.02;
    shine.position.set(-0.28, 0.026, -0.14);
    shine.scale.set(1.7, 0.8, 1);
    for (const part of [rim, pool, shine]) {
      part.rotation.x = -Math.PI / 2;
      part.receiveShadow = true;
      this.puddle.add(part);
    }
    for (let i = 0; i < 3; i++) {
      const ring = new Mesh(new RingGeometry(0.8, 0.88, 40), paint('#c39a70'));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      ring.visible = false;
      this.ripples.push(ring);
      this.puddle.add(ring);
    }
    this.puddle.scale.z = 0.72;
    this.scene.add(this.puddle);
  }

  /** Chicks along the side who hop with every pull. */
  private buildCrowd() {
    const colors = ['#ffd95e', '#ffb0c8', '#a9dcff', '#ffd95e', '#c9b6ff', '#b5e6a0'];
    const ink = paint('#2a2148');
    const beak = paint('#ff9d3c');
    [-3.1, -2.45, -1.7, 1.75, 2.45, 3.15].forEach((x, index) => {
      const bird = new Group();
      const body = paint(colors[index]);
      bird.add(ball(body, 0.24, 0, 0.24, 0, [1, 0.95, 0.95]), ball(body, 0.17, 0, 0.52, 0.03));
      for (const side of [-1, 1]) bird.add(ball(ink, 0.028, side * 0.07, 0.56, 0.18));
      const nose = new Mesh(new ConeGeometry(0.05, 0.11, 8), beak);
      nose.rotation.x = Math.PI / 2;
      nose.position.set(0, 0.5, 0.22);
      bird.add(nose);
      bird.position.set(x, 0, -2.05 - (index % 2) * 0.25);
      bird.rotation.y = -x * 0.16;
      const stand = new Group();
      stand.position.copy(bird.position);
      bird.position.set(0, 0, 0);
      stand.add(bird);
      this.crowd.push(bird);
      this.scene.add(stand);
    });
  }
}

/** Where ring `index` of the splash is: under 0 not yet, over 1 gone. */
function splashAge(flop: number, index: number) {
  return flop < FLOP ? -1 : (flop - FLOP - index * 0.16) / 0.9;
}

/** Splats of mud on a dragon's tummy, cheeks and head. */
function muddy() {
  const mud = new Group();
  const brown = paint('#8a5f3c', { roughness: 0.35 });
  for (const [x, y, z, r] of [
    [-0.2, 0.42, 0.44, 0.1],
    [0.18, 0.3, 0.45, 0.13],
    [0.3, 0.56, 0.34, 0.07],
    [-0.34, 0.24, 0.32, 0.09],
    [0.02, 1.3, 0.12, 0.1],
    [-0.27, 1.14, 0.26, 0.08],
  ])
    mud.add(ball(brown, r, x, y, z, [1, 1, 0.55]));
  mud.visible = false;
  return mud;
}
