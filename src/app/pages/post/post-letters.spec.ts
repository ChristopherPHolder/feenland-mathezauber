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
  cardsIn,
  type Field,
  fly,
  houseAt,
  houseOf,
  inside,
  next,
  onPlan,
  same,
  type Token,
  type Village,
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
const home = (village: Village, letter: Letter) => houseOf(village, letter.to).at;
const lands = (village: Village, letter: Letter, route: readonly Token[]) =>
  fly(village, letter.start, route, home(village, letter), letter.pickups).landing;

describe('the villages', () => {
  it.each(stages)('give everything on level %i a field of its own', (_, stage) => {
    for (const { village } of rounds(stage)) {
      const { houses, office, ponds, cats, winds } = village;
      const all: Field[] = [
        office,
        ...houses.map((house) => house.at),
        ...ponds,
        ...cats,
        ...winds.map((wind) => wind.at),
      ];
      expect(all.every(inside)).toBe(true);
      expect(new Set(all.map(({ x, y }) => `${x},${y}`)).size).toBe(all.length);
      expect(new Set(houses.map((house) => house.who)).size).toBe(stage.houses);
      expect(cats).toHaveLength(stage.cats);
      expect(winds).toHaveLength(stage.winds);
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
    expect(postStage('post-15')).toBeUndefined();
    postStages.forEach((stage, index) =>
      expect(stage.masteryStars).toBe(POST_CARDS[index]!.masteryStars ?? 2),
    );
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
      const best = solve(village, letter.start, home(village, letter), letter.pickups, {
        loop: letter.loop,
        most: letter.most,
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
      if (stage.pile.length === 1) expect(new Set(best.route)).toEqual(new Set(['ahead']));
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
    // Now and then a village has no other letter to give; that is rare.
    expect(extra / (postStages.length * SEEDS * 2)).toBeGreaterThan(0.97);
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
