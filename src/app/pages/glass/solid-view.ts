import {
  type Body,
  faceNormal,
  FLATS,
  isSolid,
  middle,
  type PartKind,
  type Print,
  printPoints,
  reachOf,
  SOLIDS,
  type SolidId,
  type ThingId,
  type V3,
} from './solid-shapes';

/**
 * How a solid shows on the screen. The 3D world, the flat scene and the buttons over them all
 * use this one projection, so a finger on a corner is a finger on that corner at every screen
 * size.
 *
 * Everything is placed in pixels of the stage. A thing has a middle, a size (pixels per unit) and
 * a turn: `yaw` round its upright axis, then `pitch`, which tips its top towards the child. The
 * eye sits straight in front of the point `lens.x`, `lens.y`, `lens.far` pixels away.
 */
export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Rect extends Point {
  readonly width: number;
  readonly height: number;
}
export interface Lens extends Point {
  readonly far: number;
}
export interface Turn {
  readonly yaw: number;
  readonly pitch: number;
}
export interface Placed extends Point, Turn {
  readonly size: number;
}

export const DEG = Math.PI / 180;
/** The camera's upright field of view while solids are on the bench. */
export const SOLID_FOV = 20;
/** The eye is this many stage heights away. */
const FAR = 1 / (2 * Math.tan((SOLID_FOV / 2) * DEG));

/**
 * The turns a solid rests in: a quarter turn at a time, seen a little from above or from below.
 * At these angles every part in view has room for a fingertip (`solid-view.spec.ts` measures
 * it), and the eight of them together show every part.
 */
export const REST = { yaw: 42 * DEG, pitch: 28 * DEG } as const;
export function restTurn(quarter: number, below: boolean): Turn {
  return { yaw: REST.yaw + quarter * 90 * DEG, pitch: below ? -REST.pitch : REST.pitch };
}
/** The rest nearest to where a finger let go. */
export function nearestRest(turn: Turn): { quarter: number; below: boolean } {
  return { quarter: Math.round((turn.yaw - REST.yaw) / (90 * DEG)), below: turn.pitch < 0 };
}

export function turnPoint([x, y, z]: V3, { yaw, pitch }: Turn): V3 {
  const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
  const across = x * cy + z * sy;
  const deep = z * cy - x * sy;
  return [across, y * cp - deep * sp, y * sp + deep * cp];
}

/** A point of a placed thing on the screen. */
export function project(lens: Lens, at: Placed, point: V3): Point {
  const [x, y, z] = turnPoint(point, at);
  const near = lens.far / (lens.far - z * at.size);
  return {
    x: lens.x + (at.x - lens.x + x * at.size) * near,
    y: lens.y + (at.y - lens.y - y * at.size) * near,
  };
}

/** Whether a flat face with this normal, through this point, looks at the child. */
export function facesChild(lens: Lens, at: Placed, point: V3, normal: V3): boolean {
  const p = turnPoint(point, at);
  const n = turnPoint(normal, at);
  const eye = [
    lens.x - at.x - p[0] * at.size,
    at.y - lens.y - p[1] * at.size,
    lens.far - p[2] * at.size,
  ] as const;
  return n[0] * eye[0] + n[1] * eye[1] + n[2] * eye[2] > 0;
}

/** The turn that shows a flat face straight on, so it can be held against its print. */
export function turnToFace(normal: V3): Turn {
  const flat = Math.hypot(normal[0], normal[2]);
  return {
    yaw: flat < 1e-6 ? 0 : -Math.atan2(normal[0], normal[2]),
    pitch: Math.atan2(normal[1], flat),
  };
}

// ---- The parts of a solid -----------------------------------------------------------------------

/** A corner, edge or face as it shows now. */
export interface PartSpot {
  readonly index: number;
  /** Where a finger goes. */
  readonly at: Point;
  /** The part itself: one point, the two ends of an edge, or the outline of a face. */
  readonly shape: readonly Point[];
  readonly inView: boolean;
}

/** Where along an edge a finger may go, and how evenly the edges in view share the room. */
const GRIPS = [0.5, 0.36, 0.64, 0.24, 0.76] as const;
const along = (a: V3, b: V3, share: number): V3 => [
  a[0] + (b[0] - a[0]) * share,
  a[1] + (b[1] - a[1]) * share,
  a[2] + (b[2] - a[2]) * share,
];

/**
 * Where each edge is held, as a share of its length. The middle is best, but the middles of
 * edges that meet can lie closer than two fingertips on a phone. So every edge in view moves
 * along itself until its nearest neighbour is as far off as it can be.
 */
