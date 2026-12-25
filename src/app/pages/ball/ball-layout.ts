/**
 * Where everything is on the screen. The 3D world, the flat scene and the buttons over them use these
 * same places, so a finger on a butterfly is a finger on that butterfly.
 */
export interface Spot {
  readonly x: number;
  readonly y: number;
}
export interface BallLayout {
  readonly width: number;
  readonly height: number;
  /** Pixels from one flower to its neighbour. All spots below are counted in cells. */
  readonly cell: number;
  /** Where 0, 0 is, in pixels: the middle of the dance floor. */
  readonly cx: number;
  readonly cy: number;
  /** The three places in front of the moon. */
  readonly floor: readonly [Spot, Spot, Spot];
  /** The flowers in the garden. */
  readonly places: readonly Spot[];
  /** A lantern for every trio there is to find. */
  readonly lamps: readonly Spot[];
  /** Where Nox sits and waits for its turn. */
  readonly nox: Spot;
  /** Above this line is the sky, below it the hedge. */
  readonly hedge: number;
}
export interface BallNeeds {
  /** So many flowers. */
  readonly places: number;
  /** So many lanterns; with only one trio there are none. */
  readonly want: number;
  readonly rival: boolean;
  readonly timed: boolean;
}
export const MOON = 1.7;
/** On the floor they are bigger than on the flowers. */
export const DANCING = 1.06;
export const SITTING = 0.86;
/** How low every row of flowers is under the one before. */
export const ROW = 0.94;
const STEP = 1.02;
const LARGEST = 150;
const DEFAULT = { width: 366, height: 400 };

/** What the time track takes off the top. */
export const trackInset = (height: number): number => (height < 300 ? 42 : 60);
const COLUMNS = [2, 3, 4, 5, 6, 8] as const;

interface Plan {
  readonly cell: number;
  readonly columns: number;
  readonly rows: number;
  /** The garden lies beside the moon, not under it. */
  readonly beside: boolean;
}
/** What the floor needs around its middle. */
const FLOOR = { half: STEP + 0.56, high: 0.62, low: 0.62 } as const;
const LAMPS = 0.42;

export function ballLayout(boxWidth: number, boxHeight: number, needs: BallNeeds): BallLayout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const inset = needs.timed ? trackInset(height) : 0;
  const lamps = needs.want > 1 ? LAMPS : 0;
  const across = 2 * FLOOR.half + (needs.rival ? 0.9 : 0);
  const [wide, tall] = [width - 12, height - inset - 10];
  const top = lamps + FLOOR.high;
  const plans = COLUMNS.flatMap((columns): Plan[] => {
    const rows = Math.ceil(needs.places / columns);
    if (columns > needs.places || rows * columns - needs.places >= columns) return [];
    const high = rows * ROW + 0.1;
    return [
      {
        columns,
        rows,
        beside: false,
        cell: Math.min(wide / Math.max(across, columns), tall / (top + FLOOR.low + high)),
      },
      {
        columns,
        rows,
        beside: true,
        cell: Math.min(
          wide / (across + columns + 0.2),
          tall / Math.max(top + FLOOR.low + 0.2, high + 0.2),
        ),
      },
    ];
  });
  // The biggest butterflies; then the fewest rows, and rows that are full.
  const best = plans.reduce((one, other) => {
    if (Math.abs(other.cell - one.cell) > 0.01) return other.cell > one.cell ? other : one;
    if (other.beside !== one.beside) return one;
    return other.rows < one.rows ? other : one;
  });
  const cell = Math.min(LARGEST, best.cell);
  const { columns, rows, beside } = best;
  const high = rows * ROW;
  // What is left over lies evenly around everything.
  const total = beside ? 0 : top + FLOOR.low + high + 0.1;
  const spare = Math.max(0, tall / cell - total);
  const side = needs.rival ? -0.45 : 0;
  const cx = beside
    ? 6 + ((wide / cell - across - columns - 0.2) / 3 + FLOOR.half) * cell
    : width / 2 + side * cell;
  const middle = beside
    ? (tall / cell - (top + FLOOR.low)) / 2 + top
    : Math.min(spare * 0.4, 0.9) + top;
  const cy = inset + 5 + middle * cell;
  const right = width / cell - cx / cell;
  const gardenX = beside
    ? (FLOOR.half + (needs.rival ? 0.9 : 0) + right) / 2
    : (width / 2 - cx) / cell;
  const down = (height - cy - 5) / cell;
  const gardenY = beside
    ? (height / 2 + inset / 2 - cy) / cell - high / 2
    : FLOOR.low + (down - FLOOR.low - high) * 0.55;
  const places = Array.from({ length: needs.places }, (_, n) => {
    const row = Math.floor(n / columns);
    // A last row that is not full stands in the middle.
    const inRow = row === rows - 1 ? needs.places - row * columns : columns;
    return {
      x: gardenX + (n % columns) - (inRow - 1) / 2,
      y: gardenY + (row + 0.5) * ROW,
    };
  });
  const string = Math.min(0.5, 3.1 / Math.max(1, needs.want));
  return {
    width,
    height,
    cell,
    cx,
    cy,
    floor: [
      { x: -STEP, y: 0 },
      { x: 0, y: 0 },
      { x: STEP, y: 0 },
    ],
    places,
    lamps: lamps
      ? Array.from({ length: needs.want }, (_, n) => {
          const x = (n - (needs.want - 1) / 2) * string;
          return { x, y: -FLOOR.high - 0.14 + (0.1 - (x / 1.6) ** 2 * 0.1) };
        })
      : [],
    nox: { x: FLOOR.half + 0.4, y: 0.1 },
    hedge: beside ? 0.85 : gardenY - 0.05,
  };
}
export const project = ({ cx, cy, cell }: BallLayout, { x, y }: Spot): Spot => ({
  x: cx + x * cell,
  y: cy + y * cell,
});

// ---- How they fly ----------------------------------------------------------------------------------------

/** From a flower to the floor or back. */
export const FLY = 0.5;
/** The three dance, and then they are off. */
export const DANCE = 1.7;
const smooth = (s: number) => s * s * (3 - 2 * s);
/** On its way between two places, in a bow. */
export function flight(from: Spot, to: Spot, share: number): Spot {
  const s = smooth(Math.max(0, Math.min(1, share)));
  const bow = Math.sin(s * Math.PI) * 0.35;
  return { x: from.x + (to.x - from.x) * s, y: from.y + (to.y - from.y) * s - bow };
}
/** The three turn round each other on the floor, and at the end they rise over the moon. */
export function dancing(n: number, time: number): Spot & { readonly lean: number } {
  const s = Math.max(0, Math.min(1, time / DANCE));
  const start = (n - 1) * STEP;
  // One round together: each comes by the places of the two others.
  const turn = smooth(Math.min(1, s / 0.8)) * Math.PI * 2;
  const angle = Math.PI + (n * Math.PI * 2) / 3;
  const inward = Math.sin(Math.min(1, s / 0.8) * Math.PI);
  const x = start * (1 - inward) + Math.cos(angle + turn) * 0.72 * inward;
  const y = Math.sin(angle + turn) * 0.42 * inward;
  const up = s > 0.8 ? ((s - 0.8) / 0.2) ** 2 * 3.4 : 0;
  return { x, y: y - up, lean: Math.sin(time * 9 + n) * 10 * inward };
}
