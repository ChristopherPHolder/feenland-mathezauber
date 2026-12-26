import { Color, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector4 } from 'three';
import type { Bit } from '../../shared/bits/bits';
import { solids } from '../../shared/bits/bits-solid';
import type { Kit } from '../../shared/three/toy-kit';
import { SKY, WOOD } from './robots-looks';
import { type Spot, type Stripe, sunOf, TALL } from './robots-morning';

/** What one sees through the window: roofs, and over them the night that turns into a morning. */
const makeView = () =>
  new ShaderMaterial({
    toneMapped: false,
    uniforms: {
      up: { value: 0 },
      nightHigh: { value: new Color(SKY.nightHigh) },
      nightLow: { value: new Color(SKY.nightLow) },
      dawnHigh: { value: new Color(SKY.dawnHigh) },
      dawnLow: { value: new Color(SKY.dawnLow) },
      dayHigh: { value: new Color(SKY.dayHigh) },
      dayLow: { value: new Color(SKY.dayLow) },
      sun: { value: new Color(SKY.sun) },
      roof: { value: new Color(SKY.roof) },
    },
    vertexShader: `
      varying vec2 at;
      void main() {
        at = vec2(uv.x - 0.5, uv.y * ${TALL.toFixed(2)});
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 at;
      uniform float up;
      uniform vec3 nightHigh, nightLow, dawnHigh, dawnLow, dayHigh, dayLow, sun, roof;
      float disc(vec2 p, float r) { return 1.0 - smoothstep(r - 0.012, r + 0.012, length(p)); }
      void main() {
        float high = at.y / ${TALL.toFixed(2)};
        float dawn = smoothstep(0.0, 0.45, up), day = smoothstep(0.55, 1.0, up);
        vec3 color = mix(nightLow, nightHigh, high);
        color = mix(color, mix(dawnLow, dawnHigh, smoothstep(0.0, 1.0, high)), dawn);
        color = mix(color, mix(dayLow, dayHigh, high), day);
        float dark = 1.0 - smoothstep(0.1, 0.6, up);
        float moon = disc(at - vec2(0.2, 0.86), 0.11) * (1.0 - disc(at - vec2(0.25, 0.9), 0.1));
        float stars = disc(at - vec2(-0.28, 0.95), 0.016) + disc(at - vec2(-0.1, 0.72), 0.013)
          + disc(at - vec2(0.02, 1.0), 0.013) + disc(at - vec2(-0.36, 0.62), 0.013);
        color = mix(color, vec3(1.0, 0.95, 0.75), min(1.0, moon + stars) * dark);
        vec2 place = at - vec2(0.02, mix(-0.1, 0.74, up));
        color = mix(color, sun, (1.0 - smoothstep(0.15, 0.5, length(place))) * 0.45 * smoothstep(0.0, 0.1, up));
        color = mix(color, sun, disc(place, 0.2));
        float left = 0.3 - abs(at.x + 0.27) * 0.75, right = 0.24 - abs(at.x - 0.3) * 0.7;
        color = mix(color, roof, smoothstep(-0.006, 0.006, max(max(left, right), 0.12) - at.y));
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });

/** A stripe from one place to another, soft at its edges. */
const makeLight = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      way: { value: new Vector4() },
      wide: { value: new Vector2() },
      strength: { value: 0 },
      tint: { value: new Color(SKY.light) },
    },
    vertexShader: `
      varying vec2 at;
      uniform vec4 way;
      uniform vec2 wide;
      void main() {
        at = uv;
        vec2 along = normalize(way.zw - way.xy);
        vec2 place = mix(way.xy, way.zw, uv.x)
          + vec2(-along.y, along.x) * (uv.y - 0.5) * mix(wide.x, wide.y, uv.x);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 0.0, 1.0);
      }`,
    fragmentShader: `
      varying vec2 at;
      uniform float strength;
      uniform vec3 tint;
      void main() {
        float soft = smoothstep(0.0, 0.16, at.y) * (1.0 - smoothstep(0.84, 1.0, at.y));
        float ends = smoothstep(0.0, 0.2, at.x) * (1.0 - smoothstep(0.86, 1.0, at.x));
        gl_FragColor = vec4(tint, soft * ends * strength);
        #include <colorspace_fragment>
      }`,
  });

const wood = (color: string, x: number, y: number, w: number, h: number, z = 0): Bit => ({
  kind: 'box',
  color,
  x,
  y,
  w,
  h,
  r: 0.02,
  turn: 0,
  z,
  deep: 0.08,
});
const makeFrame = (kit: Kit): Mesh =>
  kit.bake('window', () =>
    solids(kit, [
      ...[-0.5, 0.5].map((x) => wood(WOOD.light, x, 0, 0.09, TALL + 0.09)),
      wood(WOOD.light, 0, -TALL / 2, 1.09, 0.09),
      wood(WOOD.light, 0, 0, 0.05, TALL),
      wood(WOOD.light, 0, -0.08, 1, 0.05),
      wood(WOOD.base, 0, TALL / 2 + 0.02, 1.24, 0.11, 0.06),
    ]),
  );

/** Turns a place in pixels into one in the world. */
type ToWorld = (x: number, y: number) => { readonly x: number; readonly y: number };

/** The window with the rising sun, and the stripe of light it throws across the wall. */
export class Sunrise extends Group {
  private readonly pane = new Group();
  private readonly plane = new PlaneGeometry(1, 1);
  private readonly view = makeView();
  private readonly shine = makeLight();
  private readonly stripe = new Mesh(this.plane, this.shine);

  constructor(kit: Kit) {
    super();
    const view = new Mesh(this.plane, this.view);
    view.scale.y = TALL;
    this.pane.add(view, makeFrame(kit));
    // In front of the robot, so that it lies on its face.
    this.stripe.position.z = 1.7;
    this.stripe.frustumCulled = false;
    this.add(this.pane, this.stripe);
  }

  /** Where the window hangs; `unit` is a pixel in the world. */
  hang({ x, y, size }: Spot & { readonly size: number }, unit: number, toWorld: ToWorld) {
    const at = toWorld(x, y);
    this.pane.position.set(at.x, at.y, -3.8);
    this.pane.scale.setScalar(size * unit);
    this.shine.uniforms['wide']!.value.x = size * unit * 0.3;
  }

  show(gone: number, { from, to, wide, strength }: Stripe, unit: number, toWorld: ToWorld) {
    this.view.uniforms['up']!.value = sunOf(gone);
    this.stripe.visible = strength > 0.005;
    const { way, wide: width, strength: how } = this.shine.uniforms;
    const start = toWorld(from.x, from.y);
    way!.value.x = start.x;
    way!.value.y = start.y;
    const end = toWorld(to.x, to.y);
    way!.value.z = end.x;
    way!.value.w = end.y;
    width!.value.y = wide * unit;
    how!.value = strength;
  }

  override dispose() {
    super.dispose();
    this.plane.dispose();
    this.view.dispose();
    this.shine.dispose();
  }
}
