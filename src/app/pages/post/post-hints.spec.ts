import { describe, expect, it } from 'vite-plus/test';
import { Locale } from '../../core/messages';
import { seeded } from '../../core/random';
import { choiceHint, flightHint } from './post-hints';
import { createSack, fillings, misreadings, postStages } from './post-letters';
import { postText } from './post-messages';
import { solve } from './post-solver';
import {
  type Card,
  fly,
  houseOf,
  type Pose,
  type Rules,
  type Token,
  type Village,
} from './post-village';

const LOCALES: readonly Locale[] = ['en', 'de', 'es', 'fr'];
const village: Village = {
  seed: 1,
  houses: [
    { who: 'fox', at: { x: 2, y: 1 } },
    { who: 'bear', at: { x: 4, y: 2 } },
  ],
  office: { x: 2, y: 4 },
  ponds: [{ x: 0, y: 2 }],
  cats: [{ x: 3, y: 3 }],
  winds: [{ at: { x: 1, y: 4 }, to: 0 }],
};
const hint = (start: Pose, route: readonly Token[], pickups = [] as { x: number; y: number }[]) => {
  const to = village.houses[1]!.at;
  return flightHint(
    village,
    { start, pickups },
    route,
    to,
    fly(village, start, route, to, pickups),
  );
};
const post: Pose = { x: 2, y: 4, heading: 0 };

describe('help after a flight', () => {
  it('has nothing to say about a letter that arrived', () => {
    expect(hint(post, ['ahead', 'ahead', 'right', 'ahead', 'ahead'])).toEqual([]);
  });

  it('knows the slips children make', () => {
    // Left and right swapped.
    expect(hint(post, ['ahead', 'ahead', 'left', 'ahead', 'ahead'])).toEqual([
      'sawPond',
      'lookTurn',
    ]);
    // The field it stands on counted along.
    expect(hint(post, ['ahead', 'ahead', 'right', 'ahead'])).toEqual(['sawMeadow', 'lookCount']);
    // The last field forgotten, right after a turn.
    expect(hint({ x: 3, y: 1, heading: 1 }, ['ahead', 'right'])).toEqual([
      'sawMeadow',
      'lookCount',
    ]);
    // Only turned.
    expect(hint(post, ['right'])).toEqual(['sawStill', 'lookAhead']);
    // Straight into the cat.
    expect(hint(post, ['ahead', 'right', 'ahead', 'ahead', 'left', 'ahead'])).toEqual([
      'sawCat',
      'lookCat',
    ]);
    expect(hint(post, ['left', 'ahead', 'ahead', 'ahead'])[0]).toBe('sawEdge');
    expect(hint(post, ['ahead', 'ahead', 'right', 'ahead', 'ahead'], [{ x: 1, y: 1 }])).toEqual([
      'sawForgot',
      'lookLetter',
    ]);
  });

  it('speaks of the other side once the dragon has looked at the child', () => {
    const start: Pose = { x: 3, y: 0, heading: 2 };
    expect(hint(start, ['ahead', 'ahead', 'right', 'ahead'])).toEqual(['sawMeadow', 'lookTowards']);
  });

  it('answers every misreading of every level, and never says how many or which card', () => {
    let seen = 0;
    for (const stage of postStages)
      for (let seed = 0; seed < 12; seed++) {
        const sack = createSack(stage, seeded(seed * 7 + stage.stage));
        for (const letter of sack.letters) {
          const to = houseOf(sack.village, letter.to).at;
          const right = letter.given.length
            ? letter.given
            : (solve(sack.village, letter.start, to, letter.pickups, {
                loop: letter.loop,
                most: letter.most,
                rules: letter.rules,
                cards: letter.pile.filter((one): one is Card => one !== 'open'),
              })?.route ?? []);
          for (const route of [
            ...misreadings(letter.start, right),
            ...(stage.stage === 20 ? fillings(right, letter.gaps, letter.pile) : []),
            ...(right.length > 1 ? [right.slice(0, -1), right.slice(1)] : []),
          ]) {
            const flight = fly(sack.village, letter.start, route, to, letter.pickups, letter.rules);
            const keys = flightHint(sack.village, letter, route, to, flight);
            if (flight.landing === 'home') {
              expect(keys).toEqual([]);
              continue;
            }
            seen++;
            expect(keys).toHaveLength(2);
            for (const locale of LOCALES)
              for (const key of keys) expect(postText(locale, key)).not.toMatch(/\d|\{/);
          }
        }
      }
    expect(seen).toBeGreaterThan(2000);
  });
});

describe('help with the rules of their own', () => {
  const told = (
    route: readonly Token[],
    more: { rules?: Rules; stops?: ['fox']; pile?: readonly Token[]; village?: Village },
  ) => {
    const place = more.village ?? village;
    const to = place.houses[1]!.at;
    const pickups = more.stops ? [place.houses[0]!.at] : [];
    const letter = { start: post, pickups, ...more };
    return flightHint(place, letter, route, to, fly(place, post, route, to, pickups, more.rules));
  };

  it('tells a mail round that stopped too early from one in the wrong order', () => {
    const round = { stops: ['fox'] as ['fox'], rules: { inOrder: true } };
    expect(told(['ahead', 'ahead', 'ahead'], round)).toEqual(['sawFirstOnly', 'lookStop']);
    expect(told(['ahead', 'ahead', 'right', 'ahead', 'ahead'], round)).toEqual([
      'sawForgotStop',
      'lookStop',
    ]);
  });

  it('sends a child to the sign with the N, or lets it count again', () => {
    const pile: Token[] = ['north', 'east', 'south', 'west'];
    const more = { rules: { north: 1 } as const, pile };
    // North is on the right here; the child took it for the back.
    expect(told(['north', 'north', 'east', 'east'], more)[1]).toBe('lookCompass');
    expect(told(['west', 'west', 'north'], more)[1]).toBe('lookCount');
  });

  it('knows the missing turn, the rainbow, the wide card and the number', () => {
    expect(told(['ahead', 'ahead', 'left', 'ahead', 'ahead'], { pile: ['left', 'ahead'] })[1]).toBe(
      'lookAround',
    );
    const bow: Village = {
      ...village,
      cats: [],
      rainbow: [
        { x: 2, y: 3 },
        { x: 0, y: 0 },
      ],
    };
    expect(told(['ahead', 'right', 'ahead', 'right', 'ahead'], { village: bow })[1]).toBe(
      'lookRainbow',
    );
    expect(told(['pack', 'ahead'], { rules: { pack: ['ahead', 'ahead', 'left'] } })[1]).toBe(
      'lookPack',
    );
    expect(told(['open', 'ahead', 'x2'], { pile: ['x2', 'x3', 'x4', 'x5'] })[1]).toBe('lookTimes');
  });
});

describe('help after a wrong house', () => {
  it('says where to look, first one thing and then another', () => {
    expect(choiceHint({ mode: 'where', turn: 0 }, 1)).toBe('lookFollow');
    expect(choiceHint({ mode: 'where', turn: 0 }, 2)).toBe('lookFinger');
    expect(choiceHint({ mode: 'plan', turn: 0 }, 1)).toBe('lookPond');
    expect(choiceHint({ mode: 'plan', turn: 0 }, 2)).toBe('lookOffice');
    expect(choiceHint({ mode: 'spot', turn: 3 }, 1)).toBe('lookTurned');
    expect(choiceHint({ mode: 'spot', turn: 3 }, 3)).toBe('lookPond');
  });
});
