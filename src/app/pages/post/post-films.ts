import type { PostDemoKey } from './post-demo-text';
import type { PostFrame } from './post-frame';
import type { DemoKind } from './post-levels';
import {
  type Card,
  fly,
  houseOf,
  type Landing,
  type Pose,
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
export type Finger = Card | 'open' | 'fly' | 'house' | 'plan' | 'way' | null;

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
}
export interface Film {
  readonly to: Villager;
  readonly start: Pose;
  /** What lies beside the village: the pile, two houses to choose from, or the plan. */
  readonly side: 'pile' | 'houses' | 'plan';
  /** The cards the level has, as they lie on its pile. */
  readonly pile: readonly (Card | 'open')[];
  readonly named: boolean;
  /** Every card shows on the map as it is laid. */
  readonly steps: boolean;
  readonly shots: readonly Shot[];
}

interface Script {
  readonly to: Villager;
  readonly start: Pose;
  readonly route: readonly Token[];
}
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
  },
};

const CARD_MS = 640;

/** The pictures of a film, one after the other; it rests on the last one, the open door. */
export function filmOf(kind: DemoKind): Film {
  const { to, start, route } = SCRIPTS[kind];
  const home = houseOf(FILM_VILLAGE, to).at;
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
      ...more,
    });
  const flight = (way: readonly Token[], chosen = false) => {
    const { steps, landing } = fly(FILM_VILLAGE, start, way, home);
    let { heading: spin }: { heading: number } = start;
    for (const { kind: step, token, pose } of steps) {
      spin += step === 'left' ? -1 : step === 'right' ? 1 : 0;
      shot('capFly', CARD_MS, { pose, spin, lit: token, chosen });
    }
    const end = shots.at(-1)!;
    return { landing, pose: end.pose, spin };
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
    shot('capHome', 2200, { pose: end.pose, spin: end.spin, landing: 'home', chosen });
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
      shot(kind === 'names' ? 'capField' : 'capLetter', 1700);
      if (kind === 'towards') shot('capTowards', 1900);
      lay(kind === 'loop' ? 'capLoop' : kind === 'first' ? 'capShow' : 'capLay');
      shot('capFly', 700, { finger: 'fly' });
      deliver();
  }
  return {
    to,
    start,
    side: kind === 'where' ? 'houses' : kind === 'plan' ? 'plan' : 'pile',
    pile: ['left', 'ahead', 'right', ...(kind === 'loop' ? (['open'] as const) : [])],
    named: kind === 'names',
    steps: kind === 'first',
    shots,
  };
}

/** What the film's village shows in one picture. */
export function filmFrame(film: Film, shot: Shot): PostFrame {
  const home = shot.landing === 'home';
  const laying = film.steps && shot.lit === null && !shot.landing;
  const ghost = laying ? waySoFar(FILM_VILLAGE, film.start, shot.tokens as readonly Token[]) : null;
  return {
    village: FILM_VILLAGE,
    letter: 0,
    pose: shot.pose,
    spin: shot.spin,
    flying: 'wait',
    beat: 0,
    ms: 560,
    loose: [],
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
