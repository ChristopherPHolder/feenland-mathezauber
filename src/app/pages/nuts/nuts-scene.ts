import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import type { NutFrame } from './nuts-frame';
import { leans } from './nuts-machine';
import {
  DROP,
  groundOf,
  landedBy,
  landingOf,
  LEAN,
  nutAt,
  nutLayout,
  partsAt,
  PERCH,
  rollTime,
  spotOf,
  waiting,
} from './nuts-layout';
import { fallingLeaves, leftOf, tufts } from './nuts-leaves';
import { INK, LIGHT, SKY, WOODLAND } from './nuts-looks';
import {
  basketBack,
  basketFront,
  branchBits,
  flapBits,
  labelBits,
  nutBits,
  oakBits,
  partBits,
  pegBits,
  ropeBits,
  slotBits,
  squirrelBits,
  standBits,
  twigBits,
  WOODS,
} from './nuts-things';

/** The old oak without WebGL: the same machine at the same place, drawn flat. */
@Component({
  selector: 'app-nuts-scene',
  imports: [Bits],
  template: `
    @let f = frame();
    @let at = layout();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <defs>
        <linearGradient id="nuts-sky" x2="0" y2="1">
          <stop offset="0" [attr.stop-color]="sky.high" />
          <stop offset="1" [attr.stop-color]="sky.low" />
        </linearGradient>
      </defs>
      <rect [attr.width]="at.width" [attr.height]="at.height" fill="url(#nuts-sky)" />
      <g [attr.transform]="world()">
        <ellipse cx="-3.4" [attr.cy]="ground() + 1" rx="6" ry="2.1" [attr.fill]="wood.far" />
        <ellipse cx="4.2" [attr.cy]="ground() + 1.1" rx="6.5" ry="2" [attr.fill]="wood.near" />
        <g [attr.transform]="'translate(0 ' + (ground() - 0.5) + ') scale(1.5)'">
          <g [appBits]="woods" />
        </g>
        <rect x="-40" [attr.y]="ground() - 0.34" width="80" height="20" [attr.fill]="wood.moss" />
        <rect x="-40" [attr.y]="ground() - 0.34" width="80" height=".1" [attr.fill]="wood.light" />
        <g [appBits]="twigs()" />
        @for (tuft of tufts(); track $index) {
          <ellipse
            class="tuft"
            [class.down]="tuft.down"
            [attr.cx]="tuft.x"
            [attr.cy]="tuft.y"
            [attr.rx]="tuft.w * 0.58"
            [attr.ry]="tuft.h * 0.58"
            [attr.fill]="tuft.color"
          />
        }
        @for (leaf of leaves(); track $index) {
          <g class="leaf" [style.transform]="leaf.at">
            <path d="M-.24 0q.22 -.2 .48 0q-.26 .2 -.48 0z" [attr.fill]="leaf.color" />
          </g>
        }
        <g [appBits]="oak()" />
        <g [appBits]="branch()" />
        <g [appBits]="rope()" />
        @for (one of slots(); track $index) {
          <g [attr.transform]="'translate(' + one.x + ' ' + one.y + ')'"><g [appBits]="slot" /></g>
        }
        @for (one of places(); track one.place) {
          <g [attr.transform]="'translate(' + one.x + ' ' + one.y + ')'">
            @if (one.glow; as glow) {
              <circle r=".47" class="glows" [attr.fill]="glow" />
            }
            @if (one.part) {
              <g class="part" [attr.transform]="one.lean"><g [appBits]="one.bits" /></g>
            } @else if (f.pegs) {
              <g [appBits]="peg" />
            }
            @if (one.number) {
              <circle cx=".3" cy="-.3" r=".22" fill="#fff" [attr.stroke]="ink" stroke-width=".03" />
              <text x=".3" y="-.21" class="number">{{ one.number }}</text>
            }
          </g>
        }
        @for (one of stands(); track $index) {
          <g [attr.transform]="'translate(' + one.x + ' ' + one.y + ')'"><g [appBits]="stand" /></g>
        }
        @for (one of baskets(); track one.n) {
          <g [attr.transform]="'translate(' + one.x + ' ' + one.y + ')'">
            <g [appBits]="back" />
          </g>
        }
        <g class="squirrel" [style.transform]="squirrel().at">
          <g [class.hops]="f.mood === 'glad' || f.mood === 'party'" [appBits]="squirrel().bits" />
        </g>
        @for (leaf of leaves(); track $index) {
          <g class="lies" [class.down]="leaf.down" [style.transform]="leaf.lies">
            <path d="M-.24 0q.22 -.2 .48 0q-.26 .2 -.48 0z" [attr.fill]="leaf.color" />
          </g>
        }
        @for (nut of nuts(); track nut.k) {
          <g [attr.transform]="nut.at"><g [appBits]="nut.bits" /></g>
        }
        <g transform="translate(-.2 -.52)">
          <g [attr.transform]="flap()"><g [appBits]="flapArt" /></g>
        </g>
        @for (one of baskets(); track one.n) {
          <g [attr.transform]="'translate(' + one.x + ' ' + one.y + ')'">
            <g [appBits]="front" />
            <g [appBits]="label" />
            @if (one.kind; as kind) {
              <g transform="translate(0 -.185) scale(.8)" [appBits]="kind" />
            } @else {
              <text y="-.07" class="number big" [class.full]="one.full">{{ one.number }}</text>
            }
            @if (one.verdict; as verdict) {
              <circle cx=".34" cy="-.52" r=".17" [attr.fill]="verdict.color" />
              <path [attr.d]="verdict.sign" class="sign" />
            }
            @if (one.lit) {
              <path d="M-.44 .08h.88" stroke-width=".08" [attr.stroke]="light.help" />
            }
          </g>
        }
        @if (f.squirrel !== null) {
          <g class="squirrel" [style.transform]="squirrel().at"><g [appBits]="front" /></g>
        }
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
    .number {
      font: 700 0.27px var(--font-body, sans-serif);
      text-anchor: middle;
      fill: #33241a;
    }
    .big {
      font-size: 0.34px;
    }
    .full {
      fill: #2f7a3a;
    }
    .sign {
      fill: none;
      stroke: #fff;
      stroke-width: 0.055;
      stroke-linecap: round;
    }
    .glows {
      opacity: 0.75;
    }
    .tuft {
      transform-box: fill-box;
      transform-origin: center;
      transition: transform 0.6s ease-in-out;
    }
    .tuft.down {
      transform: scale(0);
    }
    .leaf {
      transition: transform 1.2s ease-in;
    }
    /* A leaf falls behind the oak, and then lies before it. */
    .lies {
      opacity: 0;
    }
    .lies.down {
      opacity: 1;
      transition: opacity 0.2s 1.1s;
    }
    .squirrel {
      transition: transform 0.35s ease-in-out;
    }
    @media (prefers-reduced-motion: no-preference) {
      .glows {
        animation: glows 0.7s ease-in-out infinite alternate;
      }
      .hops {
        animation: hops 0.3s ease-out infinite alternate;
      }
    }
    @keyframes glows {
      to {
        opacity: 0.4;
      }
    }
    @keyframes hops {
      to {
        transform: translateY(-0.16px);
      }
    }
    :host-context(.calm-motion) .glows,
    :host-context(.calm-motion) .hops {
      animation: none;
    }
    :host-context(.calm-motion) .squirrel,
    :host-context(.calm-motion) .tuft,
    :host-context(.calm-motion) .leaf,
    :host-context(.calm-motion) .lies.down {
      transition: none;
    }
    @media (prefers-reduced-motion: reduce) {
      .squirrel,
      .tuft,
      .leaf,
      .lies.down {
        transition: none;
      }
    }
  `,
})
export class NutsScene {
  readonly frame = input.required<NutFrame>();
  readonly timed = input(false);
  readonly width = input(0);
  readonly height = input(0);
  protected readonly sky = SKY;
  protected readonly wood = { ...WOODLAND, light: WOODLAND.mossLight };
  protected readonly light = LIGHT;
  protected readonly ink = INK;
  protected readonly woods = WOODS;
  protected readonly peg = pegBits;
  protected readonly slot = slotBits;
  protected readonly back = basketBack;
  protected readonly front = basketFront;
  protected readonly label = labelBits;
  protected readonly flapArt = flapBits;
  protected readonly stand = standBits;

