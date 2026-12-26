import { WallKey } from './wall-text';

/**
 * Which film: `up` adds the two bricks below an empty top brick, `down` finds a missing bottom
 * brick from the brick above and its neighbour, `start` finds where to begin on a wall with gaps
 * above and below; the others show what is new about one kind of wall, and `master` shows a
 * little of each.
 */
export type WallDemoKind =
  | 'up'
  | 'down'
  | 'start'
  | 'twins'
  | 'hundred'
  | 'wrong'
  | 'order'
  | 'times'
  | 'timesTall'
  | 'master';

/** A brick of a film's wall by row and place from the bottom left, like `10` for row 1, brick 0. */
type Spot = string;

/** One picture of a film. What it does to a brick's number stays; its lights last one shot. */
interface Shot {
  readonly ms: number;
  readonly caption: WallKey;
  readonly finger?: Spot;
  /** The picked bricks (gold), and those that help to find them (green). */
  readonly pick?: readonly Spot[];
  readonly lit?: readonly Spot[];
  /** Shakes its head, and the neighbour it misses. */
  readonly no?: Spot;
  readonly want?: Spot;
  /** Empties a brick that holds the wrong number. */
  readonly open?: Spot;
  /** Bricks that get their number now. */
  readonly fill?: Readonly<Record<Spot, number>>;
  /** Two bottom bricks change places, and these numbers above change with them. */
  readonly swap?: readonly [Spot, Spot];
  readonly now?: Readonly<Record<Spot, number>>;
  /** The wall is done. */
  readonly done?: boolean;
}
interface Act {
  /** Numbers from the bottom row up; a gap is null. */
  readonly rows: readonly (readonly (number | null)[])[];
  readonly times?: boolean;
  readonly twins?: readonly Spot[];
  readonly crown?: boolean;
  readonly loose?: boolean;
  readonly wish?: number;
  readonly shots: readonly Shot[];
}
interface Film {
  readonly acts: readonly Act[];
  readonly summary: WallKey;
}

/** The made-up walls are never the one on screen, so a film gives no answer away. */
const TWINS: Act = {
  rows: [[null, null], [12]],
  twins: ['00', '01'],
  shots: [
    { ms: 1200, caption: 'wallDemoTwins' },
    { ms: 1900, caption: 'wallDemoTwins', finger: '00', pick: ['00', '01'] },
    { ms: 2300, caption: 'wallDemoTwinsShare', pick: ['00', '01'], lit: ['10'] },
    { ms: 2400, caption: 'wallBuilt', fill: { '00': 6, '01': 6 }, done: true },
  ],
};
const WRONG: Act = {
  rows: [[3, 2, 4], [8, 6], [11]],
  shots: [
    { ms: 1500, caption: 'wallDemoWrong' },
    { ms: 2600, caption: 'wallDemoCheck', lit: ['00', '01', '10'] },
    { ms: 1800, caption: 'wallDemoCheck', finger: '10', open: '10', pick: ['10'] },
    { ms: 2000, caption: 'wallDemoRepair', pick: ['10'], lit: ['00', '01'] },
    { ms: 2400, caption: 'wallBuilt', fill: { '10': 5 }, done: true },
  ],
};
const ORDER: Act = {
  rows: [[2, 5, 4], [7, 9], [16]],
  loose: true,
  wish: 13,
  shots: [
    { ms: 1800, caption: 'wallDemoOrder' },
    { ms: 1500, caption: 'wallDemoSwap', finger: '00', pick: ['00'] },
    { ms: 1300, caption: 'wallDemoSwap', finger: '01', pick: ['00', '01'] },
    {
      ms: 2400,
      caption: 'wallDemoSwapped',
      swap: ['00', '01'],
      now: { '10': 7, '11': 6, '20': 13 },
      lit: ['11', '20'],
    },
    { ms: 2400, caption: 'wallBuilt', done: true },
  ],
};
const TIMES: Act = {
  rows: [[3, 4], [null]],
  times: true,
  shots: [
    { ms: 1200, caption: 'wallDemoTimes' },
    { ms: 1600, caption: 'wallDemoTimes', finger: '10', pick: ['10'] },
    { ms: 2300, caption: 'wallDemoTimes', pick: ['10'], lit: ['00', '01'] },
    { ms: 2400, caption: 'wallBuilt', fill: { '10': 12 }, done: true },
  ],
};
/** The first and the last picture of an act, for the film that shows a little of every kind. */
const glimpse = (act: Act): Act => ({
  ...act,
  shots: [
    { ...act.shots[0]!, ms: 1700 },
    { ...act.shots.at(-1)!, ms: 1300, ...endOf(act) },
  ],
});
/** Everything that has changed by the end of an act. */
function endOf(act: Act): Partial<Shot> {
  return act.shots.reduce<Partial<Shot>>(
    (end, { fill, swap, now }) => ({
      ...end,
      ...(fill ? { fill } : {}),
      ...(swap ? { swap } : {}),
      ...(now ? { now } : {}),
    }),
    {},
  );
}

