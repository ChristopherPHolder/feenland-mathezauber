import { Component, computed, input } from '@angular/core';
import { DragonFace } from '@feenland/ui';
import type { PastureFrame } from './pasture-frame';
import {
  brookBank,
  cellMiddle,
  layoutFor,
  pegsOf,
  project,
  restSpots,
  stand,
  worldX,
  worldZ,
  type Layout,
  type Point,
} from './pasture-layout';
import {
  boxOf,
  colOf,
  halfCell,
  halfCorner,
  homeFence,
  placeOfEdge,
  pondsIn,
  rowOf,
  type Cells,
  type Grid,
} from './pasture-shapes';

/** One shape of the flat scene, in pixels. */
export interface Drawn {
  readonly d: string;
  readonly fill: string;
  readonly line?: string;
  readonly width?: number;
  readonly opacity?: number;
}
/** The colours of the flat scene. The same as in 3D, without loading Three.js for them. */
const PAINT = {
  hill: '#bcd382',
  hillDark: '#a3c06c',
  soil: '#93623c',
  soilDark: '#74482a',
  sod: ['#55b24a', '#6cc458'],
  edge: '#2f7a35',
  blade: '#9fe08a',
  lawn: '#62bd52',
  wood: '#f6dcae',
  woodEdge: '#7a4b1e',
  water: '#5cc3ec',
  sand: '#ecd9a6',
} as const;

const at2 = (value: number) => Math.round(value * 10) / 10;
const path = (points: readonly Point[]) =>
  `M${points.map(({ x, y }) => `${at2(x)} ${at2(y)}`).join('L')}Z`;
const circle = (x: number, y: number, rx: number, ry = rx) =>
  `M${at2(x - rx)} ${at2(y)}a${at2(rx)} ${at2(ry)} 0 1 0 ${at2(rx * 2)} 0a${at2(rx)} ${at2(ry)} 0 1 0 ${at2(-rx * 2)} 0Z`;

/** A tile's square on the ground, `inset` from its sides. */
function square(at: Layout, cell: number, inset: number, wide = 1, high = 1): string {
  const { x, z } = cellMiddle(at.grid, cell);
  const [l, r] = [x - 0.5 + inset, x - 0.5 + wide - inset];
  const [b, f] = [z - 0.5 + inset, z - 0.5 + high - inset];
  return path([
    project(at, l, 0, b),
    project(at, r, 0, b),
    project(at, r, 0, f),
    project(at, l, 0, f),
  ]);
}

/** Half a tile, `corner` missing, `inset` from its short sides. */
function wedge(at: Layout, x: number, z: number, size: number, corner: number, inset: number) {
  const [l, r] = [x - size / 2 + inset, x + size / 2 - inset];
  const [b, f] = [z - size / 2 + inset, z + size / 2 - inset];
  const all = [
    project(at, l, 0, b),
    project(at, r, 0, b),
    project(at, r, 0, f),
    project(at, l, 0, f),
  ];
  return path(all.filter((_, n) => n !== corner));
}

/** A meadow somewhere else on the hill, and smaller: where its middle lies, and how big a tile is. */
interface Origin {
  readonly x: number;
  readonly z: number;
  readonly size: number;
}
const HERE: Origin = { x: 0, z: 0, size: 1 };

/** One piece of fence on its side: pickets and a rail, clear of the corners. */
function panel(at: Layout, grid: Grid, edge: number, on: Origin = HERE): readonly Drawn[] {
  const { x, z, across } = placeOfEdge(grid, edge);
  return pickets(at, x - grid.cols / 2, z - grid.rows / 2, across ? [1, 0] : [0, 1], on);
}
/** The piece that goes from corner to corner of a half tile. */
function slant(at: Layout, grid: Grid, half: number, on: Origin = HERE): readonly Drawn[] {
  const { x, z } = cellMiddle(grid, halfCell(half));
  return pickets(at, x, z, [1, half % 2 ? 1 : -1], on);
}
function pickets(
  at: Layout,
  x: number,
  z: number,
  [dx, dz]: readonly [number, number],
  on: Origin,
): readonly Drawn[] {
  const s = at.scale * on.size;
  const across = dx !== 0;
  const [px, pz] = [on.x + x * on.size, on.z + z * on.size];
  const spot = (along: number, up: number) => {
    const a = along * on.size;
    return project(at, ...stand(px + a * dx, pz + a * dz, up * on.size));
  };
  const line = Math.max(0.8, s * 0.022);
  const posts = [-0.33, -0.11, 0.11, 0.33].map((along): Drawn => {
    const foot = spot(along, 0);
    const head = spot(along, 0.34);
    const w = s * (across ? 0.062 : 0.05);
    return {
      d: `M${at2(foot.x - w)} ${at2(foot.y)}L${at2(head.x - w)} ${at2(head.y)}L${at2(head.x)} ${at2(head.y - w)}L${at2(head.x + w)} ${at2(head.y)}L${at2(foot.x + w)} ${at2(foot.y)}Z`,
      fill: PAINT.wood,
      line: PAINT.woodEdge,
      width: line,
    };
  });
  const [a, b] = [spot(-0.43, 0.16), spot(0.43, 0.16)];
  const rail: Drawn = {
    d: `M${at2(a.x)} ${at2(a.y)}L${at2(b.x)} ${at2(b.y)}`,
    fill: 'none',
    line: '#c98f4e',
    width: s * 0.055,
  };
  return [rail, ...posts];
}

