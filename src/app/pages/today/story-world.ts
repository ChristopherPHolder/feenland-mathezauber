import {
  AdditiveBlending,
  BackSide,
  Color,
  DataTexture,
  Group,
  LinearFilter,
  type Material,
  Mesh,
  MeshBasicMaterial,
  type MeshBasicMaterialParameters,
  PointLight,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import type { AvatarSpec } from '@feenland/ui';
import { seeded } from '../../core/random';
import { climateOf } from '../../shared/archipelago/climates';
import { TOP } from '../../shared/archipelago/heights';
import type { Island } from '../../shared/archipelago/island';
import { islandGeometry } from '../../shared/archipelago/island-mesh';
import { animateLandmark, buildLandmark, type Landmark } from '../../shared/archipelago/landmarks';
import { Parts } from '../../shared/archipelago/parts';
import { addPlant } from '../../shared/archipelago/plants';
import { Water } from '../../shared/archipelago/water';
import { buildHero, type HeroModel } from '../../shared/three/hero/hero';
import { smooth } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import type { StoryScene } from './story';
import { CloudModel } from './story-cloud';

export interface StoryState {
  readonly page: number;
  readonly scene: StoryScene;
  readonly avatar: AvatarSpec;
}

/** Colours of the sky from the top down, the light, and the water. */
interface Sky {
  readonly top: string;
  readonly low: string;
  readonly shallow: string;
  readonly deep: string;
  readonly sun: string;
  readonly sunlight: number;
  readonly fill: number;
  readonly stars: number;
}
const SKIES: Record<StoryScene['sky'], Sky> = {
  dusk: {
    top: '#3b3a8c',
    low: '#ff9d7a',
    shallow: '#e7a6b5',
    deep: '#54529e',
    sun: '#ffc9a0',
    sunlight: 1.7,
    fill: 1.25,
    stars: 0.35,
  },
  night: {
    top: '#0b1440',
    low: '#3f57ab',
    shallow: '#6f8fe6',
    deep: '#1c2b72',
    sun: '#b9ccff',
    sunlight: 1.7,
    fill: 1.5,
    stars: 1,
  },
  dawn: {
    top: '#4b86cf',
    low: '#ffe3c2',
    shallow: '#c9f2ea',
    deep: '#5aaede',
    sun: '#ffe2b0',
    sunlight: 2,
    fill: 1.4,
    stars: 0,
  },
  day: {
    top: '#4aa9ea',
    low: '#d8f4ff',
    shallow: '#a9f2e8',
    deep: '#2cb1d6',
    sun: '#fff3dc',
    sunlight: 2.3,
    fill: 1.55,
    stars: 0,
  },
};
const ISLAND: Island = { x: 0, z: 0, rx: 5.4, rz: 4.2, seed: 41 };
const HERO = new Vector3(-2.75, TOP, 2.05);
/** The place's own scene, a little right of the hero. */
const LANDMARK = { x: 0.6, z: -0.35, scale: 1.12 };
const LIGHT_COLOURS = ['#fff2a8', '#ffd9f0', '#bff4ff', '#d8ffc2', '#ffe0b8', '#e4d4ff', '#ffffff'];

/** A round, soft patch of light, white in the middle. */
function glowTexture(): DataTexture {
  const size = 64;
  const data = new Uint8Array(size * size * 4).fill(255);
  for (let index = 0; index < size * size; index++) {
    const x = ((index % size) + 0.5) / (size / 2) - 1;
    const y = (Math.floor(index / size) + 0.5) / (size / 2) - 1;
    data[index * 4 + 3] = 255 * Math.max(0, 1 - Math.hypot(x, y)) ** 2;
  }
  const texture = new DataTexture(data, size, size);
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** A page of the story as a little stage: one island at night, the hero, and what happens there. */
export class StoryWorld extends Stage implements StateWorld<StoryState> {
  private kit = new Kit();
  private root = new Group();
  private water?: Water;
  private ground?: { dispose(): void };
  private landmark?: Landmark;
  private hero?: HeroModel;
  private moon?: Group;
  private whale?: Group;
  private cloud?: CloudModel;
  private lights: Group[] = [];
  private found?: Group;
  private bubbles: Mesh[] = [];
  private state?: StoryState;
  private readonly glow = new PointLight('#ffe9a8', 0, 9, 1.4);
  private readonly dome: Mesh<SphereGeometry, ShaderMaterial>;
  private since = 0;
  private readonly glowing = glowTexture();
  private readonly moonBall = new SphereGeometry(1.5, 48, 32);
  /** Materials of this page that the kit does not know. */
  private owned: Material[] = [];

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { shadows: true, fov: 34, background: '#0b1440', shadowSoftness: 3 });
    this.dome = new Mesh(
      new SphereGeometry(90, 32, 20),
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: new Color() },
          uLow: { value: new Color() },
          uStars: { value: 0 },
          uTime: { value: 0 },
        },
        vertexShader: `
          varying vec3 vAt;
          void main() {
            vAt = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: `
          uniform vec3 uTop;
          uniform vec3 uLow;
          uniform float uStars;
          uniform float uTime;
          varying vec3 vAt;
          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          void main() {
            vec3 colour = mix(uLow, uTop, smoothstep(-0.02, 0.42, vAt.y));
            vec2 grid = vec2(atan(vAt.x, -vAt.z) * 26.0, vAt.y * 34.0);
            vec2 cell = floor(grid);
            float pick = hash(cell);
            vec2 at = fract(grid) - 0.5 - (vec2(hash(cell + 7.0), hash(cell + 3.0)) - 0.5) * 0.6;
            float size = 0.05 + 0.07 * hash(cell + 11.0);
            float star = step(0.72, pick) * (1.0 - smoothstep(size * 0.4, size, length(at)));
            star *= 0.6 + 0.4 * sin(uTime * (1.0 + pick * 2.0) + pick * 40.0);
            colour += star * uStars * smoothstep(0.02, 0.2, vAt.y) * vec3(1.0, 0.97, 0.85);
            gl_FragColor = vec4(colour, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.sun.position.set(-7, 12, 9);
    this.sun.shadow.mapSize.set(1024, 1024);
    const reach = this.sun.shadow.camera;
    reach.left = reach.bottom = -9;
    reach.right = reach.top = 9;
    reach.far = 40;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.dome, this.glow);
  }

  setState(state: StoryState) {
    const before = this.state;
    this.state = state;
    if (before && before.page === state.page && before.avatar === state.avatar) return;
    this.clear();
    this.build(state);
    this.since = this.elapsed;
  }

  override dispose() {
    this.clear();
    this.dome.geometry.dispose();
    this.dome.material.dispose();
    this.moonBall.dispose();
    this.glowing.dispose();
    super.dispose();
  }

  private clear() {
    this.scene.remove(this.root);
    this.hero?.dispose();
    this.water?.dispose();
    this.ground?.dispose();
    this.kit.dispose();
    for (const material of this.owned) material.dispose();
    this.owned = [];
    this.hero = this.water = this.ground = this.landmark = undefined;
    this.moon = this.whale = this.found = this.cloud = undefined;
    this.lights = [];
    this.bubbles = [];
  }

  private build({ scene, avatar }: StoryState) {
    const kit = (this.kit = new Kit());
    const root = (this.root = new Group());
    const sky = SKIES[scene.sky];
    this.dome.material.uniforms['uTop']!.value.set(sky.top);
    this.dome.material.uniforms['uLow']!.value.set(sky.low);
    this.dome.material.uniforms['uStars']!.value = sky.stars;
    this.scene.background = new Color(sky.low);
    this.sun.color.set(sky.sun);
    this.sun.intensity = sky.sunlight;
    this.fill.color.set(scene.sky === 'night' ? '#93a7f5' : '#fff1e4');
    this.fill.intensity = sky.fill;

    // Open water with a small beach for the hero; the cloud needs a longer one.
    const sea = scene.place === 'sea';
    const beach = sea && !!scene.cloud;
    const island: Island =
      sea && !beach ? { ...ISLAND, x: -2.7, z: 1.6, rx: 2.9, rz: 2.3 } : ISLAND;
    this.hero = buildHero(kit, avatar);
    this.hero.root.scale.setScalar(1.75);
    this.hero.root.position.copy(sea && !beach ? new Vector3(-2.4, TOP, 1.9) : HERO);
    root.add(this.hero.root);

    const climate = climateOf(sea ? 'market' : scene.place);
    const geometry = islandGeometry(island, climate);
    this.ground = geometry;
    const ground = new Mesh(geometry, kit.painted);
    ground.receiveShadow = true;
    root.add(ground);
    this.water = new Water(
      [island],
      { minX: -30, maxX: 30, minZ: -40, maxZ: 14 },
      sky.shallow,
      sky.deep,
      sky.low,
    );
    root.add(this.water);

    if (!sea) {
      this.landmark = buildLandmark(kit, scene.place);
      this.landmark.root.position.set(LANDMARK.x, TOP, LANDMARK.z);
      this.landmark.root.scale.setScalar(LANDMARK.scale);
      root.add(this.landmark.root);
    }
    // Greenery frames the picture at the sides and behind.
    const random = seeded(scene.place.length * 131 + scene.lights);
    const plants = kit.bake('plants', () => {
      const p = new Parts(kit);
      const spots = beach
        ? [
            [-4, 0.2],
            [4.3, -0.6],
            [2.6, -2.6],
            [-0.8, -2.9],
          ]
        : sea
          ? [[-4.4, 1.2]]
          : [
              [-4.3, 0.2],
              [-3.4, -1.9],
              [4.4, 0.9],
              [3.7, -1.8],
              [4.1, 2.1],
              [-0.6, -3.2],
              [2.2, 3.1],
            ];
      const taken = this.landmark?.footprint ?? [];
      const free = ([x, z]: readonly number[]) =>
        taken.every(
          (spot) =>
            Math.hypot(
              LANDMARK.x + spot.x * LANDMARK.scale - x!,
              LANDMARK.z + spot.z * LANDMARK.scale - z!,
            ) >
            spot.r * LANDMARK.scale + 0.45,
        );
      spots.filter(free).forEach(([x, z], index) => {
        const plant = sea ? 'palm' : climate.plants[index % climate.plants.length]!;
        const small = z! > 1.8;
        addPlant(p, small ? 'flowers' : plant, x!, TOP, z!, small ? 1 : 1.25, random);
      });
      // The place's own figures may leave no room at all; a merged group needs one part.
      if (!p.group.children.length) p.ball(climate.earth, [0, 0, 0], 0.05);
      return p.group;
    });
    plants.castShadow = plants.receiveShadow = true;
    root.add(plants);

    if (scene.cloud) {
      this.cloud = new CloudModel(kit, scene.cloud, scene.rainbow ?? false);
      root.add(this.cloud.root, this.cloud.rainbow);
    }
    if (scene.whale) root.add((this.whale = this.buildWhale(kit)));
    if (scene.moon) root.add((this.moon = this.buildMoon(kit, scene.moon)));
    if (scene.bubbles)
      for (let index = 0; index < 9; index++) {
        const bubble = new Mesh(
          kit.ball,
          this.shining({
            color: '#dff3ff',
            transparent: true,
            opacity: 0.38,
            depthWrite: false,
          }),
        );
        bubble.scale.setScalar(index === 8 ? 0.95 : 0.16 + 0.3 * random());
        bubble.position.set(1.4 + (random() - 0.5) * 4.2, 0, -1.6 - random() * 2.4);
        bubble.userData['phase'] = random();
        this.bubbles.push(bubble);
        root.add(bubble);
      }
    for (let index = 0; index < scene.lights; index++) {
      const light = this.buildLight(LIGHT_COLOURS[index % LIGHT_COLOURS.length]!, 0.13);
      this.lights.push(light);
      root.add(light);
    }
    if (scene.find) {
      this.found = this.buildLight(LIGHT_COLOURS[scene.lights % LIGHT_COLOURS.length]!, 0.2);
      root.add(this.found);
    }
    this.glow.intensity = scene.lights || scene.find ? 3 + scene.lights * 0.9 : 0;
    this.scene.add(root);
  }

  private buildWhale(kit: Kit): Group {
    const whale = new Group();
    whale.add(
      kit.bake('whale', () => {
        const p = new Parts(kit);
        p.ball('#5b86dc', [0, 0.35, 0], [2.3, 1.55, 1.7]).ball(
          '#e6f0ff',
          [-0.35, -0.05, 0.35],
          [1.95, 1.1, 1.5],
        );
        for (const side of [-1, 1]) {
          p.ball(
            '#1f2a55',
            [-1.1 + side * 0.85, 0.75, 1.42 - (side > 0 ? 0.02 : 0.28)],
            [0.17, 0.2, 0.12],
          );
          p.ball('#ffffff', [-1.06 + side * 0.85, 0.83, 1.52 - (side > 0 ? 0.02 : 0.28)], 0.06);
        }
        p.ball('#ffb3c4', [-1.95, 0.4, 1.15], [0.2, 0.12, 0.08]).ball(
          '#ffb3c4',
          [0.15, 0.4, 1.62],
          [0.22, 0.12, 0.08],
        );
        p.ball('#4a74cc', [1.6, 0.1, 1.35], [0.75, 0.18, 0.42], [0.3, -0.5, -0.4]);
        p.ball('#5b86dc', [2.35, 0.7, -0.35], [0.75, 0.5, 0.5], [0, 0, 0.6]);
        p.ball('#4a74cc', [2.95, 1.45, -0.75], [0.62, 0.16, 0.42], [0.2, 0.5, 0.5]).ball(
          '#4a74cc',
          [2.85, 1.5, 0.2],
          [0.62, 0.16, 0.42],
          [-0.2, -0.5, 0.5],
        );
        return p.group;
      }),
    );
    whale.position.set(1.9, 0, -1.7);
    whale.rotation.y = -0.12;
    return whale;
  }

  /** The moon has a face, and still a piece of seaweed on her nose when she comes out of the sea. */
  private buildMoon(kit: Kit, place: NonNullable<StoryScene['moon']>): Group {
    const moon = new Group();
    const face = kit.bake(`moon-${place}`, () => {
      const p = new Parts(kit);
      p.ball('#f3dc8c', [-0.75, 0.72, 0.98], [0.26, 0.26, 0.1], [-0.5, -0.6, 0]).ball(
        '#f3dc8c',
        [0.95, -0.42, 0.98],
        [0.2, 0.2, 0.1],
        [0.3, 0.7, 0],
      );
      p.ball('#f3dc8c', [0.5, 1.02, 0.9], [0.16, 0.16, 0.08], [-0.7, 0.4, 0]);
      const winks = place === 'up';
      p.ball('#3b3560', [-0.45, 0.16, 1.42], winks ? [0.2, 0.035, 0.05] : [0.12, 0.17, 0.06]);
      p.ball('#3b3560', [0.45, 0.16, 1.42], [0.12, 0.17, 0.06]);
      p.ball('#ffffff', [0.49, 0.23, 1.48], 0.045);
      if (!winks) p.ball('#ffffff', [-0.41, 0.23, 1.48], 0.045);
      p.ball('#ffb0a0', [-0.82, -0.16, 1.22], [0.2, 0.13, 0.06]).ball(
        '#ffb0a0',
        [0.82, -0.16, 1.22],
        [0.2, 0.13, 0.06],
      );
      p.ring('#3b3560', [0, -0.2, 1.5], 0.24, 0.035, [0.15, 0, Math.PI], 0.5);
      if (place === 'sea') p.ball('#4fae6a', [0.08, 0.05, 1.56], [0.09, 0.32, 0.05], [0, 0, 0.7]);
      return p.group;
    });
    moon.add(face);
    face.material = this.shining({ vertexColors: true });
    const ball = new Mesh(this.moonBall, this.shining({ color: '#fff0b3' }));
    moon.add(this.halo('#fff1b8', 9, 0.55), ball);
    const [x, y, z] = { sea: [2.1, 0.75, -2.4], low: [3.5, 4, -4], up: [3.4, 5.6, -7] }[place];
    moon.position.set(x!, y!, z!);
    moon.scale.setScalar(place === 'up' ? 1.15 : 1);
    return moon;
  }

  private halo(colour: string, size: number, opacity: number): Sprite {
    const material = new SpriteMaterial({
      map: this.glowing,
      color: colour,
      opacity,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    this.owned.push(material);
    const halo = new Sprite(material);
    halo.scale.setScalar(size);
    return halo;
  }

  private shining(options: MeshBasicMaterialParameters): MeshBasicMaterial {
    const material = new MeshBasicMaterial(options);
    this.owned.push(material);
    return material;
  }

  /** One light of the moon: a bright bead in a soft glow. */
  private buildLight(colour: string, size: number): Group {
    const light = new Group();
    const bead = new Mesh(this.kit.ball, this.shining({ color: colour }));
    bead.scale.setScalar(size);
    light.add(bead, this.halo(colour, size * 11, 0.85));
    return light;
  }

  protected override layout(aspect: number) {
    super.layout(aspect);
    // The whole island fits across a tall screen; a wide one comes a little closer.
    const distance = Math.max(17, 14.5 / Math.min(1, aspect * 0.95));
    this.camera.position.set(0, 2.4 + distance * 0.17, distance);
    this.camera.lookAt(0, 2.9, 0);
  }

  protected update(_dt: number, t: number) {
    const { state, hero } = this;
    if (!state || !hero) return;
    const calm = this.calm;
    const { scene } = state;
    const age = calm ? 99 : t - this.since;
    const wait = calm ? 0 : t;
    this.dome.material.uniforms['uTime']!.value = wait;
    this.water?.flow(wait * 0.6);
    if (this.landmark) animateLandmark(this.landmark, t, calm);
    const float = hero.flies || hero.cloud ? 0.2 + (calm ? 0 : 0.09 * Math.sin(t * 1.9)) : 0;
    hero.root.position.y = TOP + float;
    hero.root.rotation.y = 0.35;
    const mood = scene.mood ?? 'wave';
    const beat = calm ? 0 : Math.max(0, Math.sin(t * 1.3));
    hero.gesture({
      cheer: mood === 'cheer' ? beat * smooth(age / 1.2) : 0,
      wave: mood === 'wave' && !calm && age % 7 < 2.4 ? 1 : 0,
    });
    hero.animate(t, calm, mood === 'cheer' ? 0.5 : 0);

    // The lights ride round the hero like little moons; those just given back fly to the moon.
    const { x, z } = hero.root.position;
    this.lights.forEach((light, index) => {
      const angle = (index / Math.max(1, this.lights.length)) * Math.PI * 2 + wait * 0.55;
      light.position.set(
        x + Math.cos(angle) * 1.15,
        TOP + 1.9 + 0.35 * Math.sin(angle * 2 + index) + float,
        z + Math.sin(angle) * 0.8,
      );
    });
    if (this.found) {
      const breath = calm ? 0 : Math.sin(t * 2.4);
      this.found.position.set(3.1, TOP + 3.7 + breath * 0.14, 0.6);
      this.found.scale.setScalar(1 + 0.12 * breath);
    }
    this.glow.position.set(this.found ? 0 : x + 0.6, TOP + 2.6, z + 1.2);
    if (this.moon) {
      const rise = scene.moon === 'sea' ? smooth(age / 2.6) : 1;
      const base = scene.moon === 'sea' ? 0.75 : scene.moon === 'low' ? 4 : 5.6;
      this.moon.position.y = base - (1 - rise) * 2.6 + (calm ? 0 : 0.12 * Math.sin(t * 0.9));
      this.moon.rotation.z = calm ? 0 : 0.05 * Math.sin(t * 0.7);
    }
    if (this.whale) {
      this.whale.position.y = calm ? 0 : 0.13 * Math.sin(t * 0.9);
      this.whale.rotation.z = calm ? 0 : 0.03 * Math.sin(t * 0.7);
    }
    this.cloud?.animate(t, age, calm);
    for (const bubble of this.bubbles) {
      const share = calm
        ? bubble.userData['phase']
        : (t * 0.16 + (bubble.userData['phase'] as number)) % 1;
      bubble.position.y = -0.4 + share * 5;
      (bubble.material as MeshBasicMaterial).opacity = 0.42 * Math.sin(Math.PI * share);
    }
  }
}
