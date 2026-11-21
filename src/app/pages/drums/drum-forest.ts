import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  Quaternion,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CAP_COLORS } from './drum-frame';

/** Where a spot along the path stands; the world's S curve, passed in to keep one source. */
export type PathPoint = (index: number) => { x: number; z: number };

const SPORES = 150;
const GLOWS = 36;
const SWARM = 48;

/** A soft round glow, white in the middle. */
export function glowTexture(size = 64) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  if (context) {
    const middle = size / 2;
    const glow = context.createRadialGradient(middle, middle, 0, middle, middle, middle);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.3, 'rgba(255,255,255,0.75)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, size, size);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A cheap repeatable random number in 0..1 for a seed. */
function hash(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * A tuft of grass blades and one broad fern leaf, standing at the origin. Its vertices keep their
 * height in `position.y`, which the sway shader uses to bend the tips more than the roots.
 */
function tuftShape() {
  const parts: BufferGeometry[] = [];
  for (let blade = 0; blade < 5; blade++) {
    const height = 0.38 + hash(blade + 3) * 0.3;
    const shape = new PlaneGeometry(0.07, height, 1, 3);
    const position = shape.getAttribute('position');
    for (let index = 0; index < position.count; index++) {
      const y = position.getY(index) + height / 2;
      // Taper to a point and curve the blade outward.
      position.setX(index, position.getX(index) * Math.max(0, 1 - y / height) ** 0.8);
      position.setY(index, y);
      position.setZ(index, (y / height) ** 2 * 0.1);
    }
    shape.rotateY((blade / 5) * Math.PI * 2 + hash(blade) * 0.6);
    shape.translate((hash(blade + 7) - 0.5) * 0.12, 0, (hash(blade + 9) - 0.5) * 0.12);
    parts.push(shape);
  }
  // A fern leaf: a long flattened diamond arching out to one side.
  const leaf = new PlaneGeometry(0.2, 0.55, 1, 4);
  const position = leaf.getAttribute('position');
  for (let index = 0; index < position.count; index++) {
    const y = position.getY(index) + 0.275;
    const share = y / 0.55;
    position.setX(index, position.getX(index) * Math.sin(share * Math.PI) * 1.4);
    position.setY(index, y * 0.8);
    position.setZ(index, share * share * 0.32);
  }
  leaf.rotateY(0.9);
  parts.push(leaf);
  const merged = mergeGeometries(parts.map((part) => part.toNonIndexed()))!;
  for (const part of parts) part.dispose();
  merged.computeVertexNormals();
  return merged;
}

/**
 * Bends a standard material's vertices with a breeze: the higher a vertex, the further it moves,
 * each instance a little out of step with its neighbours. Runs on the GPU, so swaying hundreds of
 * blades costs no work per frame beyond two uniforms.
 */
function swayInShader(material: MeshStandardMaterial, uniforms: Record<string, { value: number }>) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uSway;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float bend = max(position.y, 0.0);
        bend *= bend;
        #ifdef USE_INSTANCING
          float seed = instanceMatrix[3][0] * 0.8 + instanceMatrix[3][2] * 0.6;
        #else
          float seed = 0.0;
        #endif
        transformed.x += sin(uTime * 1.6 + seed) * uSway * bend;
        transformed.z += cos(uTime * 1.1 + seed * 1.3) * uSway * 0.6 * bend;`,
      );
  };
  material.customProgramCacheKey = () => 'drum-sway';
}

/**
 * The twilight forest around the drum path: two rows of pines (near and hazy far), little glowing
 * toadstools that pulse with the music, swaying grass and ferns, a soft moonlit glow on the
 * ground, spores rising and fireflies blinking, and a coloured swarm that joins when the whole
 * band plays. Everything repeated is instanced or a single `Points`; the drifting and swaying run
 * in shaders.
 */
export class DrumForest {
  private planted: InstancedMesh[] = [];
  private readonly trunkShape = new CylinderGeometry(0.18, 0.26, 2.4, 7);
  private readonly crownShape = new ConeGeometry(1.3, 3.4, 8);
  private readonly stoolCapShape = new SphereGeometry(0.16, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  private readonly stoolStemShape = new CylinderGeometry(0.035, 0.05, 1, 6);
  private readonly bushShape = new IcosahedronGeometry(0.5, 0);
  private readonly tuftShape = tuftShape();
  private readonly trunkMaterial = new MeshStandardMaterial({ color: '#2b2138', roughness: 1 });
  private readonly crownMaterial = new MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
  private readonly stoolMaterial = new MeshBasicMaterial({ color: '#ffffff' });
  private readonly stoolStemMaterial = new MeshStandardMaterial({
    color: '#cfc4dc',
    emissive: '#3c3160',
    roughness: 0.9,
  });
  private readonly bushMaterial = new MeshStandardMaterial({
    color: '#ffffff',
    roughness: 1,
    flatShading: true,
  });
  private readonly sway = { uTime: { value: 0 }, uSway: { value: 0.12 } };
  private readonly grassMaterial = new MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.9,
    side: DoubleSide,
  });
  private readonly glow: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly halo: Sprite;
  private readonly motes: Points<BufferGeometry, ShaderMaterial>;
  private readonly glowMap = glowTexture(128);
  private readonly moteMap = glowTexture(64);
  private clock = 0;

  constructor(private readonly scene: Scene) {
    swayInShader(this.grassMaterial, this.sway);
    swayInShader(this.bushMaterial, this.sway);

    // A soft pool of moonlight on the ground under the path, which lifts the mushrooms off the
    // dark and gives the clearing depth.
    this.glow = new Mesh(
      new PlaneGeometry(16, 22),
      new MeshBasicMaterial({
        color: '#6f6bd6',
        map: this.glowMap,
        transparent: true,
        opacity: 0.55,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.glow.rotation.x = -Math.PI / 2;
    this.glow.position.y = 0.03;
    this.glow.renderOrder = 1;
    // The moon's halo.
    this.halo = new Sprite(
      new SpriteMaterial({
        map: this.glowMap,
        color: '#fff0c4',
        transparent: true,
        opacity: 0.55,
        blending: AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    this.halo.scale.setScalar(22);

    this.motes = this.buildMotes();
    scene.add(this.glow, this.halo, this.motes);
  }

  /** Plants trees, toadstools and grass along a path of `count` mushrooms; drops the old ones. */
  plant(count: number, pathPoint: PathPoint) {
    for (const mesh of this.planted) {
      mesh.removeFromParent();
      mesh.dispose();
    }
    const spots = Math.max(8, count + 12);
    const trunks = new InstancedMesh(this.trunkShape, this.trunkMaterial, spots * 4);
    const crowns = new InstancedMesh(this.crownShape, this.crownMaterial, spots * 4);
    const caps = new InstancedMesh(this.stoolCapShape, this.stoolMaterial, spots * 8);
    const stems = new InstancedMesh(this.stoolStemShape, this.stoolStemMaterial, spots * 8);
    const bushes = new InstancedMesh(this.bushShape, this.bushMaterial, spots * 2);
    const tufts = new InstancedMesh(this.tuftShape, this.grassMaterial, spots * 8);
    const matrix = new Matrix4();
    const turn = new Quaternion();
    const up = new Vector3(0, 1, 0);
    const size = new Vector3();
    const where = new Vector3();
    const tone = new Color();
    const near = ['#1f3a4a', '#243154', '#2d2a58', '#1d4044'];
    const far = ['#2a2f63', '#30346e', '#283a66'];
    const grass = ['#3f7a5a', '#4b8a62', '#5a9a6a', '#3d6f63'];
    let tree = 0;
    let stool = 0;
    let bush = 0;
    let tuft = 0;
    for (let spot = -4; spot < spots - 4; spot++) {
      const p = pathPoint(spot);
      for (const side of [-1, 1]) {
        const jitter = hash(spot * 7.1 + side * 3.3);
        // A near pine and a bigger, hazier one further back.
        for (const row of [0, 1]) {
          const scale = row ? 1.3 + jitter * 0.7 : 0.8 + jitter * 0.7;
          const out = row ? 11 + hash(spot + side * 9) * 6 : 5 + jitter * 4;
          where.set(p.x + side * out, 1.2 * scale, p.z + (jitter - 0.5) * 1.6 + row * 1.2);
          turn.setFromAxisAngle(up, jitter * 6);
          size.setScalar(scale);
          trunks.setMatrixAt(tree, matrix.compose(where, turn, size));
          where.y = (2.4 + 1.6) * scale;
          crowns.setMatrixAt(tree, matrix.compose(where, turn, size));
          const shades = row ? far : near;
          crowns.setColorAt(
            tree,
            tone.set(shades[(spot + 4 + (side > 0 ? 1 : 0)) % shades.length]),
          );
          tree++;
        }
        // Glowing toadstools on thin stems, in little groups.
        for (let k = 0; k < 2; k++) {
          const off = (jitter * 2.3 + k * 1.7) % 1;
          const scale = 0.7 + off * 0.9;
          const height = 0.16 + off * 0.22;
          where.set(p.x + side * (1.8 + off * 2.2), 0, p.z + (off - 0.5) * 2.4);
          turn.setFromAxisAngle(up, off * 5);
          size.set(scale, height, scale);
          stems.setMatrixAt(stool, matrix.compose(where.setY(height / 2), turn, size));
          size.setScalar(scale);
          caps.setMatrixAt(stool, matrix.compose(where.setY(height - 0.01), turn, size));
          caps.setColorAt(stool, tone.set(CAP_COLORS[(spot + 4 + k * 2 + side + 8) % 5]));
          stool++;
          // A smaller one leaning against it.
          where.x += side * 0.18;
          where.z += 0.12;
          size.set(scale * 0.6, height * 0.6, scale * 0.6);
          stems.setMatrixAt(stool, matrix.compose(where.setY(height * 0.3), turn, size));
          size.setScalar(scale * 0.6);
          caps.setMatrixAt(stool, matrix.compose(where.setY(height * 0.6 - 0.01), turn, size));
          caps.setColorAt(stool, tone.set(CAP_COLORS[(spot + 5 + k + side + 8) % 5]));
          stool++;
        }
        // A fern bush between the toadstools and the trees.
        const bushScale = 0.7 + jitter * 0.8;
        where.set(p.x + side * (3.4 + jitter * 1.6), 0.15 * bushScale, p.z + 0.8 - jitter);
        size.set(bushScale * 1.1, bushScale * 1.15, bushScale);
        turn.setFromAxisAngle(up, jitter * 4);
        bushes.setMatrixAt(bush, matrix.compose(where, turn, size));
        bushes.setColorAt(bush, tone.set(grass[(spot + 8 + side) % 4]).multiplyScalar(0.75));
        bush++;
        // Grass tufts close to the path.
        for (let k = 0; k < 4; k++) {
          const r = hash(spot * 3.7 + side * 1.9 + k * 5.3);
          where.set(p.x + side * (1.3 + r * 3), 0, p.z + (k - 1.5) * 0.7 + (r - 0.5) * 0.4);
          turn.setFromAxisAngle(up, r * 6.28);
          size.setScalar(0.8 + r * 0.9);
          tufts.setMatrixAt(tuft, matrix.compose(where, turn, size));
          tufts.setColorAt(tuft, tone.set(grass[(k + spot + 8) % 4]));
          tuft++;
        }
      }
    }
    trunks.count = crowns.count = tree;
    caps.count = stems.count = stool;
    bushes.count = bush;
    tufts.count = tuft;
    this.planted = [trunks, crowns, stems, caps, bushes, tufts];
    this.scene.add(...this.planted);
  }

  /**
   * Moves the forest on. `focus` is where the camera looks, `pulse` the beat (1 on it, fading),
   * `full` how much of the whole band plays (0..1), `party` 0..1 during the finale.
   */
  update(
    dt: number,
    focus: Vector3,
    moon: Vector3,
    pulse: number,
    full: number,
    party: number,
    calm: boolean,
  ) {
    if (!calm) this.clock += dt;
    this.sway.uTime.value = this.clock;
    this.sway.uSway.value = calm ? 0 : 0.1 + pulse * 0.05 + party * 0.06;
    this.stoolMaterial.color.setScalar(0.62 + pulse * 0.55 + full * 0.15);
    this.glow.position.set(focus.x, 0.03, focus.z - 2);
    this.glow.material.opacity = 0.45 + pulse * 0.12 + full * 0.2 + party * 0.2;
    this.halo.position.copy(moon);
    const uniforms = this.motes.material.uniforms;
    uniforms['uTime']!.value = this.clock;
    uniforms['uPulse']!.value = pulse;
    uniforms['uFull']!.value = Math.max(full, party);
    this.motes.position.set(focus.x, 0, focus.z);
  }

  /** Device pixels per world unit at one unit from the camera, for the point sizes. */
  setScale(scale: number) {
    this.motes.material.uniforms['uScale']!.value = scale;
  }

  private buildMotes() {
    const total = SPORES + GLOWS + SWARM;
    const position = new Float32Array(total * 3);
    const seed = new Float32Array(total * 3);
    const color = new Float32Array(total * 3);
    const tint = new Color();
    for (let index = 0; index < total; index++) {
      const kind = index < SPORES ? 0 : index < SPORES + GLOWS ? 1 : 2;
      const r = (k: number) => hash(index * 3.17 + k * 11.3);
      if (kind === 0) {
        position.set([(r(1) - 0.5) * 20, r(2) * 7, -16 + r(3) * 22], index * 3);
        tint.set('#d6f7c4');
      } else if (kind === 1) {
        // Fireflies keep to the sides of the path, low over the toadstools.
        const side = r(1) < 0.5 ? -1 : 1;
        position.set([side * (1.6 + r(2) * 5), 0.3 + r(3) * 2.2, -18 + r(4) * 24], index * 3);
        tint.set(r(5) < 0.7 ? '#e8ff8a' : '#ffd36b');
      } else {
        position.set([0, 1.6 + (index % 4) * 0.6, 0], index * 3);
        tint.set(CAP_COLORS[index % CAP_COLORS.length]);
      }
      seed.set([kind, 0.15 + r(6) * 0.35, r(7) * 6.28], index * 3);
      color.set([tint.r, tint.g, tint.b], index * 3);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    geometry.setAttribute('seed', new BufferAttribute(seed, 3));
    geometry.setAttribute('color', new BufferAttribute(color, 3));
    const material = new ShaderMaterial({
      uniforms: {
        map: { value: this.moteMap },
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uFull: { value: 0 },
        uScale: { value: 500 },
      },
      vertexShader: `
        attribute vec3 seed;
        attribute vec3 color;
        uniform float uTime;
        uniform float uPulse;
        uniform float uFull;
        uniform float uScale;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float kind = seed.x;
          float speed = seed.y;
          float phase = seed.z;
          float size;
          float alpha;
          if (kind < 0.5) {
            // Spores rise slowly and start again at the bottom.
            p.y = mod(p.y + uTime * speed, 7.0);
            p.x += sin(uTime * 0.7 + phase) * 0.3;
            size = 0.11;
            alpha = 0.7 * smoothstep(0.0, 1.0, p.y) * (1.0 - smoothstep(6.0, 7.0, p.y));
          } else if (kind < 1.5) {
            // Fireflies wander and blink, a little brighter on the beat.
            p += vec3(sin(uTime * speed * 1.4 + phase), sin(uTime * 0.9 + phase * 2.0) * 0.35,
              cos(uTime * speed * 1.1 + phase)) * 0.7;
            float blink = pow(max(0.0, sin(uTime * (0.8 + speed * 2.0) + phase * 3.0)), 3.0);
            size = 0.2 + uPulse * 0.05;
            alpha = 0.25 + 0.75 * blink + uPulse * 0.25;
          } else {
            // The band's swarm circles Pom once the whole band plays.
            float angle = phase * 3.0 + uTime * (0.6 + speed);
            float radius = 1.6 + mod(phase * 7.0, 3.0);
            p = vec3(cos(angle) * radius, p.y + sin(uTime * 2.0 + phase) * 0.3,
              sin(angle) * radius - 1.5);
            size = 0.3;
            alpha = uFull;
          }
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = alpha > 0.01 ? size * uScale / -mv.z : 0.0;
          gl_Position = projectionMatrix * mv;
          vColor = color;
          vAlpha = clamp(alpha, 0.0, 1.0);
        }`,
      fragmentShader: `
        uniform sampler2D map;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 texel = texture2D(map, gl_PointCoord);
          gl_FragColor = vec4(vColor * texel.rgb, texel.a * vAlpha);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const motes = new Points(geometry, material);
    motes.frustumCulled = false;
    return motes;
  }

  dispose() {
    for (const mesh of this.planted) {
      mesh.removeFromParent();
      mesh.dispose();
    }
    for (const geometry of [
      this.trunkShape,
      this.crownShape,
      this.stoolCapShape,
      this.stoolStemShape,
      this.bushShape,
      this.tuftShape,
      this.glow.geometry,
      this.motes.geometry,
    ])
      geometry.dispose();
    for (const material of [
      this.trunkMaterial,
      this.crownMaterial,
      this.stoolMaterial,
      this.stoolStemMaterial,
      this.bushMaterial,
      this.grassMaterial,
      this.glow.material,
      this.halo.material,
      this.motes.material,
    ])
      material.dispose();
    this.glowMap.dispose();
    this.moteMap.dispose();
    this.glow.removeFromParent();
    this.halo.removeFromParent();
    this.motes.removeFromParent();
  }
}
