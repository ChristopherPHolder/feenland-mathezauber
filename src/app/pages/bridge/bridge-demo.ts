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
  viewChild,
} from '@angular/core';
import { FilmControls } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { demoFilm } from '../../shared/demo-film';
import { BridgeDemoKey, bridgeDemoText } from './bridge-demo-text';
import { BridgeBody } from './bridge-body';
import { type BodyPart, type DemoKind, type Ruler, RULERS } from './bridge-levels';
import { BridgeRuler, RULER_CAP } from './bridge-ruler';

/** Hops a ruler draws over its steps, for counting. */
interface Hops {
  readonly from: number;
  readonly to: number;
}

/** One picture of a film: everything that differs while its caption shows. */
export interface DemoStep {
  readonly caption: BridgeDemoKey;
  readonly ms: number;
  /** Where the cut mark stands, in steps of the log's ruler. */
  readonly cut: number;
  /**
   * Where the finger is: waiting, on the cut mark (it drags it there), on Chomp, or on the log
   * that fits.
   */
  readonly finger: 'rest' | 'mark' | 'chomp' | 'pick';
  /**
   * What became of the piece: still part of the log, in the gap, or (too long) lying over the
   * gap before it rolls off.
   */
  readonly piece: 'log' | 'fit' | 'long';
  /** Benno gnaws in this picture; a piece that flies in the same picture waits for him. */
  readonly gnaw: boolean;
  /** Hops over the steps of the ruler across the gap, and of the one under the log. */
  readonly gapHops: Hops | null;
  readonly logHops: Hops | null;
  /** A mark that pulses on the ruler across the gap, and on the one under the log. */
  readonly gapPulse: number | null;
  readonly logPulse: number | null;
  /** The decimetre flags of the log's ruler light up. */
  readonly flags: boolean;
  /** The open part of the gap is outlined ("this much is missing"). */
  readonly open: boolean;
  /** A picture of the gap has slid down onto the log, to compare by eye. */
  readonly ghost: boolean;
  /** The hedgehogs walk over the mended gap. */
  readonly cross: boolean;
  /** How many of the fitting logs are picked, where two go in together. */
  readonly picks: number;
}

/** What a film is made of: its rulers and its gap. Every number is made up and fixed. */
export interface DemoSet {
  readonly ruler: Ruler;
  /** Steps from the log ruler's zero to the gap's left end. */
  readonly gapAt: number;
  /** Steps a piece already bridges, and its label. */
  readonly placed: number;
  readonly pieceLabel: string;
  /** The placed part is this many pieces of one length. */
  readonly pieces?: number;
  /** Steps a second piece bridges at the far end of the gap, and its label. */
  readonly after?: number;
  readonly lastLabel?: string;
  /** The first mark of the ruler under the log, where its start is broken off. */
  readonly logFrom?: number;
  /** Steps still open: what the right cut measures. */
  readonly length: number;
  readonly tell: 'ruler' | 'sign' | 'body' | 'none';
  /** Hands and fingers across the gap. */
  readonly parts?: readonly BodyPart[];
  /** Lengths to pick from in place of the cut mark; the last one fits, or the ones in `fits`. */
  readonly logs?: readonly string[];
  readonly fits?: readonly number[];
  /** The mark of the ruler across the gap at the gap's left end, and the last mark it shows. */
  readonly from: number;
  readonly last: number;
  readonly sign: string;
  readonly summary: BridgeDemoKey;
}

const unit = (value: number, name: string) => `${value}\u00a0${name}`;