  /** Seconds since the flap opened. */
  private readonly time = signal(0);

  protected readonly layout = computed(() =>
    nutLayout(this.width(), this.height(), this.frame().rows, { timed: this.timed() }),
  );
  protected readonly world = computed(() => {
    const { cx, cy, cell } = this.layout();
    return `translate(${cx} ${cy}) scale(${cell})`;
  });
  protected readonly ground = computed(() => groundOf(this.frame().rows));
  protected readonly twigs = computed(() => twigBits(this.frame().rows));
  /** The time as the leaves of the oak: what is in the crown, and what is on the ground. */
  private readonly gone = computed(() => this.frame().gone ?? 0);
  private readonly rows = computed(() => this.frame().rows);
  private readonly allTufts = computed(() => tufts(this.rows()));
  private readonly allLeaves = computed(() => {
    const { width, height, cx, cy, cell } = this.layout();
    return fallingLeaves(this.rows(), 150, {
      left: -cx / cell,
      right: (width - cx) / cell,
      deep: Math.min(1.5, Math.max(0.5, (height - cy) / cell - this.ground())),
    });
  });
  protected readonly tufts = computed(() =>
    this.allTufts().map((tuft) => ({ ...tuft, down: leftOf(tuft, this.gone()) < 0.5 })),
  );
  protected readonly leaves = computed(() =>
    this.allLeaves().map(({ home, rest, at, turn, size, color }) => {
      const down = this.gone() >= at;
      const put = ({ x, y }: { x: number; y: number }) =>
        `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${size})`;
      return { color, down, at: put(down ? rest : home), lies: put(rest) };
    }),
  );
  protected readonly oak = computed(() => oakBits(this.frame().rows, DROP, this.ground()));
  protected readonly branch = computed(() => branchBits(this.frame().slots));
  protected readonly rope = computed(() => {
    const [one, other] = this.frame().parts.flatMap((part, n) =>
      part?.id === 'twin' ? [spotOf(n)] : [],
    );
    return one && other ? ropeBits([one.x, one.y], [other.x, other.y]) : [];
  });
  /** Where a nut can still go. */
  protected readonly slots = computed(() => {
    const { nuts, slots, run } = this.frame();
    if (run) return [];
    return Array.from({ length: slots - nuts.length }, (_, k) => waiting(nuts.length + k, slots));
  });

