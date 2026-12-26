import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  Vector3,
} from 'three';
import { seeded } from '../../core/random';
import { buildHero, type HeroModel } from '../three/hero/hero';
import { atOnce, inSteps } from '../three/in-steps';
import { clamp01, easeOutBack, smooth } from '../three/motion';
import { ParticleBurst } from '../three/particles';
import { Stage } from '../three/stage';
import type { StateWorld } from '../three/three-stage';
import { Kit } from '../three/toy-kit';
import { type Climate, climateOf } from './climates';
import { type Island, reach } from './island';
import { TOP } from './heights';
import { islandGeometry } from './island-mesh';
import {
  animateLandmark,
  buildLandmark,
  buildTreasure,
  type Clearing,
  type Landmark,
} from './landmarks';
import type { LevelScene, MapState, TrailScene, WorldScene } from './map-scene';
import { FOV, type MapView, PITCH } from './map-view';
import { Parts } from './parts';
import { addPlant, plantHeight } from './plants';
import { Water } from './water';
import { boundsOf } from './world-layout';

const HERO_SCALE = 1.5;
/** How long the hero flies from one island to the next. */
const HOP_SECONDS = 0.9;
const CHEER_SECONDS = 1.1;
/** Where the hero stands on an island: in front of the landmark, at its left. */
const HERO_X = -2.55;
const HERO_Z = 1.75;
/** A landmark stands a little back, so its name has room in front. */
const LANDMARK_Z = -0.45;
/** On a level map the landmark leaves room for the path at its right. */
const HOME_X = -1;
const HOME_SCALE = 0.9;
const STONE = '#fffaf0';
const STONE_SIDE = '#d9cdb4';
const GOLD = '#ffcb3d';

interface Built {
  readonly root: Group;
  readonly kit: Kit;
  readonly water: Water;
  readonly landmarks: readonly Landmark[];
  /** The landmark that hops when its place is picked, by place. */
  readonly places: readonly (Landmark | null)[];
  /** Where the hero stands, by place. */
  readonly stands: readonly Vector3[];
  /** What sails and drifts: called every frame with the scene's clock. */
  readonly drift: (t: number) => void;
  readonly owned: readonly { dispose(): void }[];
}

/**
 * The games map in 3D: an archipelago with one island per game, or one game's islands with a
 * stone per level. It only draws what the page asks for; the page's buttons lie over it, placed
 * by the same `MapView` this world copies into its camera.
 *
 * Everything that stands still is baked into one mesh per island, and the shadows are drawn once
 * per map, so a frame costs a few dozen draw calls. The first map is built in steps behind the
 * page's clouds, so that the page answers taps all the while.
 */
