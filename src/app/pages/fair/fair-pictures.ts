import { at, ballArt, box, fill, line, outlined, oval, symbolArt, type Art } from './fair-art';
import { mixedOrder, type FairFrame } from './fair-frame';
import { fieldSpot, packBalls } from './fair-layout';
import { ballsOf, LOOKS, type Bag } from './fair-things';

const PIPS: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};
export function diceArt(value: number): Art {
  return [
    outlined(box(-44, -44, 88, 88, 18), '#fffaf0', '#8a6a4a', 4),
    fill((PIPS[value] ?? []).map(([x, y]) => oval(x * 24, y * 24, 8.5)).join(''), '#3a2350'),
  ];
}

/** A bag of glass with its balls: mixed, or colour by colour. */
export function bagArt(bag: Bag, sorted: boolean, turn: number): Art {
  const balls = ballsOf(bag);
  const { r, spots } = packBalls(balls.length);
  const order = sorted ? balls.map((_, n) => n) : mixedOrder(balls.length, turn);
  return [
    outlined(
      'M-15 -47Q-48 -34 -50 0Q-49 47 0 49Q49 47 50 0Q48 -34 15 -47Z',
      '#dff0ff',
      '#a9c6ea',
      2,
    ),
    ...spots.flatMap(({ x, y }, n) => at(ballArt(balls[order[n]]), x * 50, -y * 50, (r * 50) / 48)),
    line('M-38 -20Q-44 2 -36 22', '#ffffff', 4, { o: 0.7 }),
    fill('M-15 -46Q0 -52 15 -46L22 -66Q8 -60 0 -65Q-8 -60 -22 -66Z', '#dff0ff', {
      stroke: '#a9c6ea',
      w: 2,
    }),
    line('M-16 -48H16', '#d9417f', 6),
    outlined('M0 -48L-17 -59L-18 -41ZM0 -48L17 -59L18 -41Z', '#ff6fa3', '#8f2452', 1.6),
  ];
}

/** The wheel: one slice per field, each with its colour's symbol; fields that stay are riveted. */
export function wheelArt(
  { fields, fixed }: NonNullable<FairFrame['wheel']>,
  stopped: number | null = null,
): Art {
  const round = { x: 0, y: 0, r: 50 };
  const point = (share: number, radius: number) =>
    `${Math.sin(share * Math.PI * 2) * radius} ${-Math.cos(share * Math.PI * 2) * radius}`;
  const n = fields.length;
  const slice = (index: number, radius: number) =>
    `M0 0L${point(index / n, radius)}A${radius} ${radius} 0 0 1 ${point((index + 1) / n, radius)}Z`;
  return [
    outlined(oval(0, 0, 50), '#8a5a2b', '#4a2d14', 1.6),
    ...fields.flatMap((kind, index) => {
      const look = LOOKS[kind];
      const spot = fieldSpot(round, index, n);
      return [
        outlined(slice(index, 46), look.color, '#fff4dc', 1.4),
        ...(fixed[index]
          ? [
              fill(slice(index, 46), '#2a1a4a', { o: 0.32 }),
              fill(
                `${oval(spot.x * 0.42, -spot.y * 0.42, 2.4)}${oval(spot.x * 1.24, -spot.y * 1.24, 2.4)}`,
                '#fff4dc',
              ),
            ]
          : []),
        ...at(symbolArt(kind), spot.x, -spot.y, n > 8 ? 0.17 : 0.2),
      ];
    }),
    ...(stopped !== null && stopped >= 0 ? [line(slice(stopped, 46), '#fff3a8', 3.4)] : []),
    outlined(oval(0, 0, 7), '#ffc83d', '#8a5a00', 1.6),
  ];
}