/** A finished meadow with its fence, wherever it stands: on the hillside or on a card. */
export function drawMeadow(
  at: Layout,
  grid: Grid,
  cells: Cells,
  on: Origin = HERE,
  halves: readonly number[] = [],
): readonly Drawn[] {
  const drawn: Drawn[] = [];
  const cut = new Map(halves.map((half) => [halfCell(half), halfCorner(half)]));
  for (const cell of cells) {
    const corner = cut.get(cell);
    if (corner !== undefined) {
      const { x, z } = cellMiddle(grid, cell);
      drawn.push({
        d: wedge(at, on.x + x * on.size, on.z + z * on.size, on.size, corner, 0),
        fill: PAINT.sod[(colOf(grid, cell) + rowOf(grid, cell)) % 2],
        line: PAINT.edge,
        width: Math.max(0.6, at.scale * on.size * 0.03),
      });
      continue;
    }
    const x = on.x + worldX(grid, colOf(grid, cell)) * on.size;
    const z = on.z + worldZ(grid, rowOf(grid, cell)) * on.size;
    drawn.push({
      d: path([
        project(at, x, 0, z),
        project(at, x + on.size, 0, z),
        project(at, x + on.size, 0, z + on.size),
        project(at, x, 0, z + on.size),
      ]),
      fill: PAINT.sod[(colOf(grid, cell) + rowOf(grid, cell)) % 2],
      line: PAINT.edge,
      width: Math.max(0.6, at.scale * on.size * 0.03),
    });
  }
  for (const { col, row, wide, high } of pondsIn(grid, cells)) {
    const [left, back] = [on.x + worldX(grid, col) * on.size, on.z + worldZ(grid, row) * on.size];
    const [right, front] = [left + wide * on.size, back + high * on.size];
    drawn.push({
      d: path([
        project(at, left, 0, back),
        project(at, right, 0, back),
        project(at, right, 0, front),
        project(at, left, 0, front),
      ]),
      fill: PAINT.water,
    });
  }
  const fence = [
    ...homeFence(grid, cells, halves).map((edge) => ({
      z: placeOfEdge(grid, edge).z,
      drawn: panel(at, grid, edge, on),
    })),
    ...halves.map((half) => ({
      z: rowOf(grid, halfCell(half)) + 0.5,
      drawn: slant(at, grid, half, on),
    })),
  ].sort((a, b) => a.z - b.z);
  return [...drawn, ...fence.flatMap((one) => one.drawn)];
}

/** A free plot on the hillside: four patches of bare earth, where a meadow is still to come. */
export function drawFreePlot(at: Layout, x: number, z: number, size: number): readonly Drawn[] {
  return [-1, 0].flatMap((col) =>
    [-1, 0].map((row): Drawn => {
      const [l, b] = [x + (col + 0.05) * size, z + (row + 0.05) * size];
      const [r, f] = [l + size * 0.9, b + size * 0.9];
      return {
        d: path([
          project(at, l, 0, b),
          project(at, r, 0, b),
          project(at, r, 0, f),
          project(at, l, 0, f),
        ]),
        fill: PAINT.soil,
        line: PAINT.soilDark,
        width: Math.max(0.8, at.scale * size * 0.05),
      };
    }),
  );
}

