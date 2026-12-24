/**
 * The solids of the Glass Workshop, as plain geometry: the six of the school book (cube, cuboid,
 * pyramid, cylinder, cone, sphere) and the flat shapes they are sorted from. Nothing here knows
 * about Angular, Three.js or the screen.
 *
 * What the game may ask is limited on purpose. How many faces, edges and corners a cylinder or a
 * cone has, and whether a cone's tip is a corner, is taught differently from school to school. So
 * only the cube, the cuboids and the pyramid have countable parts (`body`), and a round solid
 * only answers what nobody disputes: whether it rolls, and which flat faces it has.
 */

export type V3 = readonly [x: number, y: number, z: number];

/** Two cuboids: one with square ends, which leaves a square print too, and one without. */
export type SolidId = 'cube' | 'bar' | 'brick' | 'pyramid' | 'cylinder' | 'cone' | 'sphere';
export type FlatId = 'square' | 'rectangle' | 'triangle' | 'circle';
export type ThingId = SolidId | FlatId;
/** What a thing is called. */
export type ThingName = 'cube' | 'cuboid' | 'pyramid' | 'cylinder' | 'cone' | 'sphere' | FlatId;
export type PartKind = 'corner' | 'edge' | 'face';
export const PART_KINDS: readonly PartKind[] = ['corner', 'edge', 'face'];

/** A solid with flat faces only. Faces list their corners counter-clockwise, seen from outside. */
export interface Body {
  readonly corners: readonly V3[];
  readonly edges: readonly (readonly [number, number])[];
  readonly faces: readonly (readonly number[])[];
}

/** The outline a flat face leaves on paper, with its real size. */
export interface Print {
  readonly shape: FlatId;
  readonly w: number;
  readonly h: number;
}

/** A flat face of a solid: what it prints, and which way it looks. */
export interface FlatFace {
  readonly print: Print;
  readonly normal: V3;
}

/** A round solid stands on the y axis; its flat faces are discs across it. */
export interface Round {
  readonly kind: 'cylinder' | 'cone' | 'sphere';
  readonly r: number;
  readonly h: number;
}

export interface Solid {
  readonly id: SolidId;
  readonly name: ThingName;
  readonly body: Body | null;
  readonly round: Round | null;
  /** It rolls when it lies on its side. */
  readonly rolls: boolean;
  readonly flatFaces: readonly FlatFace[];
  /** From the middle to the farthest point. */
  readonly reach: number;
}

// ---- Building the solids ------------------------------------------------------------------------

function boxBody(w: number, h: number, d: number): Body {
  const corners: V3[] = [];
  for (const y of [-h / 2, h / 2])
    for (const [x, z] of [
      [-w / 2, d / 2],
      [w / 2, d / 2],
      [w / 2, -d / 2],
      [-w / 2, -d / 2],
    ] as const)
      corners.push([x, y, z]);
  return withEdges(corners, [
    [0, 1, 5, 4],
    [1, 2, 6, 5],
    [2, 3, 7, 6],
    [3, 0, 4, 7],
    [4, 5, 6, 7],
    [3, 2, 1, 0],
  ]);
}

/** A pyramid on a square, its middle halfway up. */
function pyramidBody(a: number, h: number): Body {
  const [x, y] = [a / 2, -h / 2];
  return withEdges(
    [
      [-x, y, x],
      [x, y, x],
      [x, y, -x],
      [-x, y, -x],
      [0, h / 2, 0],
    ],
    [
      [0, 1, 4],
      [1, 2, 4],
      [2, 3, 4],
      [3, 0, 4],
      [3, 2, 1, 0],
    ],
  );
}

/** The edges are where two faces meet, so they are read off the faces and never listed twice. */
function withEdges(corners: readonly V3[], faces: readonly (readonly number[])[]): Body {
  const seen = new Set<string>();
  const edges: (readonly [number, number])[] = [];
  for (const face of faces)
    face.forEach((from, index) => {
      const to = face[(index + 1) % face.length]!;
      const pair = [Math.min(from, to), Math.max(from, to)] as const;
      if (seen.has(pair.join())) return;
      seen.add(pair.join());
      edges.push(pair);
    });
  return { corners, edges, faces };
}

const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const length = (a: V3) => Math.hypot(...a);

export function faceNormal(body: Body, face: number): V3 {
  const [a, b, c] = body.faces[face]!.map((corner) => body.corners[corner]!) as [V3, V3, V3];
  const n = cross(minus(b, a), minus(c, a));
  const size = length(n);
  return [n[0] / size, n[1] / size, n[2] / size];
}

export function middle(points: readonly V3[]): V3 {
  const sum = points.reduce<V3>((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0]);
  return [sum[0] / points.length, sum[1] / points.length, sum[2] / points.length];
}

/** What a face of a body prints: read off its real sides, so a print can never lie. */
function facePrint(body: Body, face: number): Print {
  const points = body.faces[face]!.map((corner) => body.corners[corner]!);
  const side = (i: number) => length(minus(points[(i + 1) % points.length]!, points[i]!));
  if (points.length === 3) {
    // The side it stands on comes first; the two others are equally long.
    const base = side(0);
    return { shape: 'triangle', w: base, h: Math.sqrt(side(1) ** 2 - (base / 2) ** 2) };
  }
  const [w, h] = [side(0), side(1)];
  if (Math.abs(w - h) < 1e-6) return { shape: 'square', w, h };
  return { shape: 'rectangle', w: Math.max(w, h), h: Math.min(w, h) };
}

