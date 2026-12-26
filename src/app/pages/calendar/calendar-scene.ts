import { Component, computed, input } from '@angular/core';
import { type Art, GAGS, thingArt, tiloArt, VISITOR_ART } from './calendar-art';
import { seasonOf } from './calendar-dates';
import type { CalendarFrame } from './calendar-frame';
import { type Box, type SceneLayout, SIGN_SHARE, type Stand, WHEEL } from './calendar-layout';
import {
  HEAD_COLORS,
  lookOf,
  MILD,
  NO_HEAD,
  SEASON_THINGS,
  toneOf,
  WEEKDAY_COLORS,
} from './calendar-look';
import { type Answer, meaningOf } from './calendar-tasks';

interface Leaf {
  readonly key: Answer;
  readonly box: Box;
  readonly fill: string;
  readonly text: string;
  readonly size: number;
  readonly open: boolean;
  readonly tried: boolean;
  readonly blank: boolean;
  readonly marked: boolean;
  /** What is seen in an open one. */
  readonly art: Art | null;
  readonly look: string;
  readonly badge: 'start' | 'end' | null;
}
interface Placed {
  readonly art: Art;
  readonly look: string;
}

/** As big as `text` may be written into a box. */
export const fit = (text: string, width: number, height: number) =>
  Math.min(height, (width * 1.72) / Math.max(1, text.length));

const at = (x: number, y: number, scale: number) =>
  `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale.toFixed(3)})`;
const standing = ({ x, y, size }: Stand) => at(x - size / 2, y - size, size / 64);
const inside = ({ x, y, w, h }: Box, share = 0.86) => {
  const size = Math.min(w, h) * share;
  return at(x + (w - size) / 2, y + (h - size) / 2, size / 64);
};

/**
 * The Calendar House drawn flat. It stands in for the 3D house where there is no WebGL, and it
 * plays the demo film.
 */
