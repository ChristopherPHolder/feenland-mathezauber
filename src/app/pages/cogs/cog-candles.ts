import { Group, type Mesh, PointLight } from 'three';
import { BurningCandle } from '../../shared/three/burning-candle';
import { LightPool } from '../../shared/three/light-pool';
import { smooth } from '../../shared/three/motion';
import type { ParticleSystem } from '../../shared/three/particles';
import type { Spread } from '../../shared/three/spread';
import type { Kit } from '../../shared/three/toy-kit';
import { type CogLayout, PITCH, type Point } from './cog-layout';
import { LOOK } from './cog-look';

/** Where the two candles stand, in units from the middle of the table, and how big they are. */
export interface CandlePlace {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly tall: number;
}
/** How much floor there has to be beside the table for a big candle. */
const ROOMY = 2.3;

/**
 * With room beside the table the candles stand there and are as high as somebody's arm; on a phone
 * they stand behind it, as high as there is room up to the time track. They never hide the table.
 */
export function candlePlace({
  width,
  unit,
  wide,
  deep,
}: Pick<CogLayout, 'width' | 'unit' | 'wide' | 'deep'>): CandlePlace {
  const beside = (width / unit - wide) / 2 - 0.75;
  if (beside < ROOMY) return { x: wide / 2 + 0.02, z: -deep / 2 - 1.1, radius: 0.5, tall: 2.9 };
  const radius = Math.min(0.95, beside * 0.24);
  return {
    x: wide / 2 + 0.75 + beside / 2,
    z: deep * 0.22,
    radius,
    tall: Math.min(6.4, radius * 7),
  };
}
/** How far the light of a candle reaches over the floor, in units. */
export const lightReach = (gone: number, radius: number, far: number): number =>
  gone >= 1 ? 0 : radius * 2.6 + (far - radius * 2.6) * (1 - gone) ** 1.15;

/**
 * The time as two candles beside the machine: the wax gets shorter, drips run down, and the pool of
 * light round them on the wooden floor shrinks. The machine itself stays as bright as it is.
 */
export class Candles {
  readonly pool = new LightPool({ dark: '#150a1c', warm: '#ffb35c', soft: 0.6, flat: Math.sin(PITCH), under: true }); // prettier-ignore
  private pair: { readonly spot: Group; readonly wax: BurningCandle; readonly light: PointLight; readonly at: Point }[] = []; // prettier-ignore
  private far = 10;
  private unit = 1;
  private radius = 0.4;

  constructor(
    private readonly kit: Kit,
    private readonly dish: () => Mesh,
  ) {}

  /** Puts them down round a table whose middle is at `mx`; `toScreen` says where a place on the ground shows. */
  stand(
    into: Group,
    at: CogLayout,
    mx: number,
    around: Spread,
    toScreen: (x: number, z: number) => Point,
  ) {
    for (const { wax, light } of this.pair) {
      wax.dispose();
      light.dispose();
    }
    const { x, z, radius, tall } = candlePlace(at);
    this.pool.around = around;
    this.unit = at.unit;
    this.radius = radius;
    this.far = Math.max(at.width, at.height) / at.unit;
    this.pair = [-1, 1].map((end) => {
      const spot = new Group();
      spot.position.set(mx + end * x, 0, z);
      const dish = this.dish();
      dish.scale.setScalar(radius / 0.25);
      dish.position.y = -0.52;
      if (end < 0) dish.rotation.y = Math.PI;
      const wax = new BurningCandle(this.kit, { radius, tall, wax: LOOK.wax, pitch: PITCH });
      wax.position.y = -0.52 + (0.22 * radius) / 0.25;
      const light = new PointLight('#ffb35c', 0, 9, 1.4);
      spot.add(dish, wax, light);
      into.add(spot);
      return { spot, wax, light, at: toScreen(mx + end * x, z) };
    });
  }

  /** `out`: they have gone out. `away` is how far the table has been pushed aside. */
  update(gone: number, out: boolean, away: number, t: number, calm: boolean, fx: ParticleSystem) {
    const { unit, pool } = this;
    const reach = lightReach(out ? 1 : gone, this.radius, this.far) * unit;
    this.pair.forEach(({ wax, light, at }, n) => {
      wax.update(gone, out, t + n * 1.7, calm);
      if (!calm) wax.smoke(fx, t + n * 1.7);
      const flick = calm ? 1 : 1 + Math.sin(t * 11 + n * 2) * 0.02;
      light.position.y = wax.position.y + wax.flameAt;
      light.intensity = out ? 0 : 8 * flick * (1 - gone * 0.3);
      pool.light(n, at.x + away * unit, at.y, reach * flick);
    });
    const shown = smooth(gone * 2.5);
    pool.shine(0.92 * shown, 0.16 * shown);
  }

  dispose() {
    for (const { wax } of this.pair) wax.dispose();
    this.pool.geometry.dispose();
    this.pool.material.dispose();
  }
}
