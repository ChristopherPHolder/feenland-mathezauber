import { Color, Vector3 } from 'three';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';

const PALETTES = {
  gold: ['#ffd23f', '#fff1a8', '#ff8fb8', '#ffffff'],
  ice: ['#9fe3ff', '#e6f6ff', '#6fb6ff', '#ffffff'],
  party: ['#ffd23f', '#fff1a8', '#ff8fb8', '#9fe3ff', '#c9a8ff', '#ffffff'],
} as const;
export type Palette = keyof typeof PALETTES;

/**
 * Every sparkle and dust puff of the Magic Wall in one draw call: the dragon's star breath, the
 * puff under a landing brick, the motes that rise from a finished wall. Puffs are soft discs,
 * sparkles four-pointed twinkles.
 */
export class WallFx extends ParticleSystem {
  private readonly palettes = Object.fromEntries(
    Object.entries(PALETTES).map(([name, list]) => [name, list.map((hex) => new Color(hex))]),
  ) as Record<Palette, Color[]>;

  constructor() {
    super({ capacity: 220, blending: 'normal', renderOrder: 7 });
  }

  /** A stream of stars from a mouth at `at`, blown along `way`. */
  breathe(at: Vector3, way: Vector3, palette: Palette, count: number) {
    const spec = this.sparkle();
    spec.grow = 0.5;
    spec.fall = 0.5;
    spec.drag = 2.2;
    const spread = () => (Math.random() - 0.5) * 0.9;
    for (let i = 0; i < count; i++) {
      const push = 2.4 + Math.random() * 1.4;
      spec.life = 0.55 + Math.random() * 0.4;
      spec.size = 0.14 + Math.random() * 0.14;
      spec.color.copy(this.pick(palette));
      this.emit(
        at.x,
        at.y,
        at.z,
        way.x * push + spread(),
        way.y * push + spread(),
        way.z * push + spread(),
      );
    }
  }

  /** Twinkles that drift down from a wand. */
  sprinkle(at: Vector3, palette: Palette, count: number) {
    const spec = this.sparkle();
    spec.grow = -0.5;
    spec.fall = 1.6;
    spec.drag = 1.5;
    for (let i = 0; i < count; i++) {
      spec.life = 0.8 + Math.random() * 0.5;
      spec.size = 0.16 + Math.random() * 0.14;
      spec.color.copy(this.pick(palette));
      this.emit(
        at.x,
        at.y,
        at.z,
        (Math.random() - 0.5) * 1.2,
        Math.random() * 0.6 - 0.2,
        (Math.random() - 0.5) * 0.6,
      );
    }
  }

  /** A puff of dust rolling out along the ground from under a brick that lands. */
  dust(at: Vector3, count: number, color = '#efe3cc', width = 1.3, scale = 1) {
    const spec = this.spec.reset();
    spec.shape = ParticleShape.Disc;
    spec.color.set(color);
    spec.grow = 1.4;
    spec.fall = 0.5;
    spec.drag = 3.2;
    spec.fadeIn = 0.05;
    spec.hold = 0.2;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const side = Math.cos(angle);
      spec.life = (0.6 + Math.random() * 0.3) * (0.5 + 0.5 * scale);
      spec.size = (0.34 + Math.random() * 0.18) * scale;
      this.emit(
        at.x + side * width * 0.4,
        at.y,
        at.z + 0.1,
        side * (1.1 + Math.random() * 0.6),
        (0.25 + Math.random() * 0.45) * scale,
        (Math.abs(Math.sin(angle)) * 0.7 + 0.25) * scale,
      );
    }
  }

  /** Motes that float up from a finished wall, swaying as they go. */
  rise(x: number, y: number, z: number, width: number, count: number) {
    const spec = this.sparkle();
    spec.grow = -0.3;
    spec.fall = -0.15;
    spec.drag = 0.4;
    for (let i = 0; i < count; i++) {
      const sway = 1.5 + Math.random() * 2;
      spec.life = 1.4 + Math.random() * 0.9;
      spec.size = 0.3 + Math.random() * 0.22;
      spec.color.copy(this.pick('party'));
      spec.curl = sway * 0.25;
      spec.curlRate = sway;
      this.emit(
        x + (Math.random() - 0.5) * width,
        y + Math.random() * 0.4,
        z + Math.random() * 0.5,
        (Math.random() - 0.5) * 0.3,
        0.9 + Math.random() * 0.9,
        (Math.random() - 0.5) * 0.2,
      );
    }
  }

  /** The spec for a twinkle: bright at once, flickering, fading over its life. */
  private sparkle() {
    const spec = this.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.fadeIn = 0.05;
    spec.hold = 0.2;
    spec.twinkle = 0.3;
    return spec;
  }

  private pick(palette: Palette): Color {
    const list = this.palettes[palette];
    return list[Math.floor(Math.random() * list.length)]!;
  }
}
