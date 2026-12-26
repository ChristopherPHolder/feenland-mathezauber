import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { POST_CARDS } from './post-levels';
import {
  createSack,
  fillings,
  type Letter,
  mendings,
  postStage,
  type PostStage,
  postStages,
  type Sack,
  withComeback,
} from './post-letters';
import { solve, turnsIn } from './post-solver';
import {
  type Card,
  cardsIn,
  type Field,
  fieldName,
  fly,
  houseAt,
  houseOf,
  inside,
  next,
  isClosing,
  onPlan,
  overRainbow,
  POINTS,
  type Pose,
  same,
  type Token,
  type Village,
  VILLAGERS,
} from './post-village';

const SEEDS = 60;
const stages = postStages.map((stage) => [stage.stage, stage] as const);
const sacks = new Map<number, Sack[]>();
/** The rounds of a level, made once for the whole file. */
function rounds(stage: PostStage): readonly Sack[] {
  let made = sacks.get(stage.stage);
  if (!made) {
    made = Array.from({ length: SEEDS }, (_, seed) =>
      createSack(stage, seeded(seed * 31 + stage.stage)),
    );
    sacks.set(stage.stage, made);
  }
  return made;
}
const each = (stage: PostStage, check: (letter: Letter, village: Village, name: string) => void) =>
  rounds(stage).forEach(({ village, letters }, seed) =>
    letters.forEach((letter) => check(letter, village, `level ${stage.stage}, seed ${seed}`)),
  );
/** The cards of the pile that are laid one by one. */
const basics = ({ pile }: Letter) =>
  pile.filter((one): one is Card => one !== 'open' && !isClosing(one));
const home = (village: Village, letter: Letter) => houseOf(village, letter.to).at;
const lands = (village: Village, letter: Letter, route: readonly Token[]) =>
  fly(village, letter.start, route, home(village, letter), letter.pickups, letter.rules).landing; // prettier-ignore

describe('the villages', () => {
  it.each(stages)('give everything on level %i a field of its own', (_, stage) => {
    for (const { village } of rounds(stage)) {
      const { houses, office, ponds, cats, winds, rainbow } = village;
      const all: Field[] = [
        office,
        ...houses.map((house) => house.at),
        ...ponds,
        ...cats,
        ...winds.map((wind) => wind.at),
        ...(rainbow ?? []),
      ];
      expect(all.every(inside)).toBe(true);
      expect(new Set(all.map(({ x, y }) => `${x},${y}`)).size).toBe(all.length);
      expect(new Set(houses.map((house) => house.who)).size).toBe(stage.houses);
      expect(cats).toHaveLength(stage.cats);
      expect(winds).toHaveLength(stage.winds);
      expect(!!rainbow).toBe(stage.rainbow);
      for (const wind of winds) {
        const blown = next(wind.at, wind.to);
        expect(inside(blown)).toBe(true);
        expect([...cats, ...winds.map((one) => one.at)].some((one) => same(one, blown))).toBe(
          false,
        );
      }
    }
  });
});

