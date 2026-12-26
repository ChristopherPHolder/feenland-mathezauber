import type { FilmStone, Shot } from './garden-demo';

/**
 * The films of the levels with a twist, on the small corner of the garden the find film uses
 * (seven stones wide, six rows): counting over the gaps, adding down and to the right, jumping
 * always as far, and two rules at once. Pure pictures, like the other films.
 */
export type GridFilm = 'gaps' | 'sums' | 'trail' | 'rules';

const COLS = 7;
const ROWS = 6;
const PLACE = { left: 12, top: 22, pitch: 26, w: 23 } as const;
const REST: readonly [number, number] = [262, 138];
const WAITING: readonly [number, number] = [224, 158];

const place = (n: number): readonly [number, number] => [
  PLACE.left + ((n - 1) % 10) * PLACE.pitch,
  PLACE.top + Math.floor((n - 1) / 10) * PLACE.pitch,
];

interface Picture {
  readonly caption: Shot['caption'];
  readonly ms: number;
  readonly clue: string;
  /** Numbers on show from the start. */
  readonly known: readonly number[];
  readonly found?: readonly number[];
  readonly poked?: number;
  /** Stones that belong to the cut-out and are still blank. */
  readonly raised?: readonly number[];
  /** The stone under the finger. */
  readonly at?: number;
  /** Momo sits on this stone; she waits beside the garden without it. */
  readonly momo?: number;
}

function draw(picture: Picture): Shot {
  const stones: FilmStone[] = [];
  const { known, found = [], poked, raised = [], at, momo, ms } = picture;
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) {
      const n = row * 10 + col + 1;
      const [x, y] = place(n);
      const lit = found.includes(n);
      stones.push({
        id: String(n),
        x,
        y,
        small: true,
        label: lit || known.includes(n) || n === poked ? String(n) : '',
        raised: raised.includes(n),
        known: known.includes(n) && !lit,
        selected: false,
        poked: n === poked,
        found: lit,
      });
    }
  const tip = at === undefined ? null : place(at);
  const seat = momo === undefined ? null : place(momo);
  return {
    caption: picture.caption,
    ms,
    stones,
    finger: tip ? [tip[0] - 2, tip[1] + 19] : REST,
    key: null,
    rules: [],
    arrows: [],
    chips: null,
    clue: picture.clue,
    momo: seat ? [seat[0] + PLACE.w - 1, seat[1] + 3] : WAITING,
    momoScale: seat ? 0.62 : 1,
    jump: seat && ms > 0 ? 1 : 0,
  };
}

/** The last picture stays, with the finger out of the way. */
const film = (pictures: readonly Picture[]): Shot[] => [
  ...pictures.map(draw),
  draw({ ...pictures[pictures.length - 1]!, ms: 0, at: undefined }),
];

function gaps(start: number): Shot[] {
  const [side, down] = [start + 2, start + 22];
  const base = { known: [start], raised: [side, down] };
  const count = (n: number, more: Partial<Picture> = {}): Picture => ({
    caption: n <= side ? 'gapsSide' : 'gapsDown',
    ms: 1000,
    clue: String(n),
    at: n,
    ...base,
    ...more,
  });
  return film([
    { caption: 'gapsLook', ms: 2100, clue: String(start), ...base, momo: start },
    count(start + 1),
    count(side, { ms: 1500, found: [side], momo: side }),
    count(side + 10, { found: [side] }),
    count(down, { ms: 2000, found: [side, down], momo: down }),
  ]);
}

function sums(start: number): Shot[] {
  const clue = `${start} + 23`;
  const base = { known: [start], clue };
  const end = start + 23;
  return film([
    { caption: 'sumsLook', ms: 1900, ...base, momo: start },
    { caption: 'sumsTens', ms: 900, ...base, at: start + 10 },
    { caption: 'sumsTens', ms: 1200, ...base, at: start + 20 },
    { caption: 'sumsOnes', ms: 700, ...base, at: start + 21 },
    { caption: 'sumsOnes', ms: 700, ...base, at: start + 22 },
    { caption: 'sumsOnes', ms: 2000, ...base, at: end, found: [end], momo: end },
  ]);
}

function trail(start: number, step: number): Shot[] {
  const stones = [0, 1, 2, 3, 4].map((jump) => start + jump * step);
  const base = { known: [], clue: `${start} · ${stones[1]} …` };
  return film([
    { caption: 'trailLook', ms: 2100, ...base, found: stones.slice(0, 2) },
    ...[3, 4, 5].map((many): Picture => ({
      caption: 'trailJump',
      ms: many === 5 ? 2000 : 1100,
      ...base,
      found: stones.slice(0, many),
      at: stones[many - 1],
    })),
  ]);
}

function rules(ones: number): Shot[] {
  const members = [2, 3, 4, 5].map((tens) => tens * 10 + ones);
  const base = { known: [], clue: `▢${ones} > 20` };
  return film([
    { caption: 'rulesLook', ms: 1900, ...base },
    { caption: 'rulesNot', ms: 1900, ...base, poked: 10 + ones, at: 10 + ones },
    ...members.map((stone, index): Picture => ({
      caption: 'rulesBoth',
      ms: index === 3 ? 2000 : 800,
      ...base,
      poked: 10 + ones,
      found: members.slice(0, index + 1),
      at: stone,
    })),
  ]);
}

/** The film of a twist, with its other made-up numbers when the turn on screen has the first. */
export function gridShots(kind: GridFilm, other: boolean): Shot[] {
  switch (kind) {
    case 'gaps':
      return gaps(other ? 24 : 12);
    case 'sums':
      return sums(other ? 23 : 12);
    case 'trail':
      return other ? trail(3, 11) : trail(5, 9);
    case 'rules':
      return rules(other ? 6 : 4);
  }
}