/** Sky, sun or moon, far hills and the slope. */
export function drawLand(
  { width, height, crest, scale: s }: Layout,
  share: number,
  night: boolean,
): readonly Drawn[] {
  const drawn: Drawn[] = [
    {
      d: `M0 0H${width}V${height}H0Z`,
      fill: night ? '#4a4a8c' : share < 0.35 ? '#ffd0a0' : '#c9ebfb',
    },
    night
      ? { d: circle(width * 0.72, crest * 0.4, 13), fill: '#fff6d6' }
      : {
          d: circle(width * 0.84, crest * (0.35 + 0.8 * (1 - share)), Math.max(12, crest * 0.2)),
          fill: '#ffd34d',
        },
    {
      d: `M0 ${crest}Q${width * 0.2} ${crest * 0.55} ${width * 0.45} ${crest * 0.95}T${width} ${crest * 0.7}V${height}H0Z`,
      fill: night ? '#6d8f93' : '#9fc9a6',
    },
    {
      d: `M0 ${crest * 1.05}Q${width * 0.3} ${crest * 0.86} ${width * 0.6} ${crest}T${width} ${crest * 0.96}V${height}H0Z`,
      fill: night ? '#87a57c' : PAINT.hill,
    },
  ];
  for (let n = 0; n < 9; n++)
    drawn.push({
      d: circle(
        ((n * 97) % 100) * 0.01 * width,
        crest + ((n * 53) % 100) * 0.01 * (height - crest),
        s * 0.34,
        s * 0.12,
      ),
      fill: night ? '#77966b' : PAINT.hillDark,
      opacity: 0.5,
    });
  return drawn;
}

/**
 * With a timer: the light of the evening on the hill, two sheep that lie down when it is dark,
 * and the owl that comes to the post then. Under the plot, so its tiles stay as clear as by day.
 */
function drawEvening(at: Layout, sun: number | null, night: boolean): readonly Drawn[] {
  const { width, height, crest } = at;
  const dusk = sun === null ? 0 : Math.min(1, Math.max(0, 1 - sun));
  const drawn: Drawn[] = [
    {
      d: `M0 ${crest}H${width}V${height}H0Z`,
      fill: night ? '#1c2560' : '#ff9a4d',
      opacity: night ? 0.42 : at2(dusk * 0.34 * 10) / 10,
    },
    // The shade of the hills behind which the sun goes down wanders over the meadow.
    ...(dusk > 0 && !night
      ? [
          {
            d: `M${width} ${crest}H${at2(width * Math.max(0, 1 - dusk * 1.5))}L${at2(width * (1 - (dusk * 1.08 - 0.28) / 0.72))} ${height}H${width}Z`,
            fill: '#2b2a6b',
            opacity: 0.22,
          },
        ]
      : []),
  ];
  const [post, ...sheep] = restSpots(at, 3);
  if (post) {
    const { x, y, size: s } = post;
    const wood = { fill: 'none', line: '#a9744a' };
    drawn.push(
      { ...wood, d: `M${at2(x)} ${at2(y)}V${at2(y - s * 0.4)}`, width: s * 0.12 },
      {
        ...wood,
        d: `M${at2(x - s * 0.28)} ${at2(y - s * 0.26)}L${at2(x + s * 0.28)} ${at2(y - s * 0.3)}`,
        width: s * 0.07,
      },
    );
    if (night) {
      const top = y - s * 0.4;
      drawn.push(
        { d: circle(x, top - s * 0.22, s * 0.2, s * 0.24), fill: '#9a6b48' },
        { d: circle(x, top - s * 0.17, s * 0.12, s * 0.15), fill: '#f3dcb8' },
        {
          d: `M${at2(x - s * 0.2)} ${at2(top - s * 0.58)}L${at2(x - s * 0.18)} ${at2(top - s * 0.36)}H${at2(x + s * 0.18)}L${at2(x + s * 0.2)} ${at2(top - s * 0.58)}L${at2(x)} ${at2(top - s * 0.48)}Z`,
          fill: '#9a6b48',
        },
      );
      for (const side of [-1, 1])
        drawn.push(
          { d: circle(x + side * s * 0.08, top - s * 0.38, s * 0.085), fill: '#ffd23f' },
          { d: circle(x + side * s * 0.075, top - s * 0.38, s * 0.042), fill: '#1d1530' },
        );
      drawn.push({
        d: `M${at2(x - s * 0.03)} ${at2(top - s * 0.32)}h${at2(s * 0.06)}l${at2(-s * 0.03)} ${at2(s * 0.08)}Z`,
        fill: '#f0a030',
      });
    }
  }
  sheep.forEach(({ x, y, size: s }, nr) => {
    const side = nr ? -1 : 1;
    const low = night ? s * 0.16 : 0;
    const wool = '#fff8ee';
    if (!night)
      drawn.push({
        d: [-0.2, -0.08, 0.12, 0.22]
          .map((leg) => `M${at2(x + leg * s)} ${at2(y - s * 0.24)}V${at2(y)}`)
          .join(''),
        fill: 'none',
        line: '#5a4a55',
        width: s * 0.075,
      });
    for (const [dx, dy, r] of [
      [-0.26, 0.38, 0.17],
      [-0.08, 0.5, 0.19],
      [0.12, 0.48, 0.18],
      [0.04, 0.32, 0.21],
      [-0.16, 0.3, 0.17],
      [0.22, 0.34, 0.15],
    ] as const)
      drawn.push({ d: circle(x + dx * s * side, y - dy * s + low, r * s), fill: wool });
    const [hx, hy] = [x + 0.36 * s * side, y - (night ? 0.2 : 0.42) * s];
    drawn.push(
      { d: circle(hx, hy, s * 0.13, s * 0.15), fill: '#5a4a55' },
      { d: circle(hx, hy - s * 0.12, s * 0.12, s * 0.07), fill: wool },
    );
    for (const eye of [-1, 1])
      drawn.push(
        night
          ? {
              d: `M${at2(hx + eye * s * 0.055 - s * 0.03)} ${at2(hy)}q${at2(s * 0.03)} ${at2(s * 0.03)} ${at2(s * 0.06)} 0`,
              fill: 'none',
              line: '#f3e6ee',
              width: s * 0.02,
            }
          : { d: circle(hx + eye * s * 0.055, hy, s * 0.032), fill: '#ffffff' },
      );
  });
  return drawn;
}

