import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  RepeatWrapping,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
} from 'three';
import { mergeStatic } from './potion-merge';

/** Where the back wall stands. */
const WALL_Z = -5.2;
const MOTES = 70;
/** The box the motes drift in. */
const MOTE_BOX = { x: 7, y0: 0.3, y1: 5.5, z0: -4.5, z1: 2.5 } as const;

/** One candle: where it stands and how tall it is. */
const CANDLES: readonly (readonly [number, number, number, number])[] = [
  [2.55, 0, -1.7, 0.55],
  [2.85, 0, -1.45, 0.38],
  [-5.4, 2.62, WALL_Z + 0.35, 0.45],
  [6.2, 2.62, WALL_Z + 0.35, 0.5],
];

/**
 * The workshop round the cauldron: a stone back wall with a round moon window, wall shelves
 * of jars and books that give the room depth, a rug, candles whose light flickers, and dust
 * motes drifting in the glow. Repeated things are instanced; the motes are one `Points`.
 * Under calm motion the candles burn steadily and the motes hold still.
 */
export class Workshop {
  readonly group = new Group();
  readonly candleLight = new PointLight('#ffb15e', 7, 9, 1.6);
  private readonly flames: Sprite[] = [];
  private readonly motes: Points<BufferGeometry, PointsMaterial>;
  private readonly motePositions: Float32Array;
  private readonly moteSpeed = new Float32Array(MOTES);

