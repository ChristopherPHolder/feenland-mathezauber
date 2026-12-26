import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Mesh,
  ShaderMaterial,
} from 'three';
import { LOOK } from './tub-look';

/** Whatever has waves. */
export interface Waves {
  at(x: number, calm?: boolean): number;
}

/** The front of the water and its top meet in a line; there it shines. */
const VERTEX = /* glsl */ `
  attribute float deep;
  varying float vDeep;
  varying vec2 vAt;
  void main() {
    vDeep = deep;
    vAt = vec2(position.x, position.y + position.z * 0.8);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const FRAGMENT = /* glsl */ `
  uniform vec3 light;
  uniform vec3 dark;
  uniform vec3 shine;
  uniform float alpha;
  uniform float time;
  uniform float glints;
  uniform float night;
  varying float vDeep;
  varying vec2 vAt;
  // The net of light that lies on the bottom of a bath.
  float net(vec2 p) {
    vec2 q = p;
    float sum = 0.0;
    for (int n = 1; n < 4; n++) {
      float k = float(n);
      q = p + vec2(sin(q.y * 1.7 + time * 0.5 + k * 2.0), cos(q.x * 1.6 - time * 0.45 + k)) * 0.42;
      sum += abs(sin(q.x * 1.9 + k) * cos(q.y * 2.1 - k));
    }
    return pow(1.0 - clamp(sum / 1.7, 0.0, 1.0), 2.6);
  }
  void main() {
    vec3 color = mix(light, dark, clamp(vDeep * 0.24, 0.0, 1.0));
    float bright = glints * net(vAt) * (1.0 - night * 0.7);
    color = mix(color, shine, clamp(bright, 0.0, 0.75));
    color *= 1.0 - night * 0.32;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }`;

/** One sheet of water that follows the waves: standing up, or lying down. */
class Sheet extends Mesh<BufferGeometry, ShaderMaterial> {
  private readonly places: BufferAttribute;
  private readonly depths: BufferAttribute;

  constructor(
    private readonly columns: number,
    private readonly lies: boolean,
    { alpha, glints, light = LOOK.water, dark = LOOK.deep }: { readonly alpha: number; readonly glints: number; readonly light?: string; readonly dark?: string }, // prettier-ignore
  ) {
    const geometry = new BufferGeometry();
    const places = new BufferAttribute(new Float32Array(columns * 2 * 3), 3);
    const depths = new BufferAttribute(new Float32Array(columns * 2), 1);
    geometry.setAttribute('position', places.setUsage(DynamicDrawUsage));
    geometry.setAttribute('deep', depths.setUsage(DynamicDrawUsage));
    geometry.setIndex(
      Array.from({ length: columns - 1 }, (_, n) => {
        const k = n * 2;
        return [k, k + 1, k + 2, k + 2, k + 1, k + 3];
      }).flat(),
    );
    const uniforms = {
      light: { value: new Color(light) },
      dark: { value: new Color(dark) },
      shine: { value: new Color(LOOK.shine) },
      alpha: { value: alpha },
      glints: { value: glints },
      time: { value: 0 },
      night: { value: 0 },
    };
    super(
      geometry,
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        toneMapped: false,
      }),
    );
    this.places = places;
    this.depths = depths;
    this.frustumCulled = false;
  }
  /** Its upper (or front) edge follows the waves. */
  follow(
    high: (x: number) => number,
    [from, to]: readonly [number, number],
    floor: number,
    [back, front]: readonly [number, number],
  ) {
    // prettier-ignore
    const { places, depths, columns, lies } = this;
    for (let n = 0; n < columns; n++) {
      const x = from + ((to - from) * n) / (columns - 1);
      const y = high(x);
      if (lies) {
        // At the back wall the waves are smaller.
        places.setXYZ(n * 2, x, y, front);
        places.setXYZ(n * 2 + 1, x, y * 0.6, back);
      } else {
        places.setXYZ(n * 2, x, y, front);
        places.setXYZ(n * 2 + 1, x, floor, front);
        depths.setX(n * 2 + 1, y - floor);
      }
    }
    places.needsUpdate = true;
    depths.needsUpdate = true;
  }
  /** Only a line along its upper edge. */
  thin(wide: number) {
    const { places, columns } = this;
    for (let n = 0; n < columns; n++) places.setY(n * 2 + 1, places.getY(n * 2) - wide);
  }
  override dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}

export interface Basin {
  readonly from: number;
  readonly to: number;
  readonly floor: number;
  readonly back: number;
  readonly front: number;
}
/** Water in a basin of glass: its back, its top, its front, and the bright line where they meet. */
export class Water {
  private readonly behind: Sheet;
  private readonly over: Sheet;
  private readonly before: Sheet;
  private readonly edge: Sheet;
  readonly sheets: readonly Sheet[];

  constructor(
    private readonly basin: Basin,
    { columns = 61, thin = 0.22 }: { readonly columns?: number; readonly thin?: number } = {},
  ) {
    this.behind = new Sheet(columns, false, { alpha: 0.94, glints: 0.8 });
    this.over = new Sheet(columns, true, { alpha: 0.78, glints: 0.5, light: '#8fdcf6' });
    this.before = new Sheet(columns, false, { alpha: thin, glints: 0 });
    this.edge = new Sheet(columns, false, { alpha: 0.95, glints: 0, light: LOOK.shine, dark: LOOK.shine }); // prettier-ignore
    this.sheets = [this.behind, this.over, this.before, this.edge];
    this.sheets.forEach((sheet, n) => (sheet.renderOrder = n + 1));
    this.behind.material.depthWrite = true;
  }
  follow(water: Waves, level: number, calm: boolean, time: number, night: number) {
    const { from, to, floor, back, front } = this.basin;
    const high = (x: number) => level + water.at(x, calm);
    this.behind.follow((x) => level + water.at(x, calm) * 0.6, [from, to], floor, [back, back]);
    this.over.follow(high, [from, to], floor, [back, front]);
    this.before.follow(high, [from, to], floor, [back, front]);
    this.edge.follow((x) => high(x) + 0.035, [from, to], 0, [back, front + 0.01]);
    // The bright line is thin: its lower edge follows, too.
    this.edge.thin(0.07);
    for (const { material } of this.sheets) {
      material.uniforms['time']!.value = calm ? 0 : time;
      material.uniforms['night']!.value = night;
    }
  }
  dispose() {
    for (const sheet of this.sheets) sheet.dispose();
  }
}
