import { computed, Component, inject, input } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { SolidIcon } from './solid-icon';
import { type SolidId, type ThingId } from './solid-shapes';
import {
  DEG,
  edgeGrips,
  lensAt,
  partSpots,
  pathOf,
  type Placed,
  printPath,
  restTurn,
  strokesOf,
  turnToFace,
} from './solid-view';
import { solidWords } from './solid-words';

const VIEW = { width: 320, height: 200 } as const;

/** Which film a level shows. */
export type SolidFilm = 'sort' | 'light' | 'print' | 'many' | 'riddle';
export const FILMS: Readonly<Record<number, SolidFilm>> = {
  14: 'sort',
  15: 'light',
  16: 'print',
  17: 'many',
  18: 'riddle',
};

interface Shot {
  readonly caption: string;
  readonly ms: number;
  /** Parts that glow by the end of the shot. */
  readonly lit?: number;
}

/** The films' shots. Everything in them is worked out from the solids themselves. */
export const SOLID_SHOTS: Readonly<Record<SolidFilm, readonly Shot[]>> = {
  sort: [
    { caption: 'demoLook14', ms: 1300 },
    { caption: 'demoFlat', ms: 1700 },
    { caption: 'demoLook14', ms: 1300 },
    { caption: 'demoThick', ms: 1700 },
  ],
  light: [
    { caption: 'demoTapCorners', ms: 900, lit: 0 },
    { caption: 'demoTapCorners', ms: 900, lit: 1 },
    { caption: 'demoTapCorners', ms: 900, lit: 4 },
    { caption: 'demoTapCorners', ms: 1100, lit: 7 },
    { caption: 'demoTurnSolid', ms: 1400, lit: 7 },
    { caption: 'demoHidden', ms: 1400, lit: 8 },
    { caption: 'demoAllGlow', ms: 2000, lit: 8 },
  ],
  print: [
    { caption: 'demoPrint', ms: 1500 },
    { caption: 'demoTapSolid', ms: 1300 },
    { caption: 'demoSameFace', ms: 2000 },
  ],
  many: [
    { caption: 'demoTapFaces', ms: 900, lit: 0 },
    { caption: 'demoTapFaces', ms: 900, lit: 1 },
    { caption: 'demoTapFaces', ms: 1000, lit: 2 },
    { caption: 'demoTurnSolid', ms: 1400, lit: 2 },
    { caption: 'demoTapFaces', ms: 900, lit: 4 },
    { caption: 'demoTapFaces', ms: 1100, lit: 5 },
    { caption: 'demoSay', ms: 2000, lit: 5 },
  ],
  riddle: [
    { caption: 'demoWho', ms: 1500 },
    { caption: 'demoClue', ms: 1800 },
    { caption: 'demoClue2', ms: 1800 },
    { caption: 'demoUnveil', ms: 2200 },
  ],
};

const SHELF: readonly SolidId[] = ['cube', 'cylinder', 'sphere'];

/** One shot of a solids film, drawn with the game's own solids and turned with its own turns. */
@Component({
  selector: 'app-solid-demo',
  imports: [SolidIcon],
  template: `
    @switch (film()) {
      @case ('sort') {
        <app-solid-icon
          class="bench"
          [class.gone]="step() % 2"
          [style.--side]="step() < 2 ? -1 : 1"
          [thing]="sorted()"
        />
        <div class="crates">
          <span class="crate"><app-solid-icon thing="square" />{{ t('crate_flat') }}</span>
          <span class="crate"><app-solid-icon thing="cube" />{{ t('crate_solid') }}</span>
        </div>
      }
      @case ('riddle') {
        <span class="cloth" [class.off]="step() === 3">?</span>
        @if (step() === 3) {
          <app-solid-icon class="found" thing="sphere" [glow]="true" />
        }
        <div class="row">
          @for (id of shelf; track id) {
            <app-solid-icon [thing]="id" [class.out]="ruledOut(id)" />
          }
        </div>
      }
      @default {
        <svg [attr.viewBox]="'0 0 ' + view.width + ' ' + view.height">
          @if (paper(); as paper) {
            <rect class="paper" x="24" y="24" width="112" height="112" rx="6" />
            <path class="print" [attr.d]="paper" />
          }
          @for (stroke of strokes(); track $index) {
            <path [class]="stroke.kind" [class.lit]="stroke.lit" [attr.d]="stroke.d" />
          }
          @for (dot of dots(); track dot.n) {
            <g [attr.transform]="'translate(' + dot.x + ' ' + dot.y + ')'">
              <circle class="dot" r="11" />
              <text text-anchor="middle" y="5">{{ dot.n }}</text>
            </g>
          }
        </svg>
        @if (film() === 'many') {
          <div class="numbers">
            @for (n of [4, 5, 8]; track n) {
              <span [class.said]="step() === last() && n === 5">{{ n }}</span>
            }
          </div>
        }
      }
    }
    @if (finger(); as at) {
      <svg class="hand" viewBox="0 0 41 48" [style.left.%]="at.x" [style.top.%]="at.y">
        <path
          d="M15 25V7a4.5 4.5 0 0 1 9 0v13l9.5 2.2A5 5 0 0 1 37 27.6L35 40a9 9 0 0 1-9 7.5h-8.6a9 9 0 0 1-7.3-3.8L4 35.4a4 4 0 0 1 6-5.2l5 4.3z"
        />
      </svg>
    }
  `,
  styleUrl: './solid-demo.css',
})
export class SolidDemo {
  private readonly i = inject(LocaleService);
  readonly film = input.required<SolidFilm>();
  readonly step = input.required<number>();
  protected readonly view = VIEW;
  protected readonly shelf = SHELF;
  protected readonly last = computed(() => SOLID_SHOTS[this.film()].length - 1);

