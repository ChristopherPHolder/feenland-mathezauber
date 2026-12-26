import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  FrontSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshMatcapMaterial,
  MeshStandardMaterial,
  MirroredRepeatWrapping,
  PlaneGeometry,
  Shape,
  ExtrudeGeometry,
  Sprite,
  SpriteMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import { disposeTree } from '../../shared/three/stage';
import { paintPane } from './glass-room';
import type { PictureThing, SolidPicture } from './solid-picture';
import { FLATS, isSolid, printPoints, SOLIDS, type ThingId } from './solid-shapes';
import { SOLID_FOV } from './solid-view';

/** The eye is this far from the plane everything stands on. */
export const SOLID_DISTANCE = 12;
/** World units the stage is high, at that plane. */
const TALL = 2 * SOLID_DISTANCE * Math.tan((SOLID_FOV * Math.PI) / 360);
const GLASS = new Color('#a9dcff');
const GLOW = new Color('#ffc23d');
const EDGE = new Color('#f2faff');
const EDGE_WIDTH = 0.016;

/** The tint of round glass; gold when it glows. */
const ROUND = new Color('#a5c8ff');
const ROUND_GLOW = new Color('#ffcf66').multiplyScalar(1.9);

/** Flat faces take the workshop's light; round glass carries its own, or it would look like a disc. */
type Glass = MeshStandardMaterial | MeshMatcapMaterial;

/** One thing's meshes, and the materials that change. */
interface Model {
  readonly id: ThingId;
  readonly root: Group;
  readonly faces: readonly { back: Glass; front: Glass }[];
  readonly edges: readonly { mesh: Mesh; material: MeshBasicMaterial }[];
  readonly corners: readonly { mesh: Mesh; material: MeshBasicMaterial }[];
}

/**
 * The solids in glass, for the 3D world: drawn from the same picture as the flat scene, pixel for
 * pixel, so the buttons over them fit both. `place` is called once per frame and only moves and
 * colours what is there; a solid is built when it first shows.
 */
export class SolidModels {
  readonly root = new Group();
  private readonly models = new Map<string, Model>();
  private readonly shelf: Mesh;
  private readonly halo: Sprite;
  private readonly tube = new CylinderGeometry(1, 1, 1, 10);
  private readonly ball = new SphereGeometry(1, 18, 14);
  private readonly roundLight = roundGlass();

