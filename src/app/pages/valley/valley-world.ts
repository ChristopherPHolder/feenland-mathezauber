import {
  Color,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
} from 'three';
import type { CreatureId, LandId, ThingId } from '../../core/valley/lands';
import { landOf } from '../../core/valley/lands';
import { creatureOf, FriendId, isGolden } from '../../core/valley/valley';
import { DragonModel } from '../../shared/three/dragons/dragon-model';
import { clamp01, easeOutBack, impactSquash, squashStretch } from '../../shared/three/motion';
import { ParticleBurst } from '../../shared/three/particles';
import { disposeTree, Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { ValleyDragon, ValleyFrame } from './valley-frame';
import { buildFriend } from './valley-friends';
import { SnowGlobe } from './snow-globe';
import {
  DRAGON_HOMES,
  GLOBE_SPOT,
  goldenHome,
  HOMES,
  LANDING,
  PATCH_SPOTS,
  SHIP_SPOT,
  Spot,
  VALLEY_CAMERA,
} from './valley-layout';
import { buildEdge, buildGround, buildSea, buildSoil, SCENERY, skyTexture } from './valley-scenery';
import { ValleyShip } from './valley-ship';
import { buildThing, FLAT_THINGS } from './valley-things';
import { Weather } from './valley-weather';

const DRAGON_SIZE = [0.72, 0.62, 0.52];
/** A thing grows out of the ground, and a friend jumps out of its hiding place. */
const GROW = 0.7;
const MEET = 1.5;
const HOP = 0.42;
/** A dragon flies off over the hills, and comes back the same way. */
const TAKE_OFF = 3.4;
const LAND = 1.8;
const CONFETTI = ['#ff7fb0', '#ffd23f', '#7cc7ff', '#8fe08a', '#b78cf5'];

const homeOf = (land: LandId, friend: FriendId): Spot => {
  const index = landOf(land).creatures.findIndex(({ id }) => id === creatureOf(friend));
  const home = HOMES[index] ?? HOMES[0]!;
  return isGolden(friend) ? goldenHome(home) : home;
};

/** Where a flying dragon is: 0 on the ground at the front, 1 far away over the hills. */
function flight(way: number): Spot {
  const far = way * way;
  return [
    LANDING[0] - far * 6,
    Math.sin(Math.min(1, way * 1.3) * 1.57) * 5.2,
    LANDING[2] - far * 17,
  ];
}

interface PlantedThing {
  readonly id: ThingId;
  readonly mesh: Mesh;
  readonly since: number;
}

/** One little figure: it hops from spot to spot round its home and looks about. */
class Figure {
  readonly root = new Group();
  private hopAt = -10;
  private nextHop: number;
  private from: readonly [number, number] = [0, 0];
  private to: readonly [number, number] = [0, 0];
  private turn = 0;
  joyAt = -10;

  constructor(
    readonly id: FriendId,
    readonly mesh: Mesh,
    readonly home: Spot,
    readonly metAt: number,
  ) {
    this.root.add(mesh);
    this.nextHop = metAt + 2 + Math.random() * 4;
    this.root.position.set(...home);
  }

  update(t: number, calm: boolean) {
    const meet = (t - this.metAt) / MEET;
    if (!calm && t > this.nextHop && meet > 1) {
      this.hopAt = t;
      this.nextHop = t + 2.5 + Math.random() * 5;
      this.from = this.to;
      this.to = [(Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.24];
      this.turn = Math.atan2(this.to[0] - this.from[0], 0.35) * 0.8;
    }
    const step = clamp01((t - this.hopAt) / HOP);
    const x = this.from[0] + (this.to[0] - this.from[0]) * step;
    const z = this.from[1] + (this.to[1] - this.from[1]) * step;
    let lift = step < 1 ? Math.sin(step * Math.PI) * 0.22 : 0;
    let stretch = impactSquash(t - this.hopAt, HOP, 0.14, 0.4);
    let spin = this.turn * (1 - clamp01((t - this.hopAt - HOP - 0.8) / 0.6));
    // Found! Three big jumps, turning once all the way round.
    if (meet >= 0 && meet < 1) {
      const leap = (meet * 3) % 1;
      lift = Math.sin(leap * Math.PI) * 0.55 * (1 - meet * 0.5);
      stretch = 1 + Math.cos(leap * Math.PI) * 0.12;
      spin = calm ? 0 : meet * Math.PI * 2;
    }
    const joy = t - this.joyAt;
    if (joy >= 0 && joy < 0.9) {
      lift = Math.abs(Math.sin((joy / 0.9) * Math.PI * 2)) * 0.32;
      spin = Math.sin((joy / 0.9) * Math.PI * 4) * 0.35;
    }
    stretch *= 1 + (calm ? 0 : Math.sin(t * 2.4 + this.home[0] * 3) * 0.014);
    this.root.position.set(this.home[0] + x, this.home[1] + (calm ? 0 : lift), this.home[2] + z);
    this.root.rotation.y = spin;
    squashStretch(stretch, this.root.scale);
  }
}

/**
 * The Dragon Valley: a sheltered land with ten patches of earth. What the child plants grows out
 * of the ground, friends hop about between the rows, somebody who has just come peeks out as a
 * dark shape, and up to three of the child's own dragons are always there.
 */
export class ValleyWorld extends Stage implements StateWorld<ValleyFrame> {
  private readonly kit = new Kit();
  private readonly things: (PlantedThing | null)[] = PATCH_SPOTS.map(() => null);
  private readonly friends = new Map<FriendId, Figure>();
  private readonly shades = new Map<FriendId, { readonly mesh: Mesh; readonly since: number }>();
  private dragons: { readonly key: string; readonly model: DragonModel }[] = [];
  /** A dragon taking off, or back at the front with its postcard. */
  private flyer: {
    readonly key: string;
    readonly model: DragonModel;
    readonly since: number;
  } | null = null;
  private globe: SnowGlobe | null = null;
  private readonly shade = new MeshStandardMaterial({ color: '#33405e', roughness: 1 });
  private readonly ring: Mesh<RingGeometry, MeshBasicMaterial>;
  private readonly sparks = new ParticleBurst({ capacity: 160, size: 0.16, gravity: -4 });
  private readonly sky = new HemisphereLight();
  private readonly ship = new ValleyShip(this.kit);
  private weather: Weather | null = null;
  private land?: LandId;
  private readonly scenery = new Group();
  private frame?: ValleyFrame;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, {
      shadows: true,
      fov: VALLEY_CAMERA.fov,
      shadowSoftness: 3,
      background: '#bfe6fb',
    });
    this.camera.position.set(...VALLEY_CAMERA.position);
    this.camera.lookAt(...VALLEY_CAMERA.target);
    this.fill.intensity = 0.5;
    this.sun.position.set(-5, 10, 5);
    this.sun.shadow.mapSize.set(2048, 2048);
    const view = this.sun.shadow.camera;
    view.left = -9;
    view.right = 9;
    view.top = 9;
    view.bottom = -8;
    view.far = 30;
    this.ring = new Mesh(
      new RingGeometry(0.86, 1.02, 40),
      new MeshBasicMaterial({ color: '#fff7c2', transparent: true, depthWrite: false }),
    );
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.visible = false;
    this.scene.add(this.sky, this.scenery, this.ship.root, this.ring, this.sparks);
  }

  setState(frame: ValleyFrame) {
    const previous = this.frame;
    this.frame = frame;
    const fresh = this.land !== frame.land;
    if (fresh) this.showLand(frame.land);
    this.showThings(frame, fresh);
    this.showFriends(frame, fresh);
    this.showDragons(frame.dragons);
    this.showGlobe(frame.globe);
    this.showTraveller(frame, previous);
    this.ship.show(frame.ship, this.elapsed, fresh);
    this.ring.visible = frame.selected !== null;
    if (frame.selected !== null) {
      const [x, , z] = PATCH_SPOTS[frame.selected]!;
      this.ring.position.set(x, 0.09, z);
    }
    if (frame.event && previous && frame.event.n !== previous.event?.n) this.celebrate(frame);
  }

  private showLand(land: LandId) {
    this.land = land;
    // The ground, the sea and the sky are this land's own; everything baked belongs to the kit.
    for (const old of [...this.scenery.children] as Mesh[]) {
      this.scenery.remove(old);
      if (old.material === this.kit.painted) continue;
      old.geometry.dispose();
      (old.material as MeshStandardMaterial).dispose();
    }
    this.scenery.add(buildGround(land), buildEdge(this.kit, land));
    const sea = buildSea(land);
    if (sea) this.scenery.add(sea);
    for (const spot of PATCH_SPOTS) {
      const soil = buildSoil(this.kit, land);
      soil.position.set(...spot);
      this.scenery.add(soil);
    }
    this.dropSky();
    this.scene.background = skyTexture(land);
    const { above, below, glow, sun, shine } = SCENERY[land].light;
    this.sky.color.set(above);
    this.sky.groundColor.set(below);
    this.sky.intensity = glow;
    this.sun.color.set(sun);
    this.sun.intensity = shine;
    if (this.weather) {
      this.scene.remove(this.weather);
      this.weather.dispose();
    }
    this.weather = Weather.of(land);
    if (this.weather) this.scene.add(this.weather);
  }

  private dropSky() {
    const { background } = this.scene;
    if (background && !(background instanceof Color)) background.dispose();
  }

  private showThings({ patches }: ValleyFrame, fresh: boolean) {
    PATCH_SPOTS.forEach((spot, patch) => {
      const thing = patches[patch] ?? null;
      const shown = this.things[patch];
      if (!fresh && (shown?.id ?? null) === thing) return;
      if (shown) this.scene.remove(shown.mesh);
      this.things[patch] = null;
      if (!thing) return;
      const mesh = buildThing(this.kit, thing);
      mesh.position.set(...spot);
      this.scene.add(mesh);
      this.things[patch] = { id: thing, mesh, since: fresh ? -10 : this.elapsed };
    });
  }

  private showFriends({ land, friends, waiting }: ValleyFrame, fresh: boolean) {
    for (const [id, { root }] of this.friends)
      if (fresh || !friends.includes(id)) {
        this.scene.remove(root);
        this.friends.delete(id);
      }
    for (const id of friends) {
      if (this.friends.has(id)) continue;
      const mesh = buildFriend(this.kit, creatureOf(id) as CreatureId, isGolden(id));
      const figure = new Figure(id, mesh, homeOf(land, id), fresh ? -10 : this.elapsed);
      this.friends.set(id, figure);
      this.scene.add(figure.root);
    }
    for (const [id, { mesh }] of this.shades)
      if (fresh || !waiting.includes(id)) {
        this.scene.remove(mesh);
        this.shades.delete(id);
      }
    for (const id of waiting) {
      if (this.shades.has(id)) continue;
      const mesh = buildFriend(this.kit, creatureOf(id) as CreatureId, false);
      mesh.material = this.shade;
      mesh.position.set(...homeOf(land, id));
      this.shades.set(id, { mesh, since: this.elapsed });
      this.scene.add(mesh);
    }
  }

  private showGlobe(place: string | null) {
    if (this.globe?.place === place || (!this.globe && !place)) return;
    if (this.globe) {
      this.scene.remove(this.globe.root);
      disposeTree(this.globe.root);
    }
    this.globe = place ? new SnowGlobe(this.kit, place, this.elapsed) : null;
    if (!this.globe) return;
    this.globe.root.position.set(...GLOBE_SPOT);
    this.scene.add(this.globe.root);
  }

  /** Off it flies when the trip begins; from the next visit on it is away until it lands. */
  private showTraveller({ traveller, event }: ValleyFrame, previous?: ValleyFrame) {
    const leaves = !!previous && event?.kind === 'depart' && event.n !== previous.event?.n;
    const key = traveller
      ? `${traveller.dragon.id} ${traveller.back ? 'back' : leaves ? 'off' : 'away'}`
      : '';
    if (this.flyer && (this.flyer.key === key || (traveller && !traveller.back && !leaves))) return;
    this.dropFlyer();
    if (!traveller || (!traveller.back && !leaves)) return;
    const model = new DragonModel(traveller.dragon, traveller.stage, traveller.outfit);
    model.root.scale.setScalar(DRAGON_SIZE[traveller.stage] ?? 0.6);
    this.scene.add(model.root);
    this.flyer = { key, model, since: this.elapsed };
  }

  private dropFlyer() {
    if (!this.flyer) return;
    this.scene.remove(this.flyer.model.root);
    disposeTree(this.flyer.model.root);
    this.flyer = null;
  }

  private fly(t: number) {
    if (!this.flyer) return;
    const { model, since, key } = this.flyer;
    const age = t - since;
    const back = key.endsWith('back');
    if (!back && age > TAKE_OFF) return this.dropFlyer();
    // A little crouch first, then away; landing is the same way backwards.
    const way = back
      ? this.calm
        ? 0
        : (1 - clamp01(age / LAND)) ** 2
      : clamp01((age - 0.5) / (TAKE_OFF - 0.5));
    const [x, y, z] = flight(way);
    model.root.position.set(x, y, z);
    const air = Math.min(1, way * 6);
    model.root.rotation.y = back ? air * 0.4 : -air * 2.7;
    model.root.rotation.z = Math.sin(t * 9) * 0.07 * air;
    model.update(t, true, this.calm);
  }

  private showDragons(dragons: readonly ValleyDragon[]) {
    const key = ({ dragon, stage, outfit }: ValleyDragon) =>
      `${dragon.id} ${stage} ${outfit.head ?? ''} ${outfit.neck ?? ''}`;
    const keys = dragons.map(key);
    if (keys.join() === this.dragons.map((one) => one.key).join()) return;
    for (const { model } of this.dragons) {
      this.scene.remove(model.root);
      disposeTree(model.root);
    }
    this.dragons = dragons.slice(0, DRAGON_HOMES.length).map((one, index) => {
      const model = new DragonModel(one.dragon, one.stage, one.outfit);
      model.root.position.set(...DRAGON_HOMES[index]!);
      model.root.scale.setScalar(DRAGON_SIZE[one.stage] ?? 0.6);
      // They look towards the middle of the land.
      model.root.rotation.y = -Math.sign(DRAGON_HOMES[index]![0]) * 0.45;
      this.scene.add(model.root);
      return { key: keys[index]!, model };
    });
  }

  private celebrate({ event, land }: ValleyFrame) {
    if (!event) return;
    const t = this.elapsed;
    if (event.kind === 'plant') {
      const spot = PATCH_SPOTS[Number(event.target)];
      if (!spot) return;
      const at = { x: spot[0], y: 0.4, z: spot[2] + 0.3 };
      this.sparks.burst(at, '#a5734a', 12, { speed: 1.8, spread: 0.6, life: 0.6 });
      this.sparks.burst(at, '#fff2a8', 14, { speed: 2.6, spread: 0.5, life: 0.9 });
      for (const { model } of this.dragons)
        model.look(Math.sign(spot[0] - model.root.position.x) * 0.5, 0, t, 1.5);
      return;
    }
    if (event.kind === 'depart') {
      const at = { x: LANDING[0], y: 0.3, z: LANDING[2] };
      this.sparks.burst(at, '#fff2a8', this.calm ? 6 : 22, { speed: 2.4, spread: 1, life: 1.1 });
      for (const { model } of this.dragons) model.cheer(t + 0.4);
      return;
    }
    if (event.kind === 'sail') {
      this.ship.sail(t);
      const at = { x: SHIP_SPOT[0], y: SHIP_SPOT[1], z: SHIP_SPOT[2] + 1 };
      for (const color of CONFETTI)
        this.sparks.burst(at, color, this.calm ? 4 : 14, { speed: 3.6, spread: 1.2, life: 1.4 });
      for (const { model } of this.dragons) model.cheer(t);
      for (const figure of this.friends.values()) figure.joyAt = t + 0.2;
      return;
    }
    if (event.target === 'globe') {
      this.globe?.shake(t);
      return;
    }
    const dragon = this.dragons.find(({ model }) => model.dragon.id === event.target);
    const spot = dragon
      ? dragon.model.root.position.toArray()
      : homeOf(land, String(event.target) as FriendId);
    const at = { x: spot[0], y: 0.9, z: spot[2] + 0.2 };
    if (event.kind === 'meet') {
      for (const color of CONFETTI)
        this.sparks.burst(at, color, this.calm ? 4 : 12, { speed: 3.4, spread: 0.7, life: 1.3 });
      for (const { model } of this.dragons) model.cheer(t + 0.3);
      for (const figure of this.friends.values()) if (figure.metAt < t) figure.joyAt = t + 0.4;
      return;
    }
    this.sparks.burst(at, '#ff8cbf', 9, { speed: 1.9, spread: 0.5, life: 0.9 });
    if (dragon) dragon.model.cheer(t);
    else {
      const figure = this.friends.get(String(event.target) as FriendId);
      if (figure) figure.joyAt = t;
    }
  }

  protected override update(dt: number, t: number) {
    const calm = this.calm;
    for (const thing of this.things) {
      if (!thing) continue;
      const age = t - thing.since;
      const grown = age < GROW ? Math.max(0.01, easeOutBack(age / GROW)) : 1;
      // A breath of wind.
      const sway = calm ? 0 : Math.sin(t * 1.3 + thing.mesh.position.x) * 0.018;
      thing.mesh.rotation.z = FLAT_THINGS.has(thing.id) ? 0 : sway;
      thing.mesh.scale.setScalar(calm ? 1 : grown);
    }
    for (const figure of this.friends.values()) figure.update(t, calm);
    for (const { mesh, since } of this.shades.values()) {
      // It ducks down and peeks up again.
      const peek = calm ? 1 : clamp01(0.62 + Math.sin((t - since) * 3.2) * 0.5);
      mesh.scale.set(1.04, 0.35 + peek * 0.7, 1.04);
      mesh.rotation.y = calm ? 0 : Math.sin((t - since) * 1.6) * 0.3;
    }
    for (const { model } of this.dragons) model.update(t, true, calm);
    this.fly(t);
    this.globe?.update(dt, t, calm);
    this.ship.update(t, calm);
    if (!calm) this.weather?.update(t);
    const pulse = calm ? 0.8 : 0.65 + Math.sin(t * 5) * 0.3;
    this.ring.material.opacity = pulse;
    this.ring.scale.setScalar(calm ? 1 : 1 + Math.sin(t * 5) * 0.03);
    this.sparks.update(dt);
  }

  override dispose() {
    this.dropSky();
    super.dispose();
    this.weather?.dispose();
    this.ship.dispose();
    this.kit.dispose();
    this.shade.dispose();
  }
}
