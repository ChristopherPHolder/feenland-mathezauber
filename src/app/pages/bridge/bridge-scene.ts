import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';
import {
  type BridgeFrame,
  CROSS_SECONDS,
  FALL_SECONDS,
  GNAW_SECONDS,
  LANDS_SECONDS,
  LANTERN_COLORS,
  SCROLL_SECONDS,
  SHOW_MISS_SECONDS,
  TOSS_SECONDS,
} from './bridge-frame';
import {
  BENCH_TOP,
  DECK,
  DEFAULT_SIZE,
  LOG,
  PIECE,
  project,
  RULER_WIDTH,
  SIGN,
  stepX,
  viewFor,
} from './bridge-layout';
import { riverLevel } from './bridge-world-plan';

/** Where the bench's top begins behind the log and ends in front of it, in world z. */
const BENCH = { back: 0.7, front: 2.5 } as const;
/** The far bank, where the pond ends and the trees stand. */
const FAR_BANK = -9;
/** How far behind the gap's left edge the three hedgehogs wait, in world units. */
const QUEUE = [0.75, 1.65, 2.35] as const;
/** Pixels the queue keeps clear of the gap's edge, so the gap ruler's end cap covers no nose. */
const QUEUE_CLEAR = 8;
/** Mother duck and her three, how far behind her each swims and how big each is. */
const DUCKS = [
  { back: 0, size: 0.8 },
  { back: 0.72, size: 0.45 },
  { back: 1.15, size: 0.42 },
  { back: 1.56, size: 0.4 },
] as const;
/** The lodge with its string of lanterns, and the rain cloud, in their own drawing units. */
const LODGE_HEIGHT = 58;
const CLOUD = { top: 30, height: 42 } as const;
/** The big hedgehog leads; the two little ones follow. */
const HEDGEHOG_SIZES = [1, 0.72, 0.72] as const;
/** Where the far trees stand, as shares of the scene's width, and how big each is. */
const TREES: readonly { readonly at: number; readonly size: number; readonly dark: boolean }[] = [
  { at: 0.04, size: 1.1, dark: false },
  { at: 0.13, size: 0.8, dark: true },
  { at: 0.24, size: 1.25, dark: false },
  { at: 0.36, size: 0.9, dark: true },
  { at: 0.47, size: 1.05, dark: false },
  { at: 0.6, size: 0.85, dark: true },
  { at: 0.71, size: 1.2, dark: false },
  { at: 0.83, size: 0.9, dark: true },
  { at: 0.94, size: 1.1, dark: false },
];
/** Ripples on the pond: shares of the scene's width and of the water's height, and their width. */
const RIPPLES: readonly { readonly x: number; readonly y: number; readonly w: number }[] = [
  { x: 0.12, y: 0.16, w: 0.09 },
  { x: 0.42, y: 0.08, w: 0.07 },
  { x: 0.78, y: 0.2, w: 0.1 },
  { x: 0.28, y: 0.4, w: 0.08 },
  { x: 0.63, y: 0.36, w: 0.07 },
  { x: 0.9, y: 0.48, w: 0.06 },
];
/** Reeds on the far shore, as shares of the scene's width. */
const REEDS = [0.05, 0.19, 0.31, 0.44, 0.58, 0.69, 0.8, 0.92] as const;
/** Rain streaks: shares of the scene's width, and how late each starts in its fall. */
const RAIN = Array.from({ length: 14 }, (_, index) => ({
  x: (index + 0.5) / 14,
  late: ((index * 7) % 10) / 10,
}));

/**
 * The river scene as a flat picture: the pond, the bridge with its gap, the hedgehog family
 * waiting to cross, and Benno behind his log on the bench. It is the fallback under the 3D world
 * (tests, devices without WebGL) and only draws the frame it is given.
 *
 * Everything that is measured is placed with `project(viewFor(width, height), …)` from
 * bridge-layout, so it sits exactly where the 3D world draws it and the page's DOM rulers, sign
 * and cut mark line up with it. Rulers and signs are the page's, not drawn here.
 */
@Component({
  selector: 'app-bridge-scene',
  templateUrl: './bridge-scene.html',
  styleUrl: './bridge-scene.css',
  host: {
    'aria-hidden': 'true',
    '[style.--gnaw.s]': 'times.gnaw',
    '[style.--toss.s]': 'times.toss',
    '[style.--shown.s]': 'times.shown',
    '[style.--fall.s]': 'times.fall',
    '[style.--cross.s]': 'times.cross',
    '[style.--scroll.s]': 'times.scroll',
  },
})
export class BridgeScene {
  readonly frame = input.required<BridgeFrame>();

