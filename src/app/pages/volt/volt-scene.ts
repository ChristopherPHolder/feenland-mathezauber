import { Component, computed, input } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import type { VoltFrame } from './volt-frame';
import { ATTIC, type Face, LOOK, residentBits, ROOMS, wattiBits } from './volt-house';
import { behind, EAVES, RESIDENT_Z, ROOF, UNIT, type VoltLayout } from './volt-layout';
import { CELLAR, CELLAR_HIGH, houseOf, roomBox, SLAB } from './volt-plans';

/** How dark a room is: a weak lamp leaves half of it. */
export const veilOf = (glow: number): number => (glow > 0.8 ? 0 : glow > 0 ? 0.38 : 0.8);
export const faceOf = (mood: string): Face => (mood === 'sleeps' ? 'shut' : mood === 'grumpy' ? 'cross' : 'glad'); // prettier-ignore

/** The doll's house without WebGL: the same rooms, drawn flat. The cables are drawn over it. */
@Component({
  selector: 'app-volt-scene',
  imports: [Bits],
  template: `
    @let at = layout();
    @let to = house();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <rect [attr.width]="at.width" [attr.height]="at.height" [attr.fill]="look.night" />
      <rect
        [attr.y]="table()"
        [attr.width]="at.width"
        [attr.height]="at.height"
        [attr.fill]="look.table"
      />
      <g [attr.transform]="place()">
        <polygon [attr.points]="roof()" [attr.fill]="look.roof" />
        <circle
          [attr.cx]="to.width / 2"
          [attr.cy]="to.top + attic.y * unit"
          [attr.r]="attic.r * unit"
          [attr.fill]="watti() === 'glad' ? look.glow : look.low"
          [attr.stroke]="look.frame"
          stroke-width="1.400"
        />
        <g [attr.transform]="wattiPlace()" [appBits]="wattiParts()"></g>
        <rect
          x="-1.500"
          [attr.y]="to.top - 2"
          [attr.width]="to.width + 3"
          [attr.height]="to.bottom - to.top + 2"
          rx="1"
          [attr.fill]="look.frame"
        />
        @for (room of rooms(); track room.n) {
          <rect
            [attr.x]="room.x"
            [attr.y]="room.y"
            [attr.width]="room.w"
            [attr.height]="room.h"
            [attr.fill]="room.look.wall"
          />
          @for (x of room.stripes; track x) {
            <rect
              [attr.x]="x"
              [attr.y]="room.y"
              width="2.400"
              [attr.height]="room.h"
              [attr.fill]="room.look.stripe"
            />
          }
          <rect
            [attr.x]="room.x"
            [attr.y]="room.y + room.h - 4"
            [attr.width]="room.w"
            height="4"
            [attr.fill]="room.look.floor"
          />
          <g [attr.transform]="room.left" [appBits]="room.look.left"></g>
          <g [attr.transform]="room.right" [appBits]="room.look.right"></g>
          <g [attr.transform]="room.who" [appBits]="room.resident"></g>
          <rect
            class="veil"
            [attr.x]="room.x"
            [attr.y]="room.y"
            [attr.width]="room.w"
            [attr.height]="room.h"
            [attr.fill]="look.veil"
            [attr.opacity]="room.dark"
          />
        }
        <rect
          x="0"
          [attr.y]="cellar"
          [attr.width]="to.width"
          [attr.height]="cellarHigh"
          [attr.fill]="look.cellar"
        />
        @for (stone of stones(); track $index) {
          <rect
            [attr.x]="stone[0]"
            [attr.y]="stone[1]"
            width="8"
            height="4"
            rx="1.200"
            [attr.fill]="look.stone"
          />
        }
        <rect
          x="0"
          [attr.y]="to.bottom - 3"
          [attr.width]="to.width"
          height="3"
          [attr.fill]="look.cellarFloor"
        />
      </g>
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    @media (prefers-reduced-motion: no-preference) {
      .veil {
        transition: opacity 0.25s;
      }
    }
  `,
})
export class VoltScene {
  readonly layout = input.required<VoltLayout>();
  readonly frame = input.required<VoltFrame>();
  protected readonly look = LOOK;
  protected readonly unit = UNIT;
  protected readonly attic = ATTIC;
  protected readonly cellar = CELLAR;
  protected readonly cellarHigh = CELLAR_HIGH;
  protected readonly house = computed(() => houseOf(this.frame().rooms));
  protected readonly place = computed(() => {
    const { left, top, scale } = this.layout();
    return `translate(${left} ${top}) scale(${scale})`;
  });
  protected readonly table = computed(
    () => this.layout().top + (this.house().bottom - 5) * this.layout().scale,
  );
  protected readonly roof = computed(() => {
    const { width, top } = this.house();
    return `${-EAVES},${top - 2} ${width / 2},${top - ROOF} ${width + EAVES},${top - 2}`;
  });
  protected readonly watti = computed((): Face =>
    ['glad', 'party'].includes(this.frame().mood) ? 'glad' : this.frame().late ? 'shut' : 'cross',
  );
  protected readonly wattiParts = computed(() => wattiBits(this.watti() === 'shut' ? 'shut' : 'glad')); // prettier-ignore
  protected readonly wattiPlace = computed(() => {
    const { width, top } = this.house();
    return `translate(${width / 2} ${top + 1}) scale(${UNIT * 0.72})`;
  });
  protected readonly stones = computed(() => {
    const { width } = this.house();
    return [0.06, 0.3, 0.62, 0.84].flatMap((share, n) => [
      [share * width, CELLAR + 3 + (n % 2) * 6] as const,
      [((share + 0.16) % 0.9) * width, CELLAR + 21 - (n % 2) * 4] as const,
    ]);
  });
  protected readonly rooms = computed(() => {
    const { rooms, lamps, residents } = this.frame();
    return lamps.map(({ n, glow }) => {
      const { x, y, w, h } = roomBox(this.house(), n);
      const look = ROOMS[(n - 1) % ROOMS.length]!;
      const floor = y + h - 2.5;
      const by = w / 2 - 22;
      const [rx, ry] = behind(rooms, [x + w / 2, y + h], RESIDENT_Z);
      return {
        n,
        x,
        y,
        w,
        h,
        look,
        dark: veilOf(glow),
        stripes: Array.from({ length: Math.floor(w / 7) }, (_, k) => x + 3 + k * 7),
        left: `translate(${x + w / 2 - by} ${floor}) scale(${UNIT})`,
        right: `translate(${x + w / 2 + by} ${floor}) scale(${UNIT})`,
        who: `translate(${rx} ${ry}) scale(${UNIT})`,
        resident: residentBits(n, faceOf(residents[n - 1]!.mood)),
      };
    });
  });
  protected readonly slab = SLAB;
}
