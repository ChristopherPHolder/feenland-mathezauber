import { Color, DirectionalLight, MeshStandardMaterial, MathUtils } from 'three';
import { star } from './dragons/dragon-parts';
import { ParticleShape, ParticleSystem } from './particles';
import { buildPip } from './pip';
import { MoonMoth } from './moon-moth';
import { Stage } from './stage';

const gold = new Color('#ffbb38');
const ice = new Color('#7aeaff');
const light = new Color('#fff9ab');
const dustCount = 180;
const auroraCount = 72;
const pinned = 5 + dustCount + auroraCount;
const cycle = 12;
const chest = { x: -0.2, y: -1.35 };

/** The painting spans 15 by 10 units at z=0. The open chest sits at (-0.2,-1.35). */
export class TreasureWorld extends Stage {
  private readonly moth = new MoonMoth();
  private readonly pip = buildPip();
  private readonly stars = [-1, 0, 1].map((side) => ({
    side,
    mesh: star(
      new MeshStandardMaterial({
        color: '#ffda36',
        emissive: '#ff7800',
        emissiveIntensity: 0.42,
        roughness: 0.27,
        metalness: 0.28,
      }),
      side ? 0.37 : 0.52,
    ),
  }));
  private readonly sparks = new ParticleSystem({
    pinned,
    capacity: pinned + 1,
    blending: 'additive',
  });
  private paused = false;
  private time = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: MathUtils.radToDeg(2 * Math.atan(0.5)) });
    this.camera.position.z = 10;
    this.sun.position.set(-4, 7, 5);
    this.sun.intensity = 3;
    const rim = new DirectionalLight('#87edff', 3);
    rim.position.set(3, 2, -4);
    this.scene.add(rim, this.moth, this.pip.root, this.sparks, ...this.stars.map((s) => s.mesh));
    this.pip.root.scale.setScalar(1.24);
    this.time = this.calm ? 3 : 0;
    this.pose(this.time);
  }

  setState(paused: boolean) {
    this.paused = paused;
  }

  protected override update(dt: number) {
    if (this.paused || this.calm) return;
    this.time += dt;
    this.pose(this.time);
  }

  private pose(t: number) {
    const phase = t % cycle;
    this.moth.fly((t % (2 * cycle)) - 6);
    const angle = (t * Math.PI) / 4;
    const { root, head, wings, lantern } = this.pip;
    // Bank through a figure eight below the three rewards.
    root.position.set(
      1.24 * Math.sin(angle * 2 - 0.45),
      -0.42 + 0.46 * Math.sin(angle * 4 - 1),
      0.6 + 0.38 * Math.cos(angle * 2),
    );
    root.rotation.y = 1.02 * Math.cos(angle * 2 - 0.45);
    root.rotation.z = 0.24 * Math.sin(angle * 2);
    head.rotation.x = -0.26 + 0.2 * Math.sin(4 * t);
    const beat = 0.22 + 0.58 * Math.sin(t * 29);
    wings[0]!.rotation.z = beat;
    wings[1]!.rotation.z = -beat;
    lantern.material.emissiveIntensity = 1.4 + 0.55 * Math.sin(t * 4);
    this.sparks.pin(
      0,
      root.position.x,
      root.position.y + 0.26,
      root.position.z - 0.2,
      1.9,
      gold,
      0.75,
    );
    this.sparks.pin(1, chest.x, chest.y, 0, 2.8, gold, 0.54 + 0.2 * Math.cos(t * 3));

    this.stars.forEach(({ mesh, side }, index) => {
      // Stagger the launches, settle in an arc, then dissolve upwards.
      const age = phase - index * 0.36;
      const rise = MathUtils.smootherstep(age, 0, 1.42);
      const fade = MathUtils.smootherstep(age, 4.6, 5.65);
      const size = MathUtils.smoothstep(age, 0, 0.52) * (1 - fade);
      const arc = Math.sin(rise * Math.PI);
      mesh.scale.setScalar(size);
      mesh.visible = size > 0;
      mesh.position.set(
        chest.x * (1 - rise) + side * (rise * 1.55 + 0.39 * arc),
        chest.y + rise * (3.24 - 0.49 * Math.abs(side)) + 0.16 * Math.sin(2.4 * t + index) + fade,
        arc * 0.9,
      );
      mesh.rotation.set(
        0.16 * Math.sin(t * 2),
        rise * Math.PI * 2 + 0.48 * Math.sin(t * 1.9 + index),
        -side * 0.26 + 0.14 * Math.sin(t * 2.6 + index),
      );
      this.sparks.pin(
        index + 2,
        mesh.position.x,
        mesh.position.y,
        -0.2,
        2.56 * size,
        gold,
        0.46 * size,
      );
    });

    // Two winding streams of light, plus more distant drifting fireflies.
    const stream = 1 - MathUtils.smoothstep(phase, 5, 7) + MathUtils.smoothstep(phase, 10, 12);
    for (let i = 0; i < dustCount; i++) {
      const u = (i * 0.618034 + t * (0.11 + 0.014 * (i % 7))) % 1;
      const far = i % 2 === 0;
      const a = u * 9 + ((i % 4) * Math.PI) / 2 + 0.58 * Math.sin(i * 35.1);
      const x = far
        ? 7 * Math.sin(i * 37) + 0.24 * Math.sin(t + i)
        : chest.x * (1 - u) + (0.24 + u * 1.48) * Math.cos(a);
      const y = far ? u * 10 - 5 : chest.y + u * 3.65;
      const pulse = 0.5 + 0.5 * Math.sin(i * 29 + t * 3);
      this.sparks.pin(
        i + 5,
        x,
        y,
        far ? -1 : Math.sin(a) * 0.6,
        (0.055 + 0.12 * pulse) * (i % 7 === 0 ? 1.9 : 1),
        far ? ice : i % 4 === 1 ? light : gold,
        Math.sin(u * Math.PI) * (0.48 + 0.52 * pulse) * (far ? 1 : stream),
        i % 7 === 0 ? ParticleShape.Sparkle : ParticleShape.Glow,
      );
    }

    // Light runs along the northern lights above the ridge in two slow waves.
    for (let i = 0; i < auroraCount; i++) {
      const side = i % 2 ? 1 : -1;
      const u = i / auroraCount;
      const wave = Math.sin(u * 9 + t * 0.85 + side);
      const x = side * (1.9 + u * 3 + 0.4 * Math.sin(u * 5 + t * 0.38));
      const y = 4.32 - 2.32 * u + 0.23 * wave;
      this.sparks.pin(
        5 + dustCount + i,
        x,
        y,
        0,
        0.62 + 0.6 * u,
        ice,
        (0.085 + 0.062 * wave) * Math.sin(u * Math.PI),
      );
    }
    this.sparks.update(0);
  }
}
