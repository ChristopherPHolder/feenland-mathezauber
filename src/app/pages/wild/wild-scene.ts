import { Component, computed, input } from '@angular/core';
import { type Creature, HOP, SNAP, type WildFrame } from './wild-frame';
import { DEPTH, groundOf, onScreen, type WildLayout } from './wild-layout';
import { FOAM, LAND_LOOKS, WATER, WATER_SIDE } from './wild-looks';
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
  /** In the small films everybody is bigger. */
  readonly zoom = input(1);
  protected readonly hop = `${HOP}s`;
  protected readonly snap = `${SNAP}s`;
  protected readonly look = computed(() => LAND_LOOKS[this.frame().land]);

  protected readonly steps = computed(() => {
    const { water, tiers } = this.frame();
    const at = this.layout();
    const look = this.look();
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
          top: wet ? WATER[tier]! : look.ground[tier]!,
          side: wet ? WATER_SIDE : look.side,
          rim: wet ? FOAM : look.ground[tier]!,
          thick: at.scale * (wet ? 0.07 : 0.13),
          edge: tier ? `M0 ${front}${`q${bump / 2} ${bump * 0.32} ${bump} 0`.repeat(bumps)}` : '',
        };
      })
      .reverse();
  });
  protected readonly hills = computed(() => {
    const at = this.layout();
    const { tiers } = this.frame();
    const { y, z } = groundOf(tiers - 1);
    const [, base] = onScreen(at, [0, y, z - DEPTH / 2 - 1.2]);
    return this.look().far.flatMap((fill, row) =>
      [0, 1, 2, 3].map((n) => ({
        x: at.width * (n / 3 + (row ? 0.14 : -0.04)),
        y: base + at.scale * 0.2,
        rx: at.width * 0.26,
        ry: at.scale * (row ? 0.75 : 1.35) * (n % 2 ? 0.8 : 1.1),
        fill,
      })),
    );
  });
  protected readonly rain = computed(() => {
    const { width, height } = this.layout();
    return Array.from({ length: 46 }, (_, n) => {
      const [x, y] = [((n * 0.618) % 1) * width, ((n * 0.377) % 1) * height];
      return `M${x.toFixed(0)} ${y.toFixed(0)}l-3 16`;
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