  constructor() {
    this.shelf = new Mesh(
      new BoxGeometry(1, 0.12, 0.9),
      new MeshStandardMaterial({ color: '#a8794c', roughness: 0.8 }),
    );
    const texture = new CanvasTexture(softLight());
    texture.colorSpace = SRGBColorSpace;
    this.halo = new Sprite(
      new SpriteMaterial({
        map: texture,
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.halo.renderOrder = -1;
    this.root.add(backdrop(), this.shelf, this.halo);
  }

  /** Puts everything where the picture has it. */
  place(picture: SolidPicture) {
    const unit = TALL / picture.height;
    const x = (px: number) => (px - picture.lens.x) * unit;
    const y = (py: number) => (picture.lens.y - py) * unit;
    const keys = new Set(picture.things.map((thing) => thing.key));
    for (const [key, model] of this.models)
      if (!keys.has(key)) {
        this.root.remove(model.root);
        this.drop(model);
        this.models.delete(key);
      }
    let bright: PictureThing | null = null;
    for (const thing of picture.things) {
      let model = this.models.get(thing.key);
      if (model?.id !== thing.id) {
        if (model) {
          this.root.remove(model.root);
          this.drop(model);
        }
        model = this.build(thing.id);
        this.models.set(thing.key, model);
        this.root.add(model.root);
      }
      const { at } = thing;
      model.root.position.set(x(at.x), y(at.y), 0);
      model.root.scale.setScalar(Math.max(0.001, at.size * unit));
      model.root.rotation.set(at.pitch, at.yaw, 0);
      this.paint(model, thing);
      if (thing.glow > 0.05 && (!bright || thing.glow * at.size > bright.glow * bright.at.size))
        bright = thing;
    }
    const halo = this.halo.material;
    halo.opacity = bright ? bright.glow * 0.75 : 0;
    this.halo.visible = !!bright;
    if (bright) {
      this.halo.position.set(x(bright.at.x), y(bright.at.y), -1.2);
      this.halo.scale.setScalar(bright.at.size * unit * 3.6);
    }
    const { board } = picture;
    this.shelf.visible = !!board;
    if (board) {
      this.shelf.scale.x = (board.right - board.left) * unit + 0.2;
      this.shelf.position.set(x((board.left + board.right) / 2), y(board.y) - 0.06, -0.1);
    }
  }

  private paint(model: Model, thing: PictureThing) {
    const lit = (kind: string, index: number) =>
      thing.lit?.kind === kind && thing.lit.parts.includes(index);
    model.faces.forEach(({ back, front }, index) => {
      const on = lit('face', index);
      const warm = Math.max(on ? 1 : 0, thing.glow * 0.75);
      for (const material of [back, front]) {
        if (material instanceof MeshMatcapMaterial) {
          material.color.copy(ROUND).lerp(ROUND_GLOW, warm);
          continue;
        }
        material.color.copy(GLASS).lerp(GLOW, warm);
        material.emissive.copy(GLASS).lerp(GLOW, warm);
        material.emissiveIntensity = 0.12 + warm * 0.45;
      }
      const flat = !isSolid(model.id);
      if (flat && front instanceof MeshStandardMaterial) {
        front.color.set('#ff9dbb').lerp(GLOW, warm * 0.6);
        front.emissive.set('#e0608a').lerp(GLOW, warm);
      }
      if (front instanceof MeshMatcapMaterial) {
        front.opacity = (0.72 + thing.glow * 0.15) * thing.shown;
        back.opacity = 0.25 * thing.shown;
        return;
      }
      front.opacity = (flat ? 0.94 : on ? 0.82 : 0.34 + thing.glow * 0.2) * thing.shown;
      back.opacity = (on ? 0.7 : 0.3) * thing.shown;
    });
    model.edges.forEach(({ mesh, material }, index) => {
      const on = lit('edge', index);
      material.color.copy(on ? GLOW : EDGE).lerp(GLOW, on ? 0 : thing.glow * 0.4);
      material.opacity = thing.shown * (on ? 1 : 0.92);
      const wide = on ? EDGE_WIDTH * 2.6 : EDGE_WIDTH;
      mesh.scale.x = mesh.scale.z = wide;
    });
    model.corners.forEach(({ mesh, material }, index) => {
      const on = lit('corner', index);
      material.color.copy(on ? GLOW : EDGE);
      material.opacity = thing.shown;
      mesh.scale.setScalar(on ? 0.062 : EDGE_WIDTH);
    });
  }

  private build(id: ThingId): Model {
    const root = new Group();
    const faces: { back: Glass; front: Glass }[] = [];
    const edges: { mesh: Mesh; material: MeshBasicMaterial }[] = [];
    const corners: { mesh: Mesh; material: MeshBasicMaterial }[] = [];
    // Glass from both sides: first its far wall, then its near one.
    const pane = (geometry: BufferGeometry, curved = false) => {
      const make = (side: typeof FrontSide | typeof BackSide, order: number) => {
        const look = { transparent: true, depthWrite: false, side } as const;
        const material = curved
          ? new MeshMatcapMaterial({ ...look, matcap: this.roundLight })
          : new MeshStandardMaterial({ ...look, roughness: 0.12, metalness: 0.05 });
        const mesh = new Mesh(geometry, material);
        mesh.renderOrder = order;
        root.add(mesh);
        return material;
      };
      faces.push({ back: make(BackSide, 1), front: make(FrontSide, 3) });
    };
    const line = () => new MeshBasicMaterial({ transparent: true });
    if (!isSolid(id)) {
      // As thin as a sheet of glass, but not nothing: it must show when it sways.
      const points = printPoints(FLATS[id], 48);
      const shape = new Shape();
      points.forEach(([px, py], index) => (index ? shape.lineTo(px, py) : shape.moveTo(px, py)));
      shape.closePath();
      const sheet = new ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false });
      sheet.translate(0, 0, -0.01);
      pane(sheet);
      for (let i = 0; i < points.length; i++) {
        const [a, b] = [points[i]!, points[(i + 1) % points.length]!];
        edges.push(this.rod(root, new Vector3(a[0], a[1], 0), new Vector3(b[0], b[1], 0), line()));
      }
      return { id, root, faces, edges, corners };
    }
    const { body, round } = SOLIDS[id];
    if (body) {
      for (const face of body.faces) {
        const points = face.map((corner) => body.corners[corner]!);
        const flat: number[] = [];
        for (let i = 1; i + 1 < points.length; i++)
          flat.push(...points[0]!, ...points[i]!, ...points[i + 1]!);
        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new Float32BufferAttribute(flat, 3));
        geometry.computeVertexNormals();
        pane(geometry);
      }
      for (const [a, b] of body.edges)
        edges.push(
          this.rod(
            root,
            new Vector3(...body.corners[a]!),
            new Vector3(...body.corners[b]!),
            line(),
          ),
        );
      for (const corner of body.corners) {
        const material = line();
        const mesh = new Mesh(this.ball, material);
        mesh.position.set(...corner);
        mesh.renderOrder = 2;
        root.add(mesh);
        corners.push({ mesh, material });
      }
      return { id, root, faces, edges, corners };
    }
    const { kind, r, h } = round!;
    pane(
      kind === 'sphere'
        ? new SphereGeometry(r, 48, 32)
        : kind === 'cone'
          ? new ConeGeometry(r, h, 56)
          : new CylinderGeometry(r, r, h, 56),
      true,
    );
    // Rims are drawn like edges but never counted, so they never light up on their own. The ball
    // gets its equator, as school books draw it.
    const rims = kind === 'sphere' ? [0] : kind === 'cone' ? [-h / 2] : [-h / 2, h / 2];
    for (const at of rims) {
      const thin = kind === 'sphere' ? 0.5 : 1;
      const material = new MeshBasicMaterial({
        color: EDGE,
        transparent: true,
        opacity: thin === 1 ? 0.95 : 0.6,
      });
      const rim = new Mesh(new TorusGeometry(r, EDGE_WIDTH * thin, 8, 64), material);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = at;
      rim.renderOrder = 2;
      root.add(rim);
    }
    return { id, root, faces, edges, corners };
  }