  /** One and the same as long as the same nuts roll, whatever else changes in the picture. */
  private readonly runs = computed(() => this.frame().run, {
    equal: (one, other) => one?.id === other?.id,
  });
  constructor() {
    const view = globalThis.window;
    let frame = 0;
    effect((onCleanup) => {
      const run = this.runs();
      if (!run || typeof view?.requestAnimationFrame !== 'function') return this.time.set(0);
      const { rows } = untracked(this.frame);
      const end = rollTime(rows, run.until) + 0.2;
      const from = view.performance.now();
      const tick = () => {
        const now = (view.performance.now() - from) / 1000;
        this.time.set(Math.min(now, end));
        if (now < end) frame = view.requestAnimationFrame(tick);
      };
      tick();
      onCleanup(() => view.cancelAnimationFrame(frame));
    });
    inject(DestroyRef).onDestroy(() => view?.cancelAnimationFrame?.(frame));
  }

  protected readonly places = computed(() => {
    const { parts, fixed, run, help, cursor, mood, turned, awake } = this.frame();
    const now = run ? partsAt(parts, run.rolls.slice(0, run.until), this.time()) : parts;
    const lit = new Set(mood === 'play' && !run ? help?.places : []);
    return now.map((part, place) => ({
      place,
      part,
      ...spotOf(place),
      bits: part ? partBits(part.id, fixed[place], awake === place) : [],
      lean: part && leans(part) ? `rotate(${part.way * LEAN})` : null,
      glow: lit.has(place)
        ? LIGHT.help
        : (cursor === place && !run) || turned.includes(place)
          ? LIGHT.cursor
          : null,
      number: lit.has(place) ? help?.numbers[place] : undefined,
    }));
  });
  protected readonly nuts = computed(() => {
    const { nuts, gold, run, rows, slots } = this.frame();
    const t = this.time();
    return nuts.map((kind, k) => {
      const { x, y, turn } = run
        ? { ...nutAt(rows, run.rolls, k, t, run.until, slots) }
        : { ...waiting(k, slots), turn: 0 };
      return {
        k,
        bits: nutBits(kind, k === gold),
        at: `translate(${x} ${y}) rotate(${turn * 360})`,
      };
    });
  });
  protected readonly flap = computed(() => `rotate(${this.frame().run ? 70 : 0})`);
  protected readonly baskets = computed(() => {
    const { baskets, rows, run, mood, help } = this.frame();
    const landed = run
      ? landedBy(rows, run.rolls.slice(0, run.until), this.time())
      : baskets.map(() => 0);
    const over = mood === 'glad' || mood === 'party';
    return baskets.flatMap((what, n) => {
      if (what === null) return [];
      const wrong =
        mood === 'sad' && typeof what === 'number' && landed[n] !== what ? LIGHT.bad : null;
      const verdict = over ? LIGHT.good : wrong;
      return [
        {
          n,
          ...landingOf(rows, n),
          kind: typeof what === 'string' ? nutBits(what) : null,
          number: what,
          full: landed[n] === what,
          lit: help?.basket === n,
          verdict: verdict && {
            color: verdict,
            sign: over ? 'M.26 -.52l.06 .06 .1 -.12' : 'M.28 -.58l.12 .12m0 -.12l-.12 .12',
          },
        },
      ];
    });
  });
  /** Where the squirrel can stand. */
  protected readonly stands = computed(() => {
    const { stands, rows } = this.frame();
    if (!stands) return [];
    return Array.from({ length: rows + 1 }, (_, n) => landingOf(rows, n));
  });
  protected readonly squirrel = computed(() => {
    const { squirrel, rows, mood } = this.frame();
    const { x, y } = squirrel === null ? PERCH : landingOf(rows, squirrel);
    return { at: `translate(${x}px, ${y}px)`, bits: squirrelBits(mood === 'sad') };
  });
}
