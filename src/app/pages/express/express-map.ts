import { Component, computed, input } from '@angular/core';
import { ExpressFace } from './express-face';
import type { ExpressFrame } from './express-frame';
import {
  along,
  CAR,
  CAR_FRONT,
  carX,
  ENGINE,
  fieldSpot,
  PITCH,
  PLATFORM,
  project,
  trackInset,
  viewFor,
  WAGON,
  wagonX,
  waitX,
} from './express-layout';

/** The land each stop lies in, for the flat scene: sky, far hills, near hills. */
const LANDS = [
  ['#cfeaf8', '#a9d6a0', '#86c46e'],
  ['#d8ecff', '#b3cfe8', '#8fcf9a'],
  ['#fdeccb', '#e7c58a', '#c7cf7a'],
  ['#d7f0ee', '#9fcfc0', '#6fb58a'],
  ['#e4e2fb', '#b9b2e2', '#94bf8e'],
  ['#ffe0d2', '#eab39c', '#b7c47e'],
] as const;

/** The passengers' carriages have a colour each, and a number where it matters. */
export const CAR_COLORS = ['#c8372d', '#2f6fc4', '#d99a00', '#2f8f5b', '#7a4fc4'] as const;

/**
 * The flat train: what a device without WebGL shows, and what the film is drawn with. It uses the
 * same camera as the 3D world, so the page's buttons lie over it in just the same way.
 */