export class MapWorld extends Stage implements StateWorld<MapState> {
  private state?: MapState;
  private built?: Built;
  /** The first map stands: until then `prepare` builds it. */
  private prepared = false;
  private hero?: HeroModel;
  private heroKit?: Kit;
  private readonly sparkles = new ParticleBurst({
    glow: true,
    size: 0.42,
    capacity: 120,
    gravity: -3,
  });
  private readonly glow = new Mesh(
    new RingGeometry(1.12, 1.5, 40).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: '#ffe14d', transparent: true, depthWrite: false }),
  );
  private readonly from = new Vector3();
  private readonly to = new Vector3();
  private hopAt = -10;
  private pickedAt = -10;
  private landed = true;
  private gone = false;
  private readonly look = new Vector3();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { shadows: true, fov: FOV, background: '#2cb1d6', shadowSoftness: 3 });
    this.fill.color = new Color('#e4f1ff');
    this.fill.intensity = 1.55;
    this.sun.color = new Color('#fff3dc');
    this.sun.intensity = 2.3;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.autoUpdate = false;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.sun.target, this.sparkles, this.glow);
    this.glow.visible = false;
  }

  setState(state: MapState) {
    // `prepare` builds the newest state, and only then is there anything to change.
    if (this.prepared) this.show(state, this.state);
    this.state = state;
  }

  protected override async prepare() {
    let state = this.state;
    while (state && !this.prepared) {
      const { scene } = state;
      const built = await inSteps(
        this.build(scene),
        () => !this.gone && this.state?.scene.key === scene.key,
      );
      if (this.gone) return;
      state = this.state!;
      if (!built) continue;
      this.stand(built);
      this.prepared = true;
      this.show(state);
    }
    this.prepared = true;
  }

  private show(state: MapState, before?: MapState) {
    if (!this.built || (before && before.scene.key !== state.scene.key))
      this.stand(atOnce(this.build(state.scene)));
    if (!this.hero || before?.avatar !== state.avatar) this.dressHero(state);
    const moved = before?.scene.key === state.scene.key && before.selected !== state.selected;
    const stand = this.built?.stands[state.selected];
    if (!stand) return;
    if (moved) {
      this.pickedAt = this.elapsed;
      this.from.copy(this.hero!.root.position);
      this.to.copy(stand);
      this.hopAt = this.elapsed;
      this.landed = false;
    } else if (before?.scene.key !== state.scene.key) {
      this.to.copy(stand);
      this.from.copy(stand);
      this.hopAt = -10;
      this.landed = true;
    }
    if (state.scene.kind === 'levels') {
      const stone = state.scene.layout.stones.flat()[state.selected];
      if (stone) this.glow.position.set(stone.x, TOP + 0.05, stone.z);
    }
    this.glow.visible = state.scene.kind === 'levels';
  }

  override dispose() {
    this.gone = true;
    this.hero?.dispose();
    this.heroKit?.dispose();
    this.clear();
    super.dispose();
  }

  private clear() {
    const built = this.built;
    if (!built) return;
    this.scene.remove(built.root);
    built.water.dispose();
    for (const thing of built.owned) thing.dispose();
    built.kit.dispose();
    this.built = undefined;
  }

  private dressHero(state: MapState) {
    if (this.hero) {
      this.scene.remove(this.hero.root);
      this.hero.dispose();
      this.heroKit?.dispose();
    }
    this.heroKit = new Kit();
    this.hero = buildHero(this.heroKit, state.avatar);
    this.hero.root.scale.setScalar(HERO_SCALE);
    this.scene.add(this.hero.root);
  }

  private stand(built: Built) {
    this.clear();
    this.built = built;
    this.scene.add(built.root);
  }

  private *build(scene: MapState['scene']): Generator<void, Built> {
    if (scene.kind === 'world') return yield* this.buildWorld(scene);
    return scene.kind === 'levels' ? this.buildLevels(scene) : this.buildTrail(scene);
  }

  /** One light for the whole map, its shadow drawn once: nothing that casts one goes anywhere. */
  private light(islands: readonly Island[]) {
    const bounds = boundsOf(islands, 6);
    const middle = new Vector3((bounds.minX + bounds.maxX) / 2, 0, (bounds.minZ + bounds.maxZ) / 2);
    const half = Math.max(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ) / 2 + 2;
    this.sun.position.copy(middle).add(new Vector3(-0.42, 1, 0.38).multiplyScalar(half + 20));
    this.sun.target.position.copy(middle);
    const camera = this.sun.shadow.camera;
    camera.left = camera.bottom = -half;
    camera.right = camera.top = half;
    camera.near = 1;
    camera.far = half * 3 + 40;
    camera.updateProjectionMatrix();
    this.sun.shadow.needsUpdate = true;
  }

  private *buildWorld(scene: WorldScene): Generator<void, Built> {
    const kit = new Kit();
    const root = new Group();
    const owned: { dispose(): void }[] = [];
    const landmarks: Landmark[] = [];
    const stands: Vector3[] = [];
    for (const [index, island] of scene.islands.entries()) {
      const id = scene.ids[index]!;
      const climate = climateOf(id);
      const ground = this.ground(kit, island, climate, owned);
      root.add(ground);
      const landmark = buildLandmark(kit, id);
      landmark.root.position.set(island.x, TOP, island.z + LANDMARK_Z);
      root.add(landmark.root);
      landmarks.push(landmark);
      const stand = new Vector3(island.x + HERO_X, TOP, island.z + HERO_Z);
      stands.push(stand);
      root.add(
        this.plants(kit, `w-${id}`, island, climate, 11, [
          ...standsOn(landmark),
          { x: stand.x, z: stand.z, r: 0.95 },
          { x: island.x, z: island.z + 2.2, r: 1.5 },
        ]),
      );
      yield;
    }
    const bounds = boundsOf(scene.islands);
    const water = new Water(scene.islands, bounds, '#a9f2e8', '#2cb1d6');
    root.add(water);
    this.scene.background = new Color('#2cb1d6');
    this.light(scene.islands);

    // A little sailing boat goes round the middle of the map, and a whale comes up in the south.
    const boat = kit.bake('boat', () => {
      const p = new Parts(kit);
      p.ball('#c9683f', [0, 0.1, 0], [0.5, 0.32, 1]).box('#e2b27a', [0, 0.36, 0], [0.7, 0.06, 1.5]);
      p.rod('#7d4f2b', [0, 0.3, 0.1], [0, 2.1, 0.1], 0.05);
      p.cone('#ffffff', [0, 1.35, -0.32], 0.66, 1.4, [0, 0, 0]).ball(
        '#f0699b',
        [0, 2.15, 0.1],
        0.1,
      );
      return p.group;
    });
    const whale = kit.bake('whale', () => {
      const p = new Parts(kit);
      p.ball('#4a7fd0', [0, 0, 0], [0.95, 0.8, 1.35]).ball(
        '#dcecff',
        [0, -0.16, 0.35],
        [0.8, 0.6, 1.05],
      );
      p.ball('#26315c', [-0.62, 0.2, 0.95], 0.09).ball('#26315c', [0.62, 0.2, 0.95], 0.09);
      p.ball('#4a7fd0', [-0.4, 0.5, -1.55], [0.42, 0.1, 0.28], [0.3, 0.5, 0]).ball(
        '#4a7fd0',
        [0.4, 0.5, -1.55],
        [0.42, 0.1, 0.28],
        [0.3, -0.5, 0],
      );
      p.rod('#dff6ff', [0, 0.7, 0.1], [-0.22, 1.35, 0.1], 0.06).rod(
        '#dff6ff',
        [0, 0.7, 0.1],
        [0.22, 1.35, 0.1],
        0.06,
      );
      return p.group;
    });
    const clouds = [0, 1, 2, 3].map((index) => {
      const cloud = kit.bake(`cloud-${index % 2}`, () => {
        const p = new Parts(kit);
        p.ball('#ffffff', [0, 0, 0], [1.7, 0.6, 0.9])
          .ball('#ffffff', [-1, -0.05, 0.1], [1, 0.45, 0.7])
          .ball('#ffffff', [1.1, -0.08, 0], [1.1, 0.42, 0.7]);
        return p.group;
      });
      cloud.scale.setScalar(index % 2 ? 1.1 : 1.35);
      return cloud;
    });
    root.add(boat, whale, ...clouds);
    const corner = scene.ids.indexOf('meadow');
    const south = scene.islands[corner] ?? scene.islands[0]!;
    const drift = (t: number) => {
      // Between the second and third row of islands there is open water from side to side.
      const lap = (t * 0.035) % 2;
      const along = lap < 1 ? lap : 2 - lap;
      const wide = bounds.maxX - bounds.minX + 10;
      boat.position.set(bounds.minX - 5 + wide * along, 0.06 * Math.sin(t * 1.7), 5.6);
      boat.rotation.set(0, lap < 1 ? Math.PI / 2 : -Math.PI / 2, 0.07 * Math.sin(t * 1.3));
      const breath = Math.sin(t * 0.55);
      whale.position.set(south.x - 9, -0.55 + 0.6 * smooth(breath), south.z + 1.5);
      whale.rotation.set(-0.12 * breath, 0.7, 0);
      clouds.forEach((cloud, index) => {
        const span = wide + 24;
        const x = ((index * span) / 4 + t * 0.35) % span;
        cloud.position.set(
          bounds.minX - 17 + x,
          5.5,
          index % 2 ? bounds.minZ - 7.5 : bounds.maxZ + 10.5,
        );
      });
    };
    return { root, kit, water, landmarks, places: landmarks, stands, drift, owned };
  }

  private buildLevels(scene: LevelScene): Built {
    const { layout, id } = scene;
    const kit = new Kit();
    const root = new Group();
    const owned: { dispose(): void }[] = [];
    const climate = climateOf(id);
    const islands = [layout.home, ...layout.topics, layout.end];
    const stones = layout.stones.flat();
    for (const island of islands) root.add(this.ground(kit, island, climate, owned));

    const landmark = buildLandmark(kit, id);
    landmark.root.position.set(layout.home.x + HOME_X, TOP, layout.home.z + LANDMARK_Z);
    landmark.root.scale.setScalar(HOME_SCALE);
    const won = scene.stars.length > 0 && scene.stars.every((stars) => stars === 3);
    const prize = buildTreasure(kit, won);
    prize.root.position.set(layout.end.x, TOP, layout.end.z - 0.3);
    prize.root.scale.setScalar(0.9);
    root.add(landmark.root, prize.root);

    const { ribbon, bridges, line } = this.trail(kit, layout.path, islands, climate);
    owned.push(ribbon.geometry);
    root.add(ribbon, bridges);

    const stoneMesh = kit.bake('stones', () => {
      const p = new Parts(kit);
      stones.forEach(({ x, z }, index) => {
        const best = scene.stars[index] ?? 0;
        p.can(STONE_SIDE, [x, TOP + 0.13, z], 1.02, 0.26);
        p.can(best === 3 ? GOLD : STONE, [x, TOP + 0.28, z], 0.96, 0.14);
        p.can(STONE, [x, TOP + 0.36, z], 0.82, 0.08);
      });
      return p.group;
    });
    stoneMesh.castShadow = stoneMesh.receiveShadow = true;
    root.add(stoneMesh);

    const paved = line.filter((_, index) => index % 6 === 0).map(({ x, z }) => ({ x, z, r: 0.95 }));
    islands.forEach((island, index) => {
      const clearings: Clearing[] = [
        ...stones.map(({ x, z }) => ({ x, z, r: 1.7 })),
        // Room under each stone for its stars, which the page writes there.
        ...stones.map(({ x, z }) => ({ x, z: z + 1.2, r: 1.45 })),
        ...layout.signs.flatMap(({ x, z }) =>
          [-2, -1, 0, 1, 2].map((step) => ({ x: x + step, z, r: 0.75 })),
        ),
        ...paved,
      ];
      if (index === 0) clearings.push(...standsOn(landmark));
      if (index === islands.length - 1)
        clearings.push({ x: layout.end.x, z: layout.end.z - 0.3, r: 1.9 });
      root.add(this.plants(kit, `l-${index}`, island, climate, 12, clearings));
    });

    const bounds = boundsOf(islands);
    const water = new Water(islands, bounds, climate.shallow, climate.deep);
    root.add(water);
    this.scene.background = new Color(climate.deep);
    this.light(islands);
    const stands = stones.map(({ x, z }) => new Vector3(x + 0.95, TOP, z - 0.95));
    return {
      root,
      kit,
      water,
      landmarks: [landmark, prize],
      places: stones.map(() => null),
      stands,
      drift: () => undefined,
      owned,
    };
  }

  private buildTrail({ ids, layout }: TrailScene): Built {
    const kit = new Kit();
    const root = new Group();
    const owned: { dispose(): void }[] = [];
    const { islands, path } = layout;
    const landmarks = ids.map((id, index) => {
      const island = islands[index]!;
      root.add(this.ground(kit, island, climateOf(id), owned));
      const landmark = buildLandmark(kit, id);
      landmark.root.position.set(island.x, TOP, island.z + LANDMARK_Z);
      root.add(landmark.root);
      return landmark;
    });
    const { ribbon, bridges, line } = this.trail(kit, path, islands, climateOf('friends-of-ten'));
    owned.push(ribbon.geometry);
    root.add(ribbon, bridges);
    const paved = line.filter((_, index) => index % 6 === 0).map(({ x, z }) => ({ x, z, r: 0.95 }));
    ids.forEach((id, index) => {
      const island = islands[index]!;
      root.add(
        this.plants(kit, `t-${index}`, island, climateOf(id), 9, [
          ...standsOn(landmarks[index]!),
          { x: island.x, z: island.z + 2.2, r: 1.5 },
          ...paved,
        ]),
      );
    });
    const water = new Water(islands, boundsOf(islands), '#a9f2e8', '#2cb1d6');
    root.add(water);
    this.scene.background = new Color('#2cb1d6');
    this.light(islands);
    return {
      root,
      kit,
      water,
      landmarks,
      places: landmarks,
      stands: islands.map(({ x, z }) => new Vector3(x + HERO_X + 0.35, TOP, z + HERO_Z)),
      drift: () => undefined,
      owned,
    };
  }

  private ground(kit: Kit, island: Island, climate: Climate, owned: { dispose(): void }[]) {
    const geometry = islandGeometry(island, climate);
    owned.push(geometry);
    const mesh = new Mesh(geometry, kit.painted);
    mesh.receiveShadow = true;
    return mesh;
  }

  /** Plants round an island's edge, never on a clearing nor in front of something to tap. */
  private plants(
    kit: Kit,
    key: string,
    island: Island,
    climate: Climate,
    count: number,
    clearings: readonly Clearing[],
  ): Mesh {
    const random = seeded(island.seed * 7919 + 11);
    const mesh = kit.bake(key, () => {
      const p = new Parts(kit);
      const taken: Clearing[] = [];
      let placed = 0;
      for (let attempt = 0; attempt < 220 && placed < count; attempt++) {
        const plant = climate.plants[placed % climate.plants.length]!;
        const angle = random() * Math.PI * 2;
        const share = 0.5 + random() * 0.36;
        const x = island.x + Math.cos(angle) * share * island.rx;
        const z = island.z + Math.sin(angle) * share * island.rz;
        const size = 0.85 + random() * 0.4;
        const high = plantHeight(plant) * size;
        const foot = high > 1 ? 0.55 : 0.4;
        const blocked =
          reach(island, x, z) > 0.88 ||
          clearings.some(
            (clear) =>
              Math.hypot(clear.x - x, clear.z - z) < clear.r + foot * 0.5 ||
              // The camera looks north: a tall plant hides what lies behind it.
              (Math.abs(clear.x - x) < clear.r && z > clear.z && z - clear.z < high * 0.84),
          ) ||
          taken.some((other) => Math.hypot(other.x - x, other.z - z) < other.r + foot);
        if (blocked) continue;
        addPlant(p, plant, x, TOP, z, size, random);
        taken.push({ x, z, r: foot });
        placed++;
      }
      // An empty group cannot be merged: every island has at least a pebble under its meadow.
      if (!placed) p.ball(climate.earth, [island.x, 0, island.z], 0.05);
      return p.group;
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  /** The path over the islands, and a plank bridge wherever it crosses water. */
  private trail(
    kit: Kit,
    points: LevelScene['layout']['path'],
    islands: readonly Island[],
    climate: Climate,
  ) {
    const curve = new CatmullRomCurve3(
      points.map(({ x, z }) => new Vector3(x, 0, z)),
      false,
      'centripetal',
    );
    const steps = points.length * 22;
    const line = curve.getSpacedPoints(steps);
    const side = (index: number) => {
      const before = line[Math.max(0, index - 1)]!;
      const after = line[Math.min(steps, index + 1)]!;
      const length = Math.hypot(after.x - before.x, after.z - before.z) || 1;
      return { x: -(after.z - before.z) / length, z: (after.x - before.x) / length };
    };
    const dry = line.map(({ x, z }) => islands.some((island) => reach(island, x, z) < 0.92));
    const positions: number[] = [];
    const colours: number[] = [];
    const tint = new Color(climate.path);
    for (let index = 0; index < steps; index++) {
      if (!dry[index] || !dry[index + 1]) continue;
      const a = line[index]!;
      const b = line[index + 1]!;
      const sa = side(index);
      const sb = side(index + 1);
      const wa = 0.52 + 0.05 * Math.sin(index * 0.6);
      const wb = 0.52 + 0.05 * Math.sin((index + 1) * 0.6);
      const y = TOP + 0.035;
      const quad = [
        [a.x + sa.x * wa, a.z + sa.z * wa],
        [a.x - sa.x * wa, a.z - sa.z * wa],
        [b.x + sb.x * wb, b.z + sb.z * wb],
        [b.x - sb.x * wb, b.z - sb.z * wb],
      ] as const;
      for (const corner of [0, 2, 1, 1, 2, 3]) {
        positions.push(quad[corner]![0], y, quad[corner]![1]);
        colours.push(tint.r, tint.g, tint.b);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
    geometry.setAttribute(
      'normal',
      new Float32BufferAttribute(
        positions.map((_, index) => (index % 3 === 1 ? 1 : 0)),
        3,
      ),
    );
    const ribbon = new Mesh(geometry, kit.painted);
    ribbon.receiveShadow = true;

    const bridges = kit.bake('bridges', () => {
      const p = new Parts(kit);
      let start = -1;
      for (let index = 0; index <= steps; index++) {
        if (!dry[index] && start < 0) start = index;
        if (start < 0 || (!dry[index] && index < steps)) continue;
        const from = Math.max(0, start - 4);
        const until = Math.min(steps, index + 4);
        const height = (at: number) =>
          TOP + 0.08 + 0.42 * Math.sin((Math.PI * (at - from)) / (until - from));
        let rails: [number, number, number][] = [];
        for (let at = from, plank = 0; at <= until; at += 2, plank++) {
          const { x, z } = line[at]!;
          const across = side(at);
          p.box(
            plank % 2 ? '#b97d47' : '#cb9159',
            [x, height(at), z],
            [1.5, 0.1, 0.26],
            [0, Math.atan2(-across.z, across.x), 0],
          );
          const next: [number, number, number][] = [-1, 1].map((edge) => [
            x + across.x * edge * 0.72,
            height(at) + 0.42,
            z + across.z * edge * 0.72,
          ]);
          if (plank % 2 === 0) {
            for (const post of next)
              p.rod('#7d4f2b', [post[0], post[1] - 0.6, post[2]], post, 0.06);
            rails.forEach((last, edge) => p.rod('#8f5d33', last, next[edge]!, 0.045));
            rails = next;
          }
        }
        start = -1;
      }
      if (!p.group.children.length) p.ball(climate.earth, [0, -1, 0], 0.05);
      return p.group;
    });
    bridges.castShadow = true;
    return { ribbon, bridges, line };
  }

  protected update(dt: number, t: number) {
    const { state, built, hero } = this;
    if (!state || !built || !hero) return;
    const calm = this.calm;
    state.view.tick(dt, calm);
    this.aim(state.view);
    if (!calm) built.water.flow(t);
    built.drift(calm ? 4 : t);
    for (const landmark of built.landmarks) animateLandmark(landmark, t, calm);
    // The picked island's landmark hops up to say hello.
    const age = t - this.pickedAt;
    built.places.forEach((landmark, index) => {
      const hop = index === state.selected && !calm && age < 0.6;
      landmark?.root.scale.setScalar(hop ? 0.86 + 0.14 * easeOutBack(age / 0.6) : 1);
    });
    if (this.glow.visible) {
      const beat = calm ? 0.5 : 0.5 + 0.5 * Math.sin(t * 4);
      this.glow.material.opacity = 0.55 + 0.4 * beat;
      this.glow.scale.setScalar(1 + 0.06 * beat);
    }
    this.moveHero(hero, t, calm);
    this.sparkles.update(dt);
    const shadow = this.sun.shadow;
    // The stage throws the shadow map away when it changes quality: draw it again then.
    if (!shadow.map) shadow.needsUpdate = true;
    // The hero moves and the shadows are drawn once, so the hero casts none.
    if (shadow.needsUpdate) hero.root.traverse((object) => (object.castShadow = false));
  }

  private moveHero(hero: HeroModel, t: number, calm: boolean) {
    const share = calm ? 1 : clamp01((t - this.hopAt) / HOP_SECONDS);
    const eased = smooth(share);
    const at = hero.root.position;
    at.lerpVectors(this.from, this.to, eased);
    const far = this.from.distanceTo(this.to);
    at.y = this.to.y + Math.sin(Math.PI * eased) * Math.min(4, 0.8 + far * 0.18);
    if (hero.flies || hero.cloud) at.y += 0.16 + (calm ? 0 : 0.07 * Math.sin(t * 2));
    const travelling = share < 1;
    const heading = travelling
      ? Math.atan2(this.to.x - this.from.x, this.to.z - this.from.z)
      : 0.25;
    hero.root.rotation.y += turn(heading - hero.root.rotation.y) * (calm ? 1 : 0.16);
    if (!travelling && !this.landed) {
      this.landed = true;
      if (!calm) this.sparkles.burst(this.to, GOLD, 26, { speed: 3.4, spread: 0.6 });
    }
    const since = t - this.hopAt - HOP_SECONDS;
    const cheer =
      since > 0 && since < CHEER_SECONDS ? Math.sin((Math.PI * since) / CHEER_SECONDS) : 0;
    const wave = !cheer && !calm && t % 9 > 7.4 ? 1 : 0;
    hero.gesture({ speed: travelling ? 1 : 0, cheer: calm ? 0 : cheer, wave });
    hero.animate(t, calm, travelling ? 1 : 0);
  }

  /** Copies the page's view into the camera. */
  private aim(view: MapView) {
    const { x, z } = view.at;
    const distance = view.distance;
    this.camera.position.set(x, distance * Math.sin(PITCH), z + distance * Math.cos(PITCH));
    this.camera.lookAt(this.look.set(x, 0, z));
    this.camera.near = distance * 0.2;
    this.camera.far = distance * 4 + 80;
    this.camera.setViewOffset(
      this.width,
      this.height,
      -view.offsetX,
      -view.offsetY,
      this.width,
      this.height,
    );
  }
}

/** The middle of a scene stays open, painted ground and all, so nothing stands before its people. */
const STAGE: readonly Clearing[] = [
  { x: 0, z: 0, r: 2.3 },
  { x: -1.2, z: 0.6, r: 1.6 },
  { x: 1.2, z: 0.6, r: 1.6 },
];

/** The ground a landmark takes up where it stands on the map. */
function standsOn({ root, footprint }: Landmark): Clearing[] {
  const { position, scale } = root;
  return [...STAGE, ...footprint].map(({ x, z, r }) => ({
    x: position.x + x * scale.x,
    z: position.z + z * scale.z,
    r: r * scale.x,
  }));
}

/** The shorter way round to an angle. */
function turn(by: number): number {
  return Math.atan2(Math.sin(by), Math.cos(by));
}