export function edgeGrips(lens: Lens, at: Placed, id: SolidId): readonly number[] {
  const body = SOLIDS[id].body;
  if (!body) return [];
  const front = facesInView(lens, at, body);
  const inView = body.edges.map((edge) =>
    body.faces.some((face, index) => front[index] && edge.every((c) => face.includes(c))),
  );
  const spots = body.edges.map(([a, b]) =>
    GRIPS.map((share) => project(lens, at, along(body.corners[a]!, body.corners[b]!, share))),
  );
  const held = body.edges.map(() => 0);
  const room = (edge: number, grip: number) => {
    const here = spots[edge]![grip]!;
    let near = Infinity;
    spots.forEach((other, index) => {
      if (index === edge || !inView[index]) return;
      const there = other[held[index]!]!;
      near = Math.min(near, Math.max(Math.abs(here.x - there.x), Math.abs(here.y - there.y)));
    });
    return near;
  };
  for (let pass = 0; pass < 4; pass++)
    body.edges.forEach((_, edge) => {
      if (!inView[edge]) return;
      for (let grip = 0; grip < GRIPS.length; grip++)
        if (room(edge, grip) > room(edge, held[edge]!) + 0.5) held[edge] = grip;
    });
  return held.map((grip) => GRIPS[grip]!);
}

export function facesInView(lens: Lens, at: Placed, body: Body): readonly boolean[] {
  return body.faces.map((face, index) =>
    facesChild(lens, at, body.corners[face[0]!]!, faceNormal(body, index)),
  );
}

/** Every part of one kind: where it is, and whether it is on the side the child sees. */
export function partSpots(
  lens: Lens,
  at: Placed,
  id: SolidId,
  kind: PartKind,
  grips?: readonly number[],
): readonly PartSpot[] {
  const body = SOLIDS[id].body;
  if (!body) return [];
  const show = (point: V3) => project(lens, at, point);
  const front = facesInView(lens, at, body);
  const touches = (...corners: number[]) =>
    body.faces.some((face, index) => front[index] && corners.every((c) => face.includes(c)));
  if (kind === 'corner')
    return body.corners.map((corner, index) => ({
      index,
      at: show(corner),
      shape: [show(corner)],
      inView: touches(index),
    }));
  if (kind === 'edge')
    return body.edges.map((edge, index) => ({
      index,
      at: show(along(body.corners[edge[0]]!, body.corners[edge[1]]!, grips?.[index] ?? 0.5)),
      shape: edge.map((corner) => show(body.corners[corner]!)),
      inView: touches(...edge),
    }));
  return body.faces.map((face, index) => ({
    index,
    at: show(middle(face.map((corner) => body.corners[corner]!))),
    shape: face.map((corner) => show(body.corners[corner]!)),
    inView: front[index]!,
  }));
}

function toSegment(p: Point, a: Point, b: Point): number {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const share = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1);
  const t = Math.max(0, Math.min(1, share));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
function inside(p: Point, polygon: readonly Point[]): boolean {
  let odd = false;
  polygon.forEach((a, index) => {
    const b = polygon[(index + 1) % polygon.length]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x)
      odd = !odd;
  });
  return odd;
}

/** How far a finger may be off a corner or an edge and still mean it. */
const NEAR: Readonly<Record<PartKind, number>> = { corner: 34, edge: 24, face: 0 };

/**
 * What a finger on the solid means. The part that is asked for wins whenever it is close; a tap
 * well away from one is the other part it landed on, and beside the solid it is nothing.
 */
export function partUnder(
  lens: Lens,
  at: Placed,
  id: SolidId,
  asked: PartKind,
  finger: Point,
): { readonly kind: PartKind; readonly index: number } | null {
  const closest = (kind: PartKind, slack: number) => {
    let best: { index: number; off: number } | null = null;
    for (const spot of partSpots(lens, at, id, kind)) {
      if (!spot.inView) continue;
      const off =
        kind === 'face'
          ? inside(finger, spot.shape)
            ? 0
            : Infinity
          : kind === 'edge'
            ? toSegment(finger, spot.shape[0]!, spot.shape[1]!)
            : Math.hypot(finger.x - spot.at.x, finger.y - spot.at.y);
      if (off <= slack && (!best || off < best.off)) best = { index: spot.index, off };
    }
    return best && { kind, index: best.index };
  };
  return (
    closest(asked, NEAR[asked]) ??
    closest('corner', 16) ??
    closest('edge', 12) ??
    closest('face', 0)
  );
}

// ---- Drawing a thing flat -----------------------------------------------------------------------

