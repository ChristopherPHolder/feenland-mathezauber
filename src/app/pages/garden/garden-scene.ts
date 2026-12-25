import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { MotionPreference } from '../../core/motion';
import { RUN_HOP, type GardenFrame } from './garden-frame';
import {
  cricketSpots,
  DEFAULT_SIZE,
  type Point,
  poseFor,
  project,
  STONE_HALF,
  STONE_TOP,
  stonePlace,
  stoneQuad,
} from './garden-layout';
import { CHANGE, rowOf, SIDE, STONES } from './garden-math';

/**
 * How deep the side of a cut-out's stone is drawn. Its top stays level with every other stone
 * (`STONE_TOP`), where the page's tap targets are; the height shows as a taller side face.
 */
const CELL_DEPTH = 0.3;
/** How high the fireflies hover over a cut-out, in stone widths. */
const HOVER = 0.95;
/** The most fireflies the jar shows one by one; more only make it glow brighter. */
const JAR_ROOM = 9;

interface Stone {
  readonly n: number;
  readonly top: string;
  readonly side: string;
  readonly cx: number;
  readonly cy: number;
  readonly font: number;
  /** The number on the stone, the digits typed so far, or "?": null on every blank stone. */
  readonly label: string | null;
  readonly cell: boolean;
  readonly shown: boolean;
  readonly lit: boolean;
  readonly selected: boolean;
  /** A find turn: the stone tapped last by mistake, in the "not this one" tint. */
  readonly poked: boolean;
  /** Its place on the way Momo is running (1 for the first stone she lands on), or null. */
  readonly step: number | null;
  /** Its place in a family that is complete, so its stones flash one after another. */
  readonly wave: number | null;
  /** Every few blank stones are a shade greener, so the garden does not look tiled. */
  readonly mossy: boolean;
  readonly asking: boolean;
  readonly ring: string;
}

const points = (quad: readonly Point[]) =>
  quad.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ');