const SETS: Readonly<Record<DemoKind, DemoSet>> = {
  read: {
    ruler: RULERS.cm10,
    gapAt: 3,
    placed: 0,
    pieceLabel: '',
    length: 6,
    tell: 'ruler',
    from: 0,
    last: 8,
    sign: '',
    summary: 'summaryRead',
  },
  marks: {
    // The school ruler with numbers only at the fives.
    ruler: { ...RULERS.cm10, numberEvery: 5 },
    gapAt: 2,
    placed: 0,
    pieceLabel: '',
    length: 7,
    tell: 'ruler',
    from: 0,
    last: 9,
    sign: '',
    summary: 'summaryMarks',
  },
  zero: {
    ruler: RULERS.cm10,
    gapAt: 4,
    placed: 0,
    pieceLabel: '',
    length: 5,
    tell: 'ruler',
    from: 2,
    last: 9,
    sign: '',
    summary: 'summaryZero',
  },
  sign: {
    // Two decimetres, each its own band.
    ruler: { ...RULERS.cm20, numberEvery: 5, band: { every: 10, unit: 'dm' } },
    gapAt: 4,
    placed: 0,
    pieceLabel: '',
    length: 13,
    tell: 'sign',
    from: 0,
    last: 0,
    sign: `${unit(1, 'dm')} ${unit(3, 'cm')}`,
    summary: 'summarySign',
  },
  fine: {
    // Three centimetres of the fine ruler, seen close.
    ruler: { ...RULERS.mm50, span: 30 },
    gapAt: 4,
    placed: 0,
    pieceLabel: '',
    length: 24,
    tell: 'sign',
    from: 0,
    last: 0,
    sign: `${unit(2, 'cm')} ${unit(4, 'mm')}`,
    summary: 'summaryFine',
  },
  rest: {
    ruler: RULERS.cm15,
    gapAt: 2,
    placed: 7,
    pieceLabel: unit(7, 'cm'),
    length: 5,
    tell: 'sign',
    from: 0,
    last: 0,
    sign: unit(12, 'cm'),
    summary: 'summaryRest',
  },
  eye: {
    ruler: RULERS.cm10,
    gapAt: 4,
    placed: 0,
    pieceLabel: '',
    length: 5,
    tell: 'none',
    from: 0,
    last: 0,
    sign: '',
    summary: 'summaryEye',
  },
  body: {
    ruler: { ...RULERS.cm20, numberEvery: 5, band: { every: 10, unit: 'dm' } },
    gapAt: 4,
    placed: 0,
    pieceLabel: '',
    length: 13,
    tell: 'body',
    parts: [
      { measure: 'hand', count: 1 },
      { measure: 'finger', count: 3 },
    ],
    from: 0,
    last: 0,
    sign: '',
    summary: 'summaryBody',
  },
  pick: {
    ruler: { ...RULERS.cm20, numberEvery: 5, band: { every: 10, unit: 'dm' } },
    gapAt: 4,
    placed: 0,
    pieceLabel: '',
    length: 13,
    tell: 'sign',
    from: 0,
    last: 0,
    sign: `${unit(1, 'dm')} ${unit(3, 'cm')}`,
    logs: [unit(4, 'cm'), unit(103, 'mm'), unit(130, 'mm')],
    summary: 'summaryPick',
  },
  half: {
    // Eight centimetres with a little mark in the middle of each.
    ruler: { ...RULERS.half12, span: 16 },
    gapAt: 4,
    placed: 0,
    pieceLabel: '',
    length: 9,
    tell: 'ruler',
    from: 0,
    last: 12,
    sign: '',
    summary: 'summaryHalf',
  },
  broken: {
    ruler: RULERS.cm10,
    gapAt: 3,
    placed: 0,
    pieceLabel: '',
    length: 5,
    tell: 'sign',
    logFrom: 3,
    from: 0,
    last: 0,
    sign: unit(5, 'cm'),
    summary: 'summaryBroken',
  },
  fish: {
    ruler: RULERS.cm15,
    gapAt: 2,
    placed: 0,
    pieceLabel: '',
    length: 12,
    tell: 'body',
    parts: [{ measure: 'fish', count: 4, each: 30 }],
    from: 0,
    last: 0,
    sign: '',
    summary: 'summaryFish',
  },
  middle: {
    ruler: RULERS.cm15,
    gapAt: 2,
    placed: 4,
    pieceLabel: unit(4, 'cm'),
    after: 3,
    lastLabel: unit(3, 'cm'),
    length: 5,
    tell: 'sign',
    from: 0,
    last: 0,
    sign: unit(12, 'cm'),
    summary: 'summaryMiddle',
  },
  equal: {
    ruler: RULERS.cm15,
    gapAt: 2,
    placed: 8,
    pieceLabel: '=',
    pieces: 2,
    length: 4,
    tell: 'sign',
    from: 0,
    last: 0,
    sign: unit(12, 'cm'),
    summary: 'summaryEqual',
  },
  pair: {
    ruler: RULERS.cm15,
    gapAt: 3,
    placed: 0,
    pieceLabel: '',
    length: 11,
    tell: 'sign',
    from: 0,
    last: 0,
    sign: unit(11, 'cm'),
    logs: [unit(4, 'cm'), unit(5, 'cm'), unit(7, 'cm')],
    fits: [0, 2],
    summary: 'summaryPair',
  },
};

