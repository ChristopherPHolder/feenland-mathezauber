import {
  AdditiveBlending,
  CustomBlending,
  DataTexture,
  Group,
  NormalBlending,
  PerspectiveCamera,
  Scene,
  Texture,
  WebGLRenderer,
} from 'three';
import {
  ATLAS_COLUMNS,
  ATLAS_ROWS,
  paintAtlas,
  ParticleBurst,
  particleFade,
  ParticleShape,
  ParticleSystem,
  pixelsPerUnit,
} from './particles';

describe('ParticleBurst', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });
  afterEach(() => vi.restoreAllMocks());

  it('shows while particles fly, fades them and hides when they are gone', () => {
    const burst = new ParticleBurst({ capacity: 10 });
    expect(burst.visible).toBe(false);
    burst.burst({ x: 0, y: 1, z: 0 }, '#ff0000', 4, { life: 0.5 });
    expect(burst.visible).toBe(true);
    burst.update(0.1);
    const color = burst.geometry.getAttribute('color');
    expect(color.getX(0)).toBeCloseTo(1);
    expect(color.getY(0)).toBeCloseTo(0);
    expect(color.getW(0)).toBeGreaterThan(0);
    expect(color.getW(5)).toBe(0);
    for (let i = 0; i < 20; i++) burst.update(0.1);
    expect(burst.visible).toBe(false);
    burst.dispose();
  });

  it('draws every burst in one buffer without growing it', () => {
    const burst = new ParticleBurst({ capacity: 6 });
    burst.burst({ x: 0, y: 0, z: 0 }, 'white', 4);
    burst.burst({ x: 1, y: 0, z: 0 }, 'white', 4);
    expect(burst.pool.live).toBe(6);
    expect(burst.geometry.getAttribute('position').count).toBe(6);
    burst.stop();
    expect(burst.visible).toBe(false);
  });
});

/** A renderer stand-in with a drawing buffer of `height` device pixels. */
const rendererWithHeight = (height: number) =>
  ({ domElement: { height } }) as unknown as WebGLRenderer;

