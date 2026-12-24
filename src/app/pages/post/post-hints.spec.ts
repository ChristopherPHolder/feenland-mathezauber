import { describe, expect, it } from 'vite-plus/test';
import { Locale } from '../../core/messages';
import { seeded } from '../../core/random';
import { choiceHint, flightHint } from './post-hints';
import { createSack, misreadings, postStages } from './post-letters';
import { postText } from './post-messages';
import { solve } from './post-solver';
import { fly, houseOf, type Pose, type Token, type Village } from './post-village';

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
              })?.route ?? []);
          for (const route of misreadings(letter.start, right)) {
            const flight = fly(sack.village, letter.start, route, to, letter.pickups);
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
