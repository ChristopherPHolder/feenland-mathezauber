import {
  Box3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PCFShadowMap,
  SphereGeometry,
  Sprite as Billboard,
  SpriteMaterial,
  Vector3,
} from 'three';
import { TextLabel } from '../../shared/three/labels';
import {
  clamp01,
  easeOut,
  EventCounter,
  impactSquash,
  shake,
  smooth,
  squashStretch,
} from '../../shared/three/motion';
import { ParticleBurst } from '../../shared/three/particles';
import { disposeTree, Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { DragonModel } from '../../shared/three/dragons/dragon-model';
import type { DragonElement } from '../../core/dragons/dragons';
import { type Hit, ZAP_HEAL } from './duel';
import {
  type ArenaFrame,
  type ArenaRoom,
  ENTRANCE_SECONDS,
  FLIGHT_SECONDS,
  WIND_SECONDS,
} from './duel-frame';
import { DuelCrowd } from './duel-crowd';
import { AttackShapes, ChargeRing, DamagePops, glowTexture, Shockwave } from './duel-fx';
import { ATTACK_COLORS } from './duel-looks';
import { DUEL_PLACES } from './duel-places';
import { DuelScenery } from './duel-scenery';
import { SpriteModel, spriteScale } from '../../shared/three/sprites/sprite-model';

export const DRAGON_AT = new Vector3(-1.25, 0, 0.15);
export const SPRITE_AT = new Vector3(1.3, 0, 0);
/** The dragon turns this far towards the sprite. */
const DRAGON_TURN = 0.85;
/** Seconds the dragon takes to curl up for its nap. */
const NAP_CURL = 0.9;
/** Each form stands a little taller, so later forms are shown a little smaller. */
export const FORM_SCALE = [0.95, 0.8, 0.66];
/** Where the zap leaves the sprite, and where the camera leans in for a knock-out. */
const ZAP_FROM = new Vector3(-0.4, 0.15, 0);
const PUNCH_FROM = new Vector3(-0.3, 0.6, 3.2);

/** The whole canvas is free: no bars over the arena. */
const OPEN: ArenaRoom = { top: 0, right: 0, bottom: 0 };
/** The camera looks down on the floor by this angle. */
const PITCH = (9 * Math.PI) / 180;
/** So much faster the rest of a skipped entrance plays. */
const SKIP_SPEED = 8;

const WHITE = new Color('#ffffff');

/** How hard each kind of hit lands: freeze, shake, knock-back and burst all scale with it. */
interface Impact {
  /** Seconds the world holds still (hit-stop). */
  readonly stop: number;
  /** How slowly time runs during the stop: near 0 a freeze, higher a slow-motion. */
  readonly slow: number;
  readonly shake: number;
  readonly knock: number;
  readonly sparks: number;
}
const IMPACTS = {
  plain: { stop: 0.07, slow: 0.03, shake: 0.035, knock: 1, sparks: 18 },
  big: { stop: 0.15, slow: 0.03, shake: 0.075, knock: 1.5, sparks: 34 },
  power: { stop: 0.18, slow: 0.03, shake: 0.1, knock: 1.8, sparks: 44 },
  ko: { stop: 0.55, slow: 0.12, shake: 0.13, knock: 2.2, sparks: 60 },
  zap: { stop: 0.1, slow: 0.04, shake: 0.09, knock: 1, sparks: 22 },
} satisfies Record<string, Impact>;

interface Attack {
  readonly element: DragonElement;
  readonly hit: Hit | null;
  readonly born: number;
  landed: boolean;
}

/**
 * The duel arena: the child's dragon on the left, the sprite on the right, in the place the
 * sprite is at home in, with the small creatures that live there watching. A right answer winds the dragon up and sends its element flying from its mouth; the
 * hit freezes the world for a beat, shakes the camera, squashes and knocks the sprite back and
 * throws a damage number and sparks off it (more of everything for a critical, a weak spot or
 * a power hit). The sprite's charge is a big ring round it with a glow behind, and near full
 * it winds up, trembles and crackles before its bolt. The knock-out is a slow-motion punch-in,
 * a pop and a shower of confetti. Under calm motion the idle motion, shake and punch-in hold
 * still; attacks, hits, the charge and zaps still play because they carry the news.
 */
export class DuelWorld extends Stage implements StateWorld<ArenaFrame> {
  private dragon?: DragonModel;
  private dragonKey = '';
  private sprite?: SpriteModel;
  private frame?: ArenaFrame;
  private readonly hemi = new HemisphereLight('#fff6fb', '#7fb07a', 1.3);
  private readonly haze = new Fog('#ffffff', 16, 40);
  private scenery?: DuelScenery;
  private crowd?: DuelCrowd;
  /** The part of the canvas the camera frames right now: it glides to the one in the state. */
  private room: ArenaRoom | null = null;
  private readonly glow = glowTexture();
  private readonly ring: ChargeRing;
  private readonly pops = new DamagePops(5);
  private readonly wave = new Shockwave();
  private readonly attacks = new AttackShapes();
  /** Glowing sparks: trails, crackle, impacts. */
  private readonly sparks = new ParticleBurst({
    glow: true,
    capacity: 260,
    size: 0.17,
    gravity: -2.5,
    drag: 1.8,
  });
  /** Things with weight: drops, leaves, pebbles, puffs. */
  private readonly bits = new ParticleBurst({ capacity: 140, size: 0.13, gravity: -6, drag: 0.9 });
  /** The win: confetti drifting down. */
  private readonly confetti = new ParticleBurst({
    capacity: 160,
    size: 0.12,
    gravity: -1.4,
    drag: 1.4,
  });
  private readonly bolt = new Group();
  private readonly zees: Billboard[] = [];
  private readonly dizzy = new Group();
  private readonly hits = new EventCounter();
  private readonly zaps = new EventCounter();
  private readonly giggles = new EventCounter();
  private attack: Attack | null = null;
  /** The world's own clock: it slows to a near stop during a hit-stop. */
  private clock = 0;
  private stopUntil = -10;
  private stopSlow = 1;
  private hitAt = -10;
  private hitImpact: Impact = IMPACTS.plain;
  private critAt = -10;
  private zapAt = -10;
  private giggleAt = -10;
  private koAt = -10;
  private napAt = -10;
  /** Real seconds of the last shake, its strength and the punch-in toward the sprite. */
  private shakeAt = -10;
  private shakeStrength = 0;
  private punchAt = -10;
  /** Seconds of the entrance played so far; a skipped one runs out at once. */
  private entered: number = ENTRANCE_SECONDS;
  private entering = false;
  /** The sprite changed size: frame the camera again. */
  private relayout = false;
  private phase: ArenaFrame['phase'] = 'intro';
  private cheers = -1;
  private crackle = 0;
  private flake = 0;
  private readonly mouth = new Vector3();
  private readonly cameraBase = new Vector3();
  private readonly lookBase = new Vector3();
  private readonly look = new Vector3();
  private readonly tmp = new Vector3();
  private readonly tmp2 = new Vector3();
  private readonly spriteCenter = new Vector3();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { shadows: true, fov: 34 });
    this.renderer.shadowMap.type = PCFShadowMap;
    this.fill.intensity = 0.5;
    this.scene.add(this.hemi);
    this.sun.position.set(2, 6, 4);
    this.sun.shadow.camera.left = -5;
    this.sun.shadow.camera.right = 5;
    this.sun.shadow.camera.top = 4;
    this.sun.shadow.camera.bottom = -3;
    this.sun.shadow.radius = 4;
    const rim = new DirectionalLight('#c9b8ff', 1);
    rim.position.set(-3, 2.5, -3);
    this.scene.add(rim);
    this.scene.fog = this.haze;

    this.ring = new ChargeRing(this.glow);
    this.scene.add(
      this.ring.aura,
      this.ring.root,
      this.pops.root,
      this.wave.mesh,
      this.attacks.root,
    );
    this.scene.add(this.sparks, this.bits, this.confetti);

    // The zap: a thick zig-zag of glowing segments with a white core, crackling while shown.
    const boltMaterial = new MeshBasicMaterial({ color: '#ffe27a' });
    const coreMaterial = new MeshBasicMaterial({ color: '#fffefc' });
    const segment = new CylinderGeometry(0.06, 0.06, 1, 6);
    const core = new CylinderGeometry(0.025, 0.025, 1, 6);
    for (let i = 0; i < 6; i++) {
      const piece = new Group();
      piece.add(new Mesh(segment, boltMaterial), new Mesh(core, coreMaterial));
      this.bolt.add(piece);
    }
    this.bolt.visible = false;
    this.scene.add(this.bolt);
    // Dizzy stars circle a sprite's head after a critical.
    const starMaterial = new MeshBasicMaterial({ color: '#ffd43f' });
    const starGeometry = new SphereGeometry(0.06, 8, 6);
    for (let i = 0; i < 3; i++) this.dizzy.add(new Mesh(starGeometry, starMaterial));
    this.dizzy.visible = false;
    this.scene.add(this.dizzy);
    // Three big Zs in white bubbles float up from a napping dragon, readable on any sky.
    for (let i = 0; i < 3; i++) {
      const label = new TextLabel('Z', {
        ink: '#4a3a8a',
        fill: 'rgba(255, 254, 252, 0.94)',
        border: '#b79bff',
        radius: 0.5,
        weight: 600,
        width: 128,
        height: 128,
      });
      const z = new Billboard(new SpriteMaterial({ map: label.texture, transparent: true }));
      z.visible = false;
      this.zees.push(z);
      this.scene.add(z);
    }
  }

  setState(frame: ArenaFrame) {
    const previous = this.frame;
    this.frame = frame;
    const key = `${frame.dragon.id}:${frame.form}`;
    if (!this.dragon || key !== this.dragonKey) {
      if (this.dragon) this.drop(this.dragon.root);
      this.dragonKey = key;
      this.dragon = new DragonModel(frame.dragon, frame.form, frame.outfit);
      this.dragon.root.position.copy(DRAGON_AT);
      this.dragon.root.rotation.y = DRAGON_TURN;
      this.dragon.root.scale.setScalar(FORM_SCALE[frame.form] ?? FORM_SCALE[0]);
      this.dragon.root.traverse((object) => (object.castShadow = object instanceof Mesh));
      this.scene.add(this.dragon.root);
      this.findMouth(this.dragon);
    }
    if (!this.sprite || this.sprite.id !== frame.sprite) {
      if (this.sprite) this.drop(this.sprite.root);
      this.moveTo(frame.sprite);
      this.sprite = new SpriteModel(frame.sprite);
      this.sprite.root.position.copy(SPRITE_AT);
      this.sprite.root.rotation.y = -0.6;
      this.scene.add(this.sprite.root);
      this.relayout = true;
    }
    if (previous && previous.rematch !== frame.rematch) this.relayout = true;
    if (this.relayout && this.camera.aspect) {
      this.relayout = false;
      this.layout(this.camera.aspect);
    }
    if (!previous || previous.sprite !== frame.sprite || previous.storm !== frame.storm)
      this.setLight(frame.storm);
    if (frame.entering && !this.entering) this.entered = 0;
    this.entering = !!frame.entering;
    const hits = this.hits.take(frame.hits);
    if (frame.phase !== this.phase) {
      if (frame.phase === 'napping') this.napAt = this.clock + 0.4;
      if (frame.phase === 'fighting' || frame.phase === 'intro') this.reset();
      this.phase = frame.phase;
    }
    this.dragon.sleeping = frame.phase === 'napping';
    if (hits) this.launch(frame.dragon.element, frame.hit);
    // A world that wakes up on a won duel (rebuilt mid-win) just shows the sprite gone.
    if (frame.phase === 'won' && !this.attack && this.koAt < 0) this.koAt = this.clock - 3;
    if (this.zaps.take(frame.zaps)) this.zapped();
    if (this.giggles.take(frame.giggles)) {
      this.giggleAt = this.clock;
      this.spriteTop(this.tmp);
      this.sparks.burst(this.tmp, '#ff9fbf', 8, { speed: 1.4, spread: 0.4, life: 0.6 });
    }
  }

  /** A fresh duel: the sprite is back and the dragon awake. */
  private reset() {
    this.koAt = -10;
    this.napAt = -10;
    this.cheers = -1;
    this.attack = null;
    this.attacks.hide();
    this.confetti.stop();
    if (this.sprite) {
      this.sprite.root.visible = true;
      this.sprite.root.scale.setScalar(spriteScale(this.sprite.id));
      this.sprite.root.rotation.y = -0.6;
    }
  }

  /** Another sprite, another place: its home, its light and its small creatures. */
  private moveTo(id: ArenaFrame['sprite']) {
    this.leave();
    this.scenery = new DuelScenery(id);
    this.crowd = new DuelCrowd(id);
    this.scene.add(this.scenery.root, this.crowd.root);
  }

  private leave() {
    for (const part of [this.scenery, this.crowd]) {
      if (!part) continue;
      this.drop(part.root);
      part.dispose();
    }
  }

  private setLight(storm: boolean) {
    const place = DUEL_PLACES[this.frame!.sprite];
    this.hemi.color.set(place.sky[2]).lerp(WHITE, 0.6);
    this.hemi.groundColor.set(place.ground);
    this.hemi.intensity = place.light * (storm ? 0.75 : 1);
    this.sun.color.set(place.sunColor);
    this.sun.intensity = place.sun * (storm ? 0.6 : 1);
    this.haze.color.set(place.sky[2]);
    if (storm) this.haze.color.multiplyScalar(0.56);
    this.scenery?.storm(storm);
  }

  override dispose() {
    this.leave();
    this.glow.dispose();
    super.dispose();
  }

  private drop(root: Object3D) {
    this.scene.remove(root);
    disposeTree(root);
  }

  /** The front of the head, where attacks leave: measured once from the dragon's shape. */
  private findMouth(dragon: DragonModel) {
    dragon.root.updateMatrixWorld(true);
    const box = new Box3().setFromObject(dragon.root);
    const size = box.getSize(this.tmp);
    this.mouth.set(box.max.x - size.x * 0.12, box.min.y + size.y * 0.66, DRAGON_AT.z + 0.25);
  }

  private spriteTop(out: Vector3) {
    const scale = this.sprite ? spriteScale(this.sprite.id) : 1.2;
    return out
      .copy(this.sprite?.root.position ?? SPRITE_AT)
      .setY((this.sprite?.root.position.y ?? 0) + 1.3 * scale);
  }

  private launch(element: DragonElement, hit: Hit | null) {
    // A hit still flying lands at once, so its sprite still reacts.
    if (this.attack && !this.attack.landed) this.land(this.attack);
    this.attacks.hide();
    this.attack = { element, hit, born: this.clock, landed: false };
  }

  /** The attack arrives: hit-stop, shake, squash and knock-back, sparks and a damage number. */
  private land(attack: Attack) {
    attack.landed = true;
    this.attacks.hide();
    const hit = attack.hit;
    const impact = !hit
      ? IMPACTS.plain
      : hit.ko
        ? IMPACTS.ko
        : hit.power
          ? IMPACTS.power
          : hit.critical || hit.weakSpot
            ? IMPACTS.big
            : IMPACTS.plain;
    const now = this.elapsed;
    this.crowd?.cheer(this.clock, Math.min(1.7, impact.knock));
    this.hitAt = this.clock;
    this.hitImpact = impact;
    this.stopUntil = now + impact.stop;
    this.stopSlow = impact.slow;
    this.kick(impact.shake);
    const colors = ATTACK_COLORS[attack.element];
    const at = this.spriteCenter;
    this.sparks.burst(at, colors[0], Math.round(impact.sparks * 0.6), {
      speed: 3.2 * impact.knock,
      life: 0.7,
    });
    this.sparks.burst(at, '#fffefc', Math.round(impact.sparks * 0.3), { speed: 2.4, life: 0.4 });
    // Each element leaves something behind: a splash, falling leaves, a puff.
    if (attack.element === 'water')
      this.bits.burst(at, colors[0], 22, { speed: 3.4, spread: 0.45, life: 0.9 });
    if (attack.element === 'leaf') this.bits.burst(at, colors[1], 16, { speed: 2.4, life: 1.2 });
    if (attack.element === 'cloud') this.bits.burst(at, '#fffefc', 16, { speed: 1.6, life: 0.8 });
    if (attack.element === 'rainbow')
      for (const color of colors) this.sparks.burst(at, color, 5, { speed: 3, life: 0.8 });
    if (attack.element === 'star' || attack.element === 'fire')
      this.sparks.burst(at, colors[1], 14, { speed: 4, life: 0.5 });
    if (hit) {
      const big = hit.critical || hit.power || hit.ko;
      this.spriteTop(this.tmp);
      this.pops.show(
        `−${hit.damage}`,
        hit.power ? '#d8b4ff' : big ? '#ffd43f' : '#fffefc',
        this.tmp,
        big ? 1.8 : 1.35,
        this.clock,
        0.25,
      );
      if (big || hit.weakSpot)
        this.wave.fire(at, hit.power ? '#d8b4ff' : '#ffd43f', 0.9 * impact.knock, this.clock);
      if (hit.critical || hit.power) this.critAt = this.clock;
      if (hit.ko) {
        this.koAt = this.clock;
        this.punchAt = now;
      }
    }
  }

  private zapped() {
    this.zapAt = this.clock;
    this.stopUntil = this.elapsed + IMPACTS.zap.stop;
    this.stopSlow = IMPACTS.zap.slow;
    this.kick(IMPACTS.zap.shake);
    const dragonAt = this.tmp.copy(DRAGON_AT).setY(0.75);
    this.sparks.burst(dragonAt, '#ffe27a', IMPACTS.zap.sparks, { speed: 3, life: 0.6 });
    this.sparks.burst(dragonAt, '#fffefc', 10, { speed: 2, life: 0.35 });
    this.pops.show('−♥', '#ff6f91', dragonAt.setY(1.5), 1.4, this.clock, -0.2);
    // The sprite wins a little energy back.
    this.spriteTop(this.tmp2);
    this.pops.show(`+${ZAP_HEAL}`, '#7ddf9b', this.tmp2, 1.1, this.clock, 0.2);
  }

  private kick(strength: number) {
    if (strength >= this.shakeStrength * shakeLeft(this.elapsed, this.shakeAt)) {
      this.shakeAt = this.elapsed;
      this.shakeStrength = strength;
    }
  }

  protected override layout(aspect: number) {
    const { camera, width, height } = this;
    camera.aspect = aspect;
    // Both fighters stand in the part of the canvas the bars leave free: about 5 units wide,
    // and 3 tall with the ring round the sprite's head.
    const { top, right, bottom } = (this.room ??= { ...(this.frame?.room ?? OPEN) });
    const freeWidth = Math.max(0.3, 1 - right / width);
    const freeHeight = Math.max(0.3, 1 - (top + bottom) / height);
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const tall = (aspect * freeWidth) / freeHeight < 1.1;
    // A bigger sprite (the boss, a rematch) needs a wider view, or a phone cuts it off.
    const sprite = this.sprite
      ? spriteScale(this.sprite.id) * (this.frame?.rematch ? 1.08 : 1)
      : 1.2;
    const extra = Math.max(0, sprite - 1.2) * (tall ? 1.4 : 0.8);
    const wide = (tall ? 4.7 : 5.3) + extra;
    const distance = Math.max(
      (2.75 + extra) / (2 * tan * freeHeight),
      wide / (2 * tan * aspect * freeWidth),
    );
    // With height to spare they stand low in the picture, and the place rises above them.
    const view = 2 * tan * distance * freeHeight;
    const look = view / 2 - Math.max(0.42, view * (tall ? 0.24 : 0.16));
    this.cameraBase.set(0.03, look + Math.sin(PITCH) * distance, Math.cos(PITCH) * distance);
    this.lookBase.set(0.03, look, 0);
    this.haze.near = distance + 7;
    this.haze.far = distance + 30;
    camera.position.copy(this.cameraBase);
    camera.lookAt(this.lookBase);
    camera.setViewOffset(width, height, right / 2, (bottom - top) / 2, width, height);
  }

  /** The bars over the arena grow and shrink (a tip, the result): the camera glides along. */
  private follow(dt: number, calm: boolean) {
    const to = this.frame?.room;
    const room = this.room;
    if (!to || !room) return;
    const off = Math.max(
      Math.abs(to.top - room.top),
      Math.abs(to.right - room.right),
      Math.abs(to.bottom - room.bottom),
    );
    if (off === 0) return;
    const share = calm || off < 0.5 ? 1 : 1 - Math.exp(-dt * 7);
    this.room = {
      top: room.top + (to.top - room.top) * share,
      right: room.right + (to.right - room.right) * share,
      bottom: room.bottom + (to.bottom - room.bottom) * share,
    };
    this.layout(this.camera.aspect);
  }

  protected override update(dt: number, now: number) {
    const frame = this.frame;
    const dragon = this.dragon;
    const sprite = this.sprite;
    if (!frame || !dragon || !sprite) return;
    const calm = this.calm;
    this.follow(dt, calm);
    // Tapped away, both are on their spots before the first attack has crossed the floor.
    this.entered = Math.min(ENTRANCE_SECONDS, this.entered + dt * (this.entering ? 1 : SKIP_SPEED));
    // Hit-stop: the world's clock nearly halts for a beat after a hit; the shake keeps going.
    const step = now < this.stopUntil ? dt * this.stopSlow : dt;
    this.clock += step;
    const t = this.clock;
    const scale = spriteScale(sprite.id) * (frame.storm ? 1.12 : 1) * (frame.rematch ? 1.08 : 1);
    this.spriteCenter.set(
      SPRITE_AT.x,
      (sprite.floats ? 0.25 : 0.02) + 0.62 * scale,
      SPRITE_AT.z + 0.15,
    );

    this.updateDragon(dragon, frame, t, calm);
    const charge = frame.phase === 'fighting' ? frame.charge : 0;
    this.updateSprite(sprite, frame, t, step, calm, charge, scale);
    this.updateAttack(t, step);
    this.updateZap(t);
    this.updateCamera(now, calm);
    this.scenery?.update(t, calm);
    this.crowd?.update(t, step, charge > 0.76 || t - this.zapAt < 0.7, frame.phase === 'won', calm);
    this.ring.set(charge, this.spriteCenter, scale * 0.86, this.camera.quaternion, t, calm);
    this.pops.update(t);
    this.wave.update(t, this.camera.quaternion);
    this.sparks.update(step);
    this.bits.update(step);
    this.confetti.update(step);
  }

  private updateDragon(dragon: DragonModel, frame: ArenaFrame, t: number, calm: boolean) {
    const napping = frame.phase === 'napping' && t >= this.napAt;
    // The nap: the dragon yawns, settles low and curls up with its tail round to the front.
    const curl = napping ? smooth(clamp01((t - this.napAt) / NAP_CURL)) : 0;
    dragon.curl = curl;
    dragon.update(t, true, calm || napping);
    const root = dragon.root;
    const size = FORM_SCALE[frame.form] ?? FORM_SCALE[0];
    // The attack pose: rear back, then lunge forward as the attack leaves the mouth.
    const age = this.attack ? t - this.attack.born : 10;
    let lean = 0;
    let shift = 0;
    let stretch = 1;
    if (age < WIND_SECONDS) {
      const x = smooth(age / WIND_SECONDS);
      lean = 0.2 * x;
      shift = -0.14 * x;
      stretch = 1 - 0.08 * x;
    } else if (age < WIND_SECONDS + 0.35) {
      const x = (age - WIND_SECONDS) / 0.35;
      const push = Math.sin(Math.min(1, x * 1.6) * Math.PI * 0.5) * (1 - smooth(x));
      lean = 0.2 * (1 - smooth(x * 3)) - 0.16 * push;
      shift = -0.14 * (1 - smooth(x * 3)) + 0.2 * push;
      stretch = 1 + 0.1 * push;
    }
    // A zap knocks it back and squashes it; a nap slumps it sideways.
    const zapped = t - this.zapAt;
    const jolt = zapped < 0.6 ? (1 - zapped / 0.6) ** 2 : 0;
    shift -= jolt * 0.3;
    lean += jolt * 0.3;
    const squash = zapped < 0.6 ? impactSquash(t, this.zapAt, 0.28, 0.6) : stretch;
    const entry = this.entry(calm);
    root.position.set(
      DRAGON_AT.x + shift - (1 - entry) * 2.6,
      DRAGON_AT.y - 0.12 * size * curl + hopOf(entry),
      DRAGON_AT.z,
    );
    // Curled up, it turns a little towards the child so the tucked head and tail show.
    root.rotation.y = DRAGON_TURN - 0.35 * curl;
    root.rotation.z = napping ? 0.1 * curl : lean;
    squashStretch(squash, root.scale);
    root.scale.multiplyScalar(size);
    // After the knock-out the dragon hops for joy every little while.
    const beat = Math.floor((t - this.koAt - 0.9) / 1.4);
    if (frame.phase === 'won' && this.koAt > 0 && !calm && beat > this.cheers) {
      this.cheers = beat;
      dragon.cheer(t);
    }

    this.zees.forEach((z, index) => {
      const cycle = (t - this.napAt + index * 0.8) % 2.4;
      z.visible = napping;
      if (!napping) return;
      const rise = calm ? 0.2 + index * 0.3 : cycle / 2.4;
      z.position.set(DRAGON_AT.x + 0.2 + rise * 0.55, 0.95 + rise * 1.05, DRAGON_AT.z + 0.3);
      z.scale.setScalar(0.4 + index * 0.12 + (calm ? 0 : rise * 0.1));
      (z.material as SpriteMaterial).opacity = calm ? 1 : Math.min(1, rise * 6, (1 - rise) * 2.5);
    });
  }

  private updateSprite(
    sprite: SpriteModel,
    frame: ArenaFrame,
    t: number,
    step: number,
    calm: boolean,
    charge: number,
    scale: number,
  ) {
    const hit = t - this.hitAt;
    const giggle = t - this.giggleAt;
    const zapped = t - this.zapAt;
    // Near full the sprite winds up: it leans back, swells and trembles.
    const windup = clamp01((charge - 0.72) / 0.28);
    const bob = calm ? 0 : Math.sin(t * 2.4) * (sprite.floats ? 0.09 : 0.03);
    const knock = hit < 0.6 ? 0.22 * this.hitImpact.knock * (1 - hit / 0.6) ** 2 : 0;
    const lunge = zapped < 0.4 ? Math.sin((zapped / 0.4) * Math.PI) * -0.55 : 0;
    const hop = giggle < 0.5 && !calm ? Math.sin((giggle / 0.5) * Math.PI) * 0.12 : 0;
    const tremble = windup > 0 && !calm ? Math.sin(t * 47) * 0.03 * windup : 0;
    const entry = this.entry(calm);
    sprite.root.position.set(
      SPRITE_AT.x + knock + lunge + tremble - windup * 0.1 + (1 - entry) * 2.6,
      bob + hop + (sprite.floats ? 0.25 : 0.02) + hopOf(entry),
      SPRITE_AT.z,
    );
    // Recoil away from the dragon, a giggling wiggle, or the wind-up lean.
    const recoil = hit < 0.6 ? -0.2 * this.hitImpact.knock * (1 - hit / 0.6) ** 2 : 0;
    const wiggle = giggle < 0.9 ? Math.sin(giggle * 24) * 0.16 * (1 - giggle / 0.9) : 0;
    sprite.body.rotation.z = recoil + wiggle - windup * 0.18;
    const squash = impactSquash(t, this.hitAt, 0.2 * Math.min(1.5, this.hitImpact.knock), 0.5);
    squashStretch(squash * (1 + windup * 0.08), sprite.body.scale);
    sprite.body.scale.multiplyScalar(1 + charge * 0.08);
    // A white flash on a hit, a gold glow while charging.
    const flash = hit < 0.14;
    // Gold on Umbra's night-blue skin would be mud: Umbra glows violet.
    const glow = frame.sprite === 'umbra' ? '#6a48ff' : '#ffe27a';
    sprite.skin.emissive.set(flash ? '#fffefc' : glow);
    sprite.skin.emissiveIntensity = flash
      ? 1.1
      : charge * 0.5 + windup * 0.4 * (0.6 + Math.sin(t * 20) * 0.4);
    sprite.blink(hit < 0.4 || giggle < 0.5 || (!calm && t % 3.7 < 0.12));
    sprite.update(t, calm, frame.storm ? 1 : windup);
    if (frame.phase !== 'won') sprite.root.scale.setScalar(scale);

    // Crackle: sparks jump off the sprite, more and more as the charge fills.
    this.crackle += step * (charge * charge * 34 + windup * 30);
    while (this.crackle >= 1) {
      this.crackle--;
      this.sparks.burst(this.spriteCenter, windup > 0 ? '#ff8a3d' : '#ffe27a', 1, {
        speed: 1.6 + windup * 2,
        life: 0.35,
      });
    }
    // Frost sheds a flake now and then.
    if (sprite.id === 'frost' && !calm && frame.phase === 'fighting') {
      this.flake += step * 3;
      if (this.flake >= 1) {
        this.flake = 0;
        this.sparks.burst(this.spriteCenter, '#e8fbff', 1, { speed: 0.6, life: 1 });
      }
    }

    // Dizzy stars after a critical.
    const dizzy = t - this.critAt;
    this.dizzy.visible = dizzy < 1.3 && frame.phase === 'fighting';
    if (this.dizzy.visible) {
      this.spriteTop(this.tmp);
      this.dizzy.children.forEach((star, index) => {
        const angle = t * 7 + (index / 3) * Math.PI * 2;
        star.position.set(
          this.tmp.x + Math.cos(angle) * 0.35,
          this.tmp.y - 0.15 + Math.sin(angle * 2) * 0.04,
          this.tmp.z + Math.sin(angle) * 0.35,
        );
      });
    }

    // The knock-out: after the slow-motion beat the sprite flies up spinning and pops.
    const gone = t - this.koAt - 0.05;
    if (frame.phase === 'won' && this.koAt > 0 && sprite.root.visible) {
      if (gone > 0) {
        const x = Math.min(1, gone / 0.5);
        sprite.root.scale.setScalar(
          scale * (1 + Math.sin(x * Math.PI) * 0.3) * (1 - easeOut(x) * 0.95),
        );
        sprite.root.position.y += easeOut(x) * 0.6;
        sprite.root.rotation.y = -0.6 + x * 9;
        if (x >= 1) {
          sprite.root.visible = false;
          this.sparks.burst(this.spriteCenter, '#fffefc', 40, { speed: 4.5, life: 0.9 });
          for (const color of ATTACK_COLORS.rainbow)
            this.sparks.burst(this.spriteCenter, color, 10, { speed: 3.6, life: 1.1 });
          this.wave.fire(this.spriteCenter, '#ffe27a', 2.4, t);
          this.kick(0.1);
          this.dragon?.cheer(t);
        }
      }
    }
    // Confetti showers the place for a while after the win.
    if (frame.phase === 'won' && this.koAt > 0 && gone > 0.5 && gone < 3.2) {
      const colors = ATTACK_COLORS.rainbow;
      const n = calm ? 1 : 3;
      for (let i = 0; i < n; i++) {
        this.tmp.set(-2.6 + Math.random() * 5.2, 3.2, -0.4 + Math.random() * 1.2);
        this.confetti.burst(this.tmp, colors[Math.floor(Math.random() * colors.length)], 1, {
          speed: 0.5,
          life: 2.4,
        });
      }
    }
  }

  /** How far the two have come in from the sides at the start of a duel, from 0 to 1. */
  private entry(calm: boolean) {
    return calm ? 1 : clamp01(this.entered / (ENTRANCE_SECONDS * 0.62));
  }

  private updateAttack(t: number, step: number) {
    const attack = this.attack;
    if (!attack || attack.landed) return;
    const age = t - attack.born;
    if (age < WIND_SECONDS) {
      // A glow gathers in the mouth during the wind-up.
      if (Math.random() < 0.6)
        this.sparks.burst(this.mouth, ATTACK_COLORS[attack.element][1], 1, {
          speed: 0.5,
          life: 0.25,
        });
      return;
    }
    const share = (age - WIND_SECONDS) / FLIGHT_SECONDS;
    if (share >= 1) {
      this.land(attack);
      return;
    }
    const big = !!attack.hit && (attack.hit.critical || attack.hit.power || attack.hit.ko);
    const head = this.attacks.pose(
      attack.element,
      share,
      this.mouth,
      this.spriteCenter,
      big,
      t,
      this.tmp,
    );
    // A trail behind the head: embers, droplets, leaves, twinkles, puffs, colours.
    const colors = ATTACK_COLORS[attack.element];
    const count = Math.max(1, Math.round(step * 90));
    const color = colors[Math.floor(Math.random() * colors.length)];
    if (attack.element === 'water' || attack.element === 'leaf' || attack.element === 'cloud')
      this.bits.burst(head, color, count, { speed: 0.6, life: 0.4 });
    else this.sparks.burst(head, color, count, { speed: 0.7, life: 0.35 });
  }

  private updateZap(t: number) {
    // The zap: a crackling zig-zag bolt from the sprite to the dragon.
    const zapped = t - this.zapAt;
    if (zapped < 0 || zapped > 0.38) {
      this.bolt.visible = false;
      return;
    }
    const from = this.tmp.copy(this.spriteCenter).add(ZAP_FROM);
    const to = this.tmp2.set(DRAGON_AT.x + 0.25, 0.75, DRAGON_AT.z + 0.1);
    const pieces = this.bolt.children;
    let ax = from.x;
    let ay = from.y;
    let az = from.z;
    for (let i = 0; i < pieces.length; i++) {
      const s = (i + 1) / pieces.length;
      const jag =
        i === pieces.length - 1 ? 0 : (i % 2 ? 0.24 : -0.2) + (Math.random() - 0.5) * 0.12;
      const bx = from.x + (to.x - from.x) * s;
      const by = from.y + (to.y - from.y) * s + jag;
      const bz = from.z + (to.z - from.z) * s;
      const piece = pieces[i];
      piece.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
      piece.scale.set(1, Math.hypot(bx - ax, by - ay, bz - az), 1);
      piece.rotation.set(0, 0, Math.atan2(by - ay, bx - ax) - Math.PI / 2);
      ax = bx;
      ay = by;
      az = bz;
    }
    this.bolt.visible = true;
  }

  private updateCamera(now: number, calm: boolean) {
    const camera = this.camera;
    camera.position.copy(this.cameraBase);
    this.look.copy(this.lookBase);
    if (!calm) {
      // The entrance: from high over the place down to the two on their spots.
      const enter = this.entered / ENTRANCE_SECONDS;
      if (enter < 1) {
        const far = 1 - smooth(enter);
        camera.position.add(this.tmp.set(-1.6 * far, 1.5 * far, 1.8 * far));
      }
      // The knock-out punches in toward the sprite during its slow-motion beat, then eases back.
      const punch = now - this.punchAt;
      if (punch >= 0 && punch < 1.6) {
        const amount = punch < 0.5 ? easeOut(punch / 0.5) : 1 - smooth((punch - 0.5) / 1.1);
        camera.position.lerp(this.tmp.copy(this.spriteCenter).add(PUNCH_FROM), amount * 0.35);
        this.look.lerp(this.spriteCenter, amount * 0.5);
      }
      const strength = this.shakeStrength;
      camera.position.x += shake(now, this.shakeAt, 0.4, strength);
      camera.position.y += shake(now + 0.013, this.shakeAt, 0.4, strength * 0.7);
    }
    camera.lookAt(this.look);
  }
}

/** How much of a shake that started at `at` is left at `now`, from 1 down to 0. */
function shakeLeft(now: number, at: number) {
  return clamp01(1 - (now - at) / 0.4);
}

/** Three hops on the way in. */
function hopOf(entry: number) {
  return entry < 1 ? Math.abs(Math.sin(entry * Math.PI * 3)) * 0.34 * (1.2 - entry) : 0;
}
