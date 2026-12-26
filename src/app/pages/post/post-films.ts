import type { PostDemoKey } from './post-demo-text';
import type { PostFrame } from './post-frame';
import type { DemoKind } from './post-levels';
import {
  type Basic,
  fly,
  houseOf,
  type Landing,
  type Pose,
  type Rules,
  type Token,
  type Village,
  type Villager,
  waySoFar,
} from './post-village';

/** The film's village is made up and always the same; no letter of a round comes from it. */
export const FILM_VILLAGE: Village = {
  seed: 1,
  houses: [
    { who: 'fox', at: { x: 1, y: 1 } },
    { who: 'bear', at: { x: 3, y: 1 } },
    { who: 'frog', at: { x: 4, y: 3 } },
    { who: 'hedgehog', at: { x: 0, y: 2 } },
  ],
  office: { x: 1, y: 4 },
  ponds: [{ x: 3, y: 4 }],
  cats: [],
  winds: [],
};

/** Where the film's finger is: over a card of the pile, over Fly, and so on. */
export type Finger = Token | 'fly' | 'house' | 'plan' | 'way' | null;

/** One picture of a film. */
export interface Shot {
  readonly caption: PostDemoKey;
  readonly ms: number;
  readonly pose: Pose;
  readonly spin: number;
  readonly tokens: readonly (Token | 'gap')[];
  readonly lit: number | null;
  /** The card of the way that is marked, to be swapped. */
  readonly marked: number | null;
  readonly finger: Finger;
  readonly landing: Landing | null;
  readonly chosen: boolean;
  /** How many houses of a mail round have their letter. */
  readonly served: number;
}
export interface Film {
  readonly to: Villager;
  readonly start: Pose;
  /** What lies beside the village: the pile, two houses to choose from, or the plan. */
  readonly side: 'pile' | 'houses' | 'plan';
  /** The cards the level has, as they lie on its pile. */
  readonly pile: readonly Token[];
  readonly village: Village;
  readonly rules: Rules;
  /** The houses to call at first. */
  readonly stops: readonly Villager[];
  readonly named: boolean;
  /** Every card shows on the map as it is laid. */
  readonly steps: boolean;
  readonly shots: readonly Shot[];
}

interface Script {
  readonly to: Villager;
  readonly start: Pose;
  readonly route: readonly Token[];
  readonly pile?: readonly Token[];
  readonly rules?: Rules;
  readonly stops?: readonly Villager[];
  readonly village?: Village;
}
const TURNS: readonly Token[] = ['left', 'ahead', 'right'];
const PACK: readonly Basic[] = ['ahead', 'ahead', 'right'];
const AWAY: Script = {
  to: 'bear',
  start: { x: 1, y: 3, heading: 0 },
  route: ['ahead', 'right', 'ahead', 'ahead'],
};
const SCRIPTS: Readonly<Record<DemoKind, Script>> = {
  first: {
    to: 'bear',
    start: { x: 2, y: 3, heading: 0 },
    route: ['ahead', 'ahead', 'right', 'ahead'],
  },
  lay: {
    ...AWAY,
    start: { x: 1, y: 2, heading: 0 },
    route: ['right', 'ahead', 'ahead', 'left', 'ahead'],
  },
  towards: {
    to: 'frog',
    start: { x: 2, y: 1, heading: 2 },
    route: ['ahead', 'ahead', 'left', 'ahead', 'ahead'],
  },
  gaps: {
    to: 'frog',
    start: { x: 2, y: 1, heading: 2 },
    route: ['ahead', 'ahead', 'left', 'ahead', 'ahead'],
  },
  mend: { to: 'fox', start: { x: 1, y: 4, heading: 0 }, route: ['ahead', 'ahead', 'ahead'] },
  where: {
    to: 'bear',
    start: { x: 1, y: 4, heading: 1 },
    route: ['ahead', 'ahead', 'left', 'ahead', 'ahead', 'ahead'],
  },
  plan: { to: 'fox', start: { x: 1, y: 4, heading: 0 }, route: [] },
  names: { to: 'fox', start: { x: 1, y: 4, heading: 0 }, route: ['ahead', 'ahead', 'ahead'] },
  loop: {
    to: 'bear',
    start: { x: 0, y: 4, heading: 0 },
    route: ['open', 'ahead', 'right', 'ahead', 'left', 'close'],
    pile: [...TURNS, 'open'],
  },
  stops: {
    to: 'fox',
    start: { x: 0, y: 4, heading: 0 },
    route: ['ahead', 'ahead', 'right', 'ahead', 'left', 'ahead'],
    rules: { inOrder: true },
    stops: ['hedgehog'],
  },
  compass: {
    to: 'bear',
    start: { x: 2, y: 3, heading: 2 },
    route: ['north', 'north', 'east'],
    pile: ['north', 'east', 'south', 'west'],
    rules: { north: 0 },
  },
  without: {
    to: 'frog',
    start: { x: 1, y: 3, heading: 0 },
    route: ['left', 'left', 'left', 'ahead', 'ahead', 'ahead'],
    pile: ['left', 'ahead'],
  },
  rainbow: {
    to: 'bear',
    start: { x: 0, y: 4, heading: 0 },
    route: ['ahead', 'ahead'],
    village: {
      ...FILM_VILLAGE,
      rainbow: [
        { x: 0, y: 3 },
        { x: 3, y: 2 },
      ],
    },
  },
  pack: {
    to: 'bear',
    start: { x: 1, y: 3, heading: 0 },
    route: ['pack', 'ahead', 'ahead'],
    pile: [...TURNS, 'pack'],
    rules: { pack: PACK },
  },
  times: {
    to: 'bear',
    start: { x: 0, y: 1, heading: 1 },
    route: ['open', 'ahead', 'x3'],
    pile: ['x2', 'x3', 'x4', 'x5'],
  },
};

