import {
  Color,
  DataTexture,
  LinearFilter,
  Mesh,
  PlaneGeometry,
  RedFormat,
  ShaderMaterial,
  Vector4,
} from 'three';
import { type Island, reach } from './island';
import type { MapBounds } from './map-view';

/** The sandy beach reaches this much further out than an island's own edge. */
export const BEACH = 1.13;
const SIZE = 256;
/** Distances from the shore the texture can tell apart, in world units. */
const NEAR = -1;
const FAR = 7;
const MARGIN = 14;

/** How far every point of the sea is from the nearest beach, as a small texture. */
function shoreTexture(islands: readonly Island[], area: Vector4): DataTexture {
  const data = new Uint8Array(SIZE * SIZE).fill(255);
  for (const island of islands) {
    const small = Math.min(island.rx, island.rz);
    // Only the texels round this island can be nearer than FAR to it.
    const outX = island.rx * BEACH * 1.1 + FAR * (island.rx / small);
    const outZ = island.rz * BEACH * 1.1 + FAR * (island.rz / small);
    const column = (x: number) => Math.floor(((x - area.x) / area.z) * SIZE);
    const row = (z: number) => Math.floor(((z - area.y) / area.w) * SIZE);
    for (
      let r = Math.max(0, row(island.z - outZ));
      r <= Math.min(SIZE - 1, row(island.z + outZ));
      r++
    )
      for (
        let c = Math.max(0, column(island.x - outX));
        c <= Math.min(SIZE - 1, column(island.x + outX));
        c++
      ) {
        const x = area.x + ((c + 0.5) / SIZE) * area.z;
        const z = area.y + ((r + 0.5) / SIZE) * area.w;
        const distance = (reach(island, x, z) - BEACH) * small;
        const value = Math.max(0, Math.min(255, ((distance - NEAR) / (FAR - NEAR)) * 255));
        const at = r * SIZE + c;
        if (value < data[at]!) data[at] = value;
      }
  }
  const texture = new DataTexture(data, SIZE, SIZE, RedFormat);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** The sea: bright shallows round every island, foam that laps at the sand, and moving glints. */
export class Water extends Mesh<PlaneGeometry, ShaderMaterial> {
  private readonly shore: DataTexture;

  constructor(
    islands: readonly Island[],
    bounds: MapBounds,
    shallow: string,
    deep: string,
    /** Seen from low over the water, the sea fades into this colour of the sky. */
    horizon?: string,
  ) {
    const area = new Vector4(
      bounds.minX - MARGIN,
      bounds.minZ - MARGIN,
      bounds.maxX - bounds.minX + MARGIN * 2,
      bounds.maxZ - bounds.minZ + MARGIN * 2,
    );
    const shore = shoreTexture(islands, area);
    const material = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uShore: { value: shore },
        uArea: { value: area },
        uShallow: { value: new Color(shallow) },
        uDeep: { value: new Color(deep) },
        uHorizon: { value: new Color(horizon ?? deep) },
        uHaze: { value: horizon ? 1 : 0 },
      },
      vertexShader: `
        varying vec2 vGround;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          vGround = world.xz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: `
        uniform float uTime;
        uniform sampler2D uShore;
        uniform vec4 uArea;
        uniform vec3 uShallow;
        uniform vec3 uDeep;
        uniform vec3 uHorizon;
        uniform float uHaze;
        varying vec2 vGround;
        void main() {
          float shore = texture2D(uShore, (vGround - uArea.xy) / uArea.zw).r * ${(FAR - NEAR).toFixed(1)} + ${NEAR.toFixed(1)};
          vec3 colour = mix(uShallow, uDeep, smoothstep(0.1, 3.4, shore));
          vec2 p = vGround;
          // Soft bands of light that drift over the deep.
          float glint = sin(p.x * 0.9 + uTime * 0.7 + sin(p.y * 0.6 + uTime * 0.3) * 1.7)
            * sin(p.y * 1.2 - uTime * 0.5 + sin(p.x * 0.4) * 1.4);
          float away = uHaze * smoothstep(8.0, 60.0, length(vGround));
          colour = mix(colour, vec3(1.0), smoothstep(0.8, 0.9, glint) * 0.2 * (1.0 - smoothstep(0.0, 0.2, away)));
          // One line of foam breathes at the sand; a second runs out and fades.
          float lap = 0.16 + 0.07 * sin(uTime * 1.5 + p.x * 0.8 + p.y * 0.5);
          float foam = 1.0 - smoothstep(0.0, 0.13, abs(shore - lap));
          float ring = fract(uTime * 0.2);
          foam += (1.0 - smoothstep(0.0, 0.08, abs(shore - (0.35 + ring * 0.6)))) * (1.0 - ring) * 0.6;
          colour = mix(colour, vec3(1.0), clamp(foam, 0.0, 1.0) * 0.8);
          gl_FragColor = vec4(mix(colour, uHorizon, away), 1.0);
          #include <colorspace_fragment>
        }`,
    });
    super(new PlaneGeometry(400, 400).rotateX(-Math.PI / 2), material);
    this.shore = shore;
    this.position.set((bounds.minX + bounds.maxX) / 2, 0, (bounds.minZ + bounds.maxZ) / 2);
  }

  flow(t: number) {
    this.material.uniforms['uTime']!.value = t;
  }

  override dispose() {
    this.shore.dispose();
    this.geometry.dispose();
    this.material.dispose();
  }
}
