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
import type { GardenFrame } from './garden-frame';
import {
  DEFAULT_SIZE,
  type Point,
  poseFor,
  project,
  STONE_HALF,
  STONE_TOP,
  stonePlace,
  stoneQuad,
} from './garden-layout';
import { CHANGE, rowOf, STONES } from './garden-math';

/** How far a cut-out's stones rise above the grass in the flat scene. */
const RAISED = 0.3;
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
  /** Every few blank stones are a shade greener, so the garden does not look tiled. */
  readonly mossy: boolean;
  readonly asking: boolean;
  readonly ring: string;
}

const points = (quad: readonly Point[]) =>
  quad.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ');
const centre = (quad: readonly Point[]): Point => ({
  x: quad.reduce((sum, point) => sum + point.x, 0) / quad.length,
  y: quad.reduce((sum, point) => sum + point.y, 0) / quad.length,
});

/**
 * The flat garden, for devices without WebGL, while the 3D world loads, and for tests: the
 * hundred stepping stones seen from the same camera as the 3D garden (`poseFor` and `stoneQuad`
 * in `garden-layout.ts`), so the page's tap targets sit over the stones here too. The cut-out's
 * stones stand a little higher, numbers show only on the stones the frame says (`shown`, `lit`,
 * and the typed digits on the selected one), Momo perches on the back corner of her stone, the
 * fireflies hover over the cut-out and the jar and the lantern string show what was won.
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
    @if (frame().finale) {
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
        [class.selected]="stone.selected"
        [class.mossy]="stone.mossy"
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

    <!-- The ring goes on after every stone, so a higher neighbour never covers it. -->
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

    @if (frame().finale) {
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
    '[class.is-finale]': 'frame().finale',
    '[class.is-solved]': "frame().phase === 'solved'",
    '[class.is-complete]': "frame().phase === 'complete'",
  },
})
export class GardenScene {
  readonly frame = input.required<GardenFrame>();
  protected readonly uid = Math.random().toString(36).slice(2, 8);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly size = signal<{ width: number; height: number }>(DEFAULT_SIZE);
  protected readonly w = computed(() => this.size().width);
  protected readonly h = computed(() => this.size().height);
  private readonly pose = computed(() => poseFor(this.frame().focus, this.w(), this.h()));
  /** How many pixels wide a stone is at the middle of the view: the scene's ruler. */
  private readonly unit = computed(() => {
    const pose = this.pose();
    const a = project(pose, pose.x - 0.5, 0, pose.z, this.w(), this.h());
    const b = project(pose, pose.x + 0.5, 0, pose.z, this.w(), this.h());
    return b.x - a.x;
  });

  /** How wide the soft edge of a stone is drawn: it rounds the corners and scales with the view. */
  protected readonly edge = computed(() => Math.max(1, Math.min(6, this.unit() * 0.055)));

  /** The stone that just wobbled, and whether its count is odd, so the wobble plays again. */
  protected readonly wobble = signal<{ stone: number; odd: boolean } | null>(null);
  /** Flips with every hop so Momo's jump plays again; null before the first hop. */
  protected readonly hop = signal<boolean | null>(null);

  protected readonly stones = computed<Stone[]>(() => {
    const frame = this.frame();
    const pose = this.pose();
    const w = this.w();
    const h = this.h();
    const list: Stone[] = [];
    for (let n = 1; n <= STONES; n++) {
      const cell = frame.cells.includes(n);
      const lift = cell ? RAISED : STONE_TOP;
      const top = stoneQuad(pose, n, w, h, STONE_HALF, lift);
      const xs = top.map((point) => point.x);
      const ys = top.map((point) => point.y);
      const foot = stoneQuad(pose, n, w, h, STONE_HALF, 0);
      // Stones out of view are not drawn at all.
      if (Math.max(...xs) < -8 || Math.min(...xs) > w + 8) continue;
      if (Math.max(foot[2].y, foot[3].y) < -8 || Math.min(...ys) > h + 8) continue;
      const shown = frame.shown.includes(n);
      const lit = !shown && frame.lit.includes(n);
      const selected = !shown && !lit && frame.selected === n;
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
        mossy: (n * 7 + rowOf(n) * 3) % 4 === 0,
        asking: selected && !frame.typed,
        ring: selected ? points(stoneQuad(pose, n, w, h, STONE_HALF + 0.05, lift)) : '',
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
    const lift = (stone: number) => (this.frame().cells.includes(stone) ? RAISED : STONE_TOP);
    const from = centre(
      stoneQuad(pose, help.from, this.w(), this.h(), STONE_HALF, lift(help.from)),
    );
    const to = centre(stoneQuad(pose, help.to, this.w(), this.h(), STONE_HALF, lift(help.to)));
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
   * Momo perches where four stones meet, at the back right corner of her stone (the back left
   * one when the help arrow runs through the right), so she never sits on a number.
   */
  protected readonly momo = computed(() => {
    const frame = this.frame();
    const pose = this.pose();
    const w = this.w();
    const h = this.h();
    const scale = (this.unit() * 0.5) / 46;
    const tall = 46 * scale;
    if (frame.momo === null) {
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
      ((help.from === frame.momo && help.link === 'upRight') ||
        (help.to === frame.momo && help.link === 'downLeft'));
    const { x, z } = stonePlace(frame.momo);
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

  protected readonly moon = computed(() => {
    const r = Math.min(this.w(), this.h()) * 0.075;
    return { x: this.w() - r * 1.5, y: r * 1.45, r };
  });

  /** The lantern string along the top: one lantern per level, lit for stars, gold for three. */
  protected readonly garland = computed(() => {
    const lanterns = this.frame().lanterns;
    if (!lanterns.length) return null;
    const w = this.w();
    const r = Math.max(3.5, Math.min(7, w / 110));
    const left = w * 0.06;
    const right = w * (this.frame().finale ? 0.8 : 0.94);
    const sag = r * 2.2;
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

  /** The firefly jar in the front left corner, while fireflies are in play. */
  protected readonly jar = computed(() => {
    const frame = this.frame();
    if (frame.fireflies < 0 && frame.jar <= 0) return null;
    const scale = Math.max(0.7, Math.min(1.35, Math.min(this.w(), this.h()) / 420));
    const shown = Math.min(frame.jar, JAR_ROOM);
    return {
      x: 24 * scale + 4,
      y: this.h() - 8,
      scale,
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
    // A wrong number: the selected stone shakes once, and again for the next slip.
    let wobbles: number | null = null;
    let hops: number | null = null;
    effect(() => {
      const frame = this.frame();
      if (wobbles !== null && frame.wobbles > wobbles && frame.selected !== null)
        this.wobble.set({ stone: frame.selected, odd: frame.wobbles % 2 === 1 });
      else if (untracked(this.wobble)?.stone !== frame.selected) this.wobble.set(null);
      wobbles = frame.wobbles;
      if (hops !== null && frame.hops > hops) this.hop.set(frame.hops % 2 === 1);
      hops = frame.hops;
    });
  }
}