  /** A thin glass rod between two points. */
  private rod(root: Group, a: Vector3, b: Vector3, material: MeshBasicMaterial) {
    const mesh = new Mesh(this.tube, material);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    const along = b.clone().sub(a);
    mesh.scale.set(EDGE_WIDTH, along.length(), EDGE_WIDTH);
    mesh.quaternion.setFromUnitVectors(UP, along.normalize());
    mesh.renderOrder = 2;
    root.add(mesh);
    return { mesh, material };
  }

  /** Frees a solid that left the stage; the rods and balls are shared and stay. */
  private drop(model: Model) {
    model.root.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      if (object.geometry !== this.tube && object.geometry !== this.ball) object.geometry.dispose();
      (object.material as MeshBasicMaterial).dispose();
    });
  }

  dispose() {
    this.tube.dispose();
    this.ball.dispose();
    this.roundLight.dispose();
    disposeTree(this.root);
  }
}

const UP = new Vector3(0, 1, 0);

/** How round glass catches the light, without a colour of its own: pale at its rim, deep in the middle, a window's gleam. */
function roundGlass(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d');
  if (c) {
    const body = c.createRadialGradient(104, 92, 12, 128, 128, 128);
    body.addColorStop(0, '#dfe9f2');
    body.addColorStop(0.45, '#a9b6c6');
    body.addColorStop(0.8, '#7f8a9c');
    body.addColorStop(0.93, '#d6e2ee');
    body.addColorStop(1, '#ffffff');
    c.fillStyle = body;
    c.fillRect(0, 0, 256, 256);
    const gleam = c.createRadialGradient(84, 74, 2, 84, 74, 30);
    gleam.addColorStop(0, '#ffffff');
    gleam.addColorStop(0.5, '#ffffffd0');
    gleam.addColorStop(1, '#ffffff00');
    c.fillStyle = gleam;
    c.fillRect(0, 0, 256, 256);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function softLight(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d');
  if (!c) return canvas;
  const light = c.createRadialGradient(64, 64, 4, 64, 64, 64);
  light.addColorStop(0, '#ffe9a8');
  light.addColorStop(0.45, '#ffc23d66');
  light.addColorStop(1, '#ffc23d00');
  c.fillStyle = light;
  c.fillRect(0, 0, 128, 128);
  return canvas;
}

/** The workshop at dusk: the glass must be the brightest thing in the room. */
function backdrop(): Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const c = canvas.getContext('2d');
  if (c) paintDusk(c, 1024);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  // Mirrored once on either side: behind a wide page the room goes on there.
  texture.wrapS = MirroredRepeatWrapping;
  texture.repeat.x = 3;
  texture.offset.x = -1;
  const mesh = new Mesh(new PlaneGeometry(51, 17), new MeshBasicMaterial({ map: texture }));
  mesh.position.z = -8;
  mesh.renderOrder = -2;
  return mesh;
}

/** One leaning window of the sun's light, blown up from a few pixels so that its colours run. */
function paintSun(c: CanvasRenderingContext2D, x: number, y: number, size: number) {
  c.save();
  c.globalAlpha = 0.42;
  c.imageSmoothingQuality = 'high';
  c.transform(1, 0, -0.34, 1, x, y);
  c.drawImage(paintPane(), 0, 0, size * 0.14, size * 0.36);
  c.restore();
}

function paintDusk(c: CanvasRenderingContext2D, size: number) {
  // The same plum stones as the workshop's wall, in the shade.
  const course = size / 16;
  for (let r = 0; r < 16; r++)
    for (let n = -1; n < 8; n++) {
      c.fillStyle = ['#443681', '#40327a', '#483a87'][(r * 2 + n + 3) % 3];
      c.beginPath();
      c.roundRect(
        n * course * 2 + (r % 2) * course + 1.5,
        r * course + 1.5,
        course * 2 - 3,
        course - 3,
        5,
      );
      c.fill();
    }
  c.globalCompositeOperation = 'destination-over';
  c.fillStyle = '#352a66';
  c.fillRect(0, 0, size, size);
  c.globalCompositeOperation = 'source-over';
  const wall = c.createLinearGradient(0, 0, 0, size);
  wall.addColorStop(0, '#1d1740b0');
  wall.addColorStop(0.55, '#1d174000');
  c.fillStyle = wall;
  c.fillRect(0, 0, size, size);
  // Sun through stained glass falls across it, left and right of the bench.
  c.globalCompositeOperation = 'lighter';
  for (const [x, y] of [
    [0.2, 0.36],
    [0.7, 0.3],
  ])
    paintSun(c, x * size, y * size, size);
  c.globalCompositeOperation = 'source-over';
  const mid = size / 2;
  // Coloured lights far behind, out of focus: the workshop's lamps and panes in the dark.
  const panes = ['#ff8fa3', '#ffd08a', '#8fd0ff', '#9be3a8', '#c9adff'];
  for (let i = 0; i < 46; i++) {
    // The golden angle spreads them evenly without a grid; the middle stays free for the glass.
    const far = 0.16 + 0.34 * Math.sqrt((i + 0.5) / 46);
    const angle = i * 2.39996;
    const [x, y] = [mid + Math.cos(angle) * far * size, mid + Math.sin(angle) * far * size];
    const r = 7 + ((i * 7) % 13);
    const glow = c.createRadialGradient(x, y, r * 0.2, x, y, r);
    const colour = panes[i % panes.length]!;
    glow.addColorStop(0, `${colour}66`);
    glow.addColorStop(0.75, `${colour}40`);
    glow.addColorStop(1, `${colour}00`);
    c.fillStyle = glow;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // The light over the bench.
  const light = c.createRadialGradient(mid, mid, 10, mid, mid, size * 0.3);
  light.addColorStop(0, '#8d82dcb0');
  light.addColorStop(1, '#8d82dc00');
  c.fillStyle = light;
  c.fillRect(0, 0, size, size);
}
