import { Component, computed, input } from '@angular/core';
import { type Creature, HOP, SNAP, type WildFrame } from './wild-frame';
import { DEPTH, groundOf, onScreen, type WildLayout } from './wild-layout';
import {
  beaches,
  beachHigh,
  CRACKS,
  edgeAt,
  PEBBLES,
  POOL_EDGE,
  poolOf,
  roomOf,
  shoreAt,
  shoreDeep,
  waterLeft,
} from './wild-heat';
import {
  AUTUMN_HILLS,
  BOTTOM,
  FOAM,
  LAND_LOOKS,
  POOL_RIM,
  POOL_WATER,
  SNOW,
  WATER,
  WATER_SIDE,
} from './wild-looks';
import { WildPicture } from './wild-picture';

/**
 * The land without WebGL: the same steps and the same animals, as flat pictures. The films are played
 * on it too.
 */
@Component({
  selector: 'app-wild-scene',
  imports: [WildPicture],
  template: `
    @let at = layout();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <rect [attr.width]="at.width" [attr.height]="at.height" [attr.fill]="look().sky" />
      @for (hill of hills(); track $index) {
        <ellipse
          [attr.cx]="hill.x"
          [attr.cy]="hill.y"
          [attr.rx]="hill.rx"
          [attr.ry]="hill.ry"
          [attr.fill]="hill.fill"
        />
      }
      @for (one of steps(); track one.tier) {
        <rect
          [attr.y]="one.back"
          [attr.width]="at.width"
          [attr.height]="at.height"
          [attr.fill]="one.top"
        />
        <rect
          [attr.y]="one.front"
          [attr.width]="at.width"
          [attr.height]="at.height"
          [attr.fill]="one.side"
        />
        <path [attr.d]="one.edge" [attr.stroke]="one.rim" [attr.stroke-width]="one.thick" />
      }
      @for (beach of beaches(); track $index) {
        <path [attr.d]="beach" [attr.fill]="sand()" />
      }
      @if (pool(); as pool) {
        <path [attr.d]="pool.bed" [attr.fill]="pool.dry" />
        <path [attr.d]="pool.cracks" [attr.stroke]="pool.crack" [attr.stroke-width]="pool.thin" />
        @for (one of pool.pebbles; track $index) {
          <ellipse
            [attr.cx]="one.x"
            [attr.cy]="one.y"
            [attr.rx]="one.r"
            [attr.ry]="one.r * 0.6"
            fill="#a9a294"
          />
        }
        <path [attr.d]="pool.damp" [attr.fill]="pool.wet" />
        <path
          [attr.d]="pool.water"
          [attr.fill]="blue"
          [attr.stroke]="rim"
          [attr.stroke-width]="pool.thin * 2"
        />
      }
      @if (shore(); as shore) {
        <path
          [attr.d]="shore.edge"
          [attr.fill]="sand()"
          [attr.stroke]="foam"
          [attr.stroke-width]="shore.thick"
        />
      }
      @if (frame().season === 'winter') {
        <path class="snow" [attr.d]="flakes()" />
      }
      @if (frame().rain) {
        <rect [attr.width]="at.width" [attr.height]="at.height" fill="#5d7690" opacity="0.32" />
        <path class="rain" [attr.d]="rain()" />
      }
    </svg>
    @for (one of herd(); track one.key) {
      <div
        class="one"
        [attr.data-does]="one.does"
        [style.width.px]="one.size"
        [style.z-index]="one.near"
        [style.translate]="one.x + 'px ' + one.y + 'px'"
        [style.--when]="one.when + 's'"
        [style.--dx]="one.dx + 'px'"
        [style.--dy]="one.dy + 'px'"
        [style.--bites]="one.bites"
      >
        <!-- A new step begins the movement anew. -->
        @for (step of [one.step]; track step) {
          <app-wild-picture [kind]="one.kind" />
        }
      </div>
    }
  `,
  styleUrl: './wild-scene.css',
  host: { '[style.--hop]': 'hop', '[style.--snap]': 'snap' },
})
export class WildScene {
  readonly frame = input.required<WildFrame>();
  readonly layout = input.required<WildLayout>();
  /** How much of the time is gone; null when no time counts. */
  readonly gone = input<number | null>(null);
  /** In the small films everybody is bigger. */
  readonly zoom = input(1);
  protected readonly hop = `${HOP}s`;
  protected readonly snap = `${SNAP}s`;
  protected readonly blue = POOL_WATER;
  protected readonly rim = POOL_RIM;
  protected readonly foam = FOAM;
  protected readonly look = computed(() => LAND_LOOKS[this.frame().land]);