  protected readonly times = {
    gnaw: GNAW_SECONDS,
    toss: TOSS_SECONDS,
    /** A piece that does not fit starts to fall this long after the tap on Chomp. */
    shown: LANDS_SECONDS + SHOW_MISS_SECONDS,
    fall: FALL_SECONDS,
    cross: CROSS_SECONDS,
    scroll: SCROLL_SECONDS,
  };
  /** The gradients' ids carry this, so two scenes on one page never share a gradient. */
  protected readonly uid = Math.random().toString(36).slice(2, 8);
  protected readonly trees = TREES;
  protected readonly rainLines = RAIN;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** The host's measured size; the layout's default until it has one (and in tests). */
  protected readonly size = signal<{ readonly width: number; readonly height: number }>(
    DEFAULT_SIZE,
  );

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) this.size.set({ width, height });
      });
      observer.observe(this.host.nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  /** Every pixel place the picture needs, worked out from the frame and the scene's size. */
  protected readonly g = computed(() => {
    const frame = this.frame();
    const { width: w, height: h } = this.size();
    const view = viewFor(w, h, frame.timed);
    const at = (x: number, y: number, z: number) => project(view, x, y, z, w, h);
    const span = Math.max(1, frame.span);
    const stepAt = (step: number, y: number, z: number) => at(stepX(span, step), y, z);

    // The log on the bench.
    const logLeft = stepAt(0, LOG.y, LOG.z).x;
    const logRight = stepAt(span, LOG.y, LOG.z).x;
    const logTop = at(0, LOG.y + LOG.radius, LOG.z).y;
    const logBottom = at(0, LOG.y - LOG.radius, LOG.z).y;
    const logStep = (logRight - logLeft) / span;
    /** Pixels per world unit at the log. */
    const unit = (logRight - logLeft) / RULER_WIDTH;
    const cut = logLeft + frame.cut * logStep;
    const cutAt = frame.attempt ? logLeft + frame.attempt.piece * logStep : cut;

    // The bench (the top of Benno's dam) and the water behind it.
    const benchBack = at(0, BENCH_TOP, BENCH.back).y;
    const benchFront = at(0, BENCH_TOP, BENCH.front).y;
    const shore = at(0, 0, FAR_BANK).y;

    // The bridge: its top, its front face, and the gap.
    const deckBack = at(0, DECK.top, DECK.back).y;
    const deckTop = at(0, DECK.top, DECK.front).y;
    const deckBottom = at(0, DECK.top - 2 * DECK.radius, DECK.front).y;
    const waterAtDeck = at(0, 0, DECK.front).y;
    // The river climbs the posts as the time runs out.
    const rise = waterAtDeck - at(0, riverLevel(frame), DECK.front).y;
    const after = frame.after ?? 0;
    const pieces = frame.pieces ?? 1;
    const whole = frame.placed + frame.length + after;
    const gapLeft = stepAt(frame.gapAt, DECK.top, DECK.front).x;
    const gapRight = stepAt(frame.gapAt + whole, DECK.top, DECK.front).x;
    const gapStep = whole > 0 ? (gapRight - gapLeft) / whole : logStep;
    const gapOpen = gapLeft + frame.placed * gapStep;
    const deckUnit = gapStep * (span / RULER_WIDTH);

    // The piece Benno cut: drawn where it lands, and thrown there from the log.
    const attempt = frame.attempt;
    const piece = attempt
      ? {
          verdict: attempt.verdict,
          x: gapOpen,
          width: attempt.piece * gapStep,
          dx: logLeft - gapOpen,
          dy: logTop - deckBack,
          scale: logStep / gapStep,
          lift: Math.max(30, (logTop - deckBack) * 0.45),
          drop: waterAtDeck - deckBack + 6,
          splash: gapOpen + (attempt.piece * gapStep) / 2,
        }
      : null;

    // The hedgehogs wait left of the gap and end up right of it.
    const walk = gapRight - gapLeft + QUEUE_CLEAR + (QUEUE[2] + 0.9) * deckUnit;
    const hedgehogs = QUEUE.map((back, index) => ({
      x: gapLeft - QUEUE_CLEAR - back * deckUnit,
      scale: (deckUnit / 46) * HEDGEHOG_SIZES[index],
      late: index * 0.14,
    }));

    // The lodge and the cloud shrink where the sky is low (a wide, short scene).
    const lodgeScale = Math.min(deckUnit / 40, Math.max(0.3, (deckBack - 4) / LODGE_HEIGHT));
    const cloudScale = Math.min(Math.max(0.6, unit / 46), Math.max(0.6, (h * 0.2) / CLOUD.height));

    const signX = stepAt(frame.gapAt + frame.placed + frame.length / 2, SIGN.y, SIGN.z).x;
    return {
      w,
      h,
      unit,
      deckUnit,
      shore,
      // Longer than it needs to be, so there is still water below when it has risen.
      water: { top: shore, height: Math.max(0, h - shore) * 1.6 },
      rise,
      /** The water in front of the posts, and the ducks on it. */
      flood: { top: waterAtDeck, height: Math.max(0, benchBack - waterAtDeck) * 3 },
      ducks: DUCKS.map(({ back, size }) => ({
        x: w * 0.8 + back * unit,
        y: at(0, 0, DECK.front + 0.45).y,
        scale: (unit * size) / 40,
      })),
      bench: { back: benchBack, front: benchFront, height: Math.max(0, h - benchFront) },
      log: {
        left: logLeft,
        right: logRight,
        top: logTop,
        height: logBottom - logTop,
        // Once it is cut, only the offcut is left on the bench.
        from: attempt ? cutAt : logLeft,
        cut,
      },
      benno: { x: attempt ? cutAt : cut, y: logTop, scale: (unit * 0.9) / 70 },
      deck: {
        back: deckBack,
        top: deckTop,
        face: deckBottom - deckTop,
        surface: deckTop - deckBack,
        water: waterAtDeck,
        gapLeft,
        gapOpen,
        gapRight,
        pileHeight: Math.max(0, waterAtDeck - deckBottom),
        pileWidth: Math.max(4, deckUnit * 0.22),
      },
      placed: [
        ...(frame.placed > 0
          ? Array.from({ length: pieces }, (_, index) => ({
              x: gapLeft + (index * (gapOpen - gapLeft)) / pieces,
              width: (gapOpen - gapLeft) / pieces,
            }))
          : []),
        ...(after > 0 ? [{ x: gapRight - after * gapStep, width: after * gapStep }] : []),
      ],
      // Pilings in the gap, where pieces of one length meet or at both ends of a hole.
      props:
        frame.pieces && frame.placed > 0
          ? Array.from(
              { length: pieces },
              (_, index) => gapLeft + ((index + 1) * (gapOpen - gapLeft)) / pieces,
            )
          : after > 0
            ? [gapOpen, gapRight - after * gapStep]
            : [],
      piece,
      post:
        frame.signpost && !frame.mended
          ? { x: signX, top: at(0, SIGN.y, SIGN.z).y, bottom: at(0, 0, PIECE.z).y }
          : null,
      hedgehogs,
      walk,
      lodge: { x: w - 1.5 * deckUnit, y: deckBack, scale: lodgeScale },
      // The lanterns hang on a string that sags over the lodge's roof.
      lanterns: frame.lanterns.map((lit, index, all) => {
        const along = all.length > 1 ? index / (all.length - 1) : 0.5;
        return {
          lit,
          x: -33 + 66 * along,
          y: -43 - 6 * (1 - 4 * (along - 0.5) * (along - 0.5)),
          color: LANTERN_COLORS[index % LANTERN_COLORS.length],
        };
      }),
      cloud:
        frame.timer !== null || frame.raining
          ? {
              x: frame.raining ? w / 2 : w * (0.5 - 0.62 * (frame.timer ?? 0)),
              y: CLOUD.top * cloudScale + 4,
              scale: cloudScale,
              near: frame.raining || (frame.timer ?? 1) < 0.35,
            }
          : null,
      ripples: RIPPLES.map((ripple) => ({
        x: ripple.x * w,
        y: shore + ripple.y * (h - shore),
        w: ripple.w * w,
      })),
      reeds: REEDS.map((at, index) => ({ x: at * w, h: unit * (0.5 + (index % 3) * 0.14) })),
      treeSize: Math.max(18, unit * 0.9),
    };
  });
}