@Component({
  selector: 'app-express-map',
  imports: [ExpressFace],
  template: `<svg
    [attr.viewBox]="'0 0 ' + view().width + ' ' + view().height"
    aria-hidden="true"
    preserveAspectRatio="none"
  >
    <rect width="100%" height="100%" [attr.fill]="land()[0]" />
    <path [attr.d]="hills().far" [attr.fill]="land()[1]" />
    <path [attr.d]="hills().near" [attr.fill]="land()[2]" />
    <rect x="0" [attr.y]="ground()" width="100%" height="100%" fill="#7fbf63" />
    <path [attr.d]="bed()" fill="#b9a184" />
    <path [attr.d]="rail()" fill="none" stroke="#6a5a52" [attr.stroke-width]="unit() * 0.06" />
    @if (press() > 0) {
      <rect width="100%" height="100%" fill="#ff7a3a" [attr.opacity]="press() * 0.34" />
      <rect
        width="100%"
        [attr.height]="ground() * 0.6"
        fill="#3d3a86"
        [attr.opacity]="press() * 0.4"
      />
      @for (puff of puffs(); track $index) {
        <circle
          class="puff"
          [style.--i]="$index"
          [attr.cx]="puff.x"
          [attr.cy]="puff.y"
          [attr.r]="puff.r"
          [attr.fill]="press() > 0.75 ? '#c9c3cf' : '#ffffff'"
          opacity=".85"
        />
      }
    }
    <g
      class="train"
      [class.is-off]="frame().riding"
      [class.is-hot]="press() > 0.6 && !frame().late"
      [class.is-late]="frame().late"
      [style.--jerk]="(view().side === 'left' ? -14 : 14) + 'px'"
    >
      <g [attr.transform]="engine()">
        <path d="M-.95 .3H.85V.55H-.95z" fill="#5a2a20" />
        <path d="M-.78 .55H.28V1.24H-.78z" fill="#2f7f6a" />
        <circle cx="-.78" cy=".895" r=".345" fill="#3f9a82" />
        <path d="M-.62 1.2H-.38V1.62L-.3 1.86H-.7L-.62 1.62z" fill="#c8372d" />
        <path d="M-.12 1.24a.17 .17 0 0 1 .34 0z" fill="#ffcb3d" />
        <path d="M.24 .55H.86V1.72H.24z" fill="#c8372d" />
        <path d="M.36 1.12H.74V1.54H.36z" fill="#cdeefd" />
        <path d="M.14 1.7H.96V1.84H.14z" fill="#5a2a20" />
        @for (x of [-0.6, -0.1, 0.5]; track x) {
          <circle [attr.cx]="x" cy=".24" r=".26" fill="#3b2b28" />
          <circle [attr.cx]="x" cy=".24" r=".12" fill="#ffcb3d" />
        }
        <path d="M-.95 .3L-1.12 .05H-.84z" fill="#ffcb3d" />
      </g>
      @if (frame().mode === 'seat') {
        @for (car of cars(); track $index) {
          <g [attr.transform]="car.at">
            <path d="M-.52 .7H.52V1.68H-.52z" fill="#fff3dc" opacity=".55" />
            <path d="M-.5 .7V1.7M.5 .7V1.7" stroke="#6b4a34" stroke-width=".07" />
            <circle cx="-.3" cy=".2" r=".2" fill="#3b2b28" />
            <circle cx=".3" cy=".2" r=".2" fill="#3b2b28" />
          </g>
        }
        @for (one of riders(); track one.thing) {
          @if (one.seated) {
            <g class="who" [attr.transform]="one.at">
              <g [class.is-up]="one.up" [appExpressFace]="one.thing" />
            </g>
          }
        }
        @for (car of cars(); track $index) {
          <g [attr.transform]="car.at">
            <path d="M-.56 .28H.56V.74H-.56z" [attr.fill]="car.color" />
            <path d="M-.6 .7H.6V.8H-.6z" fill="#fff3dc" />
            <path d="M-.62 1.7Q0 1.98 .62 1.7V1.64H-.62z" [attr.fill]="car.color" />
          </g>
        }
      } @else {
        <g [attr.transform]="wagon().at">
          <path [attr.d]="wagon().bed" fill="#8a5530" />
          @for (x of [-1.5, -0.9, 0.9, 1.5]; track x) {
            <circle [attr.cx]="x" cy=".2" r=".22" fill="#3b2b28" />
          }
        </g>
        @for (crate of crates(); track $index) {
          <rect
            [attr.x]="crate.x - crate.r"
            [attr.y]="crate.y - crate.r"
            [attr.width]="crate.r * 2"
            [attr.height]="crate.r * 2"
            [attr.rx]="crate.r * 0.12"
            fill="#d9a05e"
            stroke="#8a5530"
            [attr.stroke-width]="crate.r * 0.09"
          />
        }
      }
    </g>
    @if (frame().late) {
      <g class="cloud" fill="#fff" opacity=".92">
        @for (puff of cloud(); track $index) {
          <circle [style.--i]="$index" [attr.cx]="puff.x" [attr.cy]="puff.y" [attr.r]="puff.r" />
        }
      </g>
    }
    <path [attr.d]="platform().top" fill="#e2d3bd" />
    <path [attr.d]="platform().edge" fill="#fff6e0" />
    <path [attr.d]="platform().wall" fill="#b9866a" />
    @for (one of riders(); track one.thing) {
      @if (!one.seated || one.bag) {
        <g class="who" [attr.transform]="one.at">
          <g [class.is-up]="one.up" [appExpressFace]="one.thing" />
        </g>
      }
    }
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .is-up {
      translate: 0 -5px;
    }
    @media (prefers-reduced-motion: no-preference) {
      .who {
        transition: transform 0.3s ease-out;
      }
      .is-off {
        animation: chug 0.5s ease-in-out infinite alternate;
      }
      .is-hot {
        animation: chug 0.09s linear infinite alternate;
      }
      .is-late {
        animation: jerk 0.9s ease-out;
      }
      .puff {
        animation: rise 1.4s ease-in-out calc(var(--i) * -0.3s) infinite alternate;
      }
      .cloud circle {
        animation: blow 0.6s ease-out calc(var(--i) * 50ms) backwards;
        transform-box: fill-box;
        transform-origin: center;
      }
    }
    :host-context(.calm-motion) .who {
      transition: none;
    }
    :host-context(.calm-motion) .is-off,
    :host-context(.calm-motion) .is-hot,
    :host-context(.calm-motion) .is-late,
    :host-context(.calm-motion) .puff,
    :host-context(.calm-motion) .cloud circle {
      animation: none;
    }
    @keyframes jerk {
      12% {
        translate: var(--jerk) -3px;
      }
      30% {
        translate: 0;
      }
      45% {
        translate: calc(var(--jerk) * 0.4) -1px;
      }
    }
    @keyframes rise {
      to {
        translate: 4px -9px;
      }
    }
    @keyframes blow {
      from {
        scale: 0;
      }
    }
    @keyframes chug {
      to {
        translate: 0 -2px;
      }
    }
  `,
})
export class ExpressMap {
  readonly frame = input.required<ExpressFrame>();
  /** The box it is drawn into; the same one the page measures for its buttons. */
  readonly width = input(0);
  readonly height = input(0);

  protected readonly view = computed(() => {
    const { mode, size, side, bags, timed } = this.frame();
    const inset = timed ? trackInset(this.height()) : 0;
    return viewFor(this.width(), this.height(), {
      mode,
      size,
      side,
      bags: bags.length > 0,
      inset,
    });
  });
  protected readonly unit = computed(() => project(this.view(), 0, 0.9, CAR_FRONT).scale);
  protected readonly land = computed(() => LANDS[this.frame().stop % LANDS.length]!);
  /** Where the meadow begins, behind the track. */
  protected readonly ground = computed(() => project(this.view(), 0, 0, -3).y);
  protected readonly hills = computed(() => {
    const { width } = this.view();
    const y = this.ground();
    const wave = (high: number, steps: number, lean: number) => {
      const step = width / steps;
      const tops = Array.from({ length: steps }, (_, n) => {
        const x = n * step;
        const top = y - high * (0.65 + 0.35 * Math.abs(Math.sin(n * 2.1 + lean)));
        return `Q${x + step / 2} ${top * 2 - y} ${x + step} ${y}`;
      });
      return `M0 ${y}${tops.join('')}V${y + 4}H0z`;
    };
    const { stop } = this.frame();
    return { far: wave(y * 0.3, 3, stop), near: wave(y * 0.16, 5, stop + 1) };
  });

