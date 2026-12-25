import type { Fraction } from './fractions';
import type { Measure } from './picnic-levels';
import {
  type Box,
  type CloseView,
  closest,
  FLAT_MIDDLE,
  FOOD_Z,
  type Gaze,
  measured,
  type Place,
  projectClose,
  trackInset,
} from './picnic-view';

/** The lemonade jug and the picnic clock, and what is written on them. */
export type Vessel = Exclude<Measure, 'metre'>;

/** The inside of the jug: its radius, its floor, and how high one litre stands. */
export const JUG = { radius: 0.62, floor: 0.1, height: 1.5, lip: 0.22 } as const;
/** The clock's face, how far it leans back, and where its middle is. */
export const CLOCK = { radius: 0.95, lean: 0.42, middle: 1.03, numbers: 0.83 } as const;
/** How high either stands over the grass. */
export const VESSEL_Y = 0.02;

/** Almost level with the glass, so the juice clearly ends at a line; the clock straight on. */
const GAZE: Record<Vessel, Gaze> = {
  litre: { pitch: 0.17, look: { y: 0.9, z: FOOD_Z } },
  hour: { pitch: CLOCK.lean, look: { y: CLOCK.middle, z: FOOD_Z } },
};
const CORNERS: Record<Vessel, readonly Place[]> = {
  litre: [
    { x: -1.2, y: 1, z: FOOD_Z },
    { x: 1.2, y: 1, z: FOOD_Z },
    { x: 0, y: 0, z: FOOD_Z + JUG.radius },
    { x: 0, y: 2.05, z: FOOD_Z },
  ],
  hour: [
    { x: -1.15, y: 1, z: FOOD_Z },
    { x: 1.15, y: 1, z: FOOD_Z },
    { x: 0, y: 0, z: FOOD_Z + 0.3 },
    { x: 0, y: 2.15, z: FOOD_Z },
  ],
};

export function vesselView(
  vessel: Vessel,
  boxWidth: number,
  boxHeight: number,
  timed: boolean,
): CloseView {
  const box = measured(boxWidth, boxHeight);
  const inset = timed ? trackInset(box.width, box.height) : 0;
  return closest(box, CORNERS[vessel], 3, inset, 0, GAZE[vessel]).view;
}

/** A word or number written on the picture, in pixels from the scene's corner. */
export interface Written {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

const onJug = (share: number): Place => ({
  x: 0,
  y: VESSEL_Y + JUG.floor + JUG.height * share,
  z: FOOD_Z + JUG.radius,
});
const onClock = (turn: number): Place => {
  const angle = turn * Math.PI * 2;
  const [x, up] = [
    Math.sin(angle) * CLOCK.radius * CLOCK.numbers,
    Math.cos(angle) * CLOCK.radius * CLOCK.numbers,
  ];
  return {
    x,
    y: VESSEL_Y + CLOCK.middle + up * Math.cos(CLOCK.lean),
    z: FOOD_Z - up * Math.sin(CLOCK.lean),
  };
};

/** "1 l" over the jug's top line, or the hours at the four quarters of the clock. */
export function written(view: CloseView, vessel: Vessel): readonly Written[] {
  if (vessel === 'hour')
    return [12, 3, 6, 9].map((hour) => {
      const { x, y, unit } = projectClose(view, onClock(hour / 12));
      return { text: String(hour), x, y, size: unit * 0.2 };
    });
  const { x, y, unit } = projectClose(view, onJug(1));
  return [{ text: '1 l', x, y: y - unit * 0.12, size: unit * 0.17 }];
}

/** Once it is right, the answer stands beside the juice, or in the middle of the time. */
export function answerPlace(view: CloseView, vessel: Vessel, { n, d }: Fraction) {
  if (vessel === 'litre') {
    const { x, y, unit } = projectClose(view, onJug(n / d));
    return { x: x - unit * JUG.radius, y };
  }
  const { x, y } = projectClose(view, { x: 0, y: VESSEL_Y + CLOCK.middle, z: FOOD_Z });
  return { x, y };
}

/** Without 3D: a square box for the drawing, under the time track. */
export function flatVessel(boxWidth: number, boxHeight: number, timed: boolean): Box {
  const { width, height } = measured(boxWidth, boxHeight);
  const inset = timed ? trackInset(width, height) : 0;
  const side = Math.round(Math.min(width * 0.8, (height - inset) * 0.7));
  return {
    left: (width - side) / 2,
    top: inset + (height - inset) * FLAT_MIDDLE - side / 2,
    width: side,
    height: side,
  };
}