/** The brook down the middle of the plot, or across it. */
function drawBrook(at: Layout, line: 'up' | 'across'): readonly Drawn[] {
  const { cols, rows } = at.grid;
  const band = (half: number, more: number) =>
    path(
      brookBank(line === 'up' ? rows : cols, half, more).map(([side, along]) =>
        line === 'up' ? project(at, side, 0, along) : project(at, along, 0, side),
      ),
    );
  return [
    { d: band(0.17, 0.21), fill: PAINT.sand },
    { d: band(0.115, 0.15), fill: PAINT.water },
  ];
}
/** The old stone wall along the back of the plot. */
function drawWall(at: Layout): readonly Drawn[] {
  const { cols, rows } = at.grid;
  const back = -rows / 2;
  const block = (x: number, wide: number, low: number, high: number): string =>
    path([
      project(at, ...stand(x, back, high)),
      project(at, ...stand(x + wide, back, high)),
      project(at, ...stand(x + wide, back, low)),
      project(at, ...stand(x, back, low)),
    ]);
  const line = { line: '#5f6875', width: Math.max(1, at.scale * 0.03) };
  const drawn: Drawn[] = [{ d: block(-cols / 2 - 0.04, cols + 0.08, 0, 0.38), fill: '#5f6875' }];
  for (let col = 0; col < cols; col++) {
    const x = col - cols / 2;
    drawn.push(
      { ...line, d: block(x, 0.55, 0, 0.19), fill: '#a6afba' },
      { ...line, d: block(x + 0.55, 0.45, 0, 0.19), fill: '#98a2ae' },
      { ...line, d: block(x, 0.3, 0.19, 0.38), fill: '#bcc4ce' },
      { ...line, d: block(x + 0.3, 0.7, 0.19, 0.38), fill: '#a6afba' },
    );
  }
  return drawn;
}

