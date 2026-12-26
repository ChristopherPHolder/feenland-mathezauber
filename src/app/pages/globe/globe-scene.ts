import { Component, computed, input } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import { LINED } from './globe-borders';
import { BALLOON, BASKET, CAMERA, FIGURES, RIA } from './globe-figures';
import { balloonAt, type GlobeFrame, pinTall } from './globe-frame';
import { type Ring, ringsOf, shapes } from './globe-geo';
import { COAST, LAND, LINE, SEA, URAL } from './globe-looks';
import { facing, type GlobeLayout, globeLayout, show, type View } from './globe-view';

const FIGURE_TALL = 2.2;
const BALLOON_TALL = 5.4;
const BASKET_LOW = 0.75;

/** What of a ring lies on one side of a meridian. */
function side(ring: Ring, meridian: number, west: boolean): Ring {
  const inside = (lon: number) => lon < meridian === west;
  return ring.flatMap(([lon, lat], n) => {
    const [lon0, lat0] = ring.at(n - 1)!;
    const here = inside(lon) ? [[lon, lat] as const] : [];
    if (inside(lon0) === inside(lon)) return here;
    const cut = lat0 + ((lat - lat0) * (meridian - lon0)) / (lon - lon0);
    return [[meridian, cut] as const, ...here];
  });
}

/** The lands with their colours. The Urals divide Russia: the west belongs to Europe. */
const LANDS = () =>
  shapes().flatMap(({ continent, rings }) =>
    rings.flatMap((ring) =>
      continent === 'ru'
        ? [
            { color: LAND.as, ring: side(ring, URAL, false) },
            { color: LAND.eu, ring: side(ring, URAL, true) },
          ].filter((part) => part.ring.length > 2)
        : [{ color: LAND[continent], ring }],
    ),
  );
let lands: ReturnType<typeof LANDS> | undefined;