  protected t(key: string) {
    return solidWords(this.i.locale()).text(key);
  }

  protected readonly sorted = computed<ThingId>(() => (this.step() < 2 ? 'square' : 'cube'));
  protected ruledOut(id: SolidId) {
    const step = this.step();
    // "It can roll" rules out the cube, "it has no flat face" the cylinder too.
    return (id === 'cube' && step >= 1) || (id === 'cylinder' && step >= 2);
  }

  /** The solid of this shot: which one, how it stands, and what glows on it. */
  private readonly stage = computed(() => {
    const step = this.step();
    const film = this.film();
    if (film === 'print') {
      const up = step >= 2;
      const at: Placed = up
        ? { x: 236, y: 80, size: 74, ...turnToFace([0, 0, 1]) }
        : { x: 160, y: 170, size: 34, yaw: 30 * DEG, pitch: 20 * DEG };
      return { id: 'cube' as const, kind: 'face' as const, at, lit: [] };
    }
    const many = film === 'many';
    const id: SolidId = many ? 'pyramid' : 'cube';
    const kind = many ? ('face' as const) : ('corner' as const);
    const spin = SOLID_SHOTS[film].findIndex((shot) => shot.caption === 'demoTurnSolid');
    const turned = step >= spin;
    const at: Placed = {
      x: many ? 120 : 160,
      y: 100,
      size: many ? 128 : 104,
      ...restTurn(turned ? 2 : 0, turned && many),
    };
    const taps = SOLID_SHOTS[film][step]?.lit ?? 0;
    // First what shows at the start, then what the turn brings into view.
    const seen = (quarter: number, below: boolean) =>
      partSpots(LENS, { ...at, ...restTurn(quarter, below) }, id, kind)
        .filter((spot) => spot.inView)
        .map((spot) => spot.index);
    const order = [
      ...new Set([...seen(0, false), ...seen(2, many), ...seen(1, many), ...seen(3, many)]),
    ];
    return { id, kind, at, lit: order.slice(0, taps) };
  });
  protected readonly strokes = computed(() => {
    const { id, at, kind, lit } = this.stage();
    const things = [{ id: id as ThingId, at }];
    if (this.film() === 'print') {
      things.push(
        { id: 'sphere', at: { ...at, x: 232, y: 170, size: 34, yaw: 0, pitch: 20 * DEG } },
        { id: 'pyramid', at: { ...at, x: 88, y: 172, size: 34, yaw: 30 * DEG, pitch: 20 * DEG } },
      );
    }
    return things.flatMap((thing) =>
      strokesOf(LENS, thing.at, thing.id).map((stroke) => ({
        kind: stroke.kind,
        d: pathOf(stroke.points, stroke.closed),
        lit:
          (kind === 'face' && stroke.part?.kind === 'face' && lit.includes(stroke.part.index)) ||
          (this.film() === 'print' &&
            this.step() === 2 &&
            thing.id === 'cube' &&
            stroke.kind === 'front'),
      })),
    );
  });
  protected readonly dots = computed(() => {
    const { id, at, kind, lit } = this.stage();
    if (this.film() === 'print') return [];
    const spots = partSpots(LENS, at, id, kind, edgeGrips(LENS, at, id));
    return lit.flatMap((index, n) =>
      spots[index]!.inView ? [{ n: n + 1, ...spots[index]!.at }] : [],
    );
  });
  protected readonly paper = computed(() =>
    this.film() === 'print'
      ? printPath({ shape: 'square', w: 1, h: 1 }, { x: 80, y: 80 }, 74)
      : null,
  );

  /** Where the finger points, in percent of the picture. */
  protected readonly finger = computed(() => {
    const step = this.step();
    const film = this.film();
    if (film === 'sort') return step % 2 ? { x: step === 1 ? 27 : 73, y: 80 } : null;
    if (film === 'riddle') return step === 3 ? { x: 70, y: 82 } : null;
    if (film === 'print') return step === 1 ? { x: 50, y: 84 } : null;
    if (film === 'many' && step === this.last()) return { x: 85, y: 50 };
    const dot = this.dots().at(-1);
    const turning = SOLID_SHOTS[film][step]?.caption === 'demoTurnSolid';
    if (turning) return { x: 82, y: 82 };
    if (film === 'light' && step === this.last()) return null;
    return dot ? { x: (dot.x / VIEW.width) * 100, y: (dot.y / VIEW.height) * 100 } : null;
  });
}

const LENS = lensAt({ x: VIEW.width / 2, y: VIEW.height / 2 }, VIEW.height);