/** The rulers and the gap of a film. */
export function demoSet(kind: DemoKind): DemoSet {
  return SETS[kind];
}

/** The film's pictures for each kind of level. The last one is where the film rests. */
export function demoSteps(kind: DemoKind): readonly DemoStep[] {
  const set = SETS[kind];
  const still = (caption: BridgeDemoKey, ms: number, cut: number, more: Partial<DemoStep> = {}) =>
    ({
      caption,
      ms,
      cut,
      finger: 'rest',
      piece: 'log',
      gnaw: false,
      gapHops: null,
      logHops: null,
      gapPulse: null,
      logPulse: null,
      flags: false,
      open: false,
      ghost: false,
      cross: false,
      picks: 0,
      ...more,
    }) satisfies DemoStep;
  const slide = (caption: BridgeDemoKey, ms: number, cut: number, more: Partial<DemoStep> = {}) =>
    still(caption, ms, cut, { finger: 'mark', ...more });
  const chomp = (cut: number) => still('capChomp', 1500, cut, { finger: 'chomp', gnaw: true });
  const fits = (caption: BridgeDemoKey = 'capFits') =>
    still(caption, 2800, set.length, { piece: 'fit', cross: true });
  switch (kind) {
    case 'read':
      return [
        still('capLook', 1600, 3),
        still('capReadEnd', 1800, 3, { gapPulse: 6 }),
        slide('capSlide', 1800, 6, { gapPulse: 6 }),
        chomp(6),
        fits(),
      ];
    case 'marks':
      return [
        still('capFew', 1700, 3),
        still('capCountOn', 2400, 3, { gapHops: { from: 5, to: 7 } }),
        slide('capSlide', 2200, 7, { logHops: { from: 5, to: 7 } }),
        chomp(7),
        fits(),
      ];
    case 'zero':
      return [
        still('capStartsAt', 1900, 3, { gapPulse: 2 }),
        slide('capNotEnd', 1900, 7, { gapPulse: 7 }),
        // The classic slip: the mark at the gap's far end is not its width.
        still('capTooLong', 3600, 7, { finger: 'chomp', gnaw: true, piece: 'long' }),
        still('capCountSteps', 2800, 7, { gapHops: { from: 2, to: 7 }, gapPulse: 2 }),
        slide('capFiveSteps', 2000, 5, { gapHops: { from: 2, to: 7 } }),
        still('capFits', 3400, 5, { finger: 'chomp', gnaw: true, piece: 'fit', cross: true }),
      ];
    case 'sign':
      return [
        still('capSign', 1700, 5),
        slide('capDm', 2300, 10, { flags: true, logPulse: 10 }),
        slide('capMore', 2300, 13, { logHops: { from: 10, to: 13 } }),
        chomp(13),
        fits(),
      ];
    case 'fine':
      return [
        still('capTiny', 1800, 8),
        slide('capWholeCm', 2100, 20, { logPulse: 20 }),
        slide('capLittle', 2500, 24, { logHops: { from: 20, to: 24 } }),
        chomp(24),
        fits(),
      ];
    case 'rest':
      return [
        still('capPieceThere', 1800, 9),
        still('capMissing', 1800, 9, { open: true }),
        slide('capTakeAway', 2200, 5, { open: true }),
        chomp(5),
        fits(),
      ];
    case 'eye':
      return [
        still('capNoRuler', 1600, 8),
        still('capPicture', 2400, 8, { ghost: true }),
        slide('capSlide', 1900, 5, { ghost: true }),
        chomp(5),
        fits('capClose'),
      ];
    case 'body':
      return [
        still('capHands', 2200, 5),
        slide('capHand', 2300, 10, { flags: true, logPulse: 10 }),
        slide('capFingers', 2300, 13, { logHops: { from: 10, to: 13 } }),
        chomp(13),
        fits(),
      ];
    case 'pick':
      return [
        still('capSign', 1700, 0),
        still('capDm', 2300, 0, { flags: true, logPulse: 10 }),
        still('capMore', 2300, 0, { logHops: { from: 10, to: 13 } }),
        still('capPick', 2200, 13, { finger: 'pick', gnaw: true }),
        fits(),
      ];
    case 'half':
      return [
        still('capHalfMark', 2200, 6, { gapPulse: 9 }),
        slide('capHalf', 2600, 9, { gapPulse: 9, logPulse: 9 }),
        chomp(9),
        fits(),
      ];
    case 'broken':
      return [
        still('capBroken', 2200, 7, { logPulse: 3 }),
        slide('capFromThree', 3200, 5, { logHops: { from: 3, to: 8 } }),
        chomp(5),
        fits(),
      ];
    case 'fish':
      return [
        still('capFish', 1900, 7),
        slide('capOneFish', 1500, 3, { logPulse: 3 }),
        slide('capNextFish', 1500, 6, { logPulse: 6 }),
        slide('capAllFish', 2000, 12, { logPulse: 12 }),
        chomp(12),
        fits(),
      ];
    case 'middle':
      return [
        still('capTwoPieces', 1800, 9),
        still('capTogether', 2200, 9, { open: true }),
        slide('capTakeAway', 2200, 5, { open: true }),
        chomp(5),
        fits(),
      ];
    case 'equal':
      return [
        still('capAlike', 2200, 8, { open: true }),
        slide('capThrees', 2600, 4, { open: true }),
        chomp(4),
        fits(),
      ];
    case 'pair':
      return [
        still('capSign', 1800, 0),
        still('capFirstLog', 2200, 4, { finger: 'pick', picks: 1 }),
        still('capSecondLog', 2400, 11, { finger: 'pick', gnaw: true, picks: 2 }),
        fits(),
      ];
  }
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 400, height: 184 } as const;
/** Where the log ruler's zero is, and how wide the ruler is from zero to its far end. */
const ZERO = 22;
const RULER_WIDTH = 260;
const DECK_TOP = 46;
const LOG_TOP = 108;
const LOG_HEIGHT = 17;
const RULER_HEIGHT = 40;
/** The logs to pick from: where the first stands, and how far apart they are. */
const PICK_TOP = 92;
const PICK_STEP = 28;
/** How long Benno gnaws before a piece flies, in seconds. */
const GNAW = 0.7;

