/** Everything that can be carried into a room of The Ghost Hotel. */
export const COLORS = ['red', 'blue', 'green', 'yellow'] as const;
export type Color = (typeof COLORS)[number];
export const SIZES = ['big', 'small'] as const;
export type Size = (typeof SIZES)[number];

/** These come in every colour. */
export const PAINTED = ['cushion', 'blanket', 'book', 'candle', 'cup', 'ball', 'hat', 'umbrella'] as const; // prettier-ignore
export type PaintedKind = (typeof PAINTED)[number];
/** These come big and small. */
export const SIZED = ['cushion', 'candle', 'cup', 'ball', 'hat', 'teddy'] as const;
export const KINDS = [
  ...PAINTED,
  'teddy',
  'flower',
  'lamp',
  'clock',
  'apple',
  'cake',
  'guitar',
  'broom',
  'key',
  'spider',
] as const;
export type Kind = (typeof KINDS)[number];

/**
 * One thing. It has a colour or a size only where that is what tells it from another one of its kind,
 * and then every letter names it. A thing without them is the only one of its kind.
 */
export interface Thing {
  readonly kind: Kind;
  readonly color?: Color;
  readonly size?: Size;
}
export type ThingKey = string;
export const keyOf = ({ kind, color, size }: Thing): ThingKey =>
  [size, color, kind].filter(Boolean).join(' ');
export const isPainted = (kind: Kind): kind is PaintedKind =>
  (PAINTED as readonly Kind[]).includes(kind);
