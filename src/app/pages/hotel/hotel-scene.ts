import { Component, computed, input } from '@angular/core';
import type { Bit } from '../../shared/bits/bits';
import { Bits } from '../../shared/bits/bits-art';
import { thingBits } from './hotel-art';
import type { GuestMood, HotelFrame } from './hotel-frame';
import { FURNITURE, trolleyBits, WINDOW, WINDOW_BARS } from './hotel-furniture';
import { goneOf } from '../../shared/three/time-gone';
import { type GhostFace, guestBits } from './hotel-guests';
import { among, type HotelLayout, isInside, type Place } from './hotel-layout';
import { LOOK } from './hotel-look';
import { HAND, seepOpacity, seepRadius, seepSide } from './hotel-seep';

/** What a finger carries, and where it is. */
export interface Carry {
  readonly key: string;
  readonly x: number;
  readonly y: number;
}
export const FACE: Readonly<Record<GuestMood, GhostFace>> = {
  out: 'calm',
  reads: 'calm',
  puzzled: 'puzzled',
  glad: 'glad',
  waits: 'sleepy',
};
/** A thing is four units high and stands on its place. */
const move = ({ x, y, size }: Place) =>
  `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(size / 4).toFixed(3)})`;

let scenes = 0;

/** The room without WebGL: the same things in the same places, drawn flat. */
@Component({
  selector: 'app-hotel-scene',
  imports: [Bits],
  template: `
    @let at = layout();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <rect [attr.width]="at.width" [attr.height]="at.height" [attr.fill]="look.wall" />
      @for (x of stripes(); track $index) {
        <rect
          [attr.x]="x"
          [attr.width]="at.unit * 0.3"
          [attr.height]="at.floor"
          [attr.fill]="look.stripe"
        />
      }
      <rect
        [attr.y]="at.floor - at.unit * 0.8"
        [attr.width]="at.width"
        [attr.height]="at.unit * 0.8"
        [attr.fill]="look.panel"
      />
      <rect
        [attr.y]="at.floor - at.unit * 0.86"
        [attr.width]="at.width"
        [attr.height]="at.unit * 0.09"
        [attr.fill]="look.rail"
      />
      <rect
        [attr.y]="at.floor - at.unit * 0.14"
        [attr.width]="at.width"
        [attr.height]="at.height"
        [attr.fill]="look.floor"
      />
      <ellipse
        [attr.cx]="at.width / 2"
        [attr.cy]="at.floor + at.unit * 0.12"
        [attr.rx]="at.width * 0.44"
        [attr.ry]="at.unit * 0.22"
        [attr.fill]="look.rug"
      />
      <g [style.transform]="window()">
        <g [appBits]="pane"></g>
        @for (star of stars; track $index) {
          <circle [attr.cx]="star[0]" [attr.cy]="star[1]" r="0.04" [attr.fill]="look.star" />
        }
        <circle
          class="moon"
          [style.translate]="moon()"
          cx="0"
          cy="0"
          r="0.26"
          [attr.fill]="look.star"
        />
        <g [appBits]="bars"></g>
      </g>
      @if (seeps(); as ghost) {
        <clipPath [attr.id]="ghost.id">
          <circle [attr.cx]="hand.x" [attr.cy]="hand.y" [attr.r]="ghost.r" />
        </clipPath>
        <g [style.transform]="ghost.at" [style.opacity]="ghost.opacity">
          <g [attr.clip-path]="'url(#' + ghost.id + ')'" [appBits]="ghost.bits"></g>
        </g>
      }
      @for (one of back(); track $index) {
        <g [style.transform]="one.at" [appBits]="one.bits"></g>
      }
      @for (one of prints(); track one.key) {
        <g class="print" [style.transform]="one.at" [appBits]="one.bits"></g>
      }
      @for (one of things().inside; track one.key) {
        <g
          class="thing"
          [class.held]="one.held"
          [style.transform]="one.at"
          [appBits]="one.bits"
        ></g>
      }
      @for (one of front(); track $index) {
        <g [style.transform]="one.at" [appBits]="one.bits"></g>
      }
      <g [style.transform]="trolley()" [appBits]="cart()"></g>
      @for (one of rings(); track $index) {
        <ellipse
          class="ring"
          [attr.cx]="one.x"
          [attr.cy]="one.y - one.size * 0.08"
          [attr.rx]="one.size * 0.46"
          [attr.ry]="one.size * 0.17"
        />
      }
      @for (one of things().free; track one.key) {
        <g class="thing" [class.held]="one.held" [style.transform]="one.at">
          <g class="hops" [class.up]="one.picked" [appBits]="one.bits"></g>
        </g>
      }
      @if (ghost(); as ghost) {
        <g class="ghost" [style.transform]="ghost.at" [appBits]="ghost.bits"></g>
      }
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .ring {
      fill: #fff8;
      stroke: #ffd23e;
      stroke-width: 2.5;
      stroke-dasharray: 5 4;
    }
    .up {
      transform: translateY(-0.5px);
    }
    .ghost {
      opacity: 0.95;
    }
    .print {
      filter: brightness(0) invert(1);
      opacity: 0.4;
    }
    @media (prefers-reduced-motion: no-preference) {
      .thing:not(.held),
      :host(.in-film) .thing,
      .ghost {
        transition: transform 0.4s ease-in-out;
      }
      .moon {
        transition: translate 0.8s;
      }
    }
    :host-context(.calm-motion) .thing,
    :host-context(.calm-motion) .ghost,
    :host-context(.calm-motion) .moon {
      transition: none;
    }
  `,
})
export class HotelScene {
  readonly layout = input.required<HotelLayout>();
  readonly frame = input.required<HotelFrame>();
  /** The night: 0 is dusk, at 1 it is midnight. */
  readonly night = input(0);
  readonly carry = input<Carry | null>(null);
  private readonly id = `hotel-seep-${++scenes}`;
  protected readonly hand = HAND;
  protected readonly look = LOOK;
  protected readonly pane = WINDOW;
  protected readonly bars = WINDOW_BARS;
  protected readonly stars = [[-0.5, -1.5], [0.45, -0.5], [-0.35, -0.35], [0.5, -1.65]] as const; // prettier-ignore

