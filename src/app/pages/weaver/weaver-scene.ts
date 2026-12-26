import { Component, computed, input } from '@angular/core';
import { CLOTHS, DISC, TILE, beadLook, rowParts, type BeadId } from './weaver-beads';
import type { WeaverFrame } from './weaver-frame';
import {
  clothSpot,
  frameRects,
  loomFor,
  placeRibbon,
  placeStairs,
  POST,
  project,
  tallestStep,
  type Loom,
} from './weaver-layout';
import { slack, YARN_TONE, yarnAt } from './weaver-yarn';

interface Drawn {
  readonly key: string;
  readonly path: string;
  readonly fill: string;
  readonly edge: string;
  readonly at: string;
  readonly scale: number;
  readonly number: number | null;
  readonly empty: boolean;
  readonly next: boolean;
  readonly clash: boolean;
}

const lookOf = (bead: BeadId | null) => (bead ? beadLook(bead) : DISC);

/** Everything the flat loom draws, in pixels of a scene of this size. */
export function drawing(frame: WeaverFrame, loom: Loom) {
  const at = (x: number, y: number) => project(loom, x, y);
  const px = (from: { x: number; y: number }, width: number, height: number) => {
    const a = at(from.x - width / 2, from.y + height / 2);
    const b = at(from.x + width / 2, from.y - height / 2);
    return { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y };
  };
  const ribbon = placeRibbon(loom, frame.slots.length, frame);
  const steps = Math.max(1, frame.stairs.length);
  const stairs = placeStairs(loom, steps, tallestStep(frame.stairs), frame.gapAfter);
  const beads: Drawn[] = frame.slots.map((slot, index) => {
    const spot = ribbon.spots[index];
    const place = at(spot.x, spot.y);
    const look = lookOf(slot.bead);
    return {
      key: `${frame.turn}${slot.key}`,
      path: look.path,
      fill: look.color,
      edge: look.shade,
      at: `translate(${place.x}px, ${place.y}px)`,
      scale: (spot.size * loom.scale) / 100,
      number: slot.number,
      empty: slot.bead === null && slot.number === null,
      next: slot.peg === 'next',
      clash: frame.clash.includes(index),
    };
  });
  const tiles = frame.stairs.flatMap((stair, index) => {
    const foot = stairs.feet[index];
    return Array.from({ length: stair.tiles ?? 0 }, (_, n) => ({
      key: `${stair.key}-${n}`,
      bright: stair.mine || n >= (stair.tiles ?? 0) - stair.fresh,
      ...px({ x: foot.x, y: foot.y + n * stairs.rise }, stairs.wide, foot.size),
    }));
  });
  const rows = frame.stairs.length ? [] : frame.cloth.slice(-loom.cloth.rows);
  const high = loom.cloth.rowHeight;
  return {
    beads,
    bands: ribbon.bands.map(({ from, to, y, height }, row) => ({
      ...px({ x: (from + to) / 2, y }, to - from + 0.24, height),
      // The upper ribbon of a pair is another one, so it has another colour.
      color: CLOTHS[(frame.color + (frame.pair && row === 0 ? 2 : 0)) % CLOTHS.length],
    })),
    gap: ribbon.gap && frame.slots.length ? px(ribbon.gap, 0.5, ribbon.gapHeight) : null,
    mirror:
      frame.mirror && ribbon.bands[0]
        ? px({ x: 0, y: ribbon.bands[0].y }, 0.13, ribbon.bands[0].height + 0.3)
        : null,
    frames:
      frame.piece && !frame.solved
        ? frameRects(ribbon, 0, frame.piece).map((rect) => px(rect, rect.width, rect.height))
        : [],
    tiles,
    floor: frame.stairs.length
      ? px({ x: 0, y: stairs.floor - 0.065 }, loom.inner + 0.2, 0.13)
      : null,
    rows: rows.map((row, r) => ({
      box: px({ x: 0, y: clothSpot(loom, r, 0).y }, loom.inner, high * 0.92),
      beads: Array.from({ length: loom.cloth.repeats }, () => rowParts(row))
        .flat()
        .flatMap((part, column) => {
          if (part.kind === 'gap') return [];
          const spot = clothSpot(loom, r, column);
          const look = part.kind === 'bead' ? part.look : part.kind === 'disc' ? DISC : TILE;
          const place = at(spot.x, spot.y);
          return [
            {
              path: look.path,
              fill: look.color,
              at: `translate(${place.x} ${place.y}) scale(${(spot.size * loom.scale) / 100})`,
            },
          ];
        }),
    })),
    posts: [-1, 1].map((side) =>
      px({ x: side * (loom.inner / 2 + POST), y: loom.beam / 2 }, 0.3, loom.beam + 0.3),
    ),
    beams: [loom.beam, loom.work.bottom - 0.22].map((y) =>
      px({ x: 0, y }, loom.inner + 2 * POST + 0.5, 0.26),
    ),
    ground: at(0, 0.25).y,
    yarn: yarnOf(frame, loom),
    rolling: rollingOf(frame, loom),
    // The reward card pops up in the middle: she cheers beside it.
    tilda: at(
      frame.solved ? loom.inner / 2 - 0.45 : tildaX(frame, ribbon.spots, stairs.feet),
      loom.beam + 0.1,
    ),
    tildaScale: loom.scale / 100,
  };
}

