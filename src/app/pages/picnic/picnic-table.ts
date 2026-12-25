import {
  bounds,
  type Box,
  type CloseView,
  closest,
  measured,
  type Place,
  trackInset,
} from './picnic-view';

/**
 * Sharing berries: the plates stand in rows with a friend behind each, and the basket stands in
 * front of them or beside them, whichever makes the plates bigger on this screen. The 3D meadow,
 * the flat picnic and the names a screen reader hears all use this one plan.
 */

/** A plate's radius: five berries lie across it. */
export const TABLE_PLATE = 0.55;
/** How big a friend is behind its plate, and how far behind the plate's middle it sits. */
export const TABLE_FRIEND = 0.62;
const FRIEND_BACK = 0.72;
/** From one plate to the next, across and front to back. */
const CELL = { wide: 1.24, deep: 1.72 };
/** The basket: how big it is beside its model, and the room it needs. */
export const TABLE_BASKET = 0.78;
const BASKET = { radius: 0.62, room: 1.42, top: 0.95 };

/** Berries lie on a plate in rows of five, so a plate is easy to count by fives. */
const ROW = 5;
const PITCH = 0.285;
/** Where berry `index` of `count` lies on its plate, in plate radii from the middle. */
export function onPlate(index: number, count: number) {
  const rows = Math.ceil(count / ROW);
  const pitch = rows > 5 ? 0.22 : PITCH;
  return {
    x: ((index % ROW) - (ROW - 1) / 2) * pitch,
    y: (Math.floor(index / ROW) - (rows - 1) / 2) * pitch,
  };
}

export interface Spot {
  readonly x: number;
  readonly z: number;
}
export interface Table {
  readonly view: CloseView;
  readonly plates: readonly Spot[];
  readonly basket: Spot;
  /** How far to the front the nearest thing reaches. */
  readonly front: number;
}

/** What has to be on the screen for one plate: the plate and the friend's ears. */
const plateCorners = ({ x, z }: Spot): readonly Place[] => [
  { x: x - TABLE_PLATE - 0.03, y: 0, z },
  { x: x + TABLE_PLATE + 0.03, y: 0, z },
  { x, y: 0, z: z + TABLE_PLATE + 0.04 },
  { x, y: 1.3 * TABLE_FRIEND, z: z - FRIEND_BACK },
];
const basketCorners = ({ x, z }: Spot): readonly Place[] => [
  { x: x - BASKET.radius, y: 0.4, z },
  { x: x + BASKET.radius, y: 0.4, z },
  { x, y: 0, z: z + BASKET.radius },
  { x, y: BASKET.top, z },
];

function plan(count: number, columns: number, beside: boolean) {
  const rows = Math.ceil(count / columns);
  const wide = columns * CELL.wide + (beside ? BASKET.room : 0);
  const deep = rows * CELL.deep + (beside ? 0 : BASKET.room - 0.1);
  const [left, back] = [-wide / 2 + (beside ? BASKET.room : 0), 0.1 - deep / 2];
  const plates = Array.from({ length: count }, (_, index): Spot => {
    const row = Math.floor(index / columns);
    // A last row that is not full stands in the middle.
    const inRow = Math.min(columns, count - row * columns);
    const gap = ((columns - inRow) * CELL.wide) / 2;
    return {
      x: left + gap + ((index % columns) + 0.5) * CELL.wide,
      z: back + (row + 1) * CELL.deep - TABLE_PLATE,
    };
  });
  const front = back + rows * CELL.deep;
  const basket = beside
    ? { x: -wide / 2 + BASKET.radius, z: (back + front) / 2 + 0.3 }
    : { x: 0, z: front + BASKET.room / 2 };
  return { plates, basket, front: beside ? front : front + BASKET.room - 0.1 };
}

/** How the plates stand: in how many columns, and whether the basket is beside them. */
export interface TablePlan {
  readonly columns: number;
  readonly beside: boolean;
}

const look = (table: Omit<Table, 'view'>, width: number, height: number, timed: boolean) => {
  const box = measured(width, height);
  const corners = [...table.plates.flatMap(plateCorners), ...basketCorners(table.basket)];
  return closest(box, corners, 3, timed ? trackInset(box.width, box.height) : 0);
};

/**
 * The plan that shows this many plates biggest in a box, with room for the time track. The game
 * keeps it while a share lasts: the card may grow and the camera go back, but no plate moves.
 */
export function planTable(count: number, boxWidth: number, boxHeight: number): TablePlan {
  const plans = Array.from({ length: Math.min(5, count) * 2 }, (_, index) => ({
    columns: Math.floor(index / 2) + 1,
    beside: index % 2 === 1,
  }));
  const far = plans.map(
    ({ columns, beside }) => look(plan(count, columns, beside), boxWidth, boxHeight, true).distance,
  );
  return plans[far.indexOf(Math.min(...far))];
}

/** The plates and the basket as planned, and the camera that shows them all in this box. */
export function layTable(
  count: number,
  { columns, beside }: TablePlan,
  boxWidth: number,
  boxHeight: number,
  timed: boolean,
): Table {
  const table = plan(count, columns, beside);
  return { ...table, view: look(table, boxWidth, boxHeight, timed).view };
}

/** Where a plate with its friend, or the basket, is on the screen. */
const boxOf = (view: CloseView, corners: readonly Place[]): Box => {
  const { left, right, top, bottom } = bounds(view, corners);
  return { left, top, width: right - left, height: bottom - top };
};
export function tableBoxes({ view, plates, basket }: Table) {
  return {
    plates: plates.map((plate) => boxOf(view, plateCorners(plate))),
    basket: boxOf(view, basketCorners(basket)),
  };
}
