import { storedHeroLook } from '../../core/players/hero';
import { buildRider, type HeroModel } from '../../shared/three/hero/hero';
import { Kit } from '../../shared/three/toy-kit';
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  NoColorSpace,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { ParticleBurst } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Pony, RAINBOW, RIDER_SCALE } from './race-pony';
import { savedLook } from './saved-look';

/** How fast Lumi gallops, in track units a second: a happy canter, not a flat-out sprint. */
const GALLOP = 4.2;
/** How fast the ground slides back, matched to a planted hoof so she grips and does not skate. */
const GROUND_SPEED = 6;
/** The strip of track she runs on, along x, and how wide it is. */
const STRIP_LENGTH = 7;
const STRIP_WIDTH = 1.9;
const STRIP_CENTRE = -0.3;
/** The rainbow trails from just behind the tail. */
const RIBBON_START = -0.62;
const RIBBON_HEIGHT = 1.02;
const RIBBON_LENGTH = 2.5;
const RIBBON_SEGMENTS = 18;
const BAND = 0.085;
/** Trackside posts drift past behind the lane and wrap round. */
const POSTS = 3;
const POST_SPACING = STRIP_LENGTH / POSTS;
/** Sparkles shed off the ribbon each second, and their colours. */
const SHED = 14;
const SPARKLE_COLORS = ['#ffe27a', '#ffffff', '#ffc4dc', '#bfe9ff'].map((hex) => new Color(hex));
const SHED_BURST = { speed: 0.35, life: 0.9 } as const;
const HOOF_BURST = { speed: 0.8, spread: 0.4, life: 0.45 } as const;
/** The meadow round the lane, and how many times its grass repeats along it. */
const MEADOW = { width: 30, depth: 22, repeat: 8 };
/** Seconds of gallop run before the first frame, so Lumi is mid-stride the moment she shows. */
const PRIME_SECONDS = 1.1;
/** What the picture must hold: the pony, the ribbon behind her and a little room round both. */
const FRAME_HEIGHT = 2.8;
/**
 * The loader's "Loading…" pill sits just below the middle of the box, so Lumi runs in the band
 * above it: the scene fits into this share of the height, centred at `SHARE_MIDDLE` from the top.
 */
const SHARE = 0.47;
const SHARE_MIDDLE = 0.29;
const LOOK_Y = 1.15;
/** A wide box shows the whole ribbon; a tall phone crops its faded end and centres on Lumi. */
const WIDE = { width: 5, x: -0.4 };
const NARROW = { width: 3.7, x: 0.05 };

/**
 * The race's loading scene: Lumi gallops on the spot along a looping strip of her pink lane,
 * mane and tail streaming, with a rainbow ribbon waving behind her and sparkles drifting off it.
 * It reuses the race's own pony, so it is the same unicorn the child is about to race with.
 * Under calm motion she holds one pleasant mid-gallop pose and nothing moves.
 */