@Component({
  selector: 'app-calendar-scene',
  template: `<svg
    [attr.viewBox]="'0 0 ' + layout().width + ' ' + layout().height"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <rect
      [attr.width]="layout().width"
      [attr.height]="layout().height"
      [attr.fill]="look().sky[1]"
    />
    <rect
      [attr.width]="layout().width"
      [attr.height]="layout().ground * 0.6"
      [attr.fill]="look().sky[0]"
      opacity="0.75"
    />
    <path [attr.d]="hills()" [attr.fill]="look().hill" />
    <rect
      [attr.y]="layout().ground"
      [attr.width]="layout().width"
      [attr.height]="layout().height"
      [attr.fill]="look().ground"
    />
    @if (dusk(); as dark) {
      <!-- The evening lies over the land and under the board, which stays as bright as by day. -->
      <rect
        class="dusk"
        [class.night]="asleep()"
        [attr.width]="layout().width"
        [attr.height]="layout().height"
        [attr.opacity]="dark"
      />
    }
    @if (asleep()) {
      <path class="stars" [attr.d]="stars()" />
      <path class="loose" [attr.d]="sheets()" />
    }
    @switch (layout().board) {
      @case ('wheel') {
        @if (layout().wheel; as wheel) {
          <path class="foot" [attr.d]="feet()" />
          <circle class="rim" [attr.cx]="wheel.x" [attr.cy]="wheel.y" [attr.r]="wheel.r * 0.97" />
          <circle class="disc" [attr.cx]="wheel.x" [attr.cy]="wheel.y" [attr.r]="wheel.r * 0.9" />
          <circle
            class="hub"
            [attr.cx]="wheel.x"
            [attr.cy]="wheel.y"
            [attr.r]="wheel.r * hubShare"
          />
          @for (arrow of arrows(); track $index) {
            <path class="arrow" d="M-6-7L6 0L-6 7" [attr.transform]="arrow" />
          }
        }
      }
      @case ('house') {
        <path class="chimney" [attr.d]="chimney()" />
        <path class="roof" [attr.d]="roof()" />
        <path class="tiles" [attr.d]="tiles()" />
        <rect
          class="wall"
          [attr.x]="layout().wall.x"
          [attr.y]="layout().wall.y"
          [attr.width]="layout().wall.w"
          [attr.height]="layout().wall.h"
        />
      }
      @default {
        <rect
          class="frame"
          [attr.x]="layout().wall.x"
          [attr.y]="layout().wall.y"
          [attr.width]="layout().wall.w"
          [attr.height]="layout().wall.h"
          [attr.fill]="look().frame"
          rx="10"
        />
        <rect
          [attr.x]="paper().x"
          [attr.y]="paper().y"
          [attr.width]="paper().w"
          [attr.height]="paper().h"
          [attr.fill]="look().wall"
          rx="5"
        />
        @for (sign of signs(); track $index) {
          <text class="sign" [attr.x]="sign.x" [attr.y]="sign.y" [attr.font-size]="sign.size">
            {{ sign.text }}
          </text>
        }
        @for (one of seasonal(); track $index) {
          <g [attr.transform]="one.look">
            @for (part of one.art; track $index) {
              <path
                class="art"
                [attr.d]="part.d"
                [attr.fill]="part.fill ?? 'none'"
                [attr.fill-rule]="part.hole ? 'evenodd' : null"
                [attr.stroke]="part.line"
                [attr.stroke-width]="part.width"
              />
            }
          </g>
        }
        @for (head of heads(); track $index) {
          <g>
            <rect
              [attr.x]="head.box.x"
              [attr.y]="head.box.y"
              [attr.width]="head.box.w"
              [attr.height]="head.box.h"
              [attr.fill]="head.fill"
              [class.found]="head.open"
              [class.tried]="head.tried"
              rx="5"
            />
            <text
              class="head"
              [attr.x]="head.box.x + head.box.w / 2"
              [attr.y]="head.box.y + head.box.h / 2"
              [attr.font-size]="head.size"
            >
              {{ head.text }}
            </text>
          </g>
        }
      }
    }
    @for (leaf of leaves(); track leaf.key) {
      <g [class.tried]="leaf.tried">
        <rect
          class="door"
          [class.marked]="leaf.marked"
          [attr.x]="leaf.box.x"
          [attr.y]="leaf.box.y"
          [attr.width]="leaf.box.w"
          [attr.height]="leaf.box.h"
          [attr.fill]="leaf.open ? '#5b3b26' : leaf.fill"
          [attr.rx]="leaf.box.h * 0.1"
        />
        @if (leaf.open) {
          @if (leaf.art; as art) {
            <g [attr.transform]="leaf.look">
              @for (part of art; track $index) {
                <path
                  class="art"
                  [attr.d]="part.d"
                  [attr.fill]="part.fill ?? 'none'"
                  [attr.fill-rule]="part.hole ? 'evenodd' : null"
                  [attr.stroke]="part.line"
                  [attr.stroke-width]="part.width"
                />
              }
            </g>
          }
          <path class="ajar" [attr.d]="ajar(leaf.box)" [attr.fill]="leaf.fill" />
        } @else {
          <rect
            class="panel"
            [attr.x]="leaf.box.x + leaf.box.w * 0.09"
            [attr.y]="leaf.box.y + leaf.box.h * 0.09"
            [attr.width]="leaf.box.w * 0.82"
            [attr.height]="leaf.box.h * 0.82"
            [attr.rx]="leaf.box.h * 0.06"
          />
          @if (layout().board === 'house') {
            <path class="slit" [attr.d]="slit(leaf.box)" />
          } @else {
            <circle
              class="knob"
              [attr.cx]="leaf.box.x + leaf.box.w * 0.86"
              [attr.cy]="leaf.box.y + leaf.box.h * (layout().board === 'wheel' ? 0.82 : 0.66)"
              [attr.r]="leaf.box.h * 0.055"
            />
          }
          @if (leaf.blank) {
            <path class="puff" [attr.d]="puff(leaf.box)" [attr.fill]="look().puff" />
          }
          <text
            class="name"
            [attr.x]="leaf.box.x + leaf.box.w * 0.5"
            [attr.y]="leaf.box.y + leaf.box.h * 0.52"
            [attr.font-size]="leaf.size"
          >
            {{ leaf.text }}
          </text>
          @if (leaf.tried) {
            <path class="cross" [attr.d]="cross(leaf.box)" />
          }
        }
        @if (leaf.badge) {
          <path class="pin" [class.end]="leaf.badge === 'end'" [attr.d]="pin(leaf.box)" />
        }
      </g>
    }
    @for (plate of plates(); track $index) {
      <g>
        <rect
          class="plate"
          [attr.x]="plate.box.x"
          [attr.y]="plate.box.y"
          [attr.width]="plate.box.w"
          [attr.height]="plate.box.h"
          [attr.rx]="plate.box.h * 0.22"
        />
        <text
          class="name"
          [attr.x]="plate.box.x + plate.box.w / 2"
          [attr.y]="plate.box.y + plate.box.h * 0.54"
          [attr.font-size]="plate.size"
        >
          {{ plate.text }}
        </text>
      </g>
    }
    @for (one of people(); track $index) {
      <g [attr.transform]="one.look">
        @for (part of one.art; track $index) {
          <path
            class="art"
            [attr.d]="part.d"
            [attr.fill]="part.fill ?? 'none'"
            [attr.fill-rule]="part.hole ? 'evenodd' : null"
            [attr.stroke]="part.line"
            [attr.stroke-width]="part.width"
          />
        }
      </g>
    }
    @if (asleep()) {
      <g [attr.transform]="snore()">
        <circle class="bubble" cx="0" cy="0" r="9" />
        <path class="zs" d="M9-14h6l-6 7h6M15-29h9l-9 11h9" />
      </g>
    }
  </svg>`,
  styleUrl: './calendar-scene.css',
})
export class CalendarScene {
  readonly frame = input.required<CalendarFrame>();
  readonly layout = input.required<SceneLayout>();