export const FILMS: Readonly<Record<WallDemoKind, Film>> = {
  // Rest; the finger taps the empty brick; the bricks it needs light up; it fills.
  up: {
    summary: 'wallDemoSummaryUp',
    acts: [
      {
        rows: [[5, 7], [null]],
        shots: [
          { ms: 800, caption: 'wallDemoGap' },
          { ms: 1600, caption: 'wallDemoGap', finger: '10', pick: ['10'] },
          { ms: 2200, caption: 'wallDemoAddBelow', finger: '10', pick: ['10'], lit: ['00', '01'] },
          { ms: 2400, caption: 'wallBuilt', fill: { '10': 12 }, done: true },
        ],
      },
    ],
  },
  down: {
    summary: 'wallDemoSummaryDown',
    acts: [
      {
        rows: [[5, null], [12]],
        shots: [
          { ms: 800, caption: 'wallDemoGap' },
          { ms: 1600, caption: 'wallDemoGap', finger: '01', pick: ['01'] },
          { ms: 2200, caption: 'wallDemoCountUp', finger: '01', pick: ['01'], lit: ['10', '00'] },
          { ms: 2400, caption: 'wallBuilt', fill: { '01': 7 }, done: true },
        ],
      },
    ],
  },
  // The finger tries the left gap, which shakes its head; the middle gap has a brick above and a
  // neighbour that light up, and fills; then the left gap can be found too.
  start: {
    summary: 'wallDemoSummary',
    acts: [
      {
        rows: [[null, null, 4], [5, 7], [12]],
        shots: [
          { ms: 800, caption: 'wallDemoTitle' },
          { ms: 1900, caption: 'wallDemoNotYet', finger: '00', no: '00', want: '01' },
          { ms: 1900, caption: 'wallDemoThisOne', finger: '01', pick: ['01'], lit: ['11', '02'] },
          { ms: 1300, caption: 'wallDemoFound', finger: '01', fill: { '01': 3 } },
          { ms: 1900, caption: 'wallDemoNow', finger: '00', pick: ['00'], lit: ['10', '01'] },
          { ms: 2400, caption: 'wallBuilt', fill: { '00': 2 }, done: true },
        ],
      },
    ],
  },
  twins: { summary: 'wallDemoSummaryTwins', acts: [TWINS] },
  hundred: {
    summary: 'wallDemoSummaryHundred',
    acts: [
      {
        rows: [[null, 20, 40], [null, 60], [100]],
        crown: true,
        shots: [
          { ms: 1500, caption: 'wallDemoHundred' },
          { ms: 2200, caption: 'wallDemoDown', finger: '10', pick: ['10'], lit: ['20', '11'] },
          { ms: 1300, caption: 'wallDemoFound', fill: { '10': 40 } },
          { ms: 2200, caption: 'wallDemoDown', finger: '00', pick: ['00'], lit: ['10', '01'] },
          { ms: 2400, caption: 'wallBuilt', fill: { '00': 20 }, done: true },
        ],
      },
    ],
  },
  wrong: { summary: 'wallDemoSummaryWrong', acts: [WRONG] },
  order: { summary: 'wallDemoSummaryOrder', acts: [ORDER] },
  times: { summary: 'wallDemoSummaryTimes', acts: [TIMES] },
  timesTall: {
    summary: 'wallDemoSummaryTimesTall',
    acts: [
      {
        rows: [[2, 2, null], [4, null], [24]],
        times: true,
        shots: [
          { ms: 1200, caption: 'wallDemoTimes' },
          { ms: 2300, caption: 'wallDemoTimesDown', finger: '11', pick: ['11'], lit: ['20', '10'] },
          { ms: 1300, caption: 'wallDemoFound', fill: { '11': 6 } },
          { ms: 2000, caption: 'wallDemoNow', finger: '02', pick: ['02'], lit: ['11', '01'] },
          { ms: 2400, caption: 'wallBuilt', fill: { '02': 3 }, done: true },
        ],
      },
    ],
  },
  master: {
    summary: 'wallDemoSummaryMaster',
    acts: [TWINS, WRONG, ORDER, TIMES].map((act) => ({
      ...glimpse(act),
      shots: glimpse(act).shots.map((shot) => ({ ...shot, caption: 'wallDemoMaster' as const })),
    })),
  },
};