/** The basket of yarn in the wind: upright, or tipped with its balls along the loom. */
function yarnOf(frame: WeaverFrame, loom: Loom) {
  if (frame.timer === null && !frame.gone) return null;
  const spilled = frame.gone && !frame.solved;
  const wide = loom.inner / 2;
  const place = project(loom, -wide + 0.6, 0.06);
  const scale = (loom.scale / 100) * (loom.narrow ? 0.85 : 1);
  return {
    spilled,
    at: `translate(${place.x}px, ${place.y}px)`,
    scale,
    balls: YARN.map((tone, index) => {
      const x = spilled
        ? (0.22 + index * 0.17) * loom.inner * loom.scale - 0.6 * loom.scale
        : (index % 3) * 26 * scale - 26 * scale;
      const y = spilled ? -20 * scale : (index < 3 ? -52 : -74) * scale;
      return { tone, at: `translate(${x}px, ${y}px)`, long: spilled ? x : 0 };
    }),
  };
}
/** The ball that rolls along under the loom as far as the time has run, and its thread. */
function rollingOf({ timer, gone, solved }: WeaverFrame, loom: Loom) {
  if (solved || (timer === null && !gone)) return null;
  const { from, x, radius } = yarnAt(loom, gone ? 1 : 1 - (timer ?? 1));
  const r = radius * loom.scale;
  const lie = (at: number) => project(loom, at, slack(at));
  const ball = project(loom, x, radius);
  const points = Array.from({ length: 41 }, (_, n) => lie(from + ((x - from) * n) / 40));
  return {
    tone: YARN_TONE,
    thread: 'M' + points.map((one) => `${one.x.toFixed(1)} ${one.y.toFixed(1)}`).join('L'),
    wide: loom.scale * 0.09,
    ball:
      r < 1
        ? null
        : `translate(${ball.x} ${ball.y}) rotate(${((x - from) / 0.42) * 57}) scale(${r / 22})`,
  };
}
const YARN = ['#ef5f86', '#46b7c9', '#ffc23c', '#8f6fe0', '#7cc35c'] as const;

function tildaX(
  frame: WeaverFrame,
  spots: readonly { x: number }[],
  feet: readonly { x: number }[],
): number {
  const mine = frame.stairs.findIndex((stair) => stair.mine);
  if (mine >= 0) return feet[mine].x;
  const next = frame.slots.findIndex((slot) => slot.peg === 'next');
  return next >= 0 ? spots[next].x : 0;
}

/**
 * The loom as a flat picture: what shows without WebGL, while the 3D world loads, and in the
 * "how to weave" film. It reads the same frame and the same layout as the 3D world.
 */
