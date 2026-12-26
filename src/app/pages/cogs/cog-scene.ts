import { Component, computed, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { MotionPreference } from '../../core/motion';
import { Bits } from '../../shared/bits/bits-art';
import { dripLength, waxLeft } from '../../shared/three/candle-wax';
import { dancerBits, hamsterBits, paceBits } from './cog-animals';
import type { CogFrame } from './cog-frame';
import { SIZES, teethOf } from './cog-gears';
import { bubbleSide, EDGE, FLAT, type CogLayout, liftOf, middleOf } from './cog-layout';
import { COGS, DANCER_SIZE, hamsterSize, LOOK, WAYS } from './cog-look';
import {
  alongBelt,
  arrowOutline,
  beltPath,
  cogOutline,
  cornersToPath,
  Drive,
  drumOf,
  holesOf,
  TELL,
  turnBy,
  WISH,
} from './cog-turn';

const DEG = 180 / Math.PI;
const PATHS = Object.fromEntries(SIZES.map((size) => [size, cornersToPath(cogOutline(size))]));

/** The music box without WebGL: the same things in the same places, drawn flat. */
@Component({
  selector: 'app-cog-scene',
  imports: [Bits],
  template: `
    @let at = layout();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <rect class="box" [attr.width]="at.width" [attr.height]="at.height" />
      @let plate = table();
      @if (evening()) {
        <radialGradient id="cog-light">
          <stop offset="0" stop-color="#ffb35c" stop-opacity="0.75" />
          <stop offset="1" stop-color="#ffb35c" stop-opacity="0" />
        </radialGradient>
        <rect
          class="night"
          [attr.width]="at.width"
          [attr.height]="at.height"
          [attr.opacity]="evening() * 0.72"
        />
      }
      <rect
        [attr.x]="plate.x"
        [attr.y]="plate.y"
        [attr.width]="plate.w"
        [attr.height]="plate.h"
        [attr.rx]="at.unit * 0.5"
        [attr.fill]="look.velvet"
        [attr.stroke]="look.frame"
        [attr.stroke-width]="at.unit * 0.16"
      />
      @if (frame().late) {
        <rect class="dark" [attr.width]="at.width" [attr.height]="at.height" />
      }
      @for (candle of candles(); track $index) {
        <g [attr.transform]="candle.at">
          @if (!frame().late) {
            <circle r="1" [attr.transform]="candle.light" fill="url(#cog-light)" />
          }
          <ellipse cy="0" rx="0.62" ry="0.24" [attr.fill]="look.frame2" />
          <ellipse cy="-0.05" [attr.rx]="candle.puddle" ry="0.16" [attr.fill]="look.wax" />
          <rect
            x="-0.34"
            [attr.y]="-candle.high"
            width="0.68"
            [attr.height]="candle.high"
            rx="0.12"
            [attr.fill]="look.wax"
          />
          @for (drip of candle.drips; track $index) {
            <rect
              class="drip"
              [attr.x]="drip.x"
              [attr.y]="-candle.high"
              width="0.12"
              [attr.height]="drip.long"
              rx="0.06"
            />
          }
          <path
            [attr.transform]="'translate(0 ' + -candle.high + ')'"
            [attr.d]="candle.fire"
            [attr.fill]="look.flame"
          />
        </g>
      }
      <g [attr.transform]="plane()">
        @for (peg of pegs(); track $index) {
          @if (peg.open) {
            <circle class="ring" [attr.cx]="peg.x" [attr.cy]="peg.y" r="0.5" />
          }
          <circle [attr.cx]="peg.x" [attr.cy]="peg.y" r="0.26" [attr.fill]="look.frame2" />
          <circle [attr.cx]="peg.x" [attr.cy]="peg.y" r="0.16" [attr.fill]="look.peg" />
        }
        @for (gap of gone(); track $index) {
          <circle class="gap" [attr.cx]="gap.x" [attr.cy]="gap.y" [attr.r]="gap.size" />
        }
        @for (cog of cogs(); track cog.key) {
          @if (cog.shadow) {
            <circle class="shadow" [attr.cx]="cog.x" [attr.cy]="cog.y" [attr.r]="cog.size * 0.98" />
          }
          <g [attr.transform]="cog.at" [class.calls]="cog.calls">
            <path
              [attr.d]="cog.d"
              [attr.fill]="cog.face"
              [attr.stroke]="cog.dark"
              stroke-width="0.07"
            />
            @for (hole of cog.holes; track $index) {
              <circle
                [attr.cx]="hole.x"
                [attr.cy]="hole.y"
                [attr.r]="hole.r"
                [attr.fill]="cog.dark"
              />
            }
            <circle [attr.r]="cog.size * 0.2 + 0.08" [attr.fill]="cog.dark" />
            @if (cog.flag) {
              <circle
                [attr.cx]="cog.size * 0.8"
                r="0.17"
                fill="#e8304a"
                stroke="#fff"
                stroke-width="0.06"
              />
            }
          </g>
        }
        @for (belt of belts(); track $index) {
          @for (drum of belt.drums; track $index) {
            <circle
              [attr.cx]="drum.x"
              [attr.cy]="drum.y"
              [attr.r]="drum.r"
              [attr.fill]="look.steel"
            />
          }
          <path
            [attr.d]="belt.d"
            fill="none"
            [attr.stroke]="look.belt"
            stroke-width="0.24"
            stroke-linejoin="round"
          />
          @for (mark of belt.marks; track $index) {
            <circle [attr.cx]="mark.x" [attr.cy]="mark.y" r="0.08" [attr.fill]="look.mark" />
          }
          @if (belt.clip; as clip) {
            <circle class="ring open" [attr.cx]="clip.x" [attr.cy]="clip.y" r="0.92" />
          }
        }
        @for (arrow of arrows(); track arrow.key) {
          <g [attr.transform]="arrow.at">
            <path [attr.d]="arrow.back" [attr.fill]="arrow.edge" />
            <path [attr.d]="arrow.d" [attr.fill]="arrow.color" />
          </g>
        }
      </g>
      @for (sign of teeth(); track sign.key) {
        <text [attr.x]="sign.x" [attr.y]="sign.y" [style.font-size.px]="at.unit * 0.62">
          {{ sign.text }}
        </text>
      }
      @for (one of figures(); track one.key) {
        <g [attr.transform]="one.at" [class.no]="one.no">
          <ellipse rx="1.1" ry="0.4" fill="#0003" />
          <g [attr.transform]="'scale(' + one.wide + ' 1)'"><g [appBits]="one.bits"></g></g>
          @if (one.pace) {
            <g [attr.transform]="'translate(' + one.side * 1.5 + ' -4.3)'">
              <circle r="1.25" fill="#fff" />
              <g transform="translate(0 1) scale(.95)"><g [appBits]="one.pace"></g></g>
            </g>
          }
          @if (one.says) {
            <g [attr.transform]="'translate(' + one.side * 1.5 + ' -4.3)'">
              <circle [attr.r]="one.says.length > 1 ? 1.25 : 1" fill="#fff" />
              <text class="says" y="0.5">{{ one.says }}</text>
            </g>
          }
        </g>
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
    .box {
      fill: #8a4a2f;
    }
    .dark {
      fill: #1d1a4a;
      opacity: 0.45;
    }
    .night {
      fill: #150a1c;
    }
    .drip {
      fill: #ffe0ac;
    }
    .ring {
      fill: #fff3b055;
      stroke: #fff3b0;
      stroke-width: 0.09;
    }
    .gap {
      fill: #0002;
      stroke: #ffe39a;
      stroke-width: 0.07;
      stroke-dasharray: 0.25 0.2;
    }
    .calls > path {
      stroke: #fff3b0;
      stroke-width: 0.13;
    }
    .no {
      opacity: 0.45;
    }
    .shadow {
      fill: #2b2140;
      opacity: 0.35;
    }
    .open {
      fill: none;
    }
    text {
      fill: #2b2140;
      stroke: #fff;
      stroke-width: 4;
      paint-order: stroke;
      font-weight: 700;
      text-anchor: middle;
    }
    .says {
      font-size: 1.5px;
      stroke: none;
    }
  `,
})
export class CogScene {
  readonly layout = input.required<CogLayout>();
  readonly frame = input.required<CogFrame>();
  /** The films tell when they run by themselves. */
  readonly still = input(false);
  /** 0: the candles are new, at 1 they go out; without a clock they stay new. */
  readonly evening = input(0);
  protected readonly look = LOOK;
  /** The two candles behind the table, as high as they still are, in steps of size. */
  protected readonly candles = computed(() => {
    const { x, y, w } = this.table();
    const { unit } = this.layout();
    const gone = this.evening();
    const { late } = this.frame();
    const high = 1.5 * waxLeft(gone);
    const reach = 1.4 + (1 - gone) * 4;
    return [x + unit * 0.7, x + w - unit * 0.7].map((at) => ({
      at: `translate(${at} ${y - unit * 0.18}) scale(${unit})`,
      high,
      light: `translate(0 ${-high}) scale(${reach})`,
      puddle: 0.36 + gone * 0.2,
      drips: [0, 1, 2].map((n) => ({ x: -0.3 + n * 0.24, long: dripLength(gone, n * 2) * 1.5 })),
      fire: late ? '' : 'M0 .05C-.22 -.1 -.12 -.35 0 -.6C.12 -.35 .22 -.1 0 .05Z',
    }));
  });

  private readonly motion = inject(MotionPreference);
  private readonly drive = new Drive();
  /** Goes on with every picture while something turns. */
  private readonly tick = signal(0);
  private ran = false;
  private last = 0;
  private request = 0;

  constructor() {
    effect((onCleanup) => {
      const { number, spots, board, turns, steps, stuck, runs, rounds } = this.frame();
      this.drive.take(number, spots, board.belts, { turns, steps, stuck });
      if (runs && !this.ran && rounds) this.drive.again();
      this.ran = runs;
      this.tick.update((n) => n + 1);
      if (!runs || stuck || this.still() || typeof requestAnimationFrame === 'undefined') return;
      this.last = 0;
      const go = (now: number) => {
        const seconds = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
        this.last = now;
        this.drive.step(turnBy(seconds, this.drive.turned, rounds, this.motion.calm()));
        this.tick.update((n) => n + 1);
        this.request = requestAnimationFrame(go);
      };
      this.request = requestAnimationFrame(go);
      onCleanup(() => cancelAnimationFrame(this.request));
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.request) cancelAnimationFrame(this.request);
    });
  }

  /** The table as it lies there; everything on it is in steps of size. */
  protected readonly plane = computed(() => {
    const { place, unit, turned } = this.layout();
    const { x, y } = place({ x: 0, y: 0 });
    return turned
      ? `matrix(0 ${unit * FLAT} ${-unit} 0 ${x} ${y})`
      : `matrix(${unit} 0 0 ${unit * FLAT} ${x} ${y})`;
  });
  protected readonly table = computed(() => {
    const { place, unit, wide, deep, turned } = this.layout();
    const { board } = this.frame();
    const { x, y } = place(turned ? { x: 0, y: board.height } : { x: 0, y: 0 });
    const side = EDGE.side * 0.75;
    return {
      x: x - unit * side,
      y: y - unit * side * FLAT,
      w: unit * (wide + side * 2),
      h: unit * (deep + side * 2) * FLAT,
    };
  });
  protected readonly pegs = computed(() => {
    const { board, open } = this.frame();
    return board.pegs.map((peg, n) => ({ ...peg, open: open.includes(n) }));
  });
  protected readonly gone = computed(() => {
    const { board, out } = this.frame();
    return out === null ? [] : [board.cogs[out]!];
  });
  protected readonly cogs = computed(() => {
    this.tick();
    const { spots, loose, board, rounds, from } = this.frame();
    const { turned } = this.layout();
    const seats = board.dancers.map(({ at }) => at);
    const all = spots.flatMap((spot, n) => {
      if (!spot) return [];
      // What lies upstairs shows a little higher, whichever way the table is turned.
      const up = liftOf(spot) / FLAT;
      const [x, y] = turned ? [spot.x - up, spot.y] : [spot.x, spot.y - up];
      return [
        {
          key: `${n} ${spot.size}`,
          x: spot.x,
          y: spot.y,
          shadow: !!spot.floor,
          at: `translate(${x} ${y}) rotate(${this.drive.angle(n) * DEG})`,
          d: PATHS[spot.size]!,
          holes: holesOf(spot.size),
          size: spot.size,
          calls: loose.includes(n),
          flag: rounds > 0 && (n === from || seats.includes(n)),
          ...COGS[spot.size],
        },
      ];
    });
    return all.sort((a, b) => +a.shadow - +b.shadow);
  });
  protected readonly belts = computed(() => {
    this.tick();
    const { spots, board, calls } = this.frame();
    return board.belts.flatMap(({ a, b, crossed }, n) => {
      const [from, to] = [spots[a], spots[b]];
      if (!from || !to) return [];
      const path = beltPath(from, to, crossed);
      return [
        {
          d: cornersToPath(path),
          marks: alongBelt(path, 12, this.drive.strand(n)),
          clip: calls === 'belts' ? middleOf(board.belts[n]!, board.cogs) : null,
          drums: [from, to].map(({ x, y, size }) => ({ x, y, r: drumOf(size) })),
        },
      ];
    });
  });
  protected readonly arrows = computed(() => {
    const { board, spots, tells, runs } = this.frame();
    const seat = (n: number) => spots[n] ?? board.pegs[n - board.cogs.length]!;
    const { turns, stuck } = this.frame();
    // A calm picture shows with arrows what hardly moves.
    const all = this.motion.calm() && runs && !stuck;
    const told = turns.map((turn, n) => tells[n] ?? (all && turn ? (Math.sign(turn) as 1 | -1) : null)); // prettier-ignore
    const arrow = (key: string, n: number, way: 1 | -1, r: number, wish: boolean) => {
      const { x, y } = seat(n);
      const thick = wish ? 0.24 : 0.2;
      const up = liftOf(spots[n]) / FLAT;
      const [ax, ay] = this.layout().turned ? [x - up, y] : [x, y - up];
      return {
        key,
        at: `translate(${ax} ${ay})${this.layout().turned ? ' rotate(-90)' : ''}`,
        d: cornersToPath(arrowOutline(way, r, thick)),
        back: cornersToPath(arrowOutline(way, r, thick, 0.08)),
        color: wish ? WAYS[way] : '#ffffff',
        edge: wish ? '#ffffff' : LOOK.ink,
      };
    };
    return [
      ...told.flatMap((way, n) => (way && spots[n] ? [arrow(`tell ${n}`, n, way, TELL(spots[n].size), false)] : [])), // prettier-ignore
      ...board.dancers.flatMap(({ at, way }) => (way ? [arrow(`wish ${at}`, at, way, WISH(spots[at]?.size ?? 1), true)] : [])), // prettier-ignore
    ];
  });
  protected readonly teeth = computed(() => {
    const { spots, teeth } = this.frame();
    const { place, unit } = this.layout();
    if (!teeth) return [];
    return spots.flatMap((spot, n) => {
      if (!spot) return [];
      const { x, y } = place(spot);
      return [
        {
          key: n,
          text: teethOf(spot.size),
          x,
          y: y + unit * (FLAT * (spot.size - 0.12) - liftOf(spot)),
        },
      ];
    });
  });
  protected readonly figures = computed(() => {
    this.tick();
    const { board, spots, moods, wrong, runs, stuck, mood, rounds, from } = this.frame();
    const { place, unit } = this.layout();
    // How often somebody has been round, or is to go.
    const often = (n: number, wants?: number) =>
      rounds && runs ? `${this.drive.rounds(n)}` : wants ? `${wants}×` : '';
    const base = {
      side: 1,
      wide: 1,
      no: false,
      pace: null as ReturnType<typeof paceBits> | null,
      says: '',
    };
    const dancers = board.dancers.map(({ at, who, pace, times }, n) => {
      const spot = spots[at] ?? board.pegs[at - board.cogs.length]!;
      const { x, y } = place(spot);
      const feels = moods[n];
      const turn = Math.cos(this.drive.spin(at));
      const bits = dancerBits(who, feels === 'dances' || mood === 'party' ? 'dances' : feels ? 'cross' : 'waits', turn < 0); // prettier-ignore
      return {
        ...base,
        key: `who ${n}`,
        y,
        at: `translate(${x} ${y - unit * (0.12 + liftOf(spots[at]))}) scale(${unit * DANCER_SIZE * 0.8})`,
        bits,
        wide: Math.max(0.25, Math.abs(turn)),
        no: wrong.includes(n) && board.kind === 'pick',
        pace: pace ? paceBits(pace) : null,
        side: bubbleSide(this.layout(), board, at),
        says: often(at, times),
      };
    });
    const first = spots[from];
    if (!first) return dancers;
    const { x, y } = place(first);
    const down = y + unit * (FLAT * first.size * 0.42 - liftOf(first));
    const look = stuck && runs ? 'dizzy' : !runs || this.motion.calm() ? 'sits' : this.tick() % 12 < 6 ? 'a' : 'b'; // prettier-ignore
    const hamster = { ...base, key: 'hamster', y: down, at: `translate(${x} ${down}) scale(${unit * hamsterSize(first.size) * 0.85})`, bits: hamsterBits(look), says: often(from, rounds) }; // prettier-ignore
    return [...dancers, hamster].sort((a, b) => a.y - b.y);
  });
}