export interface FilmBrick {
  readonly key: string;
  /** Centre column and row from the bottom, for placing it. */
  readonly row: number;
  readonly col: number;
  readonly text: string;
  readonly looks: readonly string[];
  readonly bow: boolean;
  readonly crown: boolean;
}
export interface FilmSign {
  readonly key: string;
  readonly row: number;
  readonly col: number;
  readonly equal: boolean;
}
export interface FilmPicture {
  readonly act: number;
  readonly rows: number;
  readonly cols: number;
  readonly times: boolean;
  readonly wish: number | undefined;
  readonly bricks: readonly FilmBrick[];
  /** What stands between a brick and the next one: × on a times wall, = between twins. */
  readonly signs: readonly FilmSign[];
  readonly finger: { readonly row: number; readonly col: number } | undefined;
}
const place = (spot: Spot) => ({ row: Number(spot[0]), col: Number(spot[1]) });

/** How long each shot of a film stays, over all its acts. */
export function filmTimes(kind: WallDemoKind): readonly number[] {
  return shotsOf(kind).map(({ shot }) => shot.ms);
}
export function filmCaptions(kind: WallDemoKind): readonly WallKey[] {
  return shotsOf(kind).map(({ shot }) => shot.caption);
}
function shotsOf(kind: WallDemoKind) {
  return FILMS[kind].acts.flatMap((act, index) =>
    act.shots.map((shot, at) => ({ act, index, shot, at })),
  );
}

/** What a film shows at a step: every brick with its number and lights. */
export function filmPicture(kind: WallDemoKind, step: number): FilmPicture {
  const shots = shotsOf(kind);
  const { act, index, shot, at } = shots[Math.min(step, shots.length - 1)]!;
  const seen = act.shots.slice(0, at + 1);
  const bricks = act.rows.flatMap((row, r) =>
    row.map((value, c): FilmBrick => {
      const spot = `${r}${c}`;
      let text = value;
      let empty = value === null;
      let found = false;
      let col = c;
      for (const one of seen) {
        if (one.open === spot) empty = true;
        if (one.fill && spot in one.fill) {
          text = one.fill[spot]!;
          empty = false;
          found = true;
        }
        if (one.now && spot in one.now) text = one.now[spot]!;
        if (one.swap?.includes(spot)) col = place(one.swap.find((other) => other !== spot)!).col;
      }
      const looks = [
        empty ? 'gap' : '',
        found ? 'found' : '',
        shot.fill && spot in shot.fill ? 'pop' : '',
        shot.now && spot in shot.now ? 'pop' : '',
        shot.pick?.includes(spot) ? 'pick' : '',
        shot.lit?.includes(spot) ? 'lit' : '',
        shot.no === spot ? 'no' : '',
        shot.want === spot ? 'want' : '',
        shot.done ? 'done' : '',
        act.loose && r === 0 ? 'loose' : '',
      ].filter(Boolean);
      return {
        key: `${index}-${spot}`,
        row: r,
        col,
        text: empty ? '?' : String(text),
        looks,
        bow: !!act.twins?.includes(spot),
        crown: !!act.crown && r === act.rows.length - 1,
      };
    }),
  );
  const signs = act.rows.flatMap((row, r) =>
    row.slice(1).flatMap((_, c): FilmSign[] => {
      const equal = !!act.twins?.includes(`${r}${c}`) && !!act.twins.includes(`${r}${c + 1}`);
      return act.times || equal ? [{ key: `${index}-${r}${c}`, row: r, col: c, equal }] : [];
    }),
  );
  return {
    act: index,
    rows: act.rows.length,
    cols: act.rows[0]!.length,
    times: !!act.times,
    wish: act.wish,
    bricks,
    signs,
    finger: shot.finger === undefined ? undefined : place(shot.finger),
  };
}