  protected readonly steps = computed(() => {
    const { water, tiers, season } = this.frame();
    const at = this.layout();
    const look = this.look();
    const snow = season === 'winter';
    return water
      .map((wet, tier) => {
        const { y, z } = groundOf(tier);
        const front = tier ? onScreen(at, [0, y, z + DEPTH / 2])[1] : at.height;
        const back = onScreen(at, [0, y, z - DEPTH / 2 - (tier === tiers - 1 ? 1.2 : 0)])[1];
        const bump = at.scale * 0.42;
        const bumps = Math.ceil(at.width / bump);
        return {
          tier,
          back,
          front,
          top: wet ? WATER[tier]! : snow ? SNOW : look.ground[tier]!,
          side: wet ? WATER_SIDE : look.side,
          rim: wet ? FOAM : snow ? SNOW : look.ground[tier]!,
          thick: at.scale * (wet ? 0.07 : 0.13),
          edge: tier ? `M0 ${front}${`q${bump / 2} ${bump * 0.32} ${bump} 0`.repeat(bumps)}` : '',
        };
      })
      .reverse();
  });
  protected readonly hills = computed(() => {
    const at = this.layout();
    const { tiers, season, land } = this.frame();
    const golden = season !== 'summer' && land !== 'alps';
    const { y, z } = groundOf(tiers - 1);
    const [, base] = onScreen(at, [0, y, z - DEPTH / 2 - 1.2]);
    return (golden ? AUTUMN_HILLS : this.look().far).flatMap((fill, row) =>
      [0, 1, 2, 3].map((n) => ({
        x: at.width * (n / 3 + (row ? 0.14 : -0.04)),
        y: base + at.scale * 0.2,
        rx: at.width * 0.26,
        ry: at.scale * (row ? 0.75 : 1.35) * (n % 2 ? 0.8 : 1.1),
        fill,
      })),
    );
  });
  /** The pool in front, which dries up. In the small films there is no room for it. */
  protected readonly pool = computed(() => {
    const at = this.layout();
    const { land, water } = this.frame();
    if (water[0] || roomOf(at) < 1) return null;
    const { z, rx, rz } = poolOf(at);
    const spot = ([x, deep]: readonly [number, number], size = 1) =>
      onScreen(at, [x * rx * size, 0, z + deep * rz * size]);
    const line = (all: readonly (readonly [number, number])[], size = 1) =>
      `M${all
        .map((one) =>
          spot(one, size)
            .map((n) => n.toFixed(1))
            .join(' '),
        )
        .join('L')}`;
    const left = waterLeft(this.gone() ?? 0);
    const [dry, wet, crack] = BOTTOM[land];
    return {
      dry,
      wet,
      crack,
      thin: at.scale * 0.04,
      bed: `${line(POOL_EDGE, 1.03)}Z`,
      damp: `${line(POOL_EDGE, Math.min(1, left * 1.16 + 0.03))}Z`,
      water: `${line(POOL_EDGE, left)}Z`,
      cracks: CRACKS.map((one) => line(one)).join(''),
      pebbles: PEBBLES.map(([px, pz, size]) => {
        const [x, y] = spot([px, pz]);
        return { x, y, r: size * at.scale };
      }),
    };
  });
  protected readonly sand = computed(() => BOTTOM[this.frame().land][0]);
  /** A strip of beach along the foot of every step that stands in water. */
  protected readonly beaches = computed(() => {
    const at = this.layout();
    const gone = this.gone();
    if (!gone) return [];
    const half = at.width / 2 / at.scale + 1;
    return beaches(this.frame().water).map((tier) => {
      const foot = groundOf(tier - 1).y;
      const z = groundOf(tier).z + DEPTH / 2;
      const spots = Array.from({ length: 81 }, (_, n) => {
        const x = half * (n / 40 - 1);
        return onScreen(at, [x, foot + beachHigh(gone) * edgeAt(x), z]);
      });
      const [, low] = onScreen(at, [0, foot, z + 0.1]);
      const top = spots.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
      return `M${spots[0]![0]} ${low}L${top}L${spots.at(-1)![0]} ${low}Z`;
    });
  });
  /** Where the lowest step is water, the shore comes out of it. */
  protected readonly shore = computed(() => {
    const at = this.layout();
    const { water } = this.frame();
    const gone = this.gone();
    if (!water[0] || !gone) return null;
    const half = at.width / 2 / at.scale + 0.5;
    const deep = shoreDeep(at);
    const edge = Array.from({ length: 41 }, (_, n) => {
      const x = half * (n / 20 - 1);
      return onScreen(at, [x, 0, shoreAt(x, gone, deep)])
        .map((value) => value.toFixed(1))
        .join(' ');
    });
    const low = at.height + 40;
    return {
      thick: at.scale * 0.07,
      edge: `M-40 ${low}L${edge.join('L')}L${at.width + 40} ${low}Z`,
    };
  });
  protected readonly rain = computed(() => {
    const { width, height } = this.layout();
    return Array.from({ length: 46 }, (_, n) => {
      const [x, y] = [((n * 0.618) % 1) * width, ((n * 0.377) % 1) * height];
      return `M${x.toFixed(0)} ${y.toFixed(0)}l-3 16`;
    }).join('');
  });

  protected readonly flakes = computed(() => {
    const { width, height } = this.layout();
    return Array.from({ length: 60 }, (_, n) => {
      const [x, y] = [((n * 0.618) % 1) * width, ((n * 0.377) % 1) * height];
      return `M${x.toFixed(0)} ${y.toFixed(0)}h0`;
    }).join('');
  });

  protected readonly herd = computed(() => {
    const at = this.layout();
    const zoom = this.zoom();
    const { creatures, step } = this.frame();
    const place = (one: Creature, to = one.at): readonly [number, number] => {
      const [x, y] = onScreen(at, to);
      const size = one.size * at.scale * zoom;
      // Its feet are where the ground is; a picture has a little air under them.
      return [x - size / 2, y - size * 0.92];
    };
    return creatures.map((one) => {
      const [x, y] = place(one);
      const [goal] = one.to;
      const [gx, gy] = goal ? place(one, goal) : [x, y];
      const size = one.size * at.scale * zoom;
      const moves = one.does !== 'waits';
      return {
        key: one.key,
        kind: one.kind,
        does: one.does,
        size,
        x,
        y,
        near: Math.round((20 - one.at[1] * 4 + one.at[2]) * 10) + (one.does === 'eats' ? 100 : 0),
        when: one.when,
        dx: gx + size * 0.28 - x,
        dy: gy - y - 4,
        bites: one.to.length,
        step: moves ? step : -1,
      };
    });
  });
}