  protected readonly hubShare = WHEEL.hub;
  protected readonly look = computed(() => {
    const { board, month } = this.frame();
    return board === 'page' ? lookOf(month) : MILD;
  });

  protected readonly asleep = computed(() => this.frame().doze >= 1 && !this.frame().happy);
  /** How dark the land is. */
  protected readonly dusk = computed(() => {
    const { doze, timed } = this.frame();
    if (!timed) return 0;
    return this.asleep() ? 0.62 : Math.round(Math.max(0, doze - 0.35) * 50) / 100;
  });
  /** A moon with a bite out of it, and stars. */
  protected readonly stars = computed(() => {
    const { width: w, ground: g } = this.layout();
    const stars = Array.from({ length: 14 }, (_, nr) => {
      const [x, y] = [((nr * 0.618 + 0.04) % 1) * w, ((nr * 0.755 + 0.1) % 1) * g * 0.8];
      return `M${x.toFixed(1)} ${(y - 4).toFixed(1)}l1.200 2.800 2.800 1.200-2.800 1.200-1.200 2.800-1.200-2.800-2.800-1.200 2.800-1.200z`;
    });
    const r = Math.min(26, g * 0.09);
    const [x, y] = [w * 0.94, g * 0.24];
    return `${stars.join('')}M${x} ${y - r}a${r} ${r} 0 1 0 ${r * 0.9} ${r * 1.4}a${r * 0.86} ${r * 0.86} 0 0 1-${r * 0.9}-${r * 1.4}z`;
  });
  /** Loose calendar leaves on the grass, with nothing written on them. */
  protected readonly sheets = computed(() => {
    const { width: w, height: h, ground: g } = this.layout();
    return [0.05, 0.22, 0.47, 0.63, 0.79, 0.95]
      .map((share, nr) => {
        const [x, y] = [share * w, g + (h - g) * (0.2 + ((nr * 0.37) % 0.6))];
        return `M${x} ${y}l20-5 7 13-20 6z`;
      })
      .join('');
  });
  protected readonly snore = computed(() => {
    const { x, y, size } = this.layout().host;
    return at(x + size * 0.1, y - size * 0.47, size / 64);
  });

