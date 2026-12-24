import {
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DodecahedronGeometry,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PointLight,
  SphereGeometry,
} from 'three';
import { approach, smooth, squashStretch } from '../../shared/three/motion';
import { ParticleBurst } from '../../shared/three/particles';
import { disposeTree, Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { DragonModel, RAINBOW } from '../../shared/three/dragons/dragon-model';
import { buildNest, EGG_HEIGHT, EggModel, SPLIT } from './egg-model';
import type { Dragon } from '../../core/dragons/dragons';
import type { Outfit, TreasureId } from '../../core/dragons/treasures';
import { ChestModel } from './chest-model';
import { Flare, Motes, ShellShards } from './hatch-fx';
import {
  crackJolt,
  crackSpread,
  crouch,
  EVOLVE_POP,
  evolveScale,
  evolveTurn,
  flash,
  flicker,
  HATCH_BLINK,
  HATCH_DONE,
  HATCH_HELLO,
  HATCH_LAND,
  HATCH_LOOK_DOWN,
  HATCH_STRETCH,
  hatchStart,
  leap,
  leapStretch,
  lidFlight,
  popScale,
  readyWobble,
  SHELL_SINK,
  shudder,
  warmTwitch,
} from './hatch-timing';
import { mergeStatic } from '../../shared/three/merge-static';

/** What the page asks the nest to show; the page owns the hatchery, this only draws it. */
export interface NestFrame {
  /** Counts cheers; each new one makes the dragon in the nest hop. */
  readonly cheers: number;
  /**
   * The egg in the nest, a dragon sitting in it, a treasure chest, or that chest open with its
   * treasure showing.
   */
  readonly view: 'egg' | 'dragon' | 'chest' | 'treasure';
  readonly egg: Dragon;
  /** How warm the egg is, or how close the dragon is to growing, from 0 to 1. */
  readonly warmth: number;
  /** The egg is ready to hatch, or the dragon ready to grow. */
  readonly ready: boolean;
  /** Taps given to a ready egg, dragon or chest: each one cracks the egg a little more. */
  readonly cracks: number;
  readonly dragon: Dragon | null;
  /** The dragon's form, from 0 (the hatchling) to 2 (its final form). */
  readonly stage: number;
  /** What the dragon wears. */
  readonly outfit: Outfit;
  /** The treasure the open chest shows. */
  readonly treasure: TreasureId | null;
  /** Counts hatches this visit; a new one plays the hatching instead of just showing the dragon. */
  readonly hatches: number;
  /** Counts evolutions this visit; a new one plays the change into the next form. */
  readonly growths: number;
}

const sameOutfit = (a: Outfit, b: Outfit) => a.head === b.head && a.neck === b.neck;

/** How big a dragon sits in the nest. */
const DRAGON_SCALE = 0.78;
/** Where the baby stands in the bottom shell while it hatches. */
const IN_SHELL = 0.1;
const CRACK_GLOW = '#ffc861';
/** A crack that runs all the way round the egg, just before it bursts. */
const FULL_CRACK = 3;

/**
 * A cosy nest in a sheltered nook on a little floating meadow, lit by a warm, flickering
 * glow, with embers drifting up. The egg warms and glows, wobbles harder and harder when it is
 * ready, cracks on each tap and bursts open in a flash of light and shell; the baby leaps out,
 * looks at its shell, has its first big stretch, blinks and says hello.
 */
export class HatcheryWorld extends Stage implements StateWorld<NestFrame> {
  /** The warm glow under the egg, and the hearth light that flickers over the nest. */
  private readonly glow = new PointLight('#ff9a3c', 0, 1.8, 1.4);
  private readonly hearth = new PointLight('#ffb066', 0, 4.5, 1.6);
  private readonly ember: Mesh<CircleGeometry, MeshBasicMaterial>;
  private readonly holder = new Group();
  private readonly sparks = new ParticleBurst({
    capacity: 140,
    glow: true,
    size: 0.13,
    gravity: -2.4,
  });
  private readonly dust = new ParticleBurst({ capacity: 40, size: 0.07, gravity: -4, drag: 2 });
  private readonly shards = new ShellShards();
  private readonly motes = new Motes();
  private readonly flare = new Flare();
  private readonly crystals: MeshStandardMaterial;
  private egg?: EggModel;
  private dragon?: DragonModel;
  private chest?: ChestModel;
  /** The dragon spinning and glowing as it changes into its next form. */
  private outgoing?: DragonModel;
  private outgoingMaterials: MeshStandardMaterial[] = [];
  private frame?: NestFrame;
  private crackAt = -10;
  private cracksShown = 0;
  private cracksFrom = 0;
  private crackTarget = 0;
  private hatchAt = -10;
  /** When the hatching egg bursts: after the crouch, or at once with calm motion. */
  private popAt = -10;
  private popped = true;
  private growAt = -10;
  private hopAt = -10;
  private wiggleAt = -10;
  private beats = 0;
  private glowLevel = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { shadows: true, fov: 34, shadowSoftness: 3 });
    this.fill.intensity = 0.45;
    this.scene.add(new HemisphereLight('#fff6fb', '#8fb58a', 1.25));
    this.sun.color.set('#fff1dc');
    this.sun.intensity = 2.1;
    this.sun.position.set(2.5, 5, 3.5);
    const shadow = this.sun.shadow.camera;
    shadow.left = -2.4;
    shadow.right = 2.4;
    shadow.top = 2.6;
    shadow.bottom = -1.4;
    const rim = new DirectionalLight('#c9b8ff', 1.1);
    rim.position.set(-3, 2.5, -3);
    this.scene.add(rim);

    this.crystals = new MeshStandardMaterial({
      color: '#ffd9ef',
      emissive: '#ff9ccf',
      emissiveIntensity: 0.5,
      roughness: 0.25,
      flatShading: true,
    });
    const meadow = this.buildMeadow();
    const nook = this.buildNook();
    const nest = buildNest();
    for (const group of [meadow, nook, nest]) mergeStatic(group);
    this.scene.add(meadow, nook, nest);

    this.ember = new Mesh(
      new CircleGeometry(0.46, 32),
      new MeshBasicMaterial({ color: '#ffb35c', transparent: true, opacity: 0, depthWrite: false }),
    );
    this.ember.rotation.x = -Math.PI / 2;
    this.ember.position.y = 0.2;
    this.glow.position.set(0, 0.2, 0.3);
    this.hearth.position.set(0.35, 0.55, 0.95);
    this.holder.position.y = 0.04;
    this.flare.position.set(0, 0.75, 0.3);
    this.scene.add(
      this.ember,
      this.glow,
      this.hearth,
      this.holder,
      this.motes,
      this.sparks,
      this.dust,
      this.shards,
      this.flare,
    );
  }

  setState(frame: NestFrame) {
    const previous = this.frame;
    this.frame = frame;
    const now = this.elapsed;
    if (previous && frame.cheers > previous.cheers) this.cheer();
    if (frame.view === 'chest' || frame.view === 'treasure') {
      this.showChest(frame, previous);
      return;
    }
    this.clearChest();
    if (frame.view === 'egg') {
      if (!this.egg || this.egg.dragon.id !== frame.egg.id || previous?.view !== 'egg') {
        this.clearDragon();
        this.clearEgg();
        this.egg = new EggModel(frame.egg);
        this.holder.add(this.egg.root);
        this.cracksShown = this.cracksFrom = this.crackTarget = frame.cracks;
        this.paintCracks(this.egg, frame);
      }
      if (previous && frame.cracks > previous.cracks) {
        this.crackAt = now;
        this.cracksFrom = this.cracksShown;
        this.crackTarget = frame.cracks;
        this.dust.burst({ x: 0.1, y: SPLIT * EGG_HEIGHT, z: 0.4 }, frame.egg.shell, 8, {
          speed: 1.2,
          spread: 0.55,
          life: 0.6,
        });
        this.sparks.burst(
          { x: 0, y: SPLIT * EGG_HEIGHT, z: 0.35 },
          '#ffe6a8',
          6 + frame.cracks * 4,
          {
            speed: 1.4,
            spread: 0.6,
            life: 0.7,
          },
        );
      } else if (frame.cracks !== this.crackTarget) {
        this.cracksShown = this.cracksFrom = this.crackTarget = frame.cracks;
        this.paintCracks(this.egg, frame);
      } else if (previous && Math.abs(frame.warmth - previous.warmth) > 0.02) {
        this.paintCracks(this.egg, frame);
      }
      return;
    }
    const dragon = frame.dragon;
    if (!dragon) return;
    const hatching = !!previous && frame.hatches > previous.hatches;
    if (previous && frame.growths > previous.growths && this.dragon) {
      this.growUp(dragon, frame.stage, frame.outfit);
      return;
    }
    if (
      this.dragon?.dragon.id === dragon.id &&
      this.dragon.stage === frame.stage &&
      sameOutfit(this.dragon.outfit, frame.outfit) &&
      !hatching
    ) {
      if (previous && frame.cracks > previous.cracks) {
        // A tap on a dragon ready to grow: it wiggles and sparkles a little more each time.
        this.crackAt = now;
        this.dragon.cheer(now);
        this.wiggleAt = now + 0.7;
        this.sparks.burst({ x: 0, y: 1, z: 0.2 }, dragon.accent, 8 + frame.cracks * 5, {
          speed: 2,
          spread: 0.6,
        });
        this.sparks.burst({ x: 0, y: 1, z: 0.2 }, '#ffe27a', 6 + frame.cracks * 3, {
          speed: 1.6,
          spread: 0.6,
        });
      }
      return;
    }
    this.clearDragon();
    this.dragon = new DragonModel(dragon, frame.stage, frame.outfit);
    this.holder.add(this.dragon.root);
    if (hatching && this.egg) {
      this.hatchAt = now;
      this.popAt = now + hatchStart(this.calm);
      // The last crack runs all the way round while the egg gathers itself.
      this.crackAt = now;
      this.cracksFrom = this.cracksShown;
      this.crackTarget = FULL_CRACK;
      this.popped = false;
      this.dragon.root.visible = false;
      this.dragon.root.position.y = IN_SHELL;
      this.dragon.root.scale.setScalar(0.01);
    } else {
      this.clearEgg();
      this.popped = true;
      this.dragon.root.scale.setScalar(DRAGON_SCALE);
      this.dragon.cheer(now);
    }
  }

  /** A chest waits in the nest: it rattles on each tap, then opens and shows its treasure. */
  private showChest(frame: NestFrame, previous?: NestFrame) {
    const now = this.elapsed;
    this.clearDragon();
    this.clearEgg();
    this.popped = true;
    if (frame.view === 'chest' && this.chest?.opened) this.clearChest();
    if (!this.chest) {
      this.chest = new ChestModel();
      this.chest.root.position.y = 0.1;
      this.holder.add(this.chest.root);
    }
    if (frame.view === 'treasure' && frame.treasure && !this.chest.opened) {
      this.chest.open(now, frame.treasure);
      this.popAt = now;
      for (const color of [...RAINBOW, '#ffe27a', '#fffefc'])
        this.sparks.burst({ x: 0, y: 0.75, z: 0.1 }, color, this.calm ? 3 : 8, {
          speed: 2.8,
          spread: 0.7,
          life: 1.3,
        });
    } else if (previous?.view === 'chest' && frame.cracks > previous.cracks) {
      this.crackAt = now;
      this.sparks.burst({ x: 0, y: 0.55, z: 0.35 }, '#ffe6a8', 8 + frame.cracks * 5, {
        speed: 1.6,
        spread: 0.7,
        life: 0.8,
      });
    }
  }

  private updateChest(chest: ChestModel, now: number, calm: boolean) {
    const cracks = this.frame?.cracks ?? 0;
    const crack = now - this.crackAt;
    const wobble = calm || chest.opened ? 0 : readyWobble(now, cracks);
    chest.root.rotation.z = chest.opened
      ? 0
      : Math.sin(now * 17) * 0.05 * wobble + crackJolt(crack) * 0.5;
    chest.root.scale.setScalar(1);
    squashStretch(1 + (calm ? 0 : wobble * 0.05), chest.root.scale);
    // Every tap leaves the lid a little further open, and it jumps with the tap.
    const jump = !calm && crack >= 0 && crack < 0.35 ? Math.sin((crack / 0.35) * Math.PI) : 0;
    chest.update(now, cracks * 0.28 + jump * 0.5 + wobble * 0.12, calm);
  }

  /**
   * The dragon crouches, spins up faster and faster, glowing white, then its next form bursts
   * out in a flash and a shower of sparkles. Calm motion skips the spin and only swaps it.
   */
  private growUp(dragon: Dragon, stage: number, outfit: Outfit) {
    this.clearOutgoing();
    this.outgoing = this.dragon;
    this.outgoingMaterials = [];
    this.outgoing?.root.traverse((object) => {
      if (object instanceof Mesh && object.material instanceof MeshStandardMaterial)
        this.outgoingMaterials.push(object.material);
    });
    this.dragon = new DragonModel(dragon, stage, outfit);
    this.dragon.root.visible = false;
    this.dragon.root.scale.setScalar(DRAGON_SCALE);
    this.holder.add(this.dragon.root);
    this.growAt = this.elapsed;
    this.popped = false;
    this.sparks.burst({ x: 0, y: 0.9, z: 0 }, '#fffefc', 12, { speed: 1.2, spread: 0.6 });
  }

  /** The dragon in the nest does a happy hop and a wiggle. */
  private cheer() {
    const now = this.elapsed;
    this.dragon?.cheer(now);
    this.wiggleAt = now + 0.72;
    this.sparks.burst({ x: 0, y: 1.25, z: 0.1 }, '#ffe27a', 10, { speed: 2.2, spread: 0.5 });
    this.sparks.burst({ x: 0, y: 1.25, z: 0.1 }, '#ff8cbf', 8, { speed: 2, spread: 0.5 });
  }

  override dispose() {
    this.clearDragon();
    this.clearEgg();
    this.clearChest();
    this.motes.dispose();
    this.flare.dispose();
    super.dispose();
  }

  private clearEgg() {
    if (!this.egg) return;
    this.holder.remove(this.egg.root);
    this.egg.dispose();
    this.egg = undefined;
  }

  private clearChest() {
    if (!this.chest) return;
    this.holder.remove(this.chest.root);
    disposeTree(this.chest.root);
    this.chest = undefined;
  }

  private clearOutgoing() {
    if (!this.outgoing) return;
    this.holder.remove(this.outgoing.root);
    disposeTree(this.outgoing.root);
    this.outgoing = undefined;
    this.outgoingMaterials = [];
  }

  private clearDragon() {
    this.clearOutgoing();
    if (!this.dragon) return;
    this.holder.remove(this.dragon.root);
    disposeTree(this.dragon.root);
    this.dragon = undefined;
  }

  /** The floating meadow: grass on a rocky underside, flowers and mushrooms round the edge. */
  private buildMeadow(): Group {
    const meadow = new Group();
    const grass = new MeshStandardMaterial({ color: '#8fd28a', roughness: 0.9 });
    const earth = new MeshStandardMaterial({ color: '#b48a5a', roughness: 1 });
    const top = new Mesh(new CylinderGeometry(2.1, 2.1, 0.16, 48), grass);
    top.position.y = -0.08;
    top.receiveShadow = true;
    const rock = new Mesh(new ConeGeometry(2.05, 1.3, 48), earth);
    rock.rotation.x = Math.PI;
    rock.position.y = -0.8;
    meadow.add(top, rock);
    const petals = ['#ff8cbf', '#ffd43f', '#b79bff', '#fffefc', '#7cc7ff'].map(
      (color) => new MeshStandardMaterial({ color, roughness: 0.6 }),
    );
    const stemPaint = new MeshStandardMaterial({ color: '#4f9a52' });
    const mushroomStem = new MeshStandardMaterial({ color: '#fff4e0' });
    const mushroomCap = new MeshStandardMaterial({ color: '#ff6f7d', roughness: 0.6 });
    const dots = new MeshStandardMaterial({ color: '#fffefc', roughness: 0.6 });
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2 + 0.3;
      const radius = 1.25 + (i % 3) * 0.22;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (i % 4 === 0) {
        const size = 0.8 + (i % 3) * 0.2;
        const stem = new Mesh(new CylinderGeometry(0.05, 0.065, 0.18, 10), mushroomStem);
        stem.position.set(x, 0.09 * size, z);
        stem.scale.setScalar(size);
        const cap = new Mesh(
          new SphereGeometry(0.14, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
          mushroomCap,
        );
        cap.position.set(x, 0.17 * size, z);
        cap.scale.setScalar(size);
        stem.castShadow = cap.castShadow = true;
        meadow.add(stem, cap);
        for (let d = 0; d < 3; d++) {
          const a = d * 2.1 + i;
          const dot = new Mesh(new SphereGeometry(0.022, 8, 6), dots);
          dot.position.set(
            x + Math.cos(a) * 0.08 * size,
            (0.17 + 0.09) * size,
            z + Math.sin(a) * 0.08 * size,
          );
          dot.scale.y = 0.5;
          meadow.add(dot);
        }
      } else {
        const flower = new Mesh(new SphereGeometry(0.07, 10, 8), petals[i % petals.length]!);
        flower.position.set(x, 0.1, z);
        flower.scale.y = 0.6;
        const stem = new Mesh(new CylinderGeometry(0.012, 0.012, 0.1, 6), stemPaint);
        stem.position.set(x, 0.04, z);
        meadow.add(flower, stem);
      }
    }
    return meadow;
  }

  /**
   * A sheltering nook behind the nest: soft boulders curving round the back of the meadow with
   * glowing crystals tucked between them, so the nest sits somewhere cosy instead of on an
   * empty plate.
   */
  private buildNook(): Group {
    const nook = new Group();
    const stone = new MeshStandardMaterial({ color: '#dccbe6', roughness: 0.95 });
    const stoneDark = new MeshStandardMaterial({ color: '#c9b4da', roughness: 0.95 });
    const moss = new MeshStandardMaterial({ color: '#9fd69a', roughness: 0.9 });
    // Two low arms of boulders round the back corners frame the nest; the middle stays open
    // to the sky, so the egg keeps a clear, light background.
    const boulders: readonly [number, number, number, number, number][] = [
      // angle round the meadow, distance, radius, height squash, which stone
      [-2.55, 1.75, 0.42, 0.9, 0],
      [-2.2, 1.8, 0.5, 1.15, 1],
      [-1.85, 1.86, 0.34, 0.8, 0],
      [-1.0, 1.82, 0.46, 1.05, 1],
      [-0.65, 1.75, 0.36, 0.85, 0],
      [-2.85, 1.55, 0.28, 0.8, 1],
    ];
    for (const [angle, distance, radius, squash, kind] of boulders) {
      const rock = new Mesh(new DodecahedronGeometry(radius, 1), kind ? stoneDark : stone);
      rock.position.set(
        Math.cos(angle) * distance,
        radius * squash * 0.45,
        Math.sin(angle) * distance,
      );
      rock.scale.set(1, squash, 0.85);
      rock.rotation.set(angle * 0.7, angle, 0.2);
      rock.castShadow = rock.receiveShadow = true;
      nook.add(rock);
      const cap = new Mesh(
        new SphereGeometry(radius * 0.72, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.6),
        moss,
      );
      cap.position.set(rock.position.x, rock.position.y + radius * squash * 0.62, rock.position.z);
      cap.scale.set(1, 0.55, 0.85);
      nook.add(cap);
    }
    // Crystal clusters between the boulders catch the hearth light.
    const crystal = new OctahedronGeometry(0.16, 0);
    const clusters: readonly [number, number, number][] = [
      [-0.95, 0.05, -1.35],
      [0.85, 0.05, -1.4],
      [-1.45, 0.05, -0.8],
    ];
    for (const [x, y, z] of clusters) {
      for (let i = 0; i < 4; i++) {
        const shard = new Mesh(crystal.clone(), this.crystals);
        const tall = 1.6 + (i % 2) * 1.1;
        shard.scale.set(0.55 + i * 0.08, tall, 0.55);
        shard.position.set(x + (i - 1.5) * 0.11, y + 0.12 * tall, z + (i % 2) * 0.08);
        shard.rotation.z = (i - 1.5) * 0.32;
        shard.castShadow = true;
        nook.add(shard);
      }
    }
    crystal.dispose();
    return nook;
  }

  protected override layout(aspect: number) {
    this.camera.aspect = aspect;
    // Keep the nest and a standing dragon in frame: about 2.5 units tall and 3.3 wide. Narrow
    // screens come a little closer, so the egg stays big and the meadow's edge may crop.
    const tan = Math.tan((this.camera.fov * Math.PI) / 360);
    const width = aspect < 1 ? 3.0 : 3.4;
    // Wide screens are short: leave headroom for the baby's leap and the grown wings.
    const height = aspect < 1 ? 2.5 : 2.75;
    const distance = Math.max(height / (2 * tan), width / (2 * tan * aspect));
    this.camera.position.set(0, 0.85 + distance * 0.3, distance);
    this.camera.lookAt(0, 0.8, 0);
    this.camera.updateProjectionMatrix();
  }

  protected override update(dt: number, now: number) {
    const frame = this.frame;
    const calm = this.calm;
    const warmth = frame?.warmth ?? 0;
    const ready = !!frame?.ready;
    const egg = this.egg;

    // The hearth light flickers like a little fire; the crystals answer it.
    const fire = calm ? 1 : flicker(now);
    this.hearth.intensity = 1.1 * fire;
    this.crystals.emissiveIntensity = 0.38 + (fire - 1) * 0.6 + warmth * 0.12;
    this.motes.update(now, warmth, calm);

    // The egg: twitches as it warms, then wobbles harder and harder once it is ready.
    if (egg) this.updateEgg(egg, now, warmth, ready, calm);
    if (this.chest) this.updateChest(this.chest, now, calm);

    // The burst: the lid flies off, shell pieces scatter, a flash, and out leaps the baby.
    const sincePop = now - this.popAt;
    if (!this.popped && egg && this.dragon && sincePop >= 0) this.pop(egg, this.dragon, now);
    if (this.popped && egg && sincePop >= 0 && sincePop < HATCH_DONE + 0.1)
      this.hatching(egg, sincePop, calm, dt);
    else if (egg && this.popped && sincePop >= HATCH_DONE && frame?.view === 'dragon') {
      this.clearEgg();
      if (this.dragon) this.dragon.root.position.y = 0;
    }
    if (sincePop >= 0 && sincePop < 1) {
      const light = flash(sincePop);
      this.flare.set(light, 1.4 + (1 - light) * 2.2);
      this.flare.position.set(0, 0.85, 0.35);
    } else if (this.popped && !this.outgoing) {
      this.flare.set(0, 1);
    }

    // The dragon: hops now and then when ready to grow; wiggles after a cheer lands.
    const dragon = this.dragon;
    if (dragon && frame?.view === 'dragon' && !this.outgoing) {
      if (ready && !calm && now - this.hopAt > 3) {
        this.hopAt = now;
        this.beats++;
        if (this.beats % 2) dragon.cheer(now);
        else dragon.wiggle(now);
      }
      if (this.wiggleAt <= now && this.wiggleAt > now - dt - 0.001) dragon.wiggle(now);
      const crack = now - this.crackAt;
      dragon.root.rotation.z = calm ? 0 : crackJolt(crack) * 0.5;
    }
    this.updateGrowing(now, calm);
    dragon?.update(now, true, calm);
    this.outgoing?.update(now, true, calm);

    // Warmth glows from under the egg or the growing dragon; ready glows strongest and pulses.
    const pulse = ready && !calm ? 0.75 + Math.sin(now * 4) * 0.25 : 1;
    const target = (0.25 + warmth * 1.5) * pulse * (frame?.view === 'egg' ? 1 : 0.6) * fire;
    this.glowLevel = approach(this.glowLevel, target, 6, dt);
    this.glow.intensity = this.glowLevel + flash(sincePop) * 6;
    this.ember.material.opacity = (0.06 + warmth * 0.3) * pulse;

    this.sparks.update(dt);
    this.dust.update(dt);
    this.shards.update(dt);
  }

  /** Paints the shown cracks and how much the warm egg glows through its shell. */
  private paintCracks(egg: EggModel, frame = this.frame) {
    const base = frame?.view === 'egg' ? 0.05 + (frame.ready ? 0.12 : frame.warmth * 0.08) : 0.2;
    egg.setCracks(this.cracksShown);
    egg.glowCracks(this.cracksShown, CRACK_GLOW, base);
  }

  private updateEgg(egg: EggModel, now: number, warmth: number, ready: boolean, calm: boolean) {
    const frame = this.frame;
    const crack = now - this.crackAt;
    const waiting = this.popped && frame?.view === 'egg';
    let wobble = 0;
    if (waiting && !calm)
      wobble = ready ? readyWobble(now, frame.cracks) : warmTwitch(now, warmth) * 0.4;
    // Cracks spread along the shell after each tap instead of appearing at once.
    if (this.cracksShown !== this.crackTarget) {
      const spread = calm ? 1 : crackSpread(crack);
      this.cracksShown =
        spread >= 1
          ? this.crackTarget
          : this.cracksFrom + (this.crackTarget - this.cracksFrom) * spread;
      this.paintCracks(egg);
    }
    // Rocking in the rhythm of the wobble, a little hop at its peak, a jolt on each crack.
    let stretch = 1 - Math.max(0, wobble - 0.6) * 0.12;
    let roll = calm ? 0 : Math.sin(now * 17) * 0.13 * wobble + crackJolt(crack);
    const sinceHatch = now - this.hatchAt;
    if (!this.popped && sinceHatch >= 0 && !calm) {
      // Gathering itself to burst: a deepening crouch and a faster and faster shudder.
      stretch = crouch(sinceHatch);
      roll = shudder(sinceHatch);
    }
    if (this.popped && !waiting) {
      stretch = 1;
      roll = 0;
    }
    egg.root.rotation.z = roll;
    egg.root.rotation.x = calm ? 0 : Math.cos(now * 13) * 0.04 * wobble;
    egg.root.position.y = calm ? 0 : Math.max(0, wobble - 0.75) * 0.25;
    squashStretch(stretch, egg.root.scale);

    // Light shines out of the cracks: brighter with each one, flaring before the burst.
    const build = this.popped ? 0 : smooth(sinceHatch / Math.max(0.01, this.popAt - this.hatchAt));
    const pulse = ready && !calm ? 0.8 + Math.sin(now * 4) * 0.2 : 1;
    const tapFlash = crack >= 0 && crack < 0.4 ? 1 - crack / 0.4 : 0;
    const light = waiting || !this.popped ? 1 : 0;
    for (const material of egg.shellMaterial)
      material.emissiveIntensity =
        light * (0.9 * pulse + wobble * 0.6 + tapFlash * 1.2 + build * (calm ? 1 : 3));
    if (!this.popped) {
      this.flare.position.set(0, 0.7, 0.35);
      this.flare.set(build * 0.55, 0.6 + build * 1.4);
    }
  }

  private pop(egg: EggModel, dragon: DragonModel, now: number) {
    this.popped = true;
    egg.open();
    egg.root.rotation.set(0, 0, 0);
    egg.root.position.y = 0;
    egg.root.scale.setScalar(1);
    dragon.root.visible = true;
    const y = SPLIT * EGG_HEIGHT + 0.05;
    const calm = this.calm;
    // The page has already moved on to the next egg: the shell comes from the one hatching.
    const { shell, spots } = egg.dragon;
    this.shards.burst(y, shell, spots, calm ? 10 : 20, calm ? 0.6 : 1);
    for (const [index, color] of [...RAINBOW, '#ffe27a', '#fffefc'].entries())
      this.sparks.burst({ x: 0, y: y + 0.1, z: 0.1 }, color, calm ? 3 : 7, {
        speed: 2.6 + (index % 3) * 0.4,
        spread: 0.7,
        life: 1.3,
      });
    dragon.look(0, -0.2, now, 0.8);
  }

  /** After the burst: the lid's flight, the baby's leap, look, stretch, blinks and hello. */
  private hatching(egg: EggModel, since: number, calm: boolean, dt: number) {
    const dragon = this.dragon;
    const lid = lidFlight(since);
    egg.top.position.set(
      lid * 1.15,
      SPLIT * EGG_HEIGHT + Math.sin(lid * Math.PI) * 1.0 - lid * lid * 0.55,
      lid * 0.45,
    );
    egg.top.rotation.set(lid * 1.6, lid * 0.8, -lid * 3.4);
    egg.top.visible = lid < 1;
    // The bottom shell sinks into the straw once the baby has said hello.
    const sink = Math.max(0, since - SHELL_SINK);
    egg.bottom.position.y = -sink * 0.7;
    egg.bottom.visible = since < HATCH_DONE - 0.05;
    if (!dragon) return;
    const now = this.elapsed;
    dragon.root.scale.setScalar(DRAGON_SCALE * popScale(since));
    const body = leapStretch(since);
    dragon.root.scale.y *= body;
    const side = 1 / Math.sqrt(body);
    dragon.root.scale.x *= side;
    dragon.root.scale.z *= side;
    const settle = smooth((since - SHELL_SINK) / 0.7);
    dragon.root.position.y = IN_SHELL * (1 - settle) + leap(since) * (calm ? 0.5 : 1);
    const at = (moment: number) => since >= moment && since - dt < moment;
    if (at(HATCH_LAND - 0.02))
      this.dust.burst({ x: 0, y: 0.4, z: 0.2 }, egg.dragon.shell, 6, {
        speed: 0.9,
        spread: 0.6,
        life: 0.5,
      });
    if (at(HATCH_LOOK_DOWN)) dragon.look(0.15, 0.42, now, HATCH_STRETCH - HATCH_LOOK_DOWN);
    if (at(HATCH_STRETCH)) dragon.stretch(now);
    if (at(HATCH_BLINK)) dragon.blink(now, true);
    if (at(HATCH_HELLO)) {
      dragon.look(0, -0.08, now, 1.2);
      dragon.wiggle(now);
      this.sparks.burst({ x: 0, y: 1.2, z: 0.2 }, '#ffe27a', 8, { speed: 1.6, spread: 0.5 });
    }
  }

  private updateGrowing(now: number, calm: boolean) {
    const since = now - this.growAt;
    const spin = calm ? 0 : EVOLVE_POP;
    if (this.outgoing) {
      if (since < spin) {
        const t = since / spin;
        this.outgoing.root.rotation.y = evolveTurn(since);
        // Crouch first, then stretch up as it spins faster.
        squashStretch(
          t < 0.2 ? 1 - smooth(t / 0.2) * 0.12 : 0.88 + smooth((t - 0.2) / 0.8) * 0.3,
          this.outgoing.root.scale,
        );
        this.outgoing.root.scale.multiplyScalar(DRAGON_SCALE);
        for (const material of this.outgoingMaterials) {
          material.emissive.set('#fffef0');
          material.emissiveIntensity = t * t * 1.1;
        }
        this.flare.position.set(0, 0.9, 0.3);
        this.flare.set(t * t * 0.7, 0.8 + t * 1.8);
        return;
      }
      this.clearOutgoing();
      this.popAt = now;
      if (this.dragon) {
        this.dragon.root.visible = true;
        this.dragon.cheer(now + 0.35);
        this.wiggleAt = now + 1.1;
      }
      for (const color of [...RAINBOW, '#ffe27a', '#fffefc'])
        this.sparks.burst({ x: 0, y: 1.1, z: 0 }, color, calm ? 3 : 7, {
          speed: 3,
          spread: 0.8,
          life: 1.3,
        });
    }
    const grow = since - spin;
    if (this.dragon && grow >= 0 && grow < 0.8) {
      // Out it pops, wobbling into its new shape.
      this.dragon.root.scale.setScalar(DRAGON_SCALE * evolveScale(grow));
    } else if (this.dragon && grow >= 0.8 && grow < 1) {
      this.dragon.root.scale.setScalar(DRAGON_SCALE);
    }
  }
}