/**
 * A tiny "how to mend the bridge" film made from the game's own pieces, so a child sees the move
 * instead of reading about it: a gap in the bridge with a ruler or a sign, Benno's log on its
 * ruler, a finger that slides the cut mark and taps Chomp, the piece flying into the gap and the
 * hedgehogs walking over it. The numbers are made up. It plays once by itself and waits on the
 * last picture; the round button pauses it or plays it again, and it holds while it is scrolled
 * out of view. Under calm motion it does not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-bridge-demo',
  imports: [BridgeBody, BridgeRuler, FilmControls],
  template: `
    <div
      #film
      class="film"
      aria-hidden="true"
      [attr.data-kind]="kind()"
      [attr.data-step]="shown()"
      [attr.data-piece]="step().piece"
    >
      <div class="stage" [style.--k]="scale()" [style.--wait.s]="step().gnaw ? gnawSeconds : 0">
        <div class="far"></div>
        <div class="water"></div>
        <div class="pile" [style.left.px]="gapLeft() - 12"></div>
        <div class="pile" [style.left.px]="gapFar() + 5"></div>
        <div class="deck left" [style.width.px]="gapLeft()"></div>
        <div class="deck right" [style.left.px]="gapFar()"></div>
        @for (piece of lying(); track $index) {
          <div class="lying" [style.left.px]="piece.left" [style.width.px]="piece.width">
            <span>{{ piece.label }}</span>
          </div>
        }
        @if (step().open) {
          <div
            class="open"
            [style.left.px]="openLeft()"
            [style.width.px]="gapRight() - openLeft()"
          ></div>
        }
        @if (set().tell === 'ruler') {
          <app-bridge-ruler
            class="gap-ruler"
            edge="bottom"
            [class.gone]="mended()"
            [ruler]="set().ruler"
            [step]="stepPx()"
            [first]="0"
            [last]="set().last"
            [hops]="step().gapHops"
            [pulse]="step().gapPulse"
            [style.left.px]="gapLeft() - set().from * stepPx() - cap"
          />
        } @else if (set().parts; as parts) {
          <app-bridge-body
            class="body-row"
            [class.gone]="mended()"
            [parts]="parts"
            [ruler]="set().ruler"
            [step]="stepPx()"
            [style.left.px]="gapLeft()"
          />
        } @else if (set().tell === 'sign') {
          <i class="post" [class.gone]="mended()" [style.left.px]="signX()"></i>
          <p class="sign" [class.gone]="mended()" [style.left.px]="signX()">{{ set().sign }}</p>
        }
        <div class="hogs" [class.cross]="step().cross">
          <svg class="hog" viewBox="0 0 30 20">
            <path
              class="spikes"
              d="M2 17 3 11 1 9l4-1-1-4 4 2 1-4 3 3 3-3 1 4 4-2-1 4 4 1-2 3 1 5z"
            />
            <path class="face" d="M17 17q0-7 6-7 4 0 6 5-1 2-4 2z" />
            <circle class="eye" cx="23" cy="12.5" r="1" />
            <circle class="eye" cx="29" cy="14.6" r="1.1" />
          </svg>
          <svg class="hog small" viewBox="0 0 30 20">
            <path
              class="spikes"
              d="M2 17 3 11 1 9l4-1-1-4 4 2 1-4 3 3 3-3 1 4 4-2-1 4 4 1-2 3 1 5z"
            />
            <path class="face" d="M17 17q0-7 6-7 4 0 6 5-1 2-4 2z" />
            <circle class="eye" cx="23" cy="12.5" r="1" />
            <circle class="eye" cx="29" cy="14.6" r="1.1" />
          </svg>
        </div>
        @if (step().cross) {
          <span class="cheer" [style.left.px]="(openLeft() + gapRight()) / 2">★</span>
        }
        <div class="bank"></div>
        <svg
          class="benno"
          viewBox="0 0 44 40"
          [class.gnaw]="step().gnaw"
          [class.happy]="step().cross"
          [style.translate]="cutX() + 'px 0'"
        >
          <ellipse class="tail" cx="7" cy="33" rx="8" ry="4" />
          <ellipse class="fur" cx="22" cy="31" rx="13" ry="10" />
          <g class="head">
            <circle class="fur" cx="12.5" cy="7" r="3.6" />
            <circle class="fur" cx="31.5" cy="7" r="3.6" />
            <circle class="fur" cx="22" cy="15" r="11.5" />
            <ellipse class="muzzle" cx="22" cy="19.5" rx="7" ry="5.2" />
            <circle class="eye" cx="17.3" cy="12.4" r="1.5" />
            <circle class="eye" cx="26.7" cy="12.4" r="1.5" />
            <ellipse class="nose" cx="22" cy="16.6" rx="2.6" ry="1.8" />
            <rect class="teeth" x="19.4" y="19.6" width="5.2" height="5" rx="1" />
            <path class="tooth-line" d="M22 19.6v5" />
          </g>
        </svg>
        @if (step().piece === 'log') {
          <div class="log whole" [style.left.px]="zero" [style.width.px]="rulerWidth"></div>
        } @else {
          <div
            class="log offcut"
            [style.left.px]="cutX()"
            [style.width.px]="zero + rulerWidth - cutX()"
          ></div>
          <div
            class="log piece"
            [style.left.px]="zero"
            [style.width.px]="cutX() - zero"
            [style.--tx.px]="openLeft() - zero"
            [style.--ty.px]="pieceRise()"
          ></div>
          @if (step().gnaw) {
            <!-- While Benno still gnaws, the log is whole: this hides the cut until he is through. -->
            <div class="log cover" [style.left.px]="zero" [style.width.px]="rulerWidth"></div>
          }
        }
        @if (kind() === 'eye') {
          <div
            class="ghost"
            [class.down]="step().ghost"
            [style.left.px]="openLeft()"
            [style.width.px]="gapRight() - openLeft()"
            [style.--gx.px]="zero - openLeft()"
          ></div>
        }
        <div
          class="cut"
          [class.off]="step().piece !== 'log' || !!set().logs"
          [style.translate]="cutX() + 'px 0'"
        >
          <i class="knob"></i>
        </div>
        @if (set().fits && step().piece === 'log') {
          <div class="laid" [style.left.px]="zero" [style.width.px]="cutX() - zero"></div>
        }
        <app-bridge-ruler
          class="log-ruler"
          edge="top"
          [ruler]="logRuler()"
          [first]="set().logFrom ?? 0"
          [step]="stepPx()"
          [hops]="step().logHops"
          [pulse]="step().logPulse"
          [flags]="step().flags"
          [style.left.px]="zero - cap"
        />
        @if (set().logs; as logs) {
          @for (log of logs; track log) {
            <span
              class="pick"
              [class.pressed]="picked($index)"
              [style.top.px]="pickAt + $index * pickStep"
              >{{ log }}</span
            >
          }
        } @else {
          <span class="chomp" [class.pressed]="step().finger === 'chomp'">{{
            t('demoChomp')
          }}</span>
        }
        <svg class="finger" viewBox="0 0 28 37" [style.translate]="finger()">
          <path
            d="M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.6-3L1 26a3 3 0 0 1 4.6-3.9L10 26z"
          />
        </svg>
      </div>
    </div>
    <div class="controls">
      <p class="caption" aria-hidden="true">{{ t(step().caption) }}</p>
      <ui-film-controls
        [count]="steps().length - 1"
        [current]="shown()"
        [playing]="playing()"
        [playLabel]="t(calm() ? 'demoNext' : 'demoReplay')"
        [pauseLabel]="t('demoPause')"
        (toggle)="toggle()"
      />
    </div>
    <p class="sr-only">{{ t(set().summary) }}</p>
  `,
  styleUrl: './bridge-demo.css',
})
export class BridgeDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<DemoKind>();

  protected readonly zero = ZERO;
  protected readonly rulerWidth = RULER_WIDTH;
  protected readonly cap = RULER_CAP;
  protected readonly gnawSeconds = GNAW;
  protected readonly pickAt = PICK_TOP;
  protected readonly pickStep = PICK_STEP;

  protected readonly set = computed(() => demoSet(this.kind()));
  protected readonly steps = computed(() => demoSteps(this.kind()));

  /** The device asks for less motion (the Settings switch is `MotionPreference`). */
  private readonly reduced = signal(false);
  protected readonly calm = computed(() => this.motion.calm() || this.reduced());
  private readonly player = demoFilm(() => this.steps().map((step) => step.ms), {
    autoplay: false,
  });
  /** Under calm motion the film is a row of stills: this is the one on screen. */
  private readonly still = signal(0);
  protected readonly playing = computed(() => !this.calm() && this.player.playing());
  protected readonly shown = computed(() =>
    Math.min(this.calm() ? this.still() : this.player.step(), this.steps().length - 1),
  );
  protected readonly step = computed(() => this.steps()[this.shown()]);
  protected readonly mended = computed(() => this.step().piece === 'fit');

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly stepPx = computed(() => RULER_WIDTH / this.set().ruler.span);
  private at(steps: number) {
    return ZERO + steps * this.stepPx();
  }
  protected readonly gapLeft = computed(() => this.at(this.set().gapAt));
  protected readonly openLeft = computed(() => this.at(this.set().gapAt + this.set().placed));
  protected readonly gapRight = computed(() =>
    this.at(this.set().gapAt + this.set().placed + this.set().length),
  );
  /** The far edge of the gap: past a second piece that lies there. */
  protected readonly gapFar = computed(() => this.gapRight() + this.steps2px(this.set().after));
  private steps2px(steps = 0) {
    return steps * this.stepPx();
  }
  /** The pieces that lie in the gap already. */
  protected readonly lying = computed(() => {
    const { placed, pieces = 1, pieceLabel, after, lastLabel = '' } = this.set();
    const width = this.steps2px(placed) / pieces;
    const list = placed
      ? Array.from({ length: pieces }, (_, index) => ({
          left: this.gapLeft() + index * width,
          width,
          label: pieceLabel,
        }))
      : [];
    if (after) list.push({ left: this.gapRight(), width: this.steps2px(after), label: lastLabel });
    return list;
  });
  protected readonly logRuler = computed(() => {
    const { ruler, logFrom = 0 } = this.set();
    return { ...ruler, span: ruler.span + logFrom };
  });
  /** Whether a finger is on this log, or was, where two are picked. */
  protected picked(index: number): boolean {
    const { fits, logs } = this.set();
    if (fits) return fits.slice(0, this.step().picks).includes(index);
    return index === logs!.length - 1 && this.step().finger === 'pick';
  }
  protected readonly cutX = computed(() => this.at(this.step().cut));
  protected readonly signX = computed(() => (this.gapLeft() + this.gapFar()) / 2);
  /** How far up a piece goes from the bench: into the gap, or (too long) to lie on the deck. */
  protected readonly pieceRise = computed(
    () => DECK_TOP - LOG_TOP - (this.step().piece === 'long' ? LOG_HEIGHT - 3 : 0),
  );
  /** Where the log the finger taps stands. */
  private readonly pickTop = computed(() => {
    const { fits } = this.set();
    return PICK_TOP + PICK_STEP * (fits ? fits[Math.max(0, this.step().picks - 1)] : 2);
  });
  protected readonly finger = computed(() => {
    switch (this.step().finger) {
      case 'mark':
        return `${this.cutX() - 9}px ${LOG_TOP + 6}px`;
      case 'pick':
        return `376px ${this.pickTop() + 10}px`;
      case 'chomp':
        return `334px ${LOG_TOP + 14}px`;
      default:
        // Never over the logs to pick from: they stand where the finger rests in the other films.
        if (this.set().logs) return `374px ${LOG_TOP - 40}px`;
        return `344px ${LOG_TOP + RULER_HEIGHT + 6}px`;
    }
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another level's kind of gap: its film starts from the first picture.
    let seen: DemoKind | null = null;
    effect(() => {
      const kind = this.kind();
      if (seen !== null && seen !== kind) {
        this.still.set(0);
        untracked(() => {
          if (!this.calm()) this.player.replayFrom(0);
        });
      }
      seen = kind;
    });
    // Calm motion switched on while the film runs: it stops where it is, as a still.
    effect(() => {
      if (!this.calm()) return;
      untracked(() => {
        this.still.set(this.player.step());
        if (this.player.playing()) this.player.toggle();
      });
    });
    afterNextRender(() => {
      const element = this.film().nativeElement;
      const view = element.ownerDocument.defaultView;
      const query = view?.matchMedia?.('(prefers-reduced-motion: reduce)');
      this.reduced.set(!!query?.matches);
      const onMotion = () => this.reduced.set(!!query?.matches);
      query?.addEventListener?.('change', onMotion);

      const measure = (width: number) => {
        if (width > 0) this.scale.set(width / STAGE.width);
      };
      measure(element.getBoundingClientRect().width);
      const sizes =
        typeof ResizeObserver === 'undefined'
          ? undefined
          : new ResizeObserver(([entry]) => measure(entry?.contentRect.width ?? 0));
      sizes?.observe(element);

      // Scrolled out of view the film holds, and plays on when it is back.
      let held = false;
      const views =
        typeof IntersectionObserver === 'undefined'
          ? undefined
          : new IntersectionObserver(([entry]) => {
              const visible = entry?.isIntersecting ?? true;
              if (!visible && this.player.playing()) {
                held = true;
                this.player.toggle();
              } else if (visible && held) {
                held = false;
                if (!this.calm()) this.player.play();
              }
            });
      views?.observe(this.host.nativeElement);

      if (!this.calm()) this.player.play();
      destroyRef.onDestroy(() => {
        query?.removeEventListener?.('change', onMotion);
        sizes?.disconnect();
        views?.disconnect();
      });
    });
  }

  protected t(key: BridgeDemoKey) {
    return bridgeDemoText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