  /** World units, y up, scaled to the plane the train's side is in. */
  private stand(x: number, z = CAR_FRONT, flip = false): string {
    const at = project(this.view(), x, 0, z);
    const s = at.scale * 0.95;
    return `translate(${at.x} ${at.y}) scale(${flip ? -s : s} ${-s})`;
  }
  protected readonly engine = computed(() =>
    this.stand(along(this.view(), ENGINE / 2), CAR_FRONT, this.view().side === 'right'),
  );
  /** The steam in the boiler: 0 without a clock, 1 when the time is over. */
  protected readonly press = computed(() => {
    const { late, clock } = this.frame();
    return late ? 1 : clock === null ? 0 : 1 - clock;
  });
  /** More and more smoke over the chimney. */
  protected readonly puffs = computed(() => {
    const view = this.view();
    const back = view.side === 'left' ? 1 : -1;
    const from = project(view, along(view, ENGINE / 2 - 0.5), 1.9, 0);
    const press = this.press();
    return Array.from({ length: Math.ceil(press * 7) }, (_, n) => ({
      x: from.x + back * from.scale * n * 0.22,
      y: from.y - from.scale * (0.1 + n * 0.16),
      r: from.scale * (0.09 + n * 0.035 + press * 0.08),
    }));
  });
  /** What the boiler lets go at the end, low by the wheels of the engine. */
  protected readonly cloud = computed(() => {
    const view = this.view();
    return Array.from({ length: 9 }, (_, n) => {
      const at = project(view, along(view, -0.3 + n * 0.27), 0.1 + (n % 3) * 0.12, 0.6);
      return { x: at.x, y: at.y, r: at.scale * (0.17 + ((n * 5) % 4) * 0.05) };
    });
  });
  protected readonly cars = computed(() =>
    Array.from({ length: this.view().size }, (_, car) => ({
      at: this.stand(carX(this.view(), car)),
      color: CAR_COLORS[car % CAR_COLORS.length]!,
    })),
  );
  protected readonly wagon = computed(() => {
    const half = WAGON.width / 2;
    return {
      at: this.stand(wagonX(this.view())),
      bed: `M${-half} .3H${half}V${WAGON.bed}H${-half}z`,
    };
  });
  protected readonly crates = computed(() =>
    [0, 1, 2, 3].map((field) => {
      const { x, y, z } = fieldSpot(this.view(), field);
      const at = project(this.view(), x, y, z);
      return { x: at.x, y: at.y, r: at.scale * WAGON.crate * 0.48 };
    }),
  );
  protected readonly riders = computed(() => {
    const { riders, bags, picked, speaking, spots } = this.frame();
    const view = this.view();
    const face = (x: number, y: number, z: number, size: number) => {
      const at = project(view, x, y, z);
      return `translate(${at.x} ${at.y}) scale(${(at.scale * size) / 40})`;
    };
    return [
      ...riders.map((one) => ({ ...one, bag: false })),
      ...bags.map((one) => ({ ...one, bag: true })),
    ].map(({ thing, car, wait, bag }) => ({
      thing,
      bag,
      seated: car !== null,
      up: thing === picked || thing === speaking,
      at:
        car === null
          ? face(waitX(view, wait, spots), PLATFORM.y + 0.52, PLATFORM.z, 0.98)
          : bag
            ? face(carX(view, car), CAR.roof + 0.4, 0, 0.7)
            : face(carX(view, car), 1.2, 0.2, Math.min(1, PITCH * 0.82)),
    }));
  });

  private line(from: number, to: number, y: number, z: number, z2 = z, y2 = y) {
    const view = this.view();
    const a = project(view, from, y, z);
    const b = project(view, to, y, z);
    const c = project(view, to, y2, z2);
    const d = project(view, from, y2, z2);
    return `M${a.x} ${a.y}L${b.x} ${b.y}L${c.x} ${c.y}L${d.x} ${d.y}z`;
  }
  protected readonly bed = computed(() => this.line(-40, 40, -0.06, -0.75, 0.85));
  protected readonly rail = computed(() => {
    const view = this.view();
    return [-0.32, 0.36]
      .map((z) => {
        const a = project(view, -40, 0, z);
        const b = project(view, 40, 0, z);
        return `M${a.x} ${a.y}L${b.x} ${b.y}`;
      })
      .join('');
  });
  protected readonly platform = computed(() => {
    const { y, back, front } = PLATFORM;
    return {
      top: this.line(-40, 40, y, back, front),
      edge: this.line(-40, 40, y + 0.005, back, back + 0.14),
      wall: this.line(-40, 40, y, front, front, y - 0.8),
    };
  });
}