const fixed = (point: Point) => `${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
const centre = (quad: readonly Point[]): Point => ({
  x: quad.reduce((sum, point) => sum + point.x, 0) / quad.length,
  y: quad.reduce((sum, point) => sum + point.y, 0) / quad.length,
});

/**
 * The flat garden, for devices without WebGL, while the 3D world loads, and for tests: the
 * hundred stepping stones seen from the same camera as the 3D garden (`poseFor` and `stoneQuad`
 * in `garden-layout.ts`), so the page's tap targets sit over the stones here too. The cut-out's
 * stones are pale and thicker, numbers show only on the stones the frame says (`shown`, `lit`,
 * and the typed digits on the selected one), Momo perches on the back corner of her stone, the
 * fireflies hover over the cut-out and the jar and the lantern string show what was won.
 *
 * A way walked on the ground has an arrow between each pair of its stones; a way told in chips
 * shows only its start, and nothing marks where it leads. Once it is answered Momo runs it
 * stone by stone and the numbers turn up behind her. On a find turn the whole garden lies in
 * view, the stone tapped by mistake wobbles in a dusky tint, and Momo, the jar and the lanterns
 * keep to the room beside the stones.
 */
@Component({
  selector: 'app-garden-scene',
  template: `<svg
    class="scene"
    [attr.viewBox]="'0 0 ' + w() + ' ' + h()"
    preserveAspectRatio="none"
    aria-hidden="true"
    [style.--edge.px]="edge()"
  >
    <defs>
      <radialGradient [attr.id]="'grass-' + uid" cx="0.5" cy="0.45" r="0.8">
        <stop offset="0" class="grass-near" />
        <stop offset="1" class="grass-far" />
      </radialGradient>
      <radialGradient [attr.id]="'glow-' + uid">
        <stop offset="0" stop-color="#fff9c4" />
        <stop offset="0.35" stop-color="#ffe45c" stop-opacity="0.75" />
        <stop offset="1" stop-color="#ffe45c" stop-opacity="0" />
      </radialGradient>
      <radialGradient [attr.id]="'moon-' + uid">
        <stop offset="0" stop-color="#fffbe6" stop-opacity="0.55" />
        <stop offset="1" stop-color="#fffbe6" stop-opacity="0" />
      </radialGradient>
    </defs>
    <rect [attr.width]="w()" [attr.height]="h()" [attr.fill]="'url(#grass-' + uid + ')'" />
    @for (tuft of tufts(); track $index) {
      <path class="tuft" [attr.d]="tuft" />
    }
    <rect class="evening" [attr.width]="w()" [attr.height]="h()" />
    @if (frame().finale || frame().dark) {
      <circle
        class="moonlight"
        [attr.cx]="moon().x"
        [attr.cy]="moon().y"
        [attr.r]="moon().r * 5"
        [attr.fill]="'url(#moon-' + uid + ')'"
      />
    }

    @for (stone of stones(); track stone.n) {
      <g
        class="stone"
        [class.cell]="stone.cell"
        [class.shown]="stone.shown"
        [class.lit]="stone.lit"
        [class.blank]="!stone.cell && !stone.shown && !stone.lit"
        [class.selected]="stone.selected"
        [class.mossy]="stone.mossy"
        [class.poked]="stone.poked"
        [class.run]="stone.step !== null"
        [style.--step]="stone.step"
        [class.wave]="stone.wave !== null"
        [style.--wave]="stone.wave"
        [class.wobble-a]="wobble()?.stone === stone.n && wobble()?.odd === true"
        [class.wobble-b]="wobble()?.stone === stone.n && wobble()?.odd === false"
      >
        <polygon class="side" [attr.points]="stone.side" />
        <polygon class="top" [attr.points]="stone.top" />
        @if (stone.label !== null) {
          <text
            class="number"
            [class.asking]="stone.asking"
            [attr.x]="stone.cx"
            [attr.y]="stone.cy"
            [attr.font-size]="stone.font"
          >
            {{ stone.label }}
          </text>
        }
      </g>
    }

    @for (arrow of wayArrows(); track $index) {
      <path class="way-arrow" [attr.d]="arrow" />
    }

    <!-- The ring goes on after every stone, so a neighbour never covers it. -->
    @if (ring(); as ring) {
      <polygon class="ring" [attr.points]="ring" />
    }

    @if (arrow(); as arrow) {
      <g class="help">
        <path class="help-line" [attr.d]="arrow.line" [attr.stroke-width]="arrow.width" />
        <path class="help-head" [attr.d]="arrow.head" />
        <g [attr.transform]="'translate(' + arrow.chip.x + ' ' + arrow.chip.y + ')'">
          <rect
            class="help-chip"
            [attr.x]="-arrow.size * 1.15"
            [attr.y]="-arrow.size * 0.72"
            [attr.width]="arrow.size * 2.3"
            [attr.height]="arrow.size * 1.44"
            [attr.rx]="arrow.size * 0.5"
          />
          <text class="help-text" [attr.font-size]="arrow.size" y="0">{{ arrow.text }}</text>
        </g>
      </g>
    }

    @if (momo(); as momo) {
      <g
        class="momo"
        [style.transform]="'translate(' + momo.x + 'px,' + momo.y + 'px)'"
        [class.running]="runAt() !== null"
        [class.hop-a]="hop() === true"
        [class.hop-b]="hop() === false"
      >
        <g class="momo-jump">
          <g [attr.transform]="'scale(' + momo.scale + ')'">
            <ellipse class="momo-shadow" cx="0" cy="0" rx="13" ry="3.6" />
            <circle class="momo-fur" cx="-11" cy="-7" r="4.2" />
            <ellipse class="momo-fur" cx="0" cy="-10" rx="12" ry="10" />
            <ellipse
              class="momo-fur"
              cx="1"
              cy="-35"
              rx="3.6"
              ry="10"
              transform="rotate(-9 1 -26)"
            />
            <ellipse
              class="momo-fur"
              cx="10"
              cy="-34"
              rx="3.6"
              ry="10"
              transform="rotate(15 10 -25)"
            />
            <ellipse
              class="momo-ear"
              cx="1"
              cy="-35"
              rx="1.7"
              ry="7"
              transform="rotate(-9 1 -26)"
            />
            <ellipse
              class="momo-ear"
              cx="10"
              cy="-34"
              rx="1.7"
              ry="7"
              transform="rotate(15 10 -25)"
            />
            <circle class="momo-fur" cx="6" cy="-20" r="8.6" />
            <path class="momo-mark" d="M7.4-27.4a2.6 2.6 0 1 0 2.4 3.6a2 2 0 0 1-2.4-3.6z" />
            <circle class="momo-eye" cx="3" cy="-20.5" r="1.4" />
            <circle class="momo-eye" cx="10" cy="-20.5" r="1.4" />
            <ellipse class="momo-nose" cx="6.5" cy="-17" rx="1.4" ry="1" />
            <circle class="momo-cheek" cx="0.6" cy="-17" r="1.7" />
            <circle class="momo-cheek" cx="12.4" cy="-17" r="1.7" />
            <ellipse class="momo-paw" cx="-3" cy="-1.4" rx="4" ry="2.2" />
            <ellipse class="momo-paw" cx="6" cy="-1.4" rx="4" ry="2.2" />
          </g>
        </g>
      </g>
    }

    @for (cricket of crickets(); track $index) {
      <g
        class="cricket"
        [style.--i]="$index"
        [attr.transform]="
          'translate(' + cricket.x + ' ' + cricket.y + ') scale(' + cricket.scale + ')'
        "
      >
        <g class="cricket-jump">
          <path class="cricket-leg" d="M-13-3l-7-12l8 6M13-3l7-12l-8 6" />
          <path class="cricket-feeler" d="M-4-24q-3-9-11-10M4-24q3-9 11-10" />
          <ellipse class="cricket-body" cx="0" cy="-9" rx="12" ry="9" />
          <ellipse class="cricket-belly" cx="0" cy="-6" rx="7" ry="5.5" />
          <circle class="cricket-body" cx="0" cy="-19" r="8.5" />
          <circle class="cricket-white" cx="-3.6" cy="-21" r="3" />
          <circle class="cricket-white" cx="3.6" cy="-21" r="3" />
          <circle class="cricket-eye" cx="-3.2" cy="-20.5" r="1.6" />
          <circle class="cricket-eye" cx="3.2" cy="-20.5" r="1.6" />
          <path class="cricket-smile" d="M-2.5-15.5q2.5 2.2 5 0" />
          <path
            class="cricket-note"
            d="M17-28v-12l7-2v11M17-28a3 2.4 0 1 1-1-1.6M24-31a3 2.4 0 1 1-1-1.6"
          />
        </g>
      </g>
    }

    @for (fly of flies(); track $index) {
      <g class="firefly" [style.--i]="$index">
        <circle
          [attr.cx]="fly.x"
          [attr.cy]="fly.y"
          [attr.r]="fly.r * 3.2"
          [attr.fill]="'url(#glow-' + uid + ')'"
        />
        <circle class="spark" [attr.cx]="fly.x" [attr.cy]="fly.y" [attr.r]="fly.r" />
      </g>
    }

    @if (frame().finale && moon().disc) {
      <circle class="moon" [attr.cx]="moon().x" [attr.cy]="moon().y" [attr.r]="moon().r" />
      <circle
        class="moon-sea"
        [attr.cx]="moon().x - moon().r * 0.3"
        [attr.cy]="moon().y - moon().r * 0.2"
        [attr.r]="moon().r * 0.22"
      />
      <circle
        class="moon-sea"
        [attr.cx]="moon().x + moon().r * 0.32"
        [attr.cy]="moon().y + moon().r * 0.3"
        [attr.r]="moon().r * 0.15"
      />
    }

    @if (garland(); as garland) {
      <path class="string" [attr.d]="garland.line" />
      @for (lantern of garland.lanterns; track $index) {
        <g
          class="lantern"
          [class.glowing]="lantern.stars > 0"
          [class.gold]="lantern.stars === 3"
          [attr.transform]="'translate(' + lantern.x + ' ' + lantern.y + ')'"
        >
          @if (lantern.stars > 0) {
            <circle
              [attr.r]="garland.r * 2.6"
              [attr.fill]="'url(#glow-' + uid + ')'"
              opacity="0.55"
            />
          }
          <rect
            class="lantern-body"
            [attr.x]="-garland.r * 0.7"
            [attr.y]="-garland.r * 0.2"
            [attr.width]="garland.r * 1.4"
            [attr.height]="garland.r * 1.7"
            [attr.rx]="garland.r * 0.45"
          />
        </g>
      }
    }

    @if (jar(); as jar) {
      <g
        class="jar"
        [attr.transform]="'translate(' + jar.x + ' ' + jar.y + ') scale(' + jar.scale + ')'"
      >
        @if (jar.caught.length) {
          <circle
            cx="0"
            cy="-16"
            r="30"
            [attr.fill]="'url(#glow-' + uid + ')'"
            [attr.opacity]="jar.glow"
          />
        }
        <path class="jar-glass" d="M-12-30h24v5q5 3 5 9v12q0 4-4 4h-26q-4 0-4-4v-12q0-6 5-9z" />
        <rect class="jar-lid" x="-13" y="-34" width="26" height="5" rx="2" />
        @for (dot of jar.caught; track $index) {
          <circle class="spark" [attr.cx]="dot.x" [attr.cy]="dot.y" r="2.2" />
        }
      </g>
    }
    @if (frame().golden) {
      <rect class="moon-wash" [attr.width]="w()" [attr.height]="h()" />
    }
  </svg>`,
  styleUrl: './garden-scene.css',
  host: {
    '[class.is-golden]': 'frame().golden',
    '[class.is-evening]': 'evening() !== null',
    '[class.is-dark]': 'frame().dark',
    '[style.--late]': 'evening()',
    '[class.is-finale]': 'frame().finale',
    '[class.is-solved]': "frame().phase === 'solved'",
    '[class.is-complete]': "frame().phase === 'complete'",
  },
})
export class GardenScene {
  readonly frame = input.required<GardenFrame>();
  protected readonly uid = Math.random().toString(36).slice(2, 8);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly size = signal<{ width: number; height: number }>(DEFAULT_SIZE);
  protected readonly w = computed(() => this.size().width);
  protected readonly h = computed(() => this.size().height);
  private readonly pose = computed(() =>
    poseFor(this.frame().focus, this.w(), this.h(), this.frame().timed),
  );
  /** How many pixels wide a stone is at the middle of the view: the scene's ruler. */
  private readonly unit = computed(() => {
    const pose = this.pose();
    const a = project(pose, pose.x - 0.5, 0, pose.z, this.w(), this.h());
    const b = project(pose, pose.x + 0.5, 0, pose.z, this.w(), this.h());
    return b.x - a.x;
  });

  /** How wide the soft edge of a stone is drawn: it rounds the corners and scales with the view. */
  protected readonly edge = computed(() => Math.max(1, Math.min(6, this.unit() * 0.055)));

  /** How far the evening has come, 0 to 1; null without a timer. */
  protected readonly evening = computed(() => {
    const { evening, dark } = this.frame();
    return dark ? 1 : (evening ?? null);
  });
  /** Night has fallen: the crickets sing in front of the cut-out. */
  protected readonly crickets = computed(() => {
    const frame = this.frame();
    if (!frame.dark) return [];
    const [pose, w, h] = [this.pose(), this.w(), this.h()];
    const scale = Math.max(0.5, Math.min(1.7, this.unit() / 46));
    return cricketSpots(frame, pose, w / h).map((spot) => ({
      ...project(pose, spot.x, 0, spot.z, w, h),
      scale,
    }));
  });

  /** The stone that just wobbled, and whether its count is odd, so the wobble plays again. */
  protected readonly wobble = signal<{ stone: number; odd: boolean } | null>(null);
  /** Flips with every hop so Momo's jump plays again; null before the first hop. */
  protected readonly hop = signal<boolean | null>(null);
  /** The way Momo is running or has just run: its stones turn up their numbers one by one. */
  private readonly run = signal<readonly number[] | null>(null);
  /** The stone Momo has reached while she runs a way; null when she is where the frame says. */
  protected readonly runAt = signal<number | null>(null);
  private timers: ReturnType<typeof setTimeout>[] = [];

  protected readonly stones = computed<Stone[]>(() => {
    const frame = this.frame();
    const pose = this.pose();
    const w = this.w();
    const h = this.h();
    const run = this.run();
    const found = frame.task === 'find' && frame.phase === 'solved' ? frame.momo : null;
    const list: Stone[] = [];
    for (let n = 1; n <= STONES; n++) {
      const cell = frame.cells.includes(n);
      const top = stoneQuad(pose, n, w, h);
      const xs = top.map((point) => point.x);
      const ys = top.map((point) => point.y);
      const foot = stoneQuad(pose, n, w, h, STONE_HALF, cell ? STONE_TOP - CELL_DEPTH : 0);
      // Stones out of view are not drawn at all.
      if (Math.max(...xs) < -8 || Math.min(...xs) > w + 8) continue;
      if (Math.max(foot[2].y, foot[3].y) < -8 || Math.min(...ys) > h + 8) continue;
      const poked = frame.poked === n;
      // The stone that was found glows like the ones finished before it.
      const lit = n === found || (!frame.shown.includes(n) && frame.lit.includes(n));
      const shown = !lit && (poked || frame.shown.includes(n));
      const selected = !shown && !lit && frame.selected === n;
      const step = run ? run.indexOf(n) : -1;
      const mid = centre(top);
      const width = Math.max(...xs) - Math.min(...xs);
      const depth = Math.max(...ys) - Math.min(...ys);
      const label = shown || lit ? String(n) : selected ? frame.typed || '?' : null;
      list.push({
        n,
        top: points(top),
        side: points([top[3], top[2], foot[2], foot[3]]),
        cx: mid.x,
        cy: mid.y,
        // Three digits (100) are set a little smaller so they stay on the stone.
        font: Math.min(width * 0.46, depth * 0.62) * (label && label.length > 2 ? 0.8 : 1),
        label,
        cell,
        shown,
        lit,
        selected,
        poked,
        step: step > 0 ? step : null,
        wave: frame.ribbon.includes(n) ? frame.ribbon.indexOf(n) : null,
        mossy: (n * 7 + rowOf(n) * 3) % 4 === 0,
        asking: selected && !frame.typed,
        ring: selected ? points(stoneQuad(pose, n, w, h, STONE_HALF + 0.05)) : '',
      });
    }
    return list;
  });

  protected readonly ring = computed(() => this.stones().find((stone) => stone.selected)?.ring);

  /** The help arrow between two stones, with what the step changes: the rule, not a number. */
  protected readonly arrow = computed(() => {
    const help = this.frame().help;
    if (!help) return null;
    const pose = this.pose();
    const from = centre(stoneQuad(pose, help.from, this.w(), this.h()));
    const to = centre(stoneQuad(pose, help.to, this.w(), this.h()));
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy) || 1;
    const [ux, uy] = [dx / length, dy / length];
    const size = Math.max(13, this.unit() * 0.2);
    // The arrow lives in the gap between the two stones, clear of both numbers.
    const start = { x: from.x + ux * length * 0.32, y: from.y + uy * length * 0.32 };
    const end = { x: from.x + ux * length * 0.5, y: from.y + uy * length * 0.5 };
    const tip = { x: end.x + ux * size * 0.8, y: end.y + uy * size * 0.8 };
    const wing = size * 0.5;
    // The chip sits beside the arrow: above a sideways step, to the right of the others.
    const side = Math.abs(uy) < 0.35 ? { x: 0, y: -1 } : { x: 1, y: 0 };
    const change = CHANGE[help.link];
    return {
      size,
      width: size * 0.36,
      line: `M${start.x.toFixed(1)} ${start.y.toFixed(1)}L${end.x.toFixed(1)} ${end.y.toFixed(1)}`,
      head:
        `M${tip.x.toFixed(1)} ${tip.y.toFixed(1)}` +
        `L${(end.x - uy * wing).toFixed(1)} ${(end.y + ux * wing).toFixed(1)}` +
        `L${(end.x + uy * wing).toFixed(1)} ${(end.y - ux * wing).toFixed(1)}z`,
      chip: {
        x: (start.x + tip.x) / 2 + side.x * size * 1.7,
        y: (start.y + tip.y) / 2 + side.y * size * 1.25,
      },
      // A typographic minus, as wide as the plus.
      text: `${change > 0 ? '+' : '−'}${Math.abs(change)}`,
    };
  });

  /**
   * A way walked on the ground: an arrow in the gap between each pair of its stones, clear of
   * the numbers. A way told in chips gets none, so nothing shows where it leads.
   */
  protected readonly wayArrows = computed(() => {
    const frame = this.frame();
    if (!frame.arrows || !frame.route) return [];
    const pose = this.pose();
    const size = Math.max(8, this.unit() * 0.15);
    return frame.route.slice(1).map((stone, index) => {
      const from = centre(stoneQuad(pose, frame.route![index], this.w(), this.h()));
      const to = centre(stoneQuad(pose, stone, this.w(), this.h()));
      const at = (share: number, across = 0, along = 0): Point => {
        const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
        const [ux, uy] = [(to.x - from.x) / length, (to.y - from.y) / length];
        return {
          x: from.x + ux * (length * share + along) - uy * across,
          y: from.y + uy * (length * share + along) + ux * across,
        };
      };
      const shaft = size * 0.22;
      const wing = size * 0.6;
      return (
        `M${fixed(at(0.36, shaft))}L${fixed(at(0.52, shaft))}L${fixed(at(0.52, wing))}` +
        `L${fixed(at(0.52, 0, size * 0.95))}L${fixed(at(0.52, -wing))}` +
        `L${fixed(at(0.52, -shaft))}L${fixed(at(0.36, -shaft))}z`
      );
    });
  });

  /**
   * The room around the whole garden, in pixels: `side` beside its front corners, `back` beside
   * its narrower back corners, `top` and `bottom` above and below it. Null when a cut-out is in
   * view and stones run to every edge of the scene.
   */
  private readonly room = computed(() => {
    if (this.frame().focus.length < STONES) return null;
    const pose = this.pose();
    const reach = (SIDE - 1) / 2 + STONE_HALF + 0.08;
    const back = project(pose, -reach, STONE_TOP, -reach, this.w(), this.h());
    const front = project(pose, -reach, 0, reach, this.w(), this.h());
    return {
      side: front.x,
      back: back.x,
      top: back.y,
      bottom: this.h() - front.y,
      // How much room the left side loses for every pixel further down.
      lean: Math.max(0, (back.x - front.x) / Math.max(1, front.y - back.y)),
    };
  });

  /**
   * Where a thing `wide` by `tall` (at scale 1) fits to the left of the whole garden without
   * touching a stone: beside the front corner, under the stones, or tucked beside the back
   * corner, whichever lets it be largest (up to `most`). Its bottom middle and scale, or null
   * when it would be smaller than `least`. `taken` pixels at the top of the back corner already
   * hold something else.
   */
  private beside(wide: number, tall: number, most: number, least: number, taken = 0) {
    const room = this.room();
    if (!room) return null;
    const h = this.h();
    const spots = [
      { scale: (room.side - 6) / wide, x: () => room.side / 2, y: () => h - 6 },
      { scale: (room.bottom - 4) / tall, x: (s: number) => 4 + (wide * s) / 2, y: () => h - 2 },
      {
        scale: (room.back - 5 - room.lean * taken) / (wide + room.lean * tall),
        x: (s: number) => 2.5 + (wide * s) / 2,
        y: (s: number) => room.top + taken + tall * s,
      },
    ].map((spot) => ({ ...spot, scale: Math.min(most, spot.scale) }));
    const best = spots.reduce((a, b) => (b.scale > a.scale + 0.01 ? b : a));
    if (best.scale < least) return null;
    return { x: best.x(best.scale), y: best.y(best.scale), scale: best.scale };
  }

  /** Whether a box on screen is clear of every stone the camera frames. */
  private clearOf(left: number, top: number, width: number, height: number) {
    const pose = this.pose();
    return this.frame().focus.every((stone) => {
      const quad = stoneQuad(pose, stone, this.w(), this.h(), STONE_HALF, 0);
      const xs = quad.map((point) => point.x);
      const ys = quad.map((point) => point.y);
      return (
        Math.max(...xs) < left ||
        Math.min(...xs) > left + width ||
        Math.max(...ys) < top ||
        Math.min(...ys) > top + height
      );
    });
  }

  /**
   * Momo perches where four stones meet, at the back right corner of her stone (the back left
   * one when the help arrow runs through the right), so she never sits on a number.
   */
  protected readonly momo = computed(() => {
    const frame = this.frame();
    const pose = this.pose();
    const w = this.w();
    const h = this.h();
    // On the whole garden the stones are small, so she is a little larger for her stone.
    const scale = (this.unit() * (this.room() ? 0.68 : 0.5)) / 46;
    const tall = 46 * scale;
    const on = this.runAt() ?? frame.momo;
    if (on === null) {
      // Beside the whole garden she rests to the right of the stones, under the moon if it
      // hangs in her corner.
      const moon = frame.finale ? this.moon() : null;
      const taken = moon?.disc && moon.y < this.h() / 3 ? moon.r * 2 + 4 : 0;
      const rest = this.beside(36, 48, Math.min(1.1, scale * 1.3), 0.3, taken);
      if (rest) return { x: w - rest.x, y: rest.y, scale: rest.scale };
      // She waits on the grass at the front left, wherever that still is in view.
      const place = project(pose, -5.3, 0, 4.2, w, h);
      return {
        x: Math.min(Math.max(place.x, tall * 0.5), w - tall * 0.5),
        y: Math.min(Math.max(place.y, tall), h - 6),
        scale,
      };
    }
    const help = frame.help;
    const crossed =
      !!help &&
      ((help.from === on && help.link === 'upRight') ||
        (help.to === on && help.link === 'downLeft'));
    const { x, z } = stonePlace(on);
    const place = project(pose, x + (crossed ? -0.5 : 0.5), 0.05, z - 0.5, w, h);
    return { x: place.x, y: Math.max(place.y, tall), scale };
  });

  /** The fireflies over the cut-out: in a loose row above its middle. */
  protected readonly flies = computed(() => {
    const frame = this.frame();
    if (frame.fireflies <= 0 || !frame.cells.length) return [];
    const pose = this.pose();
    const places = frame.cells.map(stonePlace);
    const x = places.reduce((sum, place) => sum + place.x, 0) / places.length;
    const back = Math.min(...places.map((place) => place.z));
    const r = Math.max(3, this.unit() * 0.045);
    return Array.from({ length: frame.fireflies }, (_, index) => {
      const spread = (index - (frame.fireflies - 1) / 2) * 0.62;
      const at = project(
        pose,
        x + spread,
        HOVER + (index % 2) * 0.22,
        back - 0.3,
        this.w(),
        this.h(),
      );
      return { x: at.x, y: Math.max(r * 4, at.y), r };
    });
  });

  /**
   * The full moon of the moon piece, top right. Over the whole garden it shrinks into the room
   * beside the stones, and only its light is left when there is none.
   */
  protected readonly moon = computed(() => {
    const w = this.w();
    const r = Math.min(w, this.h()) * 0.075;
    const room = this.room();
    if (!room) return { x: w - r * 1.5, y: r * 1.45, r, disc: true };
    const strip = (room.side - 8) / 2;
    const corner = (room.back - 6) / (2 + 2 * room.lean);
    const fit = Math.min(r, Math.max(strip, corner));
    return {
      x: w - (strip >= corner ? room.side / 2 : fit + 3),
      y: (strip >= corner ? 6 : room.top + 1) + fit,
      r: fit,
      disc: fit >= 6,
    };
  });

  /**
   * The lantern string: one lantern per level, lit for stars, gold for three. It hangs along
   * the top; beside the whole garden it hangs where the stones leave room, above them or down
   * the left side, and stays away when there is none.
   */
  protected readonly garland = computed(() => {
    const lanterns = this.frame().lanterns;
    if (!lanterns.length) return null;
    const w = this.w();
    const h = this.h();
    const room = this.room();
    let r = Math.max(3.5, Math.min(7, w / 110));
    // Half as much sag over the whole garden, where the string has only a thin strip.
    let sag = r * 2.2;
    if (room) {
      const above = Math.min(r, (room.top - 1) / 3.9);
      const down = room.side >= 20 ? Math.min(7, room.side / 7) : 0;
      if (Math.max(above, down) < 2.8) return null;
      if (down > above + 0.5) {
        // Down the left side: a string with a slight bow, the lanterns one under the other.
        const x = room.side / 2;
        const top = h * 0.07;
        const length = Math.min(h * 0.62, lanterns.length * down * 4.4);
        const bow = down * 1.2;
        return {
          r: down,
          line: `M${x} ${top - down}Q${x + bow * 2} ${top + length / 2} ${x} ${top + length}`,
          lanterns: lanterns.map((stars, index) => {
            const t = (index + 0.5) / lanterns.length;
            return { stars, x: x + bow * 4 * t * (1 - t), y: top + length * t };
          }),
        };
      }
      r = above;
      sag = r;
    }
    const left = w * 0.06;
    const right = w * (this.frame().finale && !room ? 0.8 : 0.94);
    const hang = (t: number) => r * 1.2 + sag * 4 * t * (1 - t);
    return {
      r,
      line: `M${left} ${r * 1.2}Q${(left + right) / 2} ${r * 1.2 + sag * 2} ${right} ${r * 1.2}`,
      lanterns: lanterns.map((stars, index) => {
        const t = (index + 0.5) / lanterns.length;
        return { stars, x: left + (right - left) * t, y: hang(t) };
      }),
    };
  });

  /**
   * The firefly jar in the front left corner, while fireflies are in play. Beside the whole
   * garden it stands where the stones leave room, smaller if it must, or not at all.
   */
  protected readonly jar = computed(() => {
    const frame = this.frame();
    if (frame.fireflies < 0 && frame.jar <= 0) return null;
    const most = Math.max(0.7, Math.min(1.35, Math.min(this.w(), this.h()) / 420));
    const corner = { x: 24 * most + 4, y: this.h() - 8, scale: most };
    // In front of a cut-out it keeps to a corner none of the cut-out's stones reach.
    const place = this.room()
      ? this.beside(36, 36, most, 0.45)
      : [corner, { ...corner, x: this.w() - corner.x }].find((spot) =>
          this.clearOf(spot.x - 20 * most, spot.y - 38 * most, 40 * most, 40 * most),
        );
    if (!place) return null;
    const shown = Math.min(frame.jar, JAR_ROOM);
    return {
      ...place,
      glow: Math.min(1, 0.35 + frame.jar * 0.06),
      caught: Array.from({ length: shown }, (_, index) => ({
        x: -9 + (index % 3) * 9 + (Math.floor(index / 3) % 2) * 2,
        y: -6 - Math.floor(index / 3) * 7,
      })),
    };
  });

  /** A few tufts of grass and clover between the stones, always in the same places. */
  protected readonly tufts = computed(() => {
    const pose = this.pose();
    const size = Math.max(2, this.unit() * 0.07);
    const marks: string[] = [];
    for (let row = -1; row <= 9; row++) {
      for (let col = -1; col <= 9; col++) {
        // A fixed pattern that looks scattered: about every third crossing has a tuft.
        if ((row * 7 + col * 13 + 40) % 3 !== 0) continue;
        const at = project(pose, col - 4, 0, row - 4, this.w(), this.h());
        if (at.x < -10 || at.x > this.w() + 10 || at.y < -10 || at.y > this.h() + 10) continue;
        const x = at.x.toFixed(1);
        const y = at.y.toFixed(1);
        marks.push(
          `M${x} ${y}l${-size} ${-size * 1.6}M${x} ${y}l0 ${-size * 2}M${x} ${y}l${size} ${-size * 1.5}`,
        );
      }
    }
    return marks;
  });

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const measure = () => {
        const width = this.host.clientWidth;
        const height = this.host.clientHeight;
        if (width && height) this.size.set({ width, height });
      };
      measure();
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(measure);
      observer.observe(this.host);
      destroy.onDestroy(() => observer.disconnect());
    });
    destroy.onDestroy(() => this.stopRun());
    // A wrong number or a wrong stone: it shakes once, and again for the next slip.
    let wobbles: number | null = null;
    let hops: number | null = null;
    let runs: number | null = null;
    let turn: number | null = null;
    effect(() => {
      const frame = this.frame();
      const shaken = frame.poked ?? frame.selected;
      if (wobbles !== null && frame.wobbles > wobbles && shaken !== null)
        this.wobble.set({ stone: shaken, odd: frame.wobbles % 2 === 1 });
      else if (untracked(this.wobble)?.stone !== shaken) this.wobble.set(null);
      wobbles = frame.wobbles;
      if (hops !== null && frame.hops > hops) this.hop.set(frame.hops % 2 === 1);
      hops = frame.hops;
      // Another turn: the last way's run is over.
      if (turn !== null && turn !== frame.turn) {
        this.stopRun();
        this.run.set(null);
      }
      turn = frame.turn;
      if (runs !== null && frame.runs > runs && frame.route) this.startRun(frame.route);
      runs = frame.runs;
    });
  }

  /**
   * Momo runs a way: she hops from stone to stone, one every `RUN_HOP`, and each stone turns
   * up its number as she lands. With calm motion she is at the end at once.
   */
  private startRun(route: readonly number[]) {
    this.stopRun();
    this.run.set(route);
    const still =
      this.motion.calm() ||
      (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (still || route.length < 2) return;
    this.runAt.set(route[0]);
    route.slice(1).forEach((stone, index) => {
      this.timers.push(
        setTimeout(
          () => {
            this.runAt.set(stone);
            this.hop.update((odd) => !odd);
          },
          index * RUN_HOP * 1000 + 30,
        ),
      );
    });
    // She stays where the frame has her from here on.
    this.timers.push(setTimeout(() => this.runAt.set(null), route.length * RUN_HOP * 1000 + 200));
  }

  private stopRun() {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers = [];
    this.runAt.set(null);
  }
}