function solidOf(id: SolidId, name: ThingName, body: Body): Solid {
  return {
    id,
    name,
    body,
    round: null,
    rolls: false,
    flatFaces: body.faces.map((_, face) => ({
      print: facePrint(body, face),
      normal: faceNormal(body, face),
    })),
    reach: Math.max(...body.corners.map(length)),
  };
}

function roundOf(kind: Round['kind'], r: number, h: number): Solid {
  const disc: Print = { shape: 'circle', w: 2 * r, h: 2 * r };
  const bottom: FlatFace = { print: disc, normal: [0, -1, 0] };
  const top: FlatFace = { print: disc, normal: [0, 1, 0] };
  return {
    id: kind,
    name: kind,
    body: null,
    round: { kind, r, h },
    rolls: true,
    flatFaces: kind === 'sphere' ? [] : kind === 'cone' ? [bottom] : [top, bottom],
    reach: kind === 'sphere' ? r : Math.hypot(r, h / 2),
  };
}

/**
 * All faces that look alike are alike: every square is 1 by 1 and every circle 1 across, so a
 * print never fits "almost".
 */
export const SOLIDS: Readonly<Record<SolidId, Solid>> = {
  cube: solidOf('cube', 'cube', boxBody(1, 1, 1)),
  bar: solidOf('bar', 'cuboid', boxBody(1.65, 1, 1)),
  brick: solidOf('brick', 'cuboid', boxBody(1.6, 0.75, 1.15)),
  pyramid: solidOf('pyramid', 'pyramid', pyramidBody(1, 0.95)),
  cylinder: roundOf('cylinder', 0.5, 1.15),
  cone: roundOf('cone', 0.5, 1.15),
  sphere: roundOf('sphere', 0.55, 1.1),
};
export const SOLID_IDS = Object.keys(SOLIDS) as readonly SolidId[];

/** The flat shapes, as corners in their own plane; the circle has none. */
export const FLATS: Readonly<Record<FlatId, Print>> = {
  square: { shape: 'square', w: 1.05, h: 1.05 },
  rectangle: { shape: 'rectangle', w: 1.5, h: 0.85 },
  triangle: { shape: 'triangle', w: 1.25, h: 1.05 },
  circle: { shape: 'circle', w: 1.15, h: 1.15 },
};
export const FLAT_IDS = Object.keys(FLATS) as readonly FlatId[];

export const isSolid = (id: ThingId): id is SolidId => id in SOLIDS;
export const nameOf = (id: ThingId): ThingName => (isSolid(id) ? SOLIDS[id].name : id);
/** Half the widest a thing gets, so it stays in its frame whichever way it turns. */
export const reachOf = (id: ThingId): number =>
  isSolid(id) ? SOLIDS[id].reach : Math.hypot(FLATS[id].w, FLATS[id].h) / 2;

/** How many corners, edges or faces a solid has; null for the round ones, which are not asked. */
export function partCount(id: SolidId, kind: PartKind): number | null {
  const body = SOLIDS[id].body;
  if (!body) return null;
  return { corner: body.corners, edge: body.edges, face: body.faces }[kind].length;
}

/** Whether all edges are equally long: only asked of solids that have countable edges. */
export function edgesAlike(id: SolidId): boolean | null {
  const body = SOLIDS[id].body;
  if (!body) return null;
  const sizes = body.edges.map(([a, b]) => length(minus(body.corners[a]!, body.corners[b]!)));
  return Math.max(...sizes) - Math.min(...sizes) < 1e-6;
}

export const samePrint = (a: Print, b: Print) =>
  a.shape === b.shape && Math.abs(a.w - b.w) < 1e-6 && Math.abs(a.h - b.h) < 1e-6;

/** Whether one of the solid's flat faces is exactly this print. */
export const fitsPrint = (id: SolidId, print: Print): boolean =>
  SOLIDS[id].flatFaces.some((face) => samePrint(face.print, print));

/** The face a solid shows for a print: the one that fits, else the one most like it. */
export function faceFor(id: SolidId, print: Print) {
  const faces = SOLIDS[id].flatFaces;
  return (
    faces.find((face) => samePrint(face.print, print)) ??
    faces.find((face) => face.print.shape === print.shape) ??
    [...faces].sort((a, b) => b.print.w * b.print.h - a.print.w * a.print.h)[0] ??
    null
  );
}

/** The different prints a solid can leave. */
export function printsOf(id: SolidId): readonly Print[] {
  const prints: Print[] = [];
  for (const { print } of SOLIDS[id].flatFaces)
    if (!prints.some((known) => samePrint(known, print))) prints.push(print);
  return prints;
}

/** How many of its flat faces have a shape. */
export const facesShaped = (id: SolidId, shape: FlatId): number =>
  SOLIDS[id].flatFaces.filter((face) => face.print.shape === shape).length;

/** A print's outline round its middle, y up; a circle as a polygon of many short sides. */
export function printPoints(print: Print, round = 40): readonly (readonly [number, number])[] {
  const [w, h] = [print.w / 2, print.h / 2];
  if (print.shape === 'circle')
    return Array.from({ length: round }, (_, i) => {
      const angle = (i / round) * Math.PI * 2;
      return [Math.cos(angle) * w, Math.sin(angle) * h] as const;
    });
  if (print.shape === 'triangle')
    return [
      [-w, -h],
      [w, -h],
      [0, h],
    ];
  return [
    [-w, -h],
    [w, -h],
    [w, h],
    [-w, h],
  ];
}