const CARD_MS = 640;
/** What is said while the way is laid, where a film has something new to show. */
const TOLD: Partial<Record<DemoKind, PostDemoKey>> = {
  first: 'capShow',
  loop: 'capLoop',
  compass: 'capCompass',
  without: 'capAround',
  rainbow: 'capRainbow',
  pack: 'capPack',
};

/** The pictures of a film, one after the other; it rests on the last one, the open door. */
export function filmOf(kind: DemoKind): Film {
  const {
    to,
    start,
    route,
    pile = TURNS,
    rules = {},
    stops = [],
    village = FILM_VILLAGE,
  } = SCRIPTS[kind];
  const home = houseOf(village, to).at;
  const pickups = stops.map((who) => houseOf(village, who).at);
  const shots: Shot[] = [];
  let tokens: readonly (Token | 'gap')[] = [];
  const shot = (caption: PostDemoKey, ms: number, more: Partial<Shot> = {}) =>
    shots.push({
      caption,
      ms,
      pose: start,
      spin: start.heading,
      tokens,
      lit: null,
      marked: null,
      finger: null,
      landing: null,
      chosen: false,
      served: 0,
      ...more,
    });
  const flight = (way: readonly Token[], chosen = false) => {
    const { steps, landing } = fly(village, start, way, home, pickups, rules);
    let { heading: spin }: { heading: number } = start;
    let served = 0;
    for (const { kind: step, token, pose, picked } of steps) {
      served += picked.length;
      spin += step === 'left' ? -1 : step === 'right' ? 1 : 0;
      shot('capFly', step === 'slid' ? 1100 : CARD_MS, { pose, spin, lit: token, chosen, served });
    }
    const end = shots.at(-1)!;
    return { landing, pose: end.pose, spin, served };
  };
  const lay = (caption: PostDemoKey) => {
    for (const [index, card] of route.entries()) {
      if (card === 'close') continue;
      if (card === 'open') {
        shot(caption, 600, { finger: 'open' });
        tokens = ['open', 'close'];
        shot(caption, 1100, { finger: 'open' });
        continue;
      }
      shot(caption, 420, { finger: card });
      tokens = route.includes('open')
        ? [...route.slice(0, index + 1), 'close']
        : route.slice(0, index + 1);
      shot(caption, 420, { finger: card });
    }
  };
  const deliver = (chosen = false) => {
    const end = flight(tokens as readonly Token[], chosen);
    shot('capHome', 2200, {
      pose: end.pose,
      spin: end.spin,
      landing: 'home',
      chosen,
      served: stops.length ? end.served + 1 : 0,
    });
  };

  switch (kind) {
    case 'where':
      tokens = route;
      shot('capWhere', 2600);
      shot('capWhere', 900, { finger: 'house' });
      shot('capWhere', 700, { finger: 'house', chosen: true });
      deliver(true);
      break;
    case 'plan':
      shot('capLetter', 2000);
      shot('capPlan', 1700);
      shot('capPlan', 900, { finger: 'plan' });
      shot('capPlan', 800, { finger: 'plan', chosen: true });
      shot('capHome', 2200, {
        pose: { ...home, heading: 0 },
        spin: 0,
        landing: 'home',
        chosen: true,
      });
      break;
    case 'mend': {
      const spoilt: Token[] = ['ahead', 'right', 'ahead'];
      tokens = spoilt;
      shot('capWrong', 1000);
      const end = flight(spoilt);
      shot('capWrong', 1500, { pose: end.pose, spin: end.spin, landing: end.landing });
      shot('capSwap', 900, { finger: 'way' });
      shot('capSwap', 700, { finger: 'way', marked: 1 });
      shot('capSwap', 700, { finger: 'ahead', marked: 1 });
      tokens = route;
      shot('capSwap', 900, { finger: 'ahead', marked: 1 });
      shot('capFly', 700, { finger: 'fly' });
      deliver();
      break;
    }
    case 'times':
      tokens = route.map((one, index) => (index === route.length - 1 ? 'gap' : one));
      shot('capLetter', 1700);
      shot('capTimes', 1900);
      shot('capTimes', 800, { finger: 'x3' });
      tokens = route;
      shot('capTimes', 900, { finger: 'x3' });
      shot('capFly', 700, { finger: 'fly' });
      deliver();
      break;
    case 'gaps':
      tokens = route.map((one) => (one === 'ahead' ? one : 'gap'));
      shot('capTowards', 1900);
      shot('capGap', 1100, { finger: 'left' });
      tokens = route;
      shot('capGap', 900, { finger: 'left' });
      shot('capFly', 700, { finger: 'fly' });
      deliver();
      break;
    default:
      shot(kind === 'names' ? 'capField' : kind === 'stops' ? 'capStops' : 'capLetter', 1700);
      if (kind === 'towards') shot('capTowards', 1900);
      if (TOLD[kind]) shot(TOLD[kind], 1500);
      lay(TOLD[kind] ?? 'capLay');
      shot('capFly', 700, { finger: 'fly' });
      deliver();
  }
  return {
    to,
    start,
    side: kind === 'where' ? 'houses' : kind === 'plan' ? 'plan' : 'pile',
    pile,
    village,
    rules,
    stops,
    named: kind === 'names',
    steps: kind === 'first',
    shots,
  };
}

/** What the film's village shows in one picture. */
export function filmFrame(
  film: Film,
  shot: Shot,
  letters: readonly string[] = ['N', 'E', 'S', 'W'],
): PostFrame {
  const { village, rules, stops } = film;
  const home = shot.landing === 'home';
  const laying = film.steps && shot.lit === null && !shot.landing;
  const ghost = laying
    ? waySoFar(village, film.start, shot.tokens as readonly Token[], rules)
    : null;
  return {
    village,
    letter: 0,
    pose: shot.pose,
    spin: shot.spin,
    flying: 'wait',
    beat: 0,
    ms: 560,
    loose: [],
    stops: stops.length
      ? [...stops, film.to].map((who, index) => ({
          who,
          nr: index + 1,
          done: index < shot.served,
        }))
      : [],
    compass: rules.north === undefined ? null : { north: rules.north, letters },
    to: home || (film.side !== 'houses' && !film.named) ? film.to : null,
    trail: ghost?.fields ?? [],
    ghost,
    landing: shot.landing,
    door: home ? film.to : null,
    names: film.named,
    sky: null,
    rain: false,
    tailwind: false,
    express: false,
    finished: false,
    cheers: 0,
    slips: 0,
  };
}
