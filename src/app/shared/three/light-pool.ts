import {
  Color,
  CustomBlending,
  Mesh,
  NormalBlending,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  ShaderMaterial,
  SrcAlphaFactor,
  Vector2,
  Vector3,
  Vector4,
} from 'three';
import type { Spread } from './spread';

const MOST = 2;

/**
 * The dark round a light: the whole picture goes dim but for one or two round pools of light, which
 * a world makes smaller as the time runs out. It lies over the picture like a pane of glass and is
 * measured in pixels of the box the world frames, so a pool sits exactly where the page thinks.
 * One draw. Buttons and numbers of the page lie over it and stay as they are.
 *
 *     pool.around = this.around;            // in `spread`
 *     pool.light(0, x, y, radius);          // every frame
 *     pool.dark = 0.7 * gone;
 */
export class LightPool extends Mesh<PlaneGeometry, ShaderMaterial> {
  /** How far the canvas reaches past the box. */
  around: Pick<Spread, 'top' | 'left'> = { top: 0, left: 0 };
  /** How dark it is outside, 0 to 1. Nothing is drawn while there is neither dark nor glow. */
  dark = 0;
  /** How much colour the light adds in its middle, 0 to 1. */
  glow = 0;
  private readonly lights = Array.from({ length: MOST }, () => new Vector3(0, 0, 0));
  private readonly size = new Vector2();
  private readonly shade = { value: new Vector2() };
  private readonly view = { value: new Vector4() };

  /**
   * `soft` is how much of its radius a pool takes to fade out (1: all of it); `flat` below 1 makes
   * it an ellipse lying on the floor. `under` darkens only the ground: whatever is drawn before it
   * (give the floor a `renderOrder` of -2), and the things on it stay as bright as they are.
   */
  constructor({
    dark = '#0b0f2c',
    warm = '#ffc873',
    soft = 0.45,
    flat = 1,
    under = false,
  }: {
    readonly dark?: string;
    readonly warm?: string;
    readonly soft?: number;
    readonly flat?: number;
    readonly under?: boolean;
  } = {}) {
    super(new PlaneGeometry(2, 2));
    this.material = new ShaderMaterial({
      // Solid things are drawn first, and among them the order counts.
      transparent: !under,
      blending: under ? CustomBlending : NormalBlending,
      blendSrc: SrcAlphaFactor,
      blendDst: OneMinusSrcAlphaFactor,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uDark: { value: new Color(dark) },
        uWarm: { value: new Color(warm) },
        uSoft: { value: soft },
        uFlat: { value: flat },
        uLights: { value: this.lights },
        uShade: this.shade,
        uView: this.view,
      },
      vertexShader: `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `
        uniform vec3 uDark, uWarm, uLights[${MOST}];
        uniform float uSoft, uFlat;
        uniform vec2 uShade;
        uniform vec4 uView;
        void main() {
          // Pixels of the box, from its top left corner.
          vec2 at = vec2(gl_FragCoord.x, uView.w - gl_FragCoord.y) / uView.z - uView.xy;
          float lit = 0.0;
          float warm = 0.0;
          for (int n = 0; n < ${MOST}; n++) {
            float r = uLights[n].z;
            if (r <= 0.0) continue;
            vec2 way = at - uLights[n].xy;
            float far = length(vec2(way.x, way.y / uFlat)) / r;
            lit = max(lit, 1.0 - smoothstep(1.0 - uSoft, 1.0, far));
            warm = max(warm, 1.0 - smoothstep(0.0, 1.0, far));
          }
          float shadow = uShade.x * (1.0 - lit);
          float glow = uShade.y * warm * lit;
          float alpha = shadow + glow * (1.0 - shadow);
          gl_FragColor = vec4(mix(uDark, uWarm, glow / max(alpha, 0.0001)), alpha);
          #include <colorspace_fragment>
        }`,
    });
    this.frustumCulled = false;
    this.renderOrder = under ? -1 : 50;
    this.visible = false;
    this.onBeforeRender = (renderer) => {
      renderer.getDrawingBufferSize(this.size);
      const { left, top } = this.around;
      this.view.value.set(left, top, renderer.getPixelRatio(), this.size.y);
      this.shade.value.set(this.dark, this.glow);
    };
  }

  /** Puts a pool at a point of the box; a radius of 0 puts it out. */
  light(n: number, x: number, y: number, radius: number) {
    this.lights[n]!.set(x, y, Math.max(0, radius));
  }

  /** Shows it only while there is something to see. */
  shine(dark: number, glow = 0) {
    this.dark = dark;
    this.glow = glow;
    this.visible = dark > 0.002 || glow > 0.002;
  }
}