export class RaceLoaderWorld extends Stage implements StateWorld<null> {
  private readonly pony: Pony;
  private readonly kit = new Kit();
  private readonly rider: HeroModel;
  private readonly lane: CanvasTexture;
  private readonly ribbon: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly ribbonRest: Float32Array;
  private readonly poles: InstancedMesh;
  private readonly flags: InstancedMesh;
  private readonly sparkles = new ParticleBurst({
    capacity: 64,
    size: 0.11,
    glow: true,
    gravity: 0.25,
    drag: 0.9,
  });
  private readonly grass: CanvasTexture;
  private readonly shadow: Mesh;
  private readonly matrix = new Matrix4();
  private readonly at = new Vector3();
  private travelled = 0;
  private shed = 0;
  private lifted = 0;
  private colour = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 36 });
    // The child's own horse gallops here, so the loader already shows the horse they made.
    const { horse, outfit } = savedLook(this.storage(host));
    this.pony = new Pony('player', outfit, horse);
    // The player's hero rides it, as in the race.
    this.rider = buildRider(this.kit, storedHeroLook(this.storage(host)), RIDER_SCALE);
    this.pony.saddle.add(this.rider.root);
    this.sun.position.set(-3, 9, 7);
    this.sun.intensity = 2.1;
    this.fill.intensity = 0.7;
    this.scene.add(new HemisphereLight('#ffffff', '#ffd9e8', 1.3));

    // Lumi runs to the right, turned a little toward us so her face and horn show.
    this.pony.root.rotation.y = -Math.PI / 2 - 0.32;
    this.scene.add(this.pony.root);

    this.lane = laneTexture();
    const fade = endFade();
    const strip = new Mesh(
      new PlaneGeometry(STRIP_LENGTH, STRIP_WIDTH),
      new MeshBasicMaterial({ map: this.lane, alphaMap: fade, transparent: true }),
    );
    strip.rotation.x = -Math.PI / 2;
    strip.position.x = STRIP_CENTRE;
    this.scene.add(strip);

    this.shadow = new Mesh(
      new CircleGeometry(1, 20),
      new MeshBasicMaterial({ map: softSpot(), transparent: true, depthWrite: false }),
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.set(0.05, 0.005, 0);
    this.shadow.scale.set(1.15, 0.5, 1);
    this.scene.add(this.shadow);

    // The meadow the lane runs through: its grass and flowers slide back with the lane, and it
    // fades out at its rim, so the ground runs on down the screen under the loader's pill.
    this.grass = meadowTexture();
    const meadow = new Mesh(
      new PlaneGeometry(MEADOW.width, MEADOW.depth),
      new MeshLambertMaterial({
        map: this.grass,
        alphaMap: meadowFade(),
        transparent: true,
        depthWrite: false,
      }),
    );
    meadow.rotation.x = -Math.PI / 2;
    meadow.position.set(STRIP_CENTRE, -0.01, MEADOW.depth / 2 - 6);
    meadow.renderOrder = -1;
    this.scene.add(meadow);

    // Trackside posts, one instanced mesh for the poles and one for the pennants.
    this.poles = new InstancedMesh(
      new CylinderGeometry(0.05, 0.06, 0.8, 8).translate(0, 0.4, 0),
      new MeshLambertMaterial({ color: '#ff9fc6' }),
      POSTS,
    );
    this.flags = new InstancedMesh(
      new ConeGeometry(0.13, 0.26, 4).translate(0, 0.95, 0),
      new MeshLambertMaterial({ color: '#ffffff' }),
      POSTS,
    );
    this.scene.add(this.poles, this.flags);

    this.ribbon = rainbowRibbon();
    this.ribbonRest = Float32Array.from(this.ribbon.geometry.getAttribute('position').array);
    this.ribbon.position.set(RIBBON_START, RIBBON_HEIGHT, -0.32);
    this.scene.add(this.ribbon);

    this.scene.add(this.sparkles);

    // Run the gallop on for a moment before anything is drawn, so the very first frame is
    // already mid-stride with the mane streaming, never a pony standing still.
    for (let step = 0; step < PRIME_SECONDS * 60; step++) this.animate(1 / 60, step / 60);
  }

  setState(_: null) {}

  /** Storage can be blocked (private mode, site settings); the loader then shows Lumi. */
  private storage(host: HTMLElement): Storage | undefined {
    try {
      return host.ownerDocument.defaultView?.localStorage;
    } catch {
      return undefined;
    }
  }

  override dispose() {
    this.kit.dispose();
    super.dispose();
  }

  protected update(dt: number, t: number) {
    if (this.calm) return;
    this.animate(dt, PRIME_SECONDS + t);
  }

  /** Frames the pony and her ribbon so both fit, whether the box is tall, wide or square. */
  protected override layout(aspect: number) {
    const camera = this.camera;
    camera.aspect = aspect;
    camera.setViewOffset(
      this.width,
      this.height,
      0,
      (0.5 - SHARE_MIDDLE) * this.height,
      this.width,
      this.height,
    );
    const halfTan = Math.tan((camera.fov * Math.PI) / 360);
    const wide = Math.max(0, Math.min(1, (aspect - 0.5) / 0.9));
    const width = NARROW.width + (WIDE.width - NARROW.width) * wide;
    const lookX = NARROW.x + (WIDE.x - NARROW.x) * wide;
    const distance = Math.max(FRAME_HEIGHT / SHARE / 2 / halfTan, width / 2 / (halfTan * aspect));
    // A little above and in front, the way a spectator at the rail would see her.
    camera.position.set(lookX + distance * 0.12, LOOK_Y + distance * 0.24, distance);
    camera.lookAt(lookX, LOOK_Y - 0.05, 0);
  }

  private animate(dt: number, now: number) {
    this.pony.update({
      now,
      dt,
      speed: GROUND_SPEED,
      moving: true,
      waiting: false,
      // She gallops on the spot while the ground slides by, so the wind is what moves her hair.
      air: GROUND_SPEED,
      celebrating: false,
      cheering: false,
    });
    this.rider.animate(now, false);
    this.travelled += dt * GROUND_SPEED;

    // The lane's arrows and the meadow's grass slide back under the hooves.
    this.lane.offset.x = (this.travelled / (STRIP_LENGTH / 2)) % 1;
    this.grass.offset.x = (this.travelled / (MEADOW.width / MEADOW.repeat)) % 1;

    // A soft shadow that tightens as she lifts off the ground.
    const lift = Math.max(0, Math.sin(now * GALLOP * 2.4 + 1.2));
    this.shadow.scale.set(1.15 - lift * 0.08, 0.5 - lift * 0.04, 1);

    // A puff of sparkles where a hoof strikes the lane, each time she lands.
    if (this.lifted > 0.05 && lift <= 0.05) {
      this.at.set(0.15, 0.04, 0.1);
      this.sparkles.burst(this.at, SPARKLE_COLORS[1]!, 3, HOOF_BURST);
    }
    this.lifted = lift;

    // Posts drift past and wrap round, growing in and shrinking out at the strip's ends.
    const half = STRIP_LENGTH / 2;
    for (let index = 0; index < POSTS; index++) {
      const along = (index * POST_SPACING - this.travelled) % STRIP_LENGTH;
      const x = ((along + STRIP_LENGTH) % STRIP_LENGTH) - half;
      const size = Math.max(0.001, Math.min(1, (half - Math.abs(x)) / 0.8));
      this.matrix
        .makeScale(size, size, size)
        .setPosition(STRIP_CENTRE + x, 0, -STRIP_WIDTH / 2 + 0.05);
      this.poles.setMatrixAt(index, this.matrix);
      this.flags.setMatrixAt(index, this.matrix);
    }
    this.poles.instanceMatrix.needsUpdate = true;
    this.flags.instanceMatrix.needsUpdate = true;

    // The ribbon ripples, still where it leaves her and freer toward its tail.
    const positions = this.ribbon.geometry.getAttribute('position') as BufferAttribute;
    const rest = this.ribbonRest;
    for (let vertex = 0; vertex < positions.count; vertex++) {
      const x = rest[vertex * 3];
      const freedom = -x / RIBBON_LENGTH;
      const wave = Math.sin(now * 7 + x * 2.4) * 0.16 * freedom;
      const sway = Math.sin(now * 3.1 + x * 1.3) * 0.08 * freedom;
      positions.setY(vertex, rest[vertex * 3 + 1] + wave);
      positions.setZ(vertex, rest[vertex * 3 + 2] + sway);
    }
    positions.needsUpdate = true;
    this.ribbon.position.y = RIBBON_HEIGHT + lift * 0.06;

    // Sparkles shed off the ribbon drift back in the wind of her gallop and fade out.
    this.shed += dt * SHED;
    while (this.shed >= 1) {
      this.shed -= 1;
      this.colour = (this.colour + 1) % SPARKLE_COLORS.length;
      const along = 0.15 + ((this.colour * 0.37 + now * 0.61) % 1) * 0.6;
      const x = -along * RIBBON_LENGTH;
      this.at.set(
        RIBBON_START + x,
        RIBBON_HEIGHT + lift * 0.06 + (((now * 3.7) % 1) - 0.5) * BAND * 5,
        -0.25,
      );
      this.sparkles.burst(this.at, SPARKLE_COLORS[this.colour]!, 1, SHED_BURST);
    }
    this.sparkles.update(dt);
    const pool = this.sparkles.pool;
    for (let index = 0; index < pool.capacity; index++) {
      if (pool.remaining(index) > 0) pool.position[index * 3]! -= dt * GROUND_SPEED * 0.3;
    }
  }
}