describe('the letters', () => {
  it('has as many levels as the catalog', () => {
    expect(postStages).toHaveLength(POST_CARDS.length);
    expect(postStage('post-3')!.stage).toBe(3);
    expect(postStage('post-21')).toBeUndefined();
    postStages.forEach((stage, index) => {
      expect(stage.stage).toBe(POST_CARDS[index]!.stage);
      expect(stage.masteryStars).toBe(stage.stage === 14 ? 3 : 2);
    });
    expect(postStages.at(-1)!.stage).toBe(14);
  });

  it.each(stages)('never asks the same thing twice in a round of level %i', (_, stage) => {
    for (const { letters } of rounds(stage)) {
      expect(letters).toHaveLength(stage.orders.length);
      expect(new Set(letters.map((letter) => letter.key)).size).toBe(letters.length);
    }
  });

  it.each(stages)('can be delivered with the cards on offer, level %i', (_, stage) => {
    each(stage, (letter, village, name) => {
      if (letter.mode === 'plan' || letter.mode === 'spot') return;
      const order = stage.orders[letter.slot]!;
      // The loop with its number is laid already, and need not be the shortest way.
      if (order.times) return;
      const best = solve(village, letter.start, home(village, letter), letter.pickups, {
        loop: letter.loop,
        most: letter.most,
        rules: letter.rules,
        ...(letter.mode === 'lay' ? { cards: basics(letter) } : {}),
      })!;
      expect(best, name).not.toBeNull();
      expect(best.cards, name).toBe(letter.best);
      expect(best.cards, name).toBe(cardsIn(best.route));
      expect(lands(village, letter, best.route), name).toBe('home');
      expect(best.cards, name).toBeGreaterThanOrEqual(order.cards![0]);
      expect(best.cards, name).toBeLessThanOrEqual(order.cards![1]);
      expect(letter.most, name).toBeGreaterThanOrEqual(best.cards);
      if (order.turns) {
        expect(turnsIn(best.route), name).toBeGreaterThanOrEqual(order.turns[0]);
        expect(turnsIn(best.route), name).toBeLessThanOrEqual(order.turns[1]);
      }
      expect(order.heads, name).toContain(letter.start.heading);
      expect(same(letter.start, home(village, letter)), name).toBe(false);
    });
  });

  it('finds no shorter way than trying every route out', () => {
    const stage = postStage('post-4')!;
    const cards = ['ahead', 'left', 'right'] as const;
    for (const { village, letters } of rounds(stage).slice(0, 4))
      for (const letter of letters.filter((one) => one.best <= 6)) {
        let routes: Token[][] = [[]];
        let length = 0;
        while (!routes.some((route) => lands(village, letter, route) === 'home')) {
          routes = routes.flatMap((route) => cards.map((card) => [...route, card]));
          length++;
          expect(length).toBeLessThanOrEqual(letter.best);
        }
        expect(length).toBe(letter.best);
      }
  });

  it('starts the first letter at the post office and mostly goes on from door to door', () => {
    let linked = 0;
    let all = 0;
    for (const stage of postStages)
      for (const { village, letters } of rounds(stage))
        letters.forEach((letter, index) => {
          if (!index) return;
          all++;
          if (same(letter.start, home(village, letters[index - 1]!))) linked++;
        });
    expect(linked / all).toBeGreaterThan(0.5);
  });

  it('looks away from the child first, and towards it where left and right change sides', () => {
    each(postStage('post-2')!, ({ start }) => expect(start.heading).toBe(0));
    each(postStage('post-3')!, ({ start }) => expect(start.heading).not.toBe(2));
    each(postStage('post-5')!, ({ start }) => expect(start.heading).toBe(2));
  });

  it('puts loose letters on empty grass, off the shortest way once that is the point', () => {
    for (const id of ['post-4', 'post-13', 'post-14'])
      each(postStage(id)!, ({ pickups, start }, village) => {
        for (const at of pickups) {
          expect(houseAt(village, at)).toBeNull();
          expect(same(at, start)).toBe(false);
          expect(
            [...village.ponds, ...village.cats, village.office].some((one) => same(one, at)),
          ).toBe(false);
        }
      });
    const stage = postStage('post-4')!;
    each(stage, (letter, village) => {
      if (!stage.orders[letter.slot]!.detour) return;
      const straight = solve(village, letter.start, home(village, letter))!;
      expect(straight.cards).toBeLessThan(letter.best);
    });
  });

  it('leaves a turn open that only one choice fills', () => {
    each(postStage('post-6')!, (letter, village) => {
      expect(letter.gaps.length).toBeGreaterThan(0);
      for (const gap of letter.gaps) expect(['left', 'right']).toContain(letter.given[gap]);
      const arriving = fillings(letter.given, letter.gaps).filter(
        (route) => lands(village, letter, route) === 'home',
      );
      expect(arriving).toEqual([letter.given]);
    });
  });

  it('spoils exactly one card, and exactly one other card mends it', () => {
    for (const id of ['post-7', 'post-14'])
      each(postStage(id)!, (letter, village, name) => {
        if (letter.mode !== 'mend') return;
        expect(lands(village, letter, letter.given), name).not.toBe('home');
        const mended = mendings(letter.given).filter(
          (route) => lands(village, letter, route) === 'home',
        );
        expect(mended, name).toHaveLength(1);
      });
  });

  it('ends a laid route at one of the houses to choose from, with a slip at another', () => {
    for (const id of ['post-8', 'post-14'])
      each(postStage(id)!, (letter, village, name) => {
        if (letter.mode !== 'where') return;
        const { end, landing } = fly(village, letter.start, letter.given, home(village, letter));
        expect(landing, name).toBe('home');
        expect(
          letter.options.filter((who) => same(houseOf(village, who).at, end)),
          name,
        ).toEqual([letter.to]);
        expect(new Set(letter.options).size, name).toBe(4);
      });
  });

  it('sets a trap for whoever does not turn the plan along', () => {
    each(postStage('post-9')!, ({ turn }) => expect(turn).toBe(0));
    each(postStage('post-10')!, (letter, village, name) => {
      expect([1, 2, 3], name).toContain(letter.turn);
      const at = home(village, letter);
      const trap = houseAt(
        village,
        onPlan(at, letter.mode === 'plan' ? -letter.turn : letter.turn),
      );
      expect(trap, name).not.toBeNull();
      expect(trap!.who, name).not.toBe(letter.to);
      if (letter.mode === 'spot') expect(letter.options, name).toContain(trap!.who);
    });
    for (const at of [
      { x: 1, y: 0 },
      { x: 4, y: 3 },
    ]) {
      expect(onPlan(onPlan(at, 1), 3)).toEqual(at);
      expect(onPlan(at, 4)).toEqual(at);
    }
    // The back left corner of the village is the back right corner of a plan turned once.
    expect(onPlan({ x: 0, y: 0 }, 1)).toEqual({ x: 4, y: 0 });
  });

  it('makes the wind worth using', () => {
    each(postStage('post-12')!, (letter, village) => {
      const calm = solve({ ...village, winds: [] }, letter.start, home(village, letter));
      expect(!calm || calm.cards > letter.best).toBe(true);
    });
  });

  it('has no room for a route without the loop card where that is the point', () => {
    each(postStage('post-13')!, (letter, village, name) => {
      expect(letter.loop, name).toBe(true);
      const { start, pickups, most, best } = letter;
      expect(solve(village, start, home(village, letter), pickups, { most }), name).toBeNull();
      expect(most, name).toBe(best + 1);
    });
  });
});

