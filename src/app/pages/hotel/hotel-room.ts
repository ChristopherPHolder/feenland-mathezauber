/**
 * A room of the hotel: three pieces of furniture in a row on the floor with gaps between them, and a
 * shelf on the wall. A letter says where something belongs with a `Claim`; a `Spot` is a place where
 * something can lie. One claim may be true of more than one spot: "next to the bed" has two sides.
 */
export const FLOOR_PIECES = ['bed', 'table', 'chair', 'chest', 'tub', 'wardrobe'] as const;
/** The sofa stands only where a letter asks for it: it has places of its own. */
export type FloorPiece = (typeof FLOOR_PIECES)[number] | 'sofa';
export type Piece = FloorPiece | 'shelf';
export type Rel = 'on' | 'under' | 'in' | 'behind' | 'before';
/** What can be done with each of them. */
export const RELS: Readonly<Record<Piece, readonly Rel[]>> = {
  bed: ['on', 'under'],
  table: ['on', 'under'],
  chair: ['on', 'under'],
  chest: ['in'],
  tub: ['in'],
  wardrobe: ['on', 'in'],
  shelf: ['on'],
  sofa: ['on', 'behind', 'before'],
};
export interface Room {
  /** From the left. */
  readonly floor: readonly FloorPiece[];
}
/** On, under or in a piece, or one of the gaps on the floor, numbered from the left. */
export type Spot = `${Rel} ${Piece}` | `gap ${number}`;
/** So many things have room in one place. */
export const MOST = 3;

export type Claim =
  | { readonly rel: Rel; readonly piece: Piece }
  | { readonly rel: 'beside' | 'left' | 'right'; readonly piece: FloorPiece }
  | { readonly rel: 'between'; readonly piece: FloorPiece; readonly other: FloorPiece };
export type ClaimRel = Claim['rel'];
const REL: readonly ClaimRel[] = ['on', 'under', 'in', 'behind', 'before'];
export const isRel = (rel: ClaimRel): rel is Rel => REL.includes(rel);
export const sameClaim = (a: Claim, b: Claim): boolean => claimKey(a) === claimKey(b);
export const claimKey = (claim: Claim): string =>
  claim.rel === 'between'
    ? `between ${[claim.piece, claim.other].sort().join(' ')}`
    : `${claim.rel} ${claim.piece}`;

/** How many ways there are to use a piece. */
export const hasRel = (piece: Piece): number => RELS[piece].length;
export const piecesOf = ({ floor }: Room): readonly Piece[] => [...floor, 'shelf'];
export const spotsOf = (room: Room): readonly Spot[] => [
  ...piecesOf(room).flatMap((piece) => RELS[piece].map((rel): Spot => `${rel} ${piece}`)),
  ...Array.from({ length: room.floor.length + 1 }, (_, n): Spot => `gap ${n}`),
];

/** The spots of this room of which the claim is true. */
export function spotsFor(room: Room, claim: Claim): readonly Spot[] {
  const at = room.floor.indexOf(claim.piece as FloorPiece);
  if (isRel(claim.rel)) {
    const there = claim.piece === 'shelf' || at >= 0;
    return there && RELS[claim.piece].includes(claim.rel) ? [`${claim.rel} ${claim.piece}`] : [];
  }
  if (at < 0) return [];
  switch (claim.rel) {
    case 'left':
      return [`gap ${at}`];
    case 'right':
      return [`gap ${at + 1}`];
    case 'beside':
      return [`gap ${at}`, `gap ${at + 1}`];
    default: {
      const other = room.floor.indexOf((claim as { other: FloorPiece }).other);
      return other >= 0 && Math.abs(other - at) === 1 ? [`gap ${Math.max(at, other)}`] : [];
    }
  }
}
/** Everything a letter could say about a place in this room. */
export function claimsOf(room: Room, rels: readonly ClaimRel[]): readonly Claim[] {
  const { floor } = room;
  const all: Claim[] = [
    ...piecesOf(room).flatMap((piece) => RELS[piece].map((rel) => ({ rel, piece }))),
    ...floor.flatMap((piece) => (['beside', 'left', 'right'] as const).map((rel) => ({ rel, piece }))), // prettier-ignore
    ...floor.slice(1).map((other, n) => ({ rel: 'between' as const, piece: floor[n]!, other })),
  ];
  return all.filter(({ rel }) => rels.includes(rel));
}
