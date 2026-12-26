/**
 * Where everything is on the screen. The 3D world, the flat scene and the buttons over them use these
 * same places, so a finger on a thing is a finger on that thing.
 */
export interface Spot {
  readonly x: number;
  readonly y: number;
}
export interface Box extends Spot {
  readonly w: number;
  readonly h: number;
}
export interface PickyLayout {
  readonly width: number;
  readonly height: number;
  /** Pixels from one plate to its neighbour. All spots below are counted in cells. */
  readonly cell: number;
  /** Where 0, 0 is, in pixels: the middle of the far edge of the table. */
  readonly cx: number;
  readonly cy: number;
  /** Where the monsters stand, and how big they are. */
  readonly guests: readonly (Spot & { readonly size: number })[];
  /** The middle of every thing on the table. */
  readonly places: readonly Spot[];
  /** From one row of plates to the next. */
  readonly row: number;
  /** The answers, in pixels: `x` and `y` are the left upper corner. */
  readonly cards: readonly Box[];
}
export interface PickyNeeds {
  readonly guests: number;
  /** So many things. */
  readonly things: number;
  /** So many answers. */
  readonly cards: number;
  /** The answers lie on the table together with the things. */
  readonly together: boolean;
  /** There are words under the things. */
  readonly words: boolean;
  readonly timed: boolean;
  /** Nothing is above the picture (in a film), so horns and ears need their place in it, too. */
  readonly whole?: boolean;
}
const LARGEST = 140;
const DEFAULT = { width: 366, height: 400 };
/** What a monster takes above the table, and to the sides. */
const TALL = 2;
const WITH_HORNS = 2.4;
const WIDE = 1.95;
/** The monsters are at least this big, and grow when there is room. */
const SMALLEST = 0.92;
const BIGGEST = 1.5;
const ROW = 1.02;
const WORDS_ROW = 1.24;
/** Between the edge of the table and the first row. */
const EDGE = 0.16;
/** A row of answers, when they lie below the things: in cells, but never too low for a finger. */
const CARD = 0.8;
const LOWEST = 46;
const GAP = 8;
/** The words of an answer beside its sign need this much; where that makes the things too small, less. */
const CARD_WIDE = 120;
const CARD_NARROW = 86;
/** Things smaller than this are hard to hit with a finger. */
const FINGER = 41;

/** What the time track takes off the top. */
export const trackInset = (height: number): number => (height < 300 ? 40 : 58);

interface Plan {
  readonly cell: number;
  readonly columns: number;
  readonly rows: number;
  readonly cardRows: number;
  readonly cardHigh: number;
}

