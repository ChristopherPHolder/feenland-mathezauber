import { Component, computed, input } from '@angular/core';
import type { Bit } from '../../shared/bits/bits';
import { Bits } from '../../shared/bits/bits-art';
import { turnOf } from '../../shared/three/time-gone';
import type { FarmFrame } from './farm-frame';
import { lanternsOf, veilAt } from './farm-evening';
import { goodAt, layoutFor, project, shapeOf, slotAt, standsAt, TRAY } from './farm-layout';
import { LOOK } from './farm-look';
import {
  BEAST_SIZE,
  beastBits,
  foxBits,
  goodBits,
  lanternBits,
  pigBits,
  truckBits,
} from './farm-pictures';
import { BEASTS, GOODS } from './farm-rules';

const ANIMALS = Object.fromEntries(BEASTS.map((beast) => [beast, beastBits(beast)]));
const THINGS = GOODS.map(goodBits);
const PEOPLE = [pigBits(), foxBits()];
const TRUCKS = ['#3f9a6a', '#d9594c', '#4a7fc4'].map(truckBits);

interface Put {
  readonly key: string;
  readonly at: string;
  readonly bits: readonly Bit[];
  readonly glad?: boolean;
}

/** The farm without WebGL: the same things in the same places, drawn flat. */
@Component({
  selector: 'app-farm-scene',
  imports: [Bits],
  template: `
    @let at = layout();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <rect [attr.width]="at.width" [attr.height]="at.height" [attr.fill]="look.grass" />
      <path [attr.d]="meadow()" [attr.fill]="look.grass2" />
      <path [attr.d]="road()" [attr.fill]="look.road" [attr.stroke]="look.road2" stroke-width="4" />
      @for (yard of yards(); track $index) {
        <path
          [attr.d]="yard.ground"
          [attr.fill]="look.yard"
          [attr.stroke]="look.fence"
          [attr.stroke-width]="at.scale * 0.09"
          stroke-linejoin="round"
        />
        <path [attr.d]="yard.straw" [attr.fill]="look.straw" />
      }
      <path [attr.d]="trays().boxes" [attr.fill]="look.wood" />
      <path [attr.d]="trays().slots" [attr.fill]="look.slot" />
      <path
        [attr.d]="trays().wishes"
        fill="none"
        [attr.stroke]="look.wish"
        [attr.stroke-width]="at.scale * 0.035"
      />
      @for (one of trucks(); track one.key) {
        <g [attr.transform]="one.at">
          <g class="truck"><g [appBits]="one.bits"></g></g>
        </g>
      }
      @if (leaving(); as one) {
        <g [attr.transform]="one.at">
          <g class="leaves"><g [appBits]="one.bits"></g></g>
        </g>
      }
      @for (one of figures(); track one.key) {
        <g [attr.transform]="one.at">
          <g class="comes">
            <g [class.glad]="one.glad"><g [appBits]="one.bits"></g></g>
          </g>
        </g>
      }
      @for (one of goods(); track one.key) {
        <g [attr.transform]="one.at">
          <g class="comes"><g [appBits]="one.bits"></g></g>
        </g>
      }
      <rect
        class="veil"
        [attr.width]="at.width"
        [attr.height]="at.height"
        [style.fill]="veil().fill"
        [style.opacity]="veil().opacity"
      />
      @for (one of lanterns(); track $index) {
        <g [attr.transform]="one.at" class="lantern" [class.on]="one.on">
          <circle r="1.2" cy="-.1" class="light" [attr.fill]="look.lamp" />
          <g [appBits]="lantern"></g>
          <circle r=".13" cy="-.64" class="bulb" />
        </g>
      }
      <rect
        class="night"
        [class.dark]="frame().mood === 'night'"
        [attr.width]="at.width"
        [attr.height]="at.height"
      />
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .night {
      fill: #17225e;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.6s;
    }
    .veil {
      pointer-events: none;
      transition: all 0.5s linear;
    }
    .light {
      opacity: 0;
      transition: opacity 0.4s;
    }
    .bulb {
      fill: #e9e2cf;
    }
    .on .light {
      opacity: 0.35;
    }
    .on .bulb {
      fill: #fff2a6;
    }
    .night.dark {
      fill: #17225e;
      opacity: 0.55;
    }
    .comes {
      animation: comes 0.45s cubic-bezier(0.3, 1.6, 0.5, 1) both;
    }
    .truck {
      animation: arrives 1s ease-out both;
    }
    .leaves {
      animation: leaves 1.4s 0.9s ease-in both;
    }
    .glad {
      animation: glad 0.4s ease-in-out infinite alternate;
    }
    @keyframes comes {
      from {
        transform: scale(0);
      }
    }
    @keyframes arrives {
      from {
        transform: translateX(40px);
      }
    }
    @keyframes leaves {
      to {
        transform: translateX(-60px);
      }
    }
    @keyframes glad {
      to {
        transform: translateY(-0.9px);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .comes,
      .truck,
      .glad {
        animation: none;
      }
      .leaves {
        animation-duration: 0.01s;
      }
    }
    :host-context(.calm-motion) .comes,
    :host-context(.calm-motion) .truck,
    :host-context(.calm-motion) .glad {
      animation: none;
    }
    :host-context(.calm-motion) .leaves {
      animation-duration: 0.01s;
    }
  `,
})
export class FarmScene {
  readonly frame = input.required<FarmFrame>();
  readonly timed = input(false);
  readonly width = input(0);
  readonly height = input(0);