/** One stroke of the flat picture, back to front. */
export interface Stroke {
  readonly kind: 'back' | 'front' | 'curved' | 'hidden' | 'line' | 'flat';
  /** The face or edge it draws, for lighting it up. */
  readonly part?: { readonly kind: PartKind; readonly index: number };
  readonly points: readonly Point[];
  readonly closed: boolean;
}

/** The outline round a cloud of points (Andrew's monotone chain). */
export function hull(points: readonly Point[]): readonly Point[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const turn = (o: Point, a: Point, b: Point) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const half = (list: readonly Point[]) => {
    const line: Point[] = [];
    for (const point of list) {
      while (line.length > 1 && turn(line.at(-2)!, line.at(-1)!, point) <= 0) line.pop();
      line.push(point);
    }
    return line.slice(0, -1);
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

const ring = (r: number, y: number, steps = 40): readonly V3[] =>
  Array.from({ length: steps }, (_, i) => {
    const angle = (i / steps) * Math.PI * 2;
    return [Math.cos(angle) * r, y, Math.sin(angle) * r] as const;
  });

export function strokesOf(lens: Lens, at: Placed, id: ThingId): readonly Stroke[] {
  const show = (points: readonly V3[]) => points.map((point) => project(lens, at, point));
  if (!isSolid(id))
    return [
      {
        kind: 'flat',
        closed: true,
        points: show(printPoints(FLATS[id]).map(([x, y]) => [x, y, 0] as const)),
      },
    ];
  const { body, round } = SOLIDS[id];
  if (body) {
    const front = facesInView(lens, at, body);
    const faces = body.faces.map((face, index): Stroke & { front: boolean } => ({
      front: front[index]!,
      kind: front[index] ? 'front' : 'back',
      part: { kind: 'face', index },
      closed: true,
      points: show(face.map((corner) => body.corners[corner]!)),
    }));
    const edges = partSpots(lens, at, id, 'edge').map((spot): Stroke => ({
      kind: spot.inView ? 'line' : 'hidden',
      part: { kind: 'edge', index: spot.index },
      closed: false,
      points: spot.shape,
    }));
    return [
      ...faces.filter((face) => !face.front),
      ...edges.filter((edge) => edge.kind === 'hidden'),
      ...faces.filter((face) => face.front),
      ...edges.filter((edge) => edge.kind === 'line'),
    ];
  }
  const { kind, r, h } = round!;
  if (kind === 'sphere') {
    // Seen from anywhere it is a disc; the tilt of the eye only makes it a hair bigger.
    const middleAt = project(lens, at, [0, 0, 0]);
    const wide = (r * at.size * lens.far) / Math.sqrt(lens.far ** 2 - (r * at.size) ** 2);
    const points = ring(wide, 0).map(([x, , z]) => ({ x: middleAt.x + x, y: middleAt.y + z }));
    // Its equator, dashed at the back, as school books draw it: that is what tells it from a circle.
    const equator = ring(r, 0, 48);
    const deep = equator.map((point) => turnPoint(point, at)[2]);
    const start = deep.findIndex((z, i) => z >= 0 && deep.at(i - 1)! < 0);
    const round = [...equator.slice(start), ...equator.slice(0, start)];
    return [
      { kind: 'curved', closed: true, points },
      { kind: 'hidden', closed: false, points: show([...round.slice(23), round[0]!]) },
      { kind: 'line', closed: false, points: show(round.slice(0, 25)) },
    ];
  }
  const bottom = ring(r, -h / 2);
  const top: readonly V3[] = kind === 'cone' ? [[0, h / 2, 0]] : ring(r, h / 2);
  const sees = (y: number, up: number) => facesChild(lens, at, [0, y, 0], [0, up, 0]);
  const discs: Stroke[] = [];
  if (sees(-h / 2, -1)) discs.push({ kind: 'front', closed: true, points: show(bottom) });
  else discs.push({ kind: 'hidden', closed: true, points: show(bottom) });
  if (kind === 'cylinder' && sees(h / 2, 1))
    discs.push({ kind: 'front', closed: true, points: show(top) });
  return [
    { kind: 'curved', closed: true, points: hull([...show(bottom), ...show(top)]) },
    ...discs,
  ];
}

export function pathOf(points: readonly Point[], closed = true): string {
  const line = points.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
  return `M${line}${closed ? 'Z' : ''}`;
}

/** A print's outline round a middle on the screen. */
export const printPath = (print: Print, at: Point, size: number): string =>
  pathOf(printPoints(print).map(([x, y]) => ({ x: at.x + x * size, y: at.y - y * size })));

// ---- Where things stand on the stage ------------------------------------------------------------

export const DEFAULT_SIZE = { width: 640, height: 460 } as const;
/** The eye looks at one point of the stage, from the same distance in every scene. */
export const lensAt = (at: Point, height: number): Lens => ({
  x: at.x,
  y: at.y,
  far: FAR * (height || DEFAULT_SIZE.height),
});

/** A solid on its own in the middle, as big as it can turn without leaving the stage. */
export function soloLayout(width: number, height: number, id: ThingId, room = 1, top = 0) {
  const [w, h] = [width || DEFAULT_SIZE.width, height || DEFAULT_SIZE.height];
  const reach = Math.min(w * 0.44, (h - top) * 0.47, 250) * room;
  const at = { x: w / 2, y: top + (h - top) * 0.5 };
  return { width: w, height: h, lens: lensAt(at, h), at, size: reach / reachOf(id) };
}

/** The parts in view at a rest, whatever the stage's size: what a child can see and tap. */
export function solidParts(
  id: SolidId,
  kind: PartKind,
  { quarter, below }: { readonly quarter: number; readonly below: boolean },
): readonly number[] {
  const { lens, at, size } = soloLayout(0, 0, id);
  return partSpots(lens, { ...at, size, ...restTurn(quarter, below) }, id, kind)
    .filter((spot) => spot.inView)
    .map((spot) => spot.index);
}

/** The thing to sort, in the free room over the crates. */
export function sortLayout(width: number, height: number, id: ThingId, top = 0) {
  const [w, h] = [width || DEFAULT_SIZE.width, height || DEFAULT_SIZE.height];
  const crates = Math.max(84, Math.min(140, h * 0.34));
  const free = h - crates - top;
  const at = { x: w / 2, y: top + free * 0.52 };
  const size = Math.min(w * 0.3, free * 0.43, 190) / reachOf(id);
  return { width: w, height: h, lens: lensAt(at, h), at, size, crates };
}

/** Things on the shelf are seen from a little above, turned so that two sides show. */
export const SHELF_TURN: Turn = { yaw: 30 * DEG, pitch: 20 * DEG };

export interface ShelfLayout {
  readonly width: number;
  readonly height: number;
  readonly lens: Lens;
  /** The left and the right place above the shelf: the print or the cloth, and the solid held up. */
  readonly left: Point & { readonly room: number };
  readonly right: Point & { readonly room: number };
  /** One cell per solid on the shelf, its name under it. */
  readonly cells: readonly (Rect & { readonly middle: Point; readonly size: number })[];
  /** Where the solids stand, and pixels per unit down there. */
  readonly board: { readonly y: number; readonly size: number };
}

/** `inset` is what the time track takes off the top. */
export function shelfLayout(
  width: number,
  height: number,
  ids: readonly SolidId[],
  inset = 0,
): ShelfLayout {
  const [w, h] = [width || DEFAULT_SIZE.width, height || DEFAULT_SIZE.height];
  const pad = Math.max(6, Math.min(18, w * 0.02));
  const cell = Math.min((w - 2 * pad) / ids.length, 180);
  const name = h < 300 ? 20 : 26;
  const tall = Math.min(h * 0.44, cell * 1.12 + name, 190);
  const top = h - pad - tall;
  // All in one scale, so their faces can be compared; the longest one must fit its cell.
  const widest = Math.max(...ids.map((id) => reachOf(id)));
  const size = Math.min((cell * 0.96) / (2 * widest), (tall - name - 10) / 1.75);
  const board = h - pad - name - 8;
  const start = (w - cell * ids.length) / 2;
  const free = top - pad - inset;
  const room = Math.min(free * 0.94, w * 0.4, 300);
  const spot = (share: number) => ({ x: w * share, y: inset + pad + free / 2, room });
  const gap = Math.min(0.24, (room * 0.62) / w);
  return {
    width: w,
    height: h,
    lens: lensAt({ x: w / 2, y: h * 0.42 }, h),
    left: spot(0.5 - gap),
    right: spot(0.5 + gap),
    cells: ids.map((id, index) => {
      const x = start + cell * index;
      return {
        x,
        y: top,
        width: cell,
        height: tall,
        middle: { x: x + cell / 2, y: board - standing(id) * size },
        size,
      };
    }),
    board: { y: board, size },
  };
}

/** How far a thing's middle is above its lowest point, in units, as the shelf shows it. */
export function standing(id: SolidId): number {
  const { body, round } = SOLIDS[id];
  if (body) return -Math.min(...body.corners.map((corner) => turnPoint(corner, SHELF_TURN)[1]));
  if (round!.kind === 'sphere') return round!.r;
  return (round!.h / 2) * Math.cos(SHELF_TURN.pitch) + round!.r * Math.sin(SHELF_TURN.pitch);
}