/** The meadow's grass: soft stripes of green with little flowers dotted through it. */
function meadowTexture(): CanvasTexture {
  const texture = painted(256, 256, (context) => {
    context.fillStyle = '#c6ecd2';
    context.fillRect(0, 0, 256, 256);
    context.fillStyle = '#bde7c9';
    for (let row = 0; row < 256; row += 32) context.fillRect(0, row, 256, 14);
    let seed = 5;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const flowers = ['#ffffff', '#ffc4dc', '#ffe27a', '#d9c9ff'];
    for (let index = 0; index < 70; index++) {
      const x = random() * 256;
      const y = random() * 256;
      if (index % 3) {
        context.fillStyle = '#a9dcb6';
        context.fillRect(x, y, 2, 5);
        context.fillRect(x + 3, y + 1, 2, 4);
      } else {
        context.fillStyle = flowers[index % flowers.length]!;
        context.beginPath();
        context.arc(x, y, 3, 0, Math.PI * 2);
        context.fill();
      }
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(MEADOW.repeat, (MEADOW.repeat * MEADOW.depth) / MEADOW.width);
  return texture;
}

/** An alpha oval that softens the meadow's edges into the loader's colour. */
function meadowFade(): CanvasTexture {
  const texture = painted(64, 64, (context) => {
    const fade = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, '#fff');
    fade.addColorStop(0.62, '#ddd');
    fade.addColorStop(1, '#000');
    context.fillStyle = fade;
    context.fillRect(0, 0, 64, 64);
  });
  texture.colorSpace = NoColorSpace;
  return texture;
}

/** The pink lane with its white edges and arrows pointing the way she runs. */
function laneTexture(): CanvasTexture {
  const texture = painted(256, 128, (context) => {
    context.fillStyle = '#ffd9e8';
    context.fillRect(0, 0, 256, 128);
    context.fillStyle = '#ff9fc6';
    context.fillRect(0, 0, 256, 12);
    context.fillRect(0, 116, 256, 12);
    context.fillStyle = '#ffffff';
    context.fillRect(0, 12, 256, 4);
    context.fillRect(0, 112, 256, 4);
    for (const left of [40, 168]) {
      context.beginPath();
      context.moveTo(left + 48, 64);
      context.lineTo(left, 40);
      context.lineTo(left + 18, 40);
      context.lineTo(left + 66, 64);
      context.lineTo(left + 18, 88);
      context.lineTo(left, 88);
      context.closePath();
      context.fill();
    }
  });
  texture.wrapS = RepeatWrapping;
  texture.repeat.set(2, 1);
  return texture;
}

/** An alpha ramp that softens both ends of the strip, so it fades into the loader's colour. */
function endFade(): CanvasTexture {
  const texture = painted(128, 4, (context) => {
    const ramp = context.createLinearGradient(0, 0, 128, 0);
    ramp.addColorStop(0, '#000');
    ramp.addColorStop(0.22, '#fff');
    ramp.addColorStop(0.78, '#fff');
    ramp.addColorStop(1, '#000');
    context.fillStyle = ramp;
    context.fillRect(0, 0, 128, 4);
  });
  texture.colorSpace = NoColorSpace;
  return texture;
}

/** A round soft-edged spot for the shadow under the hooves. */
function softSpot(): CanvasTexture {
  return painted(64, 64, (context) => {
    const spot = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    spot.addColorStop(0, 'rgba(120, 60, 110, 0.28)');
    spot.addColorStop(1, 'rgba(120, 60, 110, 0)');
    context.fillStyle = spot;
    context.fillRect(0, 0, 64, 64);
  });
}

/**
 * Six stacked colour bands in one mesh, running back from x = 0 to -RIBBON_LENGTH and fading
 * out toward the tail through per-vertex alpha.
 */
function rainbowRibbon(): Mesh<BufferGeometry, MeshBasicMaterial> {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const columns = RIBBON_SEGMENTS + 1;
  RAINBOW.forEach((hex, band) => {
    const [r, g, b] = rgb(hex);
    const top = (RAINBOW.length / 2 - band) * BAND;
    const start = positions.length / 3;
    for (let column = 0; column < columns; column++) {
      const along = column / RIBBON_SEGMENTS;
      const x = -along * RIBBON_LENGTH;
      // Narrow where it leaves her, widest midway, and fading out at the far end.
      const swell = 0.55 + 0.45 * Math.sin(Math.min(1, along * 1.6) * (Math.PI / 2));
      const alpha = Math.min(1, (1 - along) * 1.8);
      positions.push(x, top * swell, 0, x, (top - BAND) * swell, 0);
      colors.push(r, g, b, alpha, r, g, b, alpha);
    }
    for (let column = 0; column < RIBBON_SEGMENTS; column++) {
      const a = start + column * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 4));
  geometry.setIndex(indices);
  return new Mesh(
    geometry,
    new MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      side: DoubleSide,
      depthWrite: false,
    }),
  );
}

function rgb(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  // Linear values, since vertex colours skip the sRGB decode a material colour gets.
  const linear = (channel: number) => ((channel / 255 + 0.055) / 1.055) ** 2.4;
  return [linear((value >> 16) & 255), linear((value >> 8) & 255), linear(value & 255)];
}

function painted(
  width: number,
  height: number,
  paint: (context: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context) paint(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