  protected readonly look = LOOK;
  protected readonly lantern = lanternBits;
  /** The evening comes while the time runs out: the light, and one lantern after the other. */
  private readonly gone = computed(() => this.frame().gone ?? 0);
  protected readonly veil = computed(() => veilAt(this.gone()));
  protected readonly lanterns = computed(() => {
    const spots = lanternsOf(this.layout());
    return spots.map(({ x, z }, n) => ({
      at: this.put(x, z, 0.72),
      on: turnOf(this.gone(), n + 1, spots.length + 1) >= 0.5,
    }));
  });
  private readonly shape = computed(() => shapeOf(this.frame()), {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  });
  protected readonly layout = computed(() =>
    layoutFor(this.width(), this.height(), this.shape(), { timed: this.timed() }),
  );

  /** Puts a picture on the ground, or a little above it. */
  private put(x: number, z: number, size: number, y = 0): string {
    const at = this.layout();
    const spot = project(at, x, y, z);
    return `translate(${spot.x.toFixed(1)} ${spot.y.toFixed(1)}) scale(${(at.scale * spot.near * size).toFixed(3)})`;
  }
  private quad(x: number, z: number, w: number, d: number): string {
    const at = this.layout();
    const corner = (dx: number, dz: number) => {
      const spot = project(at, x + (dx * w) / 2, 0, z + (dz * d) / 2);
      return `${spot.x.toFixed(1)} ${spot.y.toFixed(1)}`;
    };
    return `M${corner(-1, -1)}L${corner(1, -1)}L${corner(1, 1)}L${corner(-1, 1)}Z`;
  }
  private round(x: number, z: number, r: number, y = 0): string {
    const at = this.layout();
    const spot = project(at, x, y, z);
    const [w, h] = [r * at.scale, r * at.scale * 0.77];
    return `M${(spot.x - w).toFixed(1)} ${spot.y.toFixed(1)}a${w.toFixed(1)} ${h.toFixed(1)} 0 1 0 ${(w * 2).toFixed(1)} 0a${w.toFixed(1)} ${h.toFixed(1)} 0 1 0 ${(-w * 2).toFixed(1)} 0`;
  }

