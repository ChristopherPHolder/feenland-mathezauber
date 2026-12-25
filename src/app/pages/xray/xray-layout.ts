import type { Dot } from './xray-draw';

/**
 * Where the patient stands on the screen. The 3D clinic, the flat one, the patient and the light all
 * use these same places. The sheet of a patient is 120 by 120; its feet are at 111.
 */
export interface XrayNeeds {
  /** The child has come close: only its head and body are to be seen. */
  readonly near: boolean;
  /** The time track lies over the scene. */
  readonly timed: boolean;
}
export interface XrayLayout {
  readonly width: number;
  readonly height: number;
  /** Pixels per unit of the sheet, and where its corner is. */
  readonly scale: number;
  readonly left: number;
  readonly top: number;
}
export const FLOOR = 111;
const DEFAULT = { width: 366, height: 400 };
/** What the time track takes off the top. */
export const trackInset = (height: number): number => (height < 300 ? 40 : 58);
/** The whole patient with the podium below it, or the child from head to hip. */
const WHOLE = { x: 0, y: 0, w: 120, h: 125 };
const CLOSE = { x: 17, y: 4, w: 86, h: 85 };

export function xrayLayout(boxWidth: number, boxHeight: number, needs: XrayNeeds): XrayLayout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const inset = needs.timed ? trackInset(height) : 6;
  const view = needs.near ? CLOSE : WHOLE;
  const scale = Math.min((width - 8) / view.w, (height - inset) / view.h);
  const spare = height - inset - view.h * scale;
  return {
    width,
    height,
    scale,
    left: width / 2 - (view.x + view.w / 2) * scale,
    // Whoever stands on the floor stands low; whoever is close is cut off by the edge.
    top: inset - view.y * scale + spare * (needs.near ? 1 : 0.6),
  };
}
/** From the sheet to the screen and back. */
export const toScreen = ({ scale, left, top }: XrayLayout, [x, y]: Dot): Dot => [
  left + x * scale,
  top + y * scale,
];
export const toSheet = ({ scale, left, top }: XrayLayout, [x, y]: Dot): Dot => [
  (x - left) / scale,
  (y - top) / scale,
];
/** The light stays in the picture. */
export function inside({ scale, left, top, width, height }: XrayLayout, [x, y]: Dot): Dot {
  const clamp = (value: number, from: number, to: number) => Math.max(from, Math.min(to, value));
  return [
    clamp(x, -left / scale + 4, (width - left) / scale - 4),
    clamp(y, -top / scale + 4, (height - top) / scale - 4),
  ];
}