/** A piece of land as a path. What lies behind the globe is pulled to its edge. */
function outline(ring: Ring, view: View, at: GlobeLayout, step: number): string {
  let path = '';
  let seen = false;
  for (let n = 0; n < ring.length; n += step) {
    const [lon, lat] = ring[n]!;
    const place = { lat, lon };
    const shown = show(place, view, at);
    let { x, y } = shown;
    if (shown.front > 0) seen = true;
    else {
      const [fx, fy] = facing(place, view);
      const long = Math.hypot(fx, fy) || 1;
      x = at.cx + (fx / long) * at.r;
      y = at.cy - (fy / long) * at.r;
    }
    path += `${n ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return seen ? `${path}z` : '';
}

/** The globe without WebGL: the same lands, animals and balloon at the same places, drawn flat. */
@Component({
  selector: 'app-globe-scene',
  imports: [Bits],
  template: `
    @let at = layout();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <defs>
        <radialGradient [attr.id]="id + 'sea'" cx=".4" cy=".34" r=".75">
          <stop offset="0" [attr.stop-color]="sea.shallow" />
          <stop offset=".6" [attr.stop-color]="sea.warm" />
          <stop offset="1" stop-color="#1f74b4" />
        </radialGradient>
        <clipPath [attr.id]="id + 'globe'">
          <circle [attr.cx]="at.cx" [attr.cy]="at.cy" [attr.r]="at.r" />
        </clipPath>
      </defs>
      <circle [attr.cx]="at.cx" [attr.cy]="at.cy" [attr.r]="at.r * 1.05" fill="#ffffff80" />
      <circle
        [attr.cx]="at.cx"
        [attr.cy]="at.cy"
        [attr.r]="at.r"
        [attr.fill]="'url(#' + id + 'sea)'"
      />
      <g [attr.clip-path]="'url(#' + id + 'globe)'">
        @for (land of lands(); track $index) {
          @if (land.path) {
            <path
              [attr.d]="land.path"
              [attr.fill]="land.color"
              [attr.stroke]="land.color"
              stroke-width=".8"
            />
          }
        }
        <path [attr.d]="coast()" fill="none" [attr.stroke]="line" stroke-width="1.6" />
        @if (night(); as edge) {
          <rect
            [attr.x]="edge"
            [attr.y]="at.cy - at.r"
            [attr.width]="at.r * 3"
            [attr.height]="at.r * 2"
            fill="#0d1436"
            opacity=".6"
          />
        }
      </g>
      @if (balloon(); as one) {
        @if (one.ground; as ground) {
          <ellipse
            [attr.cx]="ground.x"
            [attr.cy]="ground.y"
            [attr.rx]="one.tall * 0.12"
            [attr.ry]="one.tall * 0.05"
            fill="#0b2a4a4d"
          />
        }
      }
      @for (pin of pins(); track pin.subject) {
        <g [attr.transform]="pin.place" [attr.opacity]="pin.done ? 0.75 : 1">
          <g [appBits]="pin.bits" />
        </g>
      }
      @if (balloon(); as one) {
        <g [attr.transform]="one.place">
          <g [appBits]="ballon" />
          <g transform="translate(0 -.08)" [appBits]="ria" />
          <g [attr.transform]="one.snaps ? 'translate(0 -.6)' : 'translate(.3 -.1)'">
            <g [appBits]="lens" />
          </g>
          @if (rider(); as bits) {
            <g transform="translate(.56 .1) scale(.62)" [appBits]="bits" />
          }
          <g [appBits]="basket" />
        </g>
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      height: 100%;
      overflow: hidden;
      background: linear-gradient(#4fb4ea, #d9f3ff);
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class GlobeScene {
  private static count = 0;
  protected readonly id = `globe-scene-${GlobeScene.count++}-`;
  readonly frame = input.required<GlobeFrame>();
  readonly timed = input(false);
  readonly width = input(0);
  readonly height = input(0);
  protected readonly sea = SEA;
  protected readonly line = LINE;
  protected readonly coastColor = COAST;
  protected readonly ballon = BALLOON;
  protected readonly basket = BASKET;
  protected readonly ria = RIA;
  protected readonly lens = CAMERA;

  protected readonly layout = computed(() =>
    globeLayout(this.width(), this.height(), { zoom: this.frame().zoom, timed: this.timed() }),
  );
  private readonly view = computed(() => this.frame().view, {
    equal: (a, b) => a.lat === b.lat && a.lon === b.lon,
  });
  protected readonly lands = computed(() => {
    const [view, at] = [this.view(), this.layout()];
    // A small picture needs only every other point of a coast.
    const step = at.r < 260 ? 2 : 1;
    lands ??= LANDS();
    return lands.map(({ color, ring }) => ({
      color,
      path: outline(ring, view, at, ring.length > 24 ? step : 1),
    }));
  });
  private readonly lines = computed(() => this.frame().lines);
  protected readonly coast = computed(() => {
    const lines = this.lines();
    if (lines === 'none') return null;
    return LINED[lines]
      .flatMap((country) => ringsOf(country))
      .map((ring) => outline(ring, this.view(), this.layout(), 1))
      .join('');
  });
  protected readonly night = computed(() => {
    const { dark } = this.frame();
    const { cx, r } = this.layout();
    return dark ? cx + r - dark * 2 * r : null;
  });
  protected readonly pins = computed(() => {
    const at = this.layout();
    return this.frame()
      .pins.map(({ subject, at: place, done }) => {
        const { x, y, front } = show(place, this.view(), at);
        const size = (pinTall(at, front) * (done ? 0.8 : 1)) / FIGURE_TALL;
        return { subject, done, y, size, bits: FIGURES[subject], place: this.move(x, y, size) };
      })
      .filter(({ size }) => size > 0.5)
      .sort((a, b) => a.y - b.y);
  });
  protected readonly balloon = computed(() => {
    const frame = this.frame();
    const flight = balloonAt(frame, this.layout());
    if (flight.front < -0.05) return null;
    const { x, y, tall, ground, lean } = flight;
    const size = tall / BALLOON_TALL;
    const turn = ` rotate(${((-lean * 180) / Math.PI).toFixed(1)})`;
    return {
      tall,
      ground: ground && ground.front > 0 ? ground : null,
      snaps: frame.mood === 'photo',
      place: this.move(x, y - BASKET_LOW * size, size) + turn,
    };
  });
  protected readonly rider = computed(() => {
    const { rider } = this.frame();
    return rider && FIGURES[rider];
  });
  private move(x: number, y: number, size: number) {
    return `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${size.toFixed(3)})`;
  }
}