  protected readonly meadow = computed(() => {
    const { width, height, scale } = this.layout();
    const step = scale * 1.8;
    return Array.from({ length: Math.ceil(width / step / 2) + 1 }, (_, n) => `M${(n * step * 2).toFixed(1)} 0h${step.toFixed(1)}v${height}h-${step.toFixed(1)}z`).join(''); // prettier-ignore
  });
  protected readonly road = computed(() => {
    const { road, width, scale } = this.layout();
    return this.quad(0, road, (width / scale) * 1.6 + 4, 1.3);
  });
  protected readonly yards = computed(() => {
    const { yards } = this.layout();
    const { places } = this.shape();
    return yards.map((yard, who) => ({
      ground: this.quad(yard.x, yard.z, yard.w, yard.d),
      straw: Array.from({ length: places[who]! }, (_, n) => {
        const { x, z } = standsAt(yard, n);
        return this.round(x, z, 0.46 * yard.size);
      }).join(''),
    }));
  });
  protected readonly trays = computed(() => {
    const { trays } = this.layout();
    const { trucks, mood } = this.frame();
    const order = trucks.length === 1 && mood !== 'party' ? trucks[0] : null;
    const slots = trays.flatMap((tray) => Array.from({ length: 10 }, (_, n) => ({ ...slotAt(tray, n), asked: !!order && tray.n * 10 + n < order[tray.good]! }))); // prettier-ignore
    return {
      boxes: trays.map(({ x, z }) => this.quad(x, z, TRAY.w, TRAY.d)).join(''),
      slots: slots.map(({ x, z }) => this.round(x, z, 0.125)).join(''),
      wishes: slots
        .filter(({ asked }) => asked)
        .map(({ x, z }) => this.round(x, z, 0.135))
        .join(''),
    };
  });
  private truck(n: number): string {
    const { x, z } = this.layout().trucks[n]!;
    return this.put(x, z, 0.3);
  }
  protected readonly trucks = computed<readonly Put[]>(() =>
    this.frame().trucks.flatMap(
      (order, n) =>
      order ? [{ key: `${this.frame().number} ${n} ${order.join()}`, at: this.truck(n), bits: TRUCKS[n % 3]! }] : [], // prettier-ignore
    ),
  );
  protected readonly leaving = computed<Put | null>(() => {
    const { leaves, mood } = this.frame();
    if (!leaves || mood !== 'full') return null;
    return { key: `${leaves.n}`, at: this.truck(leaves.truck), bits: TRUCKS[leaves.truck % 3]! };
  });
  protected readonly figures = computed<readonly Put[]>(() => {
    const { farms, number, mood, glad } = this.frame();
    const { yards, farmers } = this.layout();
    const happy = mood === 'full' || mood === 'party';
    return farms.flatMap(({ herd }, who) => {
      const yard = yards[who]!;
      const size = 0.24 * yard.size;
      const spots = herd.map((beast, n) => ({ beast, n, ...standsAt(yard, n) }));
      return [
        { key: `${number} ${who}`, at: this.put(farmers[who]!.x, farmers[who]!.z, size), bits: PEOPLE[who]!, glad: happy && glad === who }, // prettier-ignore
        ...spots
          .sort((a, b) => a.z - b.z)
          .map(({ beast, n, x, z }) => ({
            key: `${number} ${who} ${n} ${beast}`,
            at: this.put(x, z + 0.12, BEAST_SIZE[beast] * yard.size),
            bits: ANIMALS[beast]!,
            glad: happy && glad === who,
          })),
      ];
    });
  });
  protected readonly goods = computed<readonly Put[]>(() => {
    const { farms, number } = this.frame();
    const at = this.layout();
    return farms[0]!.goods.flatMap((count, good) =>
      Array.from({ length: Math.min(count, 60) }, (_, n) => {
        const { x, z, y } = goodAt(at, good, n);
        return { key: `${number} ${good} ${n}`, at: this.put(x, z, 0.25, y + 0.1), bits: THINGS[good]! }; // prettier-ignore
      }),
    );
  });
}