export function pickyLayout(boxWidth: number, boxHeight: number, needs: PickyNeeds): PickyLayout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const inset = needs.timed ? trackInset(height) : 0;
  const [wide, tall] = [width - 12, height - inset - 8];
  const row = needs.words ? WORDS_ROW : ROW;
  const up = needs.whole ? WITH_HORNS : TALL;
  const guestsWide = needs.guests * WIDE * SMALLEST;
  const cardPlans = (least: number) =>
    !needs.together
      ? [0]
      : [1, 2, 3].filter((rows) => {
          const each = (wide - GAP) / Math.ceil(needs.cards / rows) - GAP;
          return needs.cards >= rows && each >= least;
        });
  const plans = (least: number) =>
    [2, 3, 4, 5, 6, 8, 9].flatMap((columns): Plan[] => {
      const rows = Math.ceil(needs.things / columns);
      if (columns > needs.things || rows * columns - needs.things >= columns) return [];
      return cardPlans(least).map((cardRows) => {
        const high = up * SMALLEST + EDGE + rows * row + 0.04;
        const across = wide / Math.max(guestsWide, columns);
        const free = (tall - cardRows * GAP) / (high + cardRows * CARD);
        // Low cards are as high as a finger needs them, and the things get the rest.
        const cell =
          cardRows && free * CARD < LOWEST ? (tall - cardRows * (GAP + LOWEST)) / high : free;
        return {
          columns,
          rows,
          cardRows,
          cell: Math.min(across, cell),
          cardHigh: Math.max(LOWEST, Math.min(76, Math.min(across, cell) * CARD)),
        };
      });
    });
  // The biggest things; then the fewest rows.
  const bestOf = (some: readonly Plan[]) =>
    some.reduce((one, other) => {
      if (Math.abs(other.cell - one.cell) > 0.5) return other.cell > one.cell ? other : one;
      return other.rows + other.cardRows < one.rows + one.cardRows ? other : one;
    });
  const roomy = bestOf(plans(CARD_WIDE));
  const best = roomy.cell < FINGER ? bestOf(plans(CARD_NARROW)) : roomy;
  const cell = Math.min(LARGEST, best.cell);
  const { columns, rows, cardRows, cardHigh } = best;
  const below = EDGE + rows * row + 0.04;
  const cardsHigh = cardRows * (cardHigh + GAP);
  // What is left over makes the monsters bigger, and then lies above them and below the plates.
  const spare = tall / cell - below - cardsHigh / cell;
  const size = Math.max(
    SMALLEST,
    Math.min(BIGGEST, spare / up, width / cell / needs.guests / WIDE),
  );
  const over = Math.max(0, spare - size * up);
  const cx = width / 2;
  const cy = inset + 4 + (size * up + over * 0.45) * cell;
  const down = over * 0.25;
  const places = Array.from({ length: needs.things }, (_, n) => {
    const at = Math.floor(n / columns);
    // A last row that is not full stands in the middle.
    const inRow = at === rows - 1 ? needs.things - at * columns : columns;
    const step = Math.min(1.3, wide / cell / columns);
    return {
      x: ((n % columns) - (inRow - 1) / 2) * step,
      y: EDGE + down + at * row + 0.47,
    };
  });
  const apart = Math.min(width / cell / needs.guests, size * WIDE * 1.12);
  return {
    width,
    height,
    cell,
    cx,
    cy,
    row,
    places,
    guests: Array.from({ length: needs.guests }, (_, n) => ({
      x: (n - (needs.guests - 1) / 2) * apart,
      y: 0,
      size,
    })),
    cards: needs.together
      ? cardBoxes(needs.cards, cardRows, {
          x: GAP,
          y: height - 4 - cardsHigh,
          w: width - 2 * GAP,
          h: cardsHigh - GAP,
        })
      : answerBoxes(needs.cards, {
          x: GAP,
          y: cy + 0.22 * cell,
          w: width - 2 * GAP,
          h: height - cy - 0.22 * cell - 6,
        }),
  };
}
/** Cards in so many rows in a box; a last row that is not full stands in the middle. */
function cardBoxes(count: number, rows: number, box: Box): readonly Box[] {
  const columns = Math.ceil(count / rows);
  const w = Math.min(230, (box.w - (columns - 1) * GAP) / columns);
  const h = Math.min(120, (box.h - (rows - 1) * GAP) / rows);
  const top = box.y + (box.h - rows * h - (rows - 1) * GAP) / 2;
  return Array.from({ length: count }, (_, n) => {
    const row = Math.floor(n / columns);
    const inRow = row === rows - 1 ? count - row * columns : columns;
    const left = box.x + (box.w - inRow * w - (inRow - 1) * GAP) / 2;
    return { x: left + (n % columns) * (w + GAP), y: top + row * (h + GAP), w, h };
  });
}
/** After the meal the answers have the whole table: as near to a playing card as it gets. */
function answerBoxes(count: number, box: Box): readonly Box[] {
  if (!count) return [];
  const plans = [1, 2, 3]
    .filter((rows) => rows <= count)
    .map((rows) => cardBoxes(count, rows, box));
  const score = ([one]: readonly Box[]) => Math.min(one!.w, one!.h * 1.7);
  return plans.reduce((best, other) => (score(other) > score(best) + 1 ? other : best));
}
export const project = ({ cx, cy, cell }: PickyLayout, { x, y }: Spot): Spot => ({
  x: cx + x * cell,
  y: cy + y * cell,
});
/** The mouth of a monster. */
export const mouthOf = ({ guests }: PickyLayout, n: number): Spot => {
  const { x, y, size } = guests[n]!;
  return { x, y: y - 0.72 * size };
};
const smooth = (s: number) => s * s * (3 - 2 * s);
/** On its way between two places, in a bow. */
export function flight(from: Spot, to: Spot, share: number, high = 0.7): Spot {
  const s = smooth(Math.max(0, Math.min(1, share)));
  return {
    x: from.x + (to.x - from.x) * s,
    y: from.y + (to.y - from.y) * s - Math.sin(s * Math.PI) * high,
  };
}