/** Everything on the flat hillside, back to front. */
export function drawHill(frame: PastureFrame, at: Layout): readonly Drawn[] {
  const { grid } = frame;
  const s = at.scale;
  const night = frame.sun !== null && frame.sun <= 0;
  const drawn: Drawn[] = [...drawLand(at, frame.sun ?? 1, night)];
  if (frame.timed) drawn.push(...drawEvening(at, frame.sun, night));

  for (const cell of frame.plot)
    drawn.push(
      { d: square(at, cell, 0.02), fill: PAINT.soilDark },
      { d: square(at, cell, 0.07), fill: PAINT.soil },
    );
  const cut = new Map(frame.halves?.map((half) => [halfCell(half), halfCorner(half)]));
  for (const cell of frame.cells) {
    const corner = cut.get(cell);
    if (corner !== undefined) {
      const { x, z } = cellMiddle(grid, cell);
      drawn.push({
        d: wedge(at, x, z, 1, corner, 0.025),
        fill: PAINT.sod[(colOf(grid, cell) + rowOf(grid, cell)) % 2],
        line: PAINT.edge,
        width: Math.max(1, s * 0.025),
      });
      continue;
    }
    if (frame.mown) {
      drawn.push({ d: square(at, cell, -0.005), fill: PAINT.lawn });
      continue;
    }
    const { x, z } = cellMiddle(grid, cell);
    const odd = (colOf(grid, cell) + rowOf(grid, cell)) % 2;
    drawn.push({
      d: square(at, cell, 0.025),
      fill: PAINT.sod[odd],
      line: PAINT.edge,
      width: Math.max(1, s * 0.025),
    });
    for (const [dx, dz] of [
      [-0.22, -0.1],
      [0.2, 0.05],
      [-0.05, 0.27],
    ]) {
      const p = project(at, x + dx, 0, z + dz);
      drawn.push({
        d: `M${at2(p.x - s * 0.05)} ${at2(p.y - s * 0.08)}L${at2(p.x)} ${at2(p.y)}L${at2(p.x + s * 0.05)} ${at2(p.y - s * 0.08)}`,
        fill: 'none',
        line: PAINT.blade,
        width: Math.max(1, s * 0.025),
      });
    }
  }

  if (frame.brook) drawn.push(...drawBrook(at, frame.brook));
  if (frame.wall) drawn.push(...drawWall(at));

  const wet = frame.things.filter(({ what }) => what === 'pond').map(({ cell }) => cell);
  if (wet.length) {
    const { wide, high } = boxOf(grid, wet);
    const first = Math.min(...wet);
    drawn.push(
      { d: square(at, first, 0.04, wide, high), fill: PAINT.sand },
      {
        d: square(at, first, 0.13, wide, high),
        fill: PAINT.water,
        line: '#2b7fb0',
        width: Math.max(1, s * 0.03),
      },
    );
  }

  // What stands up: things and fences, further back first.
  const standing: { z: number; drawn: readonly Drawn[] }[] = [];
  for (const { what, cell } of frame.things) {
    if (what === 'pond') continue;
    const { x, z } = cellMiddle(grid, cell);
    const p = project(at, x, 0, z);
    standing.push({
      z,
      drawn:
        what === 'rock'
          ? [
              {
                d: circle(p.x, p.y - s * 0.12, s * 0.34, s * 0.27),
                fill: '#a6afba',
                line: '#5f6875',
                width: 1.5,
              },
              { d: circle(p.x - s * 0.05, p.y - s * 0.3, s * 0.18, s * 0.08), fill: '#7cb65a' },
            ]
          : [
              {
                d: `M${at2(p.x)} ${at2(p.y + s * 0.15)}V${at2(p.y - s * 0.4)}`,
                fill: 'none',
                line: '#8a5e3b',
                width: s * 0.14,
              },
              {
                d: circle(p.x, p.y - s * 0.62, s * 0.42, s * 0.36),
                fill: '#4fa95a',
                line: '#2f7a35',
                width: 1.5,
              },
            ],
    });
  }
  if (frame.fun)
    for (const half of frame.halves ?? [])
      standing.push({
        z: cellMiddle(grid, halfCell(half)).z,
        drawn: slant(at, grid, half),
      });
  for (const edge of frame.fence)
    standing.push({ z: worldZ(grid, placeOfEdge(grid, edge).z), drawn: panel(at, grid, edge) });
  if (frame.pegs)
    for (const { x, z } of pegsOf(grid, frame.cells)) {
      const p = project(at, x, 0, z);
      standing.push({
        z: z - 0.01,
        drawn: [
          { d: circle(p.x, p.y, s * 0.07), fill: '#fff4d8', line: PAINT.woodEdge, width: 1.5 },
        ],
      });
    }
  standing.sort((a, b) => a.z - b.z);
  drawn.push(...standing.flatMap((one) => one.drawn));

  for (const cell of frame.cloud) {
    const { x, z } = cellMiddle(grid, cell);
    const p = project(at, x, 0, z);
    drawn.push(
      { d: circle(p.x - s * 0.24, p.y, s * 0.34), fill: '#ffffff' },
      { d: circle(p.x + s * 0.24, p.y - s * 0.06, s * 0.38), fill: '#ffffff' },
      { d: circle(p.x, p.y + s * 0.18, s * 0.36, s * 0.28), fill: '#f1f7ff' },
    );
  }
  return drawn;
}