describe('ParticleSystem', () => {
  const look = (system: ParticleSystem, slot: number) => {
    const attribute = system.geometry.getAttribute('look');
    return {
      size: attribute.getX(slot),
      alpha: attribute.getY(slot),
      shape: attribute.getZ(slot),
      cover: attribute.getW(slot),
    };
  };

  it('gives every particle its own size, colour, shape and cover', () => {
    const fx = new ParticleSystem({ capacity: 8 });
    const spec = fx.spec.reset();
    spec.size = 0.4;
    spec.color.setRGB(1, 0, 0);
    spec.shape = ParticleShape.Crumb;
    spec.cover = 1;
    fx.emit(0, 0, 0);
    spec.reset();
    spec.size = 0.1;
    spec.color.setRGB(0, 0, 1);
    spec.shape = ParticleShape.Sparkle;
    fx.emit(1, 0, 0);
    fx.update(0.01);
    const tint = fx.geometry.getAttribute('tint');
    expect([tint.getX(0), tint.getZ(0)]).toEqual([1, 0]);
    expect([tint.getX(1), tint.getZ(1)]).toEqual([0, 1]);
    expect(look(fx, 0)).toMatchObject({ shape: ParticleShape.Crumb, cover: 1 });
    expect(look(fx, 0).size).toBeCloseTo(0.4);
    expect(look(fx, 1)).toMatchObject({ shape: ParticleShape.Sparkle, cover: 0 });
    expect(look(fx, 1).size).toBeCloseTo(0.1);
    expect(look(fx, 0).alpha).toBe(1);
    fx.dispose();
  });

  it('moves particles, fades them out and hides once all are gone', () => {
    const fx = new ParticleSystem({ capacity: 4 });
    expect(fx.visible).toBe(false);
    const spec = fx.spec.reset();
    spec.life = 1;
    spec.fall = 10;
    spec.grow = -0.5;
    fx.emit(0, 5, 0, 1, 0, 0);
    expect(fx.visible).toBe(true);
    fx.update(0.5);
    const position = fx.geometry.getAttribute('position');
    expect(position.getX(0)).toBeCloseTo(0.5);
    expect(position.getY(0)).toBeLessThan(5);
    expect(look(fx, 0).size).toBeCloseTo(0.2 * 0.75);
    fx.update(0.3);
    expect(look(fx, 0).alpha).toBeGreaterThan(0);
    expect(look(fx, 0).alpha).toBeLessThan(1);
    fx.update(0.3);
    expect(fx.live).toBe(0);
    expect(look(fx, 0).alpha).toBe(0);
    fx.update(0.1);
    expect(fx.visible).toBe(false);
  });

  it('waits out a delay where it was emitted', () => {
    const fx = new ParticleSystem({ capacity: 4 });
    const spec = fx.spec.reset();
    spec.delay = 0.3;
    fx.emit(0, 0, 0, 2, 0, 0);
    fx.update(0.2);
    expect(look(fx, 0).alpha).toBe(0);
    expect(fx.geometry.getAttribute('position').getX(0)).toBe(0);
    fx.update(0.2);
    expect(look(fx, 0).alpha).toBeGreaterThan(0);
    expect(fx.geometry.getAttribute('position').getX(0)).toBeCloseTo(0.2);
  });

  it('swells a puff in from small and fades it in', () => {
    const fx = new ParticleSystem({ capacity: 2 });
    const spec = fx.spec.reset();
    spec.life = 1;
    spec.size = 1;
    spec.swell = 0.4;
    spec.fadeIn = 0.2;
    fx.emit(0, 0, 0);
    fx.update(0.1);
    expect(look(fx, 0).size).toBeCloseTo(0.4 + 0.6 * 0.4);
    expect(look(fx, 0).alpha).toBeCloseTo(0.5);
    fx.update(0.2);
    expect(look(fx, 0).size).toBeCloseTo(1);
  });

  it('reuses its oldest free slot when full and never overwrites pinned slots', () => {
    const fx = new ParticleSystem({ capacity: 5, pinned: 2 });
    expect(fx.visible).toBe(true);
    const slots = Array.from({ length: 4 }, () => fx.emit(0, 0, 0));
    expect(slots).toEqual([2, 3, 4, 2]);
    expect(fx.live).toBe(3);
    expect(fx.geometry.getAttribute('position').count).toBe(5);
  });

  it('draws pinned slots where the world puts them until hidden', () => {
    const fx = new ParticleSystem({ capacity: 4, pinned: 2 });
    fx.pin(1, 1, 2, 3, 0.5, fx.spec.color.set('#00ff00'), 0.8, ParticleShape.Star);
    fx.update(0.1);
    expect(fx.geometry.getAttribute('position').getY(1)).toBe(2);
    expect(look(fx, 1)).toMatchObject({ size: 0.5, shape: ParticleShape.Star });
    expect(look(fx, 1).alpha).toBeCloseTo(0.8);
    fx.update(5);
    expect(look(fx, 1).alpha).toBeCloseTo(0.8);
    fx.hide();
    expect(look(fx, 1).alpha).toBe(0);
  });

  it('clears every free particle at once', () => {
    const fx = new ParticleSystem({ capacity: 4 });
    fx.emit(0, 0, 0);
    fx.emit(0, 0, 0);
    fx.stop();
    expect(fx.live).toBe(0);
    expect(fx.visible).toBe(false);
    expect(look(fx, 0).alpha).toBe(0);
  });

  it('sizes points against the drawing buffer as it is at each frame', () => {
    const fx = new ParticleSystem();
    const camera = new PerspectiveCamera(90, 1, 0.1, 100);
    const scene = new Scene();
    const draw = (height: number) =>
      fx.onBeforeRender(
        rendererWithHeight(height),
        scene,
        camera,
        fx.geometry,
        fx.material,
        new Group(),
      );
    draw(1600);
    // A 90° view: one unit at one unit away spans half the buffer height.
    expect(fx.material.uniforms['scale']!.value).toBeCloseTo(800);
    // The stage dropped the pixel ratio from 2 to 1 between frames.
    draw(800);
    expect(fx.material.uniforms['scale']!.value).toBeCloseTo(400);
    expect(pixelsPerUnit(rendererWithHeight(800), camera)).toBeCloseTo(400);
  });

  it('blends premultiplied by default, or additive or normal for the whole system', () => {
    const mixed = new ParticleSystem();
    expect(mixed.material.blending).toBe(CustomBlending);
    expect(mixed.material.defines).toHaveProperty('PREMULTIPLIED');
    const glow = new ParticleSystem({ blending: 'additive' });
    expect(glow.material.blending).toBe(AdditiveBlending);
    expect(glow.material.defines).not.toHaveProperty('PREMULTIPLIED');
    expect(new ParticleSystem({ blending: 'normal' }).material.blending).toBe(NormalBlending);
  });

  it('draws the built-in atlas or a custom map split into a grid', () => {
    const own = new ParticleSystem();
    const atlas = own.material.uniforms['map']!.value as DataTexture;
    expect(atlas).toBeInstanceOf(DataTexture);
    expect(own.material.uniforms['grid']!.value).toEqual([ATLAS_COLUMNS, ATLAS_ROWS]);
    expect(own.material.defines).toHaveProperty('ATLAS');
    const map = new Texture();
    const custom = new ParticleSystem({ map, grid: [2, 1] });
    expect(custom.material.uniforms['map']!.value).toBe(map);
    expect(custom.material.uniforms['grid']!.value).toEqual([2, 1]);
    expect(custom.material.defines).not.toHaveProperty('ATLAS');
    const dispose = vi.spyOn(map, 'dispose');
    custom.dispose();
    // A map the world passed in is the world's to free.
    expect(dispose).not.toHaveBeenCalled();
    const freeAtlas = vi.spyOn(atlas, 'dispose');
    // Freeing the material, as disposeTree does, frees the atlas with it.
    own.material.dispose();
    expect(freeAtlas).toHaveBeenCalled();
  });
});