  constructor() {
    // The floor and a round rug under the cauldron and shelf.
    const floor = new Mesh(
      new PlaneGeometry(70, 40),
      new MeshLambertMaterial({ color: '#33296f' }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -0.001, 0);
    floor.receiveShadow = true;
    const rug = new Mesh(
      new CircleGeometry(4.6, 64),
      new MeshLambertMaterial({ map: rugTexture() }),
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.005, 0.5);
    rug.scale.set(1.35, 1, 1);
    rug.receiveShadow = true;

    // The back wall of soft stone blocks.
    const stones = wallTexture();
    stones.wrapS = stones.wrapT = RepeatWrapping;
    stones.repeat.set(14, 5);
    const wall = new Mesh(
      new PlaneGeometry(70, 25),
      new MeshLambertMaterial({ color: '#8f80d6', map: stones }),
    );
    wall.position.set(0, 12, WALL_Z);
    wall.receiveShadow = true;
    this.group.add(floor, rug, wall);

    this.buildWindow();
    this.buildShelves();
    this.buildCandles();

    // Dust motes in the warm air.
    this.motePositions = new Float32Array(MOTES * 3);
    for (let i = 0; i < MOTES; i++) {
      this.motePositions[i * 3] = (Math.random() * 2 - 1) * MOTE_BOX.x;
      this.motePositions[i * 3 + 1] = MOTE_BOX.y0 + Math.random() * (MOTE_BOX.y1 - MOTE_BOX.y0);
      this.motePositions[i * 3 + 2] = MOTE_BOX.z0 + Math.random() * (MOTE_BOX.z1 - MOTE_BOX.z0);
      this.moteSpeed[i] = 0.08 + Math.random() * 0.15;
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      'position',
      new BufferAttribute(this.motePositions, 3).setUsage(DynamicDrawUsage),
    );
    this.motes = new Points(
      geometry,
      new PointsMaterial({
        color: '#ffe6a3',
        size: 0.075,
        map: dotTexture(),
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    this.motes.frustumCulled = false;
    this.group.add(this.motes);
  }

  update(dt: number, t: number, calm: boolean) {
    // Candle light breathes with two out-of-step flickers.
    const flicker = calm ? 0 : Math.sin(t * 9.3) * 0.5 + Math.sin(t * 23.1 + 1.3) * 0.3;
    this.candleLight.intensity = 7 + flicker * 1.4;
    this.flames.forEach((flame, index) => {
      const lick = calm ? 0 : Math.sin(t * (10 + index * 1.7) + index) * 0.12;
      const base = flame.userData['size'] as number;
      flame.scale.set(base * (1 - lick * 0.5), base * 1.7 * (1 + lick), 1);
    });
    if (calm) return;
    const p = this.motePositions;
    for (let i = 0; i < MOTES; i++) {
      const k = i * 3;
      p[k] += Math.sin(t * 0.7 + i) * 0.12 * dt;
      p[k + 1] += this.moteSpeed[i]! * dt;
      p[k + 2] += Math.cos(t * 0.5 + i * 1.3) * 0.08 * dt;
      if (p[k + 1]! > MOTE_BOX.y1) p[k + 1] = MOTE_BOX.y0;
    }
    this.motes.geometry.attributes['position']!.needsUpdate = true;
  }

  /** A round window high in the wall, a full moon glowing in a night sky. */
  private buildWindow() {
    const pane = new Group();
    pane.position.set(3.6, 4.4, WALL_Z + 0.02);
    const sky = new Mesh(new CircleGeometry(1, 40), new MeshBasicMaterial({ color: '#2b3a86' }));
    const moon = new Mesh(
      new CircleGeometry(0.32, 32),
      new MeshBasicMaterial({ color: '#fff3c4' }),
    );
    moon.position.set(0.3, 0.28, 0.01);
    const halo = new Mesh(
      new CircleGeometry(0.62, 32),
      new MeshBasicMaterial({
        color: '#6f7fd8',
        transparent: true,
        opacity: 0.45,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.position.set(0.3, 0.28, 0.005);
    const stone = new MeshStandardMaterial({ color: '#6c5ea8', roughness: 0.9 });
    const frame = new Mesh(new TorusGeometry(1, 0.12, 10, 40), stone);
    const bar = new BoxGeometry(2, 0.07, 0.06);
    const across = new Mesh(bar, stone);
    const down = new Mesh(bar, stone);
    down.rotation.z = Math.PI / 2;
    across.position.z = down.position.z = 0.03;
    pane.add(sky, halo, moon, frame, across, down);
    mergeStatic(pane);
    this.group.add(pane);
  }

  /** Two shelves on each side of the wall, filled with jars and books. */
  private buildShelves() {
    const wood = new MeshStandardMaterial({ color: '#7b4a26', roughness: 0.8 });
    const spots: [number, number][] = [
      [-5.6, 2.5],
      [-5.9, 4.1],
      [6.0, 2.5],
      [5.7, 4.1],
      // Further out, for wide screens.
      [-10.2, 1.7],
      [-9.8, 3.4],
      [10.0, 1.7],
      [10.4, 3.4],
    ];
    const plank = new InstancedMesh(new BoxGeometry(3.4, 0.14, 0.75), wood, spots.length);
    const bracket = new InstancedMesh(new BoxGeometry(0.1, 0.45, 0.5), wood, spots.length * 2);
    const m = new Matrix4();
    spots.forEach(([x, y], i) => {
      plank.setMatrixAt(i, m.makeTranslation(x, y, WALL_Z + 0.38));
      bracket.setMatrixAt(i * 2, m.makeTranslation(x - 1.3, y - 0.28, WALL_Z + 0.25));
      bracket.setMatrixAt(i * 2 + 1, m.makeTranslation(x + 1.3, y - 0.28, WALL_Z + 0.25));
    });
    plank.castShadow = plank.receiveShadow = true;

    // Jars: a round belly and a short neck, in glowing potion colours.
    const jarShape = [
      [0, 0],
      [0.2, 0.02],
      [0.26, 0.15],
      [0.24, 0.35],
      [0.11, 0.45],
      [0.11, 0.55],
    ].map(([x, y]) => new Vector2(x, y));
    const colours = ['#ff8fb8', '#7fd1ff', '#9be38a', '#ffcf6b', '#c59bff', '#6fe0d2', '#ff9f7a'];
    const jars: [number, number, number][] = [];
    const books: [number, number, number, number][] = [];
    spots.forEach(([x, y], s) => {
      const top = y + 0.07;
      const count = 3 + (s % 2);
      for (let j = 0; j < count; j++)
        jars.push([x - 1.25 + j * 0.62 + (s % 2) * 0.2, top, 0.8 + ((j + s) % 3) * 0.22]);
      for (let b = 0; b < 4; b++)
        books.push([x + 0.95 + b * 0.15, top, s * 4 + b, 0.45 + ((b * 7 + s) % 4) * 0.08]);
    });
    const jarMesh = new InstancedMesh(
      new LatheGeometry(jarShape, 14),
      new MeshStandardMaterial({
        roughness: 0.25,
        emissive: '#2a1650',
        transparent: true,
        opacity: 0.9,
      }),
      jars.length,
    );
    const corks = new InstancedMesh(
      new CylinderGeometry(0.12, 0.1, 0.1, 10),
      new MeshStandardMaterial({ color: '#c49a6c', roughness: 0.9 }),
      jars.length,
    );
    const tint = new Color();
    jars.forEach(([x, y, scale], i) => {
      m.makeScale(scale, scale, scale).setPosition(x, y, WALL_Z + 0.4);
      jarMesh.setMatrixAt(i, m);
      jarMesh.setColorAt(i, tint.set(colours[i % colours.length]!));
      m.makeScale(scale, scale, scale).setPosition(x, y + 0.58 * scale, WALL_Z + 0.4);
      corks.setMatrixAt(i, m);
    });
    const bookMesh = new InstancedMesh(
      new BoxGeometry(0.13, 1, 0.5),
      new MeshStandardMaterial({ roughness: 0.8 }),
      books.length,
    );
    const covers = ['#c0392b', '#2e86c1', '#27ae60', '#8e44ad', '#d68910'];
    books.forEach(([x, y, k, h], i) => {
      m.makeScale(1, h, 1).setPosition(x, y + h / 2, WALL_Z + 0.42);
      if (i % 4 === 3) m.multiply(new Matrix4().makeRotationZ(0.25));
      bookMesh.setMatrixAt(i, m);
      bookMesh.setColorAt(i, tint.set(covers[k % covers.length]!));
    });
    this.group.add(plank, bracket, jarMesh, corks, bookMesh);
  }

  /** Candles: wax sticks with glowing flames and one warm light that flickers. */
  private buildCandles() {
    const wax = new InstancedMesh(
      new CylinderGeometry(0.09, 0.1, 1, 12),
      new MeshStandardMaterial({ color: '#fff1d6', roughness: 0.6, emissive: '#5a3a10' }),
      CANDLES.length,
    );
    const flameMaterial = new SpriteMaterial({
      map: flameTexture(),
      blending: AdditiveBlending,
      depthWrite: false,
      transparent: true,
    });
    const m = new Matrix4();
    CANDLES.forEach(([x, y, z, height], i) => {
      wax.setMatrixAt(i, m.makeScale(1, height, 1).setPosition(x, y + height / 2, z));
      const flame = new Sprite(flameMaterial);
      const size = i < 2 ? 0.22 : 0.19;
      flame.userData['size'] = size;
      flame.scale.set(size, size * 1.7, 1);
      flame.position.set(x, y + height + 0.14, z);
      this.flames.push(flame);
      this.group.add(flame);
    });
    wax.castShadow = true;
    // One light for the pair of candles beside the cauldron.
    this.candleLight.position.set(2.7, 0.9, -1.55);
    this.group.add(wax, this.candleLight);
  }
}

function canvasTexture(size: number, draw: (c: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  if (c) draw(c);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Rounded stone blocks with soft mortar lines. */
function wallTexture() {
  return canvasTexture(128, (c) => {
    c.fillStyle = '#5e4fa8';
    c.fillRect(0, 0, 128, 128);
    for (let row = 0; row < 4; row++) {
      for (let col = -1; col < 3; col++) {
        const x = col * 64 + (row % 2) * 32;
        const shade = 92 + ((row * 3 + col * 5 + 8) % 4) * 6;
        c.fillStyle = `rgb(${shade - 8}, ${shade - 16}, ${shade + 60})`;
        c.beginPath();
        c.roundRect(x + 3, row * 32 + 3, 58, 26, 7);
        c.fill();
      }
    }
  });
}

/** A round rug with a border of little stars. */
function rugTexture() {
  return canvasTexture(256, (c) => {
    c.fillStyle = '#4a3a95';
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = '#7a63c9';
    c.lineWidth = 10;
    c.beginPath();
    c.arc(128, 128, 112, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#5d4bb0';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(128, 128, 92, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#e6c46a';
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      c.beginPath();
      c.arc(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102, 3.5, 0, Math.PI * 2);
      c.fill();
    }
  });
}

/** A teardrop flame: white-hot core, orange edge. */
function flameTexture() {
  return canvasTexture(64, (c) => {
    const glow = c.createRadialGradient(32, 40, 0, 32, 36, 30);
    glow.addColorStop(0, 'rgba(255,255,230,1)');
    glow.addColorStop(0.3, 'rgba(255,214,90,0.95)');
    glow.addColorStop(0.65, 'rgba(255,128,30,0.5)');
    glow.addColorStop(1, 'rgba(255,90,0,0)');
    c.fillStyle = glow;
    c.beginPath();
    c.moveTo(32, 2);
    c.quadraticCurveTo(58, 40, 32, 62);
    c.quadraticCurveTo(6, 40, 32, 2);
    c.fill();
  });
}

/** A soft round dot. */
function dotTexture() {
  return canvasTexture(32, (c) => {
    const glow = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, 32, 32);
  });
}