  protected readonly hills = computed(() => {
    const { width: w, ground: g, height: h } = this.layout();
    const up = h * 0.16;
    return `M0 ${g + 2}V${g - up * 0.7}Q${w * 0.2} ${g - up * 1.5} ${w * 0.45} ${g - up * 0.4}T${w} ${g - up}V${g + 2}z`;
  });
  protected readonly feet = computed(() => {
    const { wheel, ground, height } = this.layout();
    const { x, y, r } = wheel!;
    const low = (ground + height) / 2;
    return `M${x} ${y}L${x - r * 0.62} ${low}M${x} ${y}L${x + r * 0.62} ${low}`;
  });
  protected readonly arrows = computed(() => {
    const { x, y, r } = this.layout().wheel!;
    return Array.from({ length: 7 }, (_, nr) => {
      const turn = ((nr + 0.5) / 7) * Math.PI * 2;
      const far = r * 0.82;
      return `${at(x + Math.sin(turn) * far, y - Math.cos(turn) * far, r / 170)} rotate(${((turn * 180) / Math.PI).toFixed(1)})`;
    });
  });

  protected readonly roof = computed(() => {
    const { wall, roof, width } = this.layout();
    const out = Math.max(8, width * 0.022);
    return `M${wall.x - out} ${wall.y + 3}L${wall.x + wall.w * 0.16} ${wall.y - roof + 6}H${wall.x + wall.w * 0.84}L${wall.x + wall.w + out} ${wall.y + 3}z`;
  });
  protected readonly tiles = computed(() => {
    const { wall, roof } = this.layout();
    return [0.34, 0.67]
      .map((share) => {
        const y = wall.y - (roof - 6) * share;
        const inset = wall.w * 0.16 * share;
        return `M${wall.x + inset} ${y}H${wall.x + wall.w - inset}`;
      })
      .join('');
  });
  protected readonly chimney = computed(() => {
    const { wall, roof } = this.layout();
    const w = wall.w * 0.07;
    const x = wall.x + wall.w * 0.72;
    return `M${x} ${wall.y - roof * 0.4}V${wall.y - roof - 1}H${x + w}V${wall.y - roof * 0.4}z`;
  });

  protected readonly paper = computed((): Box => {
    const { wall, heads } = this.layout();
    const edge = (heads[0]!.x - wall.x) * 0.55;
    return { x: wall.x + edge, y: wall.y + edge, w: wall.w - 2 * edge, h: wall.h - 2 * edge };
  });
  protected readonly signs = computed(() => {
    const { title, foot } = this.layout();
    const { page, next } = this.frame().signs;
    const one = (box: Box, text: string) => ({
      text,
      x: box.x + box.w / 2,
      y: box.y + box.h * 0.54,
      size: fit(text, box.w * 0.9, box.h * 0.7),
    });
    return [...(title ? [one(title, page || '?')] : []), ...(foot ? [one(foot, next)] : [])];
  });
  /** A page without a name has the picture of its season on either side of the question mark. */
  protected readonly seasonal = computed((): Placed[] => {
    const { title } = this.layout();
    const { month, signs } = this.frame();
    if (!title || !month || signs.page) return [];
    const art = thingArt(SEASON_THINGS[seasonOf(month)]);
    return [-1, 1].map((side) => ({
      art,
      look: inside({ ...title, x: title.x + side * title.h * 1.6 }, 1),
    }));
  });
  protected readonly heads = computed(() => {
    const { signs, open, tried } = this.frame();
    const longest = Math.max(2, ...signs.short.map((name) => name.length));
    return this.layout().heads.map((box, index) => ({
      box,
      text: signs.short[index] || '?',
      fill: signs.short[index] ? HEAD_COLORS[index]! : NO_HEAD,
      size: Math.min(fit('m'.repeat(longest), box.w * 0.94, box.h * 0.74), box.w * 0.42),
      open: open.includes(`w${index + 1}`),
      tried: tried.includes(`w${index + 1}`),
    }));
  });