describe('particleFade', () => {
  it('fades in, holds and eases out', () => {
    expect(particleFade(0.05, 1, 0.1, 0.5)).toBeCloseTo(0.5);
    expect(particleFade(0.4, 1, 0.1, 0.5)).toBe(1);
    expect(particleFade(0.75, 1, 0, 0.5)).toBeCloseTo(0.5);
    expect(particleFade(1, 1, 0, 0.5)).toBe(0);
    expect(particleFade(-0.1, 1, 0, 0.5)).toBe(0);
  });
});

describe('paintAtlas', () => {
  it('paints every shape inside its own cell with clear edges', () => {
    const cell = 32;
    const pixels = paintAtlas(cell);
    const width = ATLAS_COLUMNS * cell;
    const alphaAt = (x: number, y: number) => pixels[(y * width + x) * 4 + 3]!;
    for (let shape = 0; shape < ATLAS_COLUMNS * ATLAS_ROWS; shape++) {
      const x0 = (shape % ATLAS_COLUMNS) * cell;
      const y0 = (ATLAS_ROWS - 1 - Math.floor(shape / ATLAS_COLUMNS)) * cell;
      let covered = 0;
      for (let y = 0; y < cell; y++)
        for (let x = 0; x < cell; x++) if (alphaAt(x0 + x, y0 + y) > 64) covered++;
      expect(covered, `shape ${shape} has a body`).toBeGreaterThan(cell);
      // The corners stay clear, so neighbouring cells never bleed into each other.
      expect(alphaAt(x0, y0), `shape ${shape} corner`).toBeLessThan(8);
      expect(alphaAt(x0 + cell - 1, y0 + cell - 1), `shape ${shape} corner`).toBeLessThan(8);
    }
  });
});
