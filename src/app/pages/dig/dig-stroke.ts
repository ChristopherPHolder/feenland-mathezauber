/** What a finger that paints over the wall asks for and tells. */
export interface StrokeTarget {
  /** The square under a point of the page, or null beside the wall. */
  under(x: number, y: number): number | null;
  /** How many squares a row has. */
  columns(): number;
  /** The finger comes down on a square. True: it may paint on from here. */
  begin(square: number, right: boolean): boolean;
  /** It has come to another square. False: enough, the rest of the way does nothing. */
  onto(square: number): boolean;
}

/**
 * Where a stroke is when the finger is over `to`: it keeps to the row or the column it set out in,
 * so a hand that drifts does not brush next door.
 */
export function alongLine(
  start: number,
  way: 'row' | 'column',
  to: number,
  columns: number,
): number {
  return way === 'row'
    ? Math.floor(start / columns) * columns + (to % columns)
    : Math.floor(to / columns) * columns + (start % columns);
}
/** All the squares on the straight way from one to another, without the first. */
export function between(from: number, to: number, columns: number): readonly number[] {
  const step =
    Math.floor(from / columns) === Math.floor(to / columns)
      ? Math.sign(to - from)
      : Math.sign(to - from) * columns;
  const squares: number[] = [];
  for (let n = from; step && n !== to;) squares.push((n += step));
  return squares;
}

/** The `pointerdown` listener of the wall. A tap is a stroke of one square. */
export function lineStroke(target: StrokeTarget): (event: PointerEvent) => void {
  return (event) => {
    if (!event.isPrimary || (event.button !== 0 && event.button !== 2)) return;
    const start = target.under(event.clientX, event.clientY);
    if (start === null || !target.begin(start, event.button === 2)) return;
    const page = (event.target as Node).ownerDocument ?? document;
    let last = start;
    let way: 'row' | 'column' | null = null;
    const move = (at: PointerEvent) => {
      if (at.pointerId !== event.pointerId) return;
      const under = target.under(at.clientX, at.clientY);
      if (under === null || under === last) return;
      const columns = target.columns();
      way ??=
        Math.floor(under / columns) === Math.floor(start / columns)
          ? 'row'
          : under % columns === start % columns
            ? 'column'
            : null;
      if (!way) return;
      const goal = alongLine(start, way, under, columns);
      for (const square of between(last, goal, columns)) {
        last = square;
        if (!target.onto(square)) return end();
      }
    };
    const end = () => {
      page.removeEventListener('pointermove', move);
      page.removeEventListener('pointerup', end);
      page.removeEventListener('pointercancel', end);
    };
    page.addEventListener('pointermove', move);
    page.addEventListener('pointerup', end);
    page.addEventListener('pointercancel', end);
  };
}