  protected readonly stripes = computed(() => {
    const { width, unit } = this.layout();
    return Array.from({ length: Math.ceil(width / (unit * 0.6)) }, (_, n) => n * unit * 0.6);
  });
  protected readonly window = computed(() => {
    const { x, y, size } = this.layout().window;
    return `translate(${x}px, ${y}px) scale(${size / 2})`;
  });
  protected readonly moon = computed(() => {
    const night = Math.min(1, this.night());
    return `${-0.45 + night * 0.45}px ${-0.35 - night * 1.2}px`;
  });
  private piece(which: 'back' | 'front') {
    const { pieces, shelf, floor, unit } = this.layout();
    const at = (x: number, y: number) => `translate(${x}px, ${y}px) scale(${unit})`;
    return [
      ...pieces.map(({ piece, x }) => ({ at: at(x, floor), bits: FURNITURE[piece][which] })),
      { at: at(shelf.x, shelf.y), bits: FURNITURE.shelf[which] },
    ];
  }
  protected readonly back = computed(() => this.piece('back'));
  protected readonly front = computed(() => this.piece('front'));
  private readonly wide = computed(() => {
    const { tray, unit } = this.layout();
    return Math.max(3, (tray.at(-1)!.x - tray[0]!.x + tray[0]!.size) / unit + 0.4);
  });
  protected readonly cart = computed(() => trolleyBits(this.wide()));
  protected readonly trolley = computed(() => {
    const { width, tray, unit } = this.layout();
    return `translate(${width / 2}px, ${tray[0]!.y}px) scale(${unit})`;
  });
  protected readonly things = computed(() => {
    const at = this.layout();
    const carry = this.carry();
    const all = this.frame().things.map(({ key, thing, spot, n, k, of, picked }) => {
      const held = carry?.key === key;
      const place = spot ? among(at.spots[spot]!, k, of) : at.tray[n]!;
      const goal = held ? { ...place, x: carry.x, y: carry.y + place.size * 0.5 } : place;
      return { key, bits: thingBits(thing), at: move(goal), held, picked, inside: isInside(spot) && !held }; // prettier-ignore
    });
    return { inside: all.filter((one) => one.inside), free: all.filter((one) => !one.inside) };
  });
  /** Where things stood that have gone somewhere else. */
  protected readonly prints = computed(() => {
    const at = this.layout();
    return this.frame().prints.map(({ key, thing, spot, k, of }) => ({
      key,
      bits: thingBits(thing),
      at: move(among(at.spots[spot]!, k, of)),
    }));
  });
  /** Where something could go, while something is in the hand. */
  protected readonly rings = computed(() => {
    const { things } = this.frame();
    return things.some(({ picked }) => picked) || this.carry()
      ? (Object.values(this.layout().spots) as Place[])
      : [];
  });
  /** The guest on its way through the wall, until it is all there at midnight. */
  protected readonly seeps = computed(() => {
    const { guest, guestMood, light } = this.frame();
    const gone = guestMood === 'waits' ? 1 : guestMood === 'out' ? goneOf(light) : 0;
    if (!gone) return null;
    const at = this.layout();
    return {
      id: this.id,
      r: seepRadius(gone),
      opacity: seepOpacity(gone),
      at: `${move(at.waits)} scaleX(${seepSide(at)})`,
      bits: guestBits(guest, gone < 1 ? FACE.out : 'yawns'),
    };
  });
  protected readonly ghost = computed((): { at: string; bits: readonly Bit[] } | null => {
    const { guest, guestMood } = this.frame();
    if (guestMood === 'out' || guestMood === 'waits') return null;
    const at = this.layout();
    return {
      at: move(at.guest),
      bits: guestBits(guest, FACE[guestMood]),
    };
  });
}