@Component({
  selector: 'app-weaver-scene',
  template: `<svg
    [attr.viewBox]="'0 0 ' + loom().width + ' ' + loom().height"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    @let d = view();
    <rect class="sky" width="100%" height="100%" />
    <ellipse
      class="hill"
      [attr.cx]="loom().width * 0.2"
      [attr.cy]="d.ground"
      [attr.rx]="loom().width * 0.6"
      [attr.ry]="loom().height * 0.3"
    />
    <ellipse
      class="hill near"
      [attr.cx]="loom().width * 0.85"
      [attr.cy]="d.ground"
      [attr.rx]="loom().width * 0.6"
      [attr.ry]="loom().height * 0.22"
    />
    <rect class="grass" [attr.y]="d.ground" width="100%" [attr.height]="loom().height" />
    @for (post of d.posts; track $index) {
      <rect
        class="post"
        [attr.x]="post.x"
        [attr.y]="post.y"
        [attr.width]="post.width"
        [attr.height]="post.height"
        rx="5"
      />
    }
    @for (row of d.rows; track $index) {
      <rect
        [attr.x]="row.box.x"
        [attr.y]="row.box.y"
        [attr.width]="row.box.width"
        [attr.height]="row.box.height"
        rx="4"
        [attr.fill]="color().band"
        [attr.stroke]="color().edge"
        stroke-width="1.5"
      />
      @for (bead of row.beads; track $index) {
        <path [attr.d]="bead.path" [attr.transform]="bead.at" [attr.fill]="bead.fill" />
      }
    }
    @for (beam of d.beams; track $index) {
      <rect
        class="beam"
        [attr.x]="beam.x"
        [attr.y]="beam.y"
        [attr.width]="beam.width"
        [attr.height]="beam.height"
        rx="7"
      />
    }
    @for (band of d.bands; track $index) {
      <rect
        [attr.x]="band.x"
        [attr.y]="band.y"
        [attr.width]="band.width"
        [attr.height]="band.height"
        rx="12"
        [attr.fill]="band.color.band"
        [attr.stroke]="band.color.edge"
        stroke-width="3"
      />
    }
    @if (d.floor; as floor) {
      <rect
        class="beam"
        [attr.x]="floor.x"
        [attr.y]="floor.y"
        [attr.width]="floor.width"
        [attr.height]="floor.height"
        rx="4"
      />
    }
    @for (tile of d.tiles; track tile.key) {
      <rect
        class="tile"
        [class.bright]="tile.bright"
        [attr.x]="tile.x"
        [attr.y]="tile.y"
        [attr.width]="tile.width"
        [attr.height]="tile.height"
        rx="1.5"
      />
    }
    @if (d.gap; as gap) {
      <rect
        [attr.x]="gap.x"
        [attr.y]="gap.y"
        [attr.width]="gap.width"
        [attr.height]="gap.height"
        rx="9"
        [attr.fill]="color().edge"
      />
    }
    @if (d.mirror; as mirror) {
      <rect
        class="mirror"
        [class.magic]="frame().swap"
        [attr.x]="mirror.x"
        [attr.y]="mirror.y"
        [attr.width]="mirror.width"
        [attr.height]="mirror.height"
        rx="3"
      />
    }
    @for (bead of d.beads; track bead.key) {
      <g [style.transform]="bead.at">
        <g [attr.transform]="'scale(' + bead.scale + ')'">
          @if (bead.empty) {
            <circle class="peg" [class.next]="bead.next" r="34" />
          } @else {
            <g class="bead" [class.clash]="bead.clash">
              <path
                [attr.d]="bead.path"
                [attr.fill]="bead.fill"
                stroke="#fff4dc"
                stroke-width="9"
                stroke-linejoin="round"
              />
              @if (bead.number !== null) {
                <text text-anchor="middle" dominant-baseline="central" y="3" font-size="48">
                  {{ bead.number }}
                </text>
              } @else {
                <circle r="6" [attr.fill]="bead.edge" />
              }
            </g>
          }
        </g>
      </g>
    }
    @for (box of d.frames; track $index) {
      <rect
        class="stamp"
        [class.down]="frame().stamp === 'stamping'"
        [attr.x]="box.x"
        [attr.y]="box.y"
        [attr.width]="box.width"
        [attr.height]="box.height"
        rx="10"
      />
    }
    @if (d.rolling; as wool) {
      <path
        class="rolled"
        [attr.d]="wool.thread"
        [attr.stroke]="wool.tone"
        [attr.stroke-width]="wool.wide"
      />
      @if (wool.ball) {
        <g [attr.transform]="wool.ball">
          <circle r="22" [attr.fill]="wool.tone" />
          <path class="wound" d="M-18 -8Q0 -20 18 -6M-21 4Q0 -10 21 6M-14 16Q2 2 18 14" />
        </g>
      }
    }
    @if (d.yarn; as yarn) {
      <g class="yarn" [style.transform]="yarn.at">
        @for (ball of yarn.balls; track $index) {
          @if (ball.long) {
            <path class="strand" [attr.d]="'M0 -2H' + ball.long" [attr.stroke]="ball.tone" />
          }
          <g class="ball" [style.transform]="ball.at">
            <g [attr.transform]="'scale(' + yarn.scale + ')'">
              <circle r="22" [attr.fill]="ball.tone" />
              <path class="wound" d="M-18 -8Q0 -20 18 -6M-21 4Q0 -10 21 6M-14 16Q2 2 18 14" />
            </g>
          </g>
        }
        <g [attr.transform]="'scale(' + yarn.scale + ')'">
          <g class="basket" [class.tipped]="yarn.spilled">
            <path class="handle" d="M-46 -52Q0 -132 46 -52" />
            <path class="wicker" d="M-52 -54H52L40 0H-40Z" />
            <path class="weave" d="M-48 -38H48M-45 -22H45M-24 -54L-20 0M24 -54L20 0M0 -54V0" />
          </g>
        </g>
      </g>
    }
    <g class="tilda" [style.transform]="'translate(' + d.tilda.x + 'px,' + d.tilda.y + 'px)'">
      <g [class.happy]="frame().mood === 'happy'" [attr.transform]="'scale(' + d.tildaScale + ')'">
        <path class="tail" d="M20 -30L62 -14L58 2L12 -14Z" />
        <path class="leg" d="M-10 -14V2M10 -14V2" />
        <ellipse class="body" cy="-44" rx="38" ry="36" />
        <ellipse class="belly" cx="-6" cy="-36" rx="22" ry="24" />
        <circle class="body" cx="-6" cy="-88" r="29" />
        <path class="wing" d="M8 -62Q46 -56 40 -18Q14 -20 6 -40Z" />
        <ellipse class="mask" cx="-12" cy="-86" rx="23" ry="15" />
        <circle class="white" cx="-20" cy="-91" r="8" />
        <circle class="white" cx="0" cy="-91" r="8" />
        <circle class="pupil" cx="-21" cy="-90" r="4.6" />
        <circle class="pupil" cx="-1" cy="-90" r="4.6" />
        <path class="beak" d="M-16 -82L-4 -82L-12 -66Z" />
        <path class="scarf" d="M-30 -66Q-6 -52 20 -66L20 -56Q-6 -42 -30 -56Z" />
      </g>
    </g>
  </svg>`,
  styleUrl: './weaver-scene.css',
  host: {
    '[class.is-windy]': 'frame().timer !== null || (frame().gone && !frame().solved)',
    '[class.is-late]': '(frame().timer ?? 1) < 0.25 || (frame().gone && !frame().solved)',
    '[style.--late]': 'frame().gone && !frame().solved ? 1 : 1 - (frame().timer ?? 1)',
  },
})
export class WeaverScene {
  readonly frame = input.required<WeaverFrame>();
  readonly width = input(0);
  readonly height = input(0);
  protected readonly loom = computed(() => loomFor(this.width(), this.height()));
  protected readonly view = computed(() => drawing(this.frame(), this.loom()));
  protected readonly color = computed(() => CLOTHS[this.frame().color % CLOTHS.length]);
}