/** Where the flat dragon is: beside the plot, or in its new home. */
export function dragonBox(frame: PastureFrame, at: Layout): { x: number; y: number; size: number } {
  const { fun } = frame;
  if (!fun) return { x: at.dragon.x, y: at.dragon.y - at.dragon.size * 0.5, size: at.dragon.size };
  const cells = fun.play === 'nap' ? fun.cells : fun.cells.slice(0, 1);
  const spots = cells.map((cell) => cellMiddle(frame.grid, cell));
  const mid = (key: 'x' | 'z') => spots.reduce((sum, spot) => sum + spot[key], 0) / spots.length;
  const p = project(at, mid('x'), 0, mid('z'));
  const size = at.scale * (fun.play === 'nap' ? 1.35 : 0.95);
  return { x: p.x, y: p.y - size * 0.16, size };
}

/**
 * The flat hillside: what the "how to play" films show, and the whole game on a device without
 * WebGL. It draws the same frame with the same projection as the 3D world.
 */
@Component({
  selector: 'app-pasture-scene',
  imports: [DragonFace],
  template: `<svg
      [attr.viewBox]="'0 0 ' + at().width + ' ' + at().height"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      @for (shape of shapes(); track $index) {
        <path
          [attr.d]="shape.d"
          [attr.fill]="shape.fill"
          [attr.stroke]="shape.line"
          [attr.stroke-width]="shape.width"
          [attr.opacity]="shape.opacity"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      }
    </svg>
    @if (frame().dragon; as dragon) {
      <ui-dragon-face
        [attr.data-mood]="frame().mood"
        [class.asleep]="asleep()"
        [colors]="dragon.who"
        [form]="dragon.stage"
        [style.width.px]="box().size"
        [style.height.px]="box().size"
        [style.left.px]="box().x"
        [style.top.px]="box().y"
      />
      @if (asleep()) {
        <span
          class="zs"
          aria-hidden="true"
          [style.left.px]="box().x + box().size * 0.4"
          [style.top.px]="box().y - box().size * 0.35"
          [style.font-size.px]="box().size * 0.2"
          >z<b>Z</b></span
        >
      }
    }`,
  styles: `
    :host {
      position: relative;
      display: block;
      height: 100%;
      overflow: hidden;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    ui-dragon-face {
      position: absolute;
      translate: -50% -50%;
    }
    /* Beside its bare plot it has nodded off in the dark. */
    ui-dragon-face.asleep {
      rotate: 12deg;
      scale: 1 0.9;
    }
    .zs {
      position: absolute;
      color: #eaf0ff;
      font-weight: 800;
      line-height: 1;
    }
    .zs b {
      display: inline-block;
      font-size: 1.4em;
      translate: 0 -0.5em;
    }
    @media (prefers-reduced-motion: no-preference) {
      ui-dragon-face {
        transition:
          left 0.6s ease-in-out,
          top 0.6s cubic-bezier(0.4, -0.7, 0.6, 1);
      }
      ui-dragon-face.asleep {
        animation: breathe 3.2s ease-in-out infinite alternate;
      }
      .zs {
        animation: float 2.6s ease-in-out infinite alternate;
      }
      ui-dragon-face[data-mood='oops'] {
        animation: no 0.7s ease-in-out;
      }
    }
    @keyframes breathe {
      to {
        scale: 1.03 0.94;
      }
    }
    @keyframes float {
      to {
        transform: translateY(-0.4em);
      }
    }
    @keyframes no {
      20%,
      60% {
        rotate: -9deg;
      }
      40%,
      80% {
        rotate: 9deg;
      }
    }
    :host-context(.calm-motion) ui-dragon-face {
      transition: none;
      animation: none;
    }
    :host-context(.calm-motion) .zs {
      animation: none;
    }
  `,
})
export class PastureScene {
  readonly frame = input.required<PastureFrame>();
  readonly width = input(0);
  readonly height = input(0);
  protected readonly at = computed(() =>
    layoutFor(this.width(), this.height(), this.frame().grid, this.frame().timed),
  );
  protected readonly shapes = computed(() => drawHill(this.frame(), this.at()));
  protected readonly asleep = computed(() => {
    const { sun, fun, mood } = this.frame();
    return sun !== null && sun <= 0 && !fun && mood !== 'oops';
  });
  protected readonly box = computed(() => dragonBox(this.frame(), this.at()));
}
