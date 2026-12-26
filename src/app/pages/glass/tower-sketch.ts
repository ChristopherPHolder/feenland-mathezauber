import { Component, computed, input } from '@angular/core';
import { Tower, turnTower } from './glass-shapes';

const C = Math.cos(Math.PI / 6);
const S = 0.5;

interface Face {
  readonly d: string;
  readonly kind: 'top' | 'left' | 'right';
  /** On a square where the tower is the child's own idea. */
  readonly own: boolean;
}

/**
 * The crystal tower drawn flat in three-quarter view, for devices without 3D (and the tests):
 * cubes on a plate seen from the front right, turned by quarter turns like the 3D turntable,
 * with a gold marker at the plate's front edge and a faint square for every square of the plan.
 * A finished tower throws its light on the table.
 */
@Component({
  selector: 'app-tower-sketch',
  host: { 'aria-hidden': 'true' },
  template: `<svg [attr.viewBox]="box().view">
    <ellipse
      class="table"
      [class.lit]="glow()"
      [attr.cx]="table().x"
      [attr.cy]="table().y"
      [attr.rx]="table().r"
      [attr.ry]="table().r * 0.5"
    />
    <path class="plate" [attr.d]="plate()" />
    @for (square of squares(); track $index) {
      <path class="square" [class.own]="square.own" [attr.d]="square.d" />
    }
    <path class="front" [attr.d]="front()" />
    @if (cage(); as cage) {
      <path class="cage" [attr.d]="cage.back" />
    }
    @for (face of faces(); track $index) {
      <path [class]="face.kind" [class.glow]="glow()" [class.own]="face.own" [attr.d]="face.d" />
    }
    @if (cage(); as cage) {
      <path class="cage" [attr.d]="cage.front" />
    }
  </svg>`,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .table {
      fill: #a97a4c;
      transition: fill 0.8s ease;
    }
    .table.lit {
      fill: #ffe9a8;
    }
    .square {
      fill: #f3ecdc;
    }
    .square.own {
      fill: #ffd34d;
    }
    .plate {
      fill: #d9cdb4;
      stroke: #8f7a55;
      stroke-width: 0.04;
    }
    .front {
      fill: var(--gold-deep, #c58a00);
    }
    path.top,
    path.left,
    path.right {
      stroke: #2f4a8a;
      stroke-width: 0.035;
      stroke-linejoin: round;
    }
    .cage {
      fill: none;
      stroke: #ffc53d;
      stroke-width: 0.075;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .top {
      fill: #d8f0ff;
    }
    .left {
      fill: #8ec8f5;
    }
    .right {
      fill: #6aa6e6;
    }
    .glow.top {
      fill: #fffbe0;
    }
    .own.top {
      fill: #ffe48a;
    }
    .own.left {
      fill: #ffce4a;
    }
    .own.right {
      fill: #eeb02c;
    }
  `,
})
export class TowerSketch {
  readonly tower = input.required<Tower>();
  /** Quarter turns clockwise, seen from above. */
  readonly turn = input(0);
  readonly glow = input(false);
  /** Squares to show in gold, by their place in the tower before it turned. */
  readonly own = input<readonly number[]>([]);
  /** A glass box stands round this tower; cubes added to it are gold. */
  readonly boxed = input<Tower | null>(null);

  private readonly shown = computed(() => {
    return this.turned(this.tower());
  });
  /** The gold squares as a little tower of ones, so they turn with the cubes. */
  private readonly gold = computed(() => {
    const { w, d, heights } = this.tower();
    const own = new Set(this.own());
    return this.turned({ w, d, heights: heights.map((_, index) => (own.has(index) ? 1 : 0)) });
  });

  private readonly before = computed(() => {
    const boxed = this.boxed();
    return boxed && this.turned(boxed);
  });
  /** The box's edges behind the cubes and in front of them. */
  protected readonly cage = computed(() => {
    const boxed = this.boxed();
    if (!boxed) return null;
    const { w, d } = this.shown();
    const top = Math.max(...boxed.heights);
    const line = (...points: [number, number, number][]) =>
      this.path(points.map(([x, y, z]) => this.point(x, y, z))).slice(0, -1);
    return {
      back: line([0, 0, d], [0, 0, 0], [w, 0, 0]) + line([0, 0, 0], [0, top, 0]),
      front:
        line([0, 0, d], [w, 0, d], [w, 0, 0], [w, top, 0], [0, top, 0], [0, top, d], [0, 0, d]) +
        line([0, top, d], [w, top, d], [w, top, 0]) +
        line([w, top, d], [w, 0, d]),
    };
  });

  private turned(tower: Tower) {
    let turned = tower;
    for (let i = 0; i < ((this.turn() % 4) + 4) % 4; i++) turned = turnTower(turned);
    return turned;
  }

  /** A point on the plate (x across, z towards the front, y up) on the page. */
  private point(x: number, y: number, z: number): [number, number] {
    return [(x - z) * C, (x + z) * S - y];
  }

  private path(points: [number, number][]) {
    return 'M' + points.map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join('L') + 'Z';
  }

  protected readonly box = computed(() => {
    const { w, d, heights } = this.shown();
    const top = Math.max(1, ...heights, ...(this.boxed()?.heights ?? []));
    const corners = [
      this.point(0, top, 0),
      this.point(w, 0, 0),
      this.point(0, 0, d),
      this.point(w, 0, d),
      this.point(w, top, 0),
      this.point(0, top, d),
    ];
    const xs = corners.map((c) => c[0]);
    const ys = corners.map((c) => c[1]);
    const pad = 0.35;
    const x0 = Math.min(...xs) - pad;
    const y0 = Math.min(...ys) - pad;
    return {
      view: `${x0} ${y0} ${Math.max(...xs) - x0 + pad} ${Math.max(...ys) - y0 + pad + 0.3}`,
    };
  });

  protected readonly plate = computed(() => {
    const { w, d } = this.shown();
    const m = 0.15;
    return this.path([
      this.point(-m, 0, -m),
      this.point(w + m, 0, -m),
      this.point(w + m, 0, d + m),
      this.point(-m, 0, d + m),
    ]);
  });

  /** The table the plate stands on. */
  protected readonly table = computed(() => {
    const { w, d } = this.shown();
    const [x, y] = this.point(w / 2, 0, d / 2);
    return { x, y: y + 0.12, r: Math.hypot(w, d) * 0.62 + 0.35 };
  });

  protected readonly squares = computed(() => {
    const { w, d } = this.shown();
    const gold = this.gold();
    return Array.from({ length: w * d }, (_, index) => {
      const x = index % w;
      const z = Math.floor(index / w);
      const own = gold.heights[index] > 0;
      const m = own ? 0.02 : 0.08;
      return {
        own,
        d: this.path([
          this.point(x + m, 0, z + m),
          this.point(x + 1 - m, 0, z + m),
          this.point(x + 1 - m, 0, z + 1 - m),
          this.point(x + m, 0, z + 1 - m),
        ]),
      };
    });
  });

  /** The marker sits on the edge that was the front before turning. */
  protected readonly front = computed(() => {
    const { w, d } = this.shown();
    const edge = ((this.turn() % 4) + 4) % 4;
    const mid: [number, number, number][] = [
      [w / 2, 0, d + 0.15],
      [-0.15, 0, d / 2],
      [w / 2, 0, -0.15],
      [w + 0.15, 0, d / 2],
    ];
    const [x, , z] = mid[edge];
    const out = [
      [0, 0.32],
      [-0.32, 0],
      [0, -0.32],
      [0.32, 0],
    ][edge];
    const side = edge % 2 ? [0, 0.22] : [0.22, 0];
    return this.path([
      this.point(x - side[0], 0, z - side[1]),
      this.point(x + side[0], 0, z + side[1]),
      this.point(x + out[1], 0, z + out[0]),
    ]);
  });

  protected readonly faces = computed(() => {
    const { w, d, heights } = this.shown();
    const gold = this.gold();
    const before = this.before();
    const at = (x: number, z: number) => heights[z * w + x] ?? 0;
    const cubes: [number, number, number][] = [];
    for (let z = 0; z < d; z++)
      for (let x = 0; x < w; x++) for (let y = 0; y < at(x, z); y++) cubes.push([x, y, z]);
    // Back to front, bottom to top: later cubes cover earlier ones.
    cubes.sort((a, b) => a[0] + a[2] - (b[0] + b[2]) || a[1] - b[1]);
    const faces: Face[] = [];
    for (const [x, y, z] of cubes) {
      const own = gold.heights[z * w + x] > 0 || y >= (before?.heights[z * w + x] ?? Infinity);
      const p = (dx: number, dy: number, dz: number) => this.point(x + dx, y + dy, z + dz);
      faces.push({
        kind: 'left',
        own,
        d: this.path([p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)]),
      });
      faces.push({
        kind: 'right',
        own,
        d: this.path([p(1, 0, 0), p(1, 0, 1), p(1, 1, 1), p(1, 1, 0)]),
      });
      faces.push({
        kind: 'top',
        own,
        d: this.path([p(0, 1, 0), p(1, 1, 0), p(1, 1, 1), p(0, 1, 1)]),
      });
    }
    return faces;
  });
}