describe('the levels with rules of their own', () => {
  it('calls at every house in the order on the envelope', () => {
    each(postStage('post-15')!, (letter, village, name) => {
      const { stops, pickups, start, to, best, rules } = letter;
      expect(stops, name).toHaveLength(pickups.length);
      stops.forEach((who, n) => expect(houseOf(village, who).at, name).toEqual(pickups[n]));
      expect(new Set([...stops, to]).size, name).toBe(stops.length + 1);
      // Straight to the last door is never enough, and with three houses not any order is.
      expect(solve(village, start, home(village, letter))!.cards, name).toBeLessThan(best);
      const { route } = solve(village, start, home(village, letter), pickups, { rules })!;
      const { steps } = fly(village, start, route, home(village, letter), pickups, rules);
      expect(steps.flatMap(({ picked }) => picked), name).toEqual(pickups.map((_, n) => n)); // prettier-ignore
      if (stops.length > 1)
        expect(solve(village, start, home(village, letter), pickups)!.cards, name).toBeLessThan(best); // prettier-ignore
    });
  });

  it('flies by the compass, wherever north is', () => {
    const norths = new Set<number>();
    each(postStage('post-16')!, ({ rules, pile, start, best }, village, name) => {
      norths.add(rules.north!);
      expect(pile, name).toEqual(POINTS);
      POINTS.forEach((point, n) => {
        const { steps } = fly(village, start, [point], start, [], rules);
        const way = ((rules.north! + n) % 4) as 0 | 1 | 2 | 3;
        // The dragon turns there by itself; a cat or the edge may stop it then.
        expect(steps.at(-1)!.pose.heading, name).toBe(way);
      });
      expect(best, name).toBeGreaterThanOrEqual(3);
    });
    expect([...norths].sort((a, b) => a! - b!)).toEqual([0, 1, 2, 3]);
  });

  it('has no card for a turn that would be handy', () => {
    each(postStage('post-17')!, (letter, village, name) => {
      const { pile, start, best } = letter;
      expect(pile, name).toHaveLength(2);
      const missing = pile.includes('left') ? 'right' : 'left';
      expect(pile, name).not.toContain(missing);
      expect(solve(village, start, home(village, letter))!.cards, name).toBeLessThan(best);
      const { route } = solve(village, start, home(village, letter), [], { cards: basics(letter) })!; // prettier-ignore
      expect(route, name).not.toContain(missing);
    });
  });

  it('makes the rainbow worth using', () => {
    each(postStage('post-18')!, (letter, village, name) => {
      const [one, other] = village.rainbow!;
      expect(overRainbow(village, one), name).toEqual(other);
      expect(overRainbow(village, other), name).toEqual(one);
      const walked = solve({ ...village, rainbow: undefined }, letter.start, home(village, letter));
      expect(!walked || walked.cards > letter.best, name).toBe(true);
      const { route } = solve(village, letter.start, home(village, letter))!;
      const { steps } = fly(village, letter.start, route, home(village, letter));
      expect(steps.some(({ kind }) => kind === 'slid'), name).toBe(true); // prettier-ignore
    });
  });

  it('has no room without the ready-made card', () => {
    each(postStage('post-19')!, (letter, village, name) => {
      const { rules, most, best, start, pickups } = letter;
      expect(rules.pack, name).toHaveLength(3);
      expect(most, name).toBe(best + 1);
      expect(solve(village, start, home(village, letter), pickups, { most }), name).toBeNull();
    });
  });

  it('leaves the number open, and only one brings the letter home', () => {
    const right = new Set<Token>();
    each(postStage('post-20')!, (letter, village, name) => {
      const { given, gaps, pile } = letter;
      expect(gaps, name).toHaveLength(1);
      expect(pile, name).toEqual(['x2', 'x3', 'x4', 'x5']);
      const arrive = fillings(given, gaps, pile).filter((route) => lands(village, letter, route) === 'home'); // prettier-ignore
      expect(arrive, name).toEqual([given]);
      right.add(given[gaps[0]!]!);
    });
    expect(right.size).toBe(4);
  });

  it('has the usual three cards everywhere else', () => {
    for (const stage of postStages.filter((one) => one.stage < 15))
      each(stage, ({ pile, mode, loop, rules, stops }) => {
        expect(rules).toEqual({});
        expect(stops).toEqual([]);
        if (mode === 'gaps') expect(pile).toEqual(['left', 'right']);
        else expect(pile).toEqual(['left', 'ahead', 'right', ...(loop ? ['open'] : [])]);
      });
  });

  it('knows a card with three others, and a loop with another number', () => {
    const village: Village = { seed: 1, houses: [{ who: VILLAGERS[0], at: { x: 3, y: 2 } }], office: { x: 0, y: 4 }, ponds: [], cats: [], winds: [], rainbow: [{ x: 0, y: 2 }, { x: 4, y: 3 }] }; // prettier-ignore
    const start: Pose = { x: 0, y: 4, heading: 0 };
    const at = (route: Token[], rules = {}) => fieldName(fly(village, start, route, start, [], rules).end); // prettier-ignore
    expect(at(['pack'], { pack: ['right', 'ahead', 'ahead'] })).toBe('C1');
    expect(at(['right', 'open', 'ahead', 'x2'])).toBe('C1');
    expect(at(['right', 'open', 'ahead', 'x4'])).toBe('E1');
    // Onto the rainbow, over to its other end, and on from there.
    expect(at(['ahead', 'ahead'])).toBe('E2');
    expect(at(['ahead', 'ahead', 'ahead', 'ahead'])).toBe('E4');
    expect(cardsIn(['pack', 'open', 'ahead', 'x5'])).toBe(3);
  });
});