  protected readonly leaves = computed((): Leaf[] => {
    const frame = this.frame();
    const { cells, board, doors } = this.layout();
    const spots = new Map(doors.map((door) => [door.answer, door]));
    const look = this.look();
    return [...cells].map(([key, cell]): Leaf => {
      const meaning = meaningOf(key);
      const box = board === 'house' ? { ...cell, h: cell.h * (1 - SIGN_SHARE) } : cell;
      const spot = spots.get(key);
      const slipped = frame.slip?.at === key;
      const found = frame.open.includes(key);
      const blank = !!frame.page?.blank.includes(key) && !found;
      const text =
        meaning.is === 'weekday'
          ? frame.signs.weekdays[meaning.weekday - 1]!
          : meaning.is === 'date' && !blank
            ? `${meaning.date.day}`
            : meaning.is === 'month' && frame.asked === key && !found
              ? '?'
              : '';
      const fill =
        meaning.is === 'weekday'
          ? WEEKDAY_COLORS[meaning.weekday - 1]!
          : meaning.is === 'month'
            ? '#5a9d72'
            : spot?.next
              ? '#c9b8ec'
              : look.doors[toneOf(spot?.column ?? 0, spot?.row ?? 0)];
      return {
        key,
        box,
        fill,
        text,
        size: meaning.is === 'weekday' ? fit(text, box.w * 0.78, box.h * 0.26) : box.h * 0.52,
        open: found || slipped,
        tried: frame.tried.includes(key) && !slipped,
        blank,
        marked: key === frame.today || key === frame.asked,
        art: slipped
          ? GAGS[frame.slip!.gag % GAGS.length]!
          : found && frame.open.at(-1) === key && frame.thing !== undefined
            ? thingArt(frame.thing)
            : null,
        look: inside(box),
        badge: key === frame.start ? 'start' : key === frame.end ? 'end' : null,
      };
    });
  });
  protected readonly plates = computed(() => {
    const { cells, board } = this.layout();
    const { months } = this.frame().signs;
    if (board !== 'house') return [];
    return [...cells.values()].map((cell, index) => {
      const h = cell.h * SIGN_SHARE;
      const box: Box = { x: cell.x, y: cell.y + cell.h - h + 1, w: cell.w, h: h - 1 };
      const text = months[index]!;
      return { box, text, size: fit(text, box.w * 0.94, box.h * 0.78) };
    });
  });

  protected readonly people = computed((): Placed[] => {
    const { host, guest } = this.layout();
    const { doze, visitor, thing, happy } = this.frame();
    return [
      { art: tiloArt(doze), look: standing(host) },
      { art: VISITOR_ART[visitor], look: standing(guest) },
      ...(happy && thing !== undefined
        ? [
            {
              art: thingArt(thing),
              look: standing({
                x: guest.x - guest.size * 0.34,
                y: guest.y - guest.size * 0.46,
                size: guest.size * 0.5,
              }),
            },
          ]
        : []),
    ];
  });

  protected ajar({ x, y, w, h }: Box) {
    return `M${x} ${y}L${x + w * 0.2} ${y + h * 0.1}V${y + h * 1.04}L${x} ${y + h}z`;
  }
  protected slit({ x, y, w, h }: Box) {
    const c = x + w / 2;
    return `M${c} ${y + h * 0.04}V${y + h * 0.96}`;
  }
  protected puff({ x, y, w, h }: Box) {
    const [c, m, r] = [x + w / 2, y + h * 0.52, Math.min(w, h) * 0.2];
    const ball = (cx: number, cy: number, size: number) =>
      `M${cx - size} ${cy}a${size} ${size} 0 1 0 ${2 * size} 0a${size} ${size} 0 1 0 ${-2 * size} 0z`;
    return (
      ball(c - r * 0.95, m + r * 0.2, r * 0.9) +
      ball(c + r * 0.95, m + r * 0.2, r * 0.9) +
      ball(c, m - r * 0.25, r * 1.1)
    );
  }
  protected cross({ x, y, w, h }: Box) {
    const s = Math.min(w, h) * 0.13;
    const [cx, cy] = [x + w - s * 1.7, y + s * 1.7];
    return `M${cx - s} ${cy - s}l${2 * s} ${2 * s}M${cx + s} ${cy - s}l${-2 * s} ${2 * s}`;
  }
  protected pin({ x, y, h, w }: Box) {
    const r = Math.min(w, h) * 0.17;
    return `M${x - r * 0.1} ${y + r}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
  }
}