describe('second chances', () => {
  it('bring another letter of the same kind before the last one, two at most', () => {
    let extra = 0;
    for (const stage of postStages)
      rounds(stage).forEach((sack, seed) => {
        let after = sack;
        for (const index of [0, 1, 2]) after = withComeback(stage, after, index, seeded(seed));
        const { letters, comebackOf } = after;
        extra += letters.length - sack.letters.length;
        expect(letters.length - sack.letters.length).toBeLessThanOrEqual(2);
        expect(letters.at(-1)).toBe(sack.letters.at(-1));
        expect(new Set(letters.map((letter) => letter.key)).size).toBe(letters.length);
        comebackOf.forEach((of, index) => {
          if (of === null) return;
          expect(letters[index]!.slot).toBe(letters[of]!.slot);
          expect(letters[index]!.mode).toBe(letters[of]!.mode);
        });
      });
    // Every slip can be made good, also where the village has no new letter left.
    expect(extra).toBe(postStages.length * SEEDS * 2);
  });

  it('gives the last letter and a second chance no other', () => {
    const stage = postStage('post-2')!;
    const sack = rounds(stage)[0]!;
    expect(withComeback(stage, sack, sack.letters.length - 1)).toBe(sack);
    const once = withComeback(stage, sack, 0, seeded(3));
    expect(withComeback(stage, once, 0, seeded(4))).toBe(once);
    expect(withComeback(stage, once, once.letters.length - 2, seeded(4))).toBe(once);
  });
});
