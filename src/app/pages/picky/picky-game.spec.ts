import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  bitesLeft,
  canName,
  clear,
  clockSeconds,
  everybody,
  feed,
  freeMisses,
  helpFor,
  isCrossed,
  isFed,
  isSolved,
  mixUp,
  name,
  parsePickyPace,
  PICKY_PACES,
  type PickyPlay,
  possible,
  proofFor,
  starsFor,
  startPlay,
  whoEats,
} from './picky-game';
import { TOY_NAMES as NAMES } from '../../shared/toys/toy-names';
import { openRound, pickyStage, pickyStages } from './picky-stages';
import { likes, ruleKey } from './picky-things';

const open = (stage: number, seed = 7) =>
  startPlay(openRound(pickyStage(`picky-${stage}`)!, NAMES.en, seeded(seed))[0]!);
const places = (play: PickyPlay, liked: boolean) =>
  play.table.flatMap((id, n) => (id && !!whoEats(play, id) === liked ? [n] : []));
/** Everything on the table to whoever eats it. */
const feedAll = (start: PickyPlay): PickyPlay => {
  let play = start;
  while (!isFed(play)) {
    const n =
      play.task.kind === 'two' || play.task.kind === 'bites'
        ? play.table.findIndex((id) => id)
        : places(play, true)[0]!;
    play = feed(play, n, whoEats(play, play.table[n]!))!.play;
  }
  return play;
};

describe('at the table', () => {
  it('is done when everything good is eaten, and what is left goes to the other plate', () => {
    const start = open(1);
    const [good, bad] = [places(start, true), places(start, false)];
    expect(good.length).toBeGreaterThan(1);
    const tried = feed(start, bad[0]!, 1)!;
    expect(tried).toMatchObject({ right: false, served: { who: 0 }, play: { misses: 1 } });
    // What was eaten is not there any more.
    expect(feed(tried.play, bad[0]!, 1)).toBeNull();
    const fed = feedAll(tried.play);
    expect(canName(tried.play)).toBe(false);
    expect(canName(fed)).toBe(true);
    const done = clear(fed);
    expect(done.table.every((id) => id === null)).toBe(true);
    expect(done.served).toHaveLength(start.task.shown.length + start.task.things.length);
  });

  it('allows only so many bites, and answers at any time', () => {
    let play = open(7);
    expect(canName(play)).toBe(true);
    expect(bitesLeft(play)).toBe(2);
    play = feed(play, 0, 1)!.play;
    play = feed(play, 1, 1)!.play;
    expect(play.misses).toBe(0);
    expect(bitesLeft(play)).toBe(0);
    expect(feed(play, 2, 1)).toBeNull();
    // What was not tried stays where it is.
    expect(clear(play)).toBe(play);
  });

  it('gives a thing to whoever really eats it, whatever plate it was put on', () => {
    const play = open(9);
    const id = play.table[0]!;
    const who = whoEats(play, id);
    const other = ([0, 1, 2, 3] as const).find((one) => one !== who)!;
    expect(feed(play, 0, who)).toMatchObject({ right: true, served: { id, who } });
    expect(feed(play, 0, other)).toMatchObject({
      right: false,
      served: { id, who },
      play: { misses: 1 },
    });
  });
});

describe('the later tables', () => {
  it('16: only the right thing ends it, and it is never lucky', () => {
    const start = open(16);
    const wrong = feed(start, places(start, false)[0]!, 1)!;
    expect(wrong).toMatchObject({ right: false, play: { misses: 1, named: 0 } });
    expect(isSolved(wrong.play)).toBe(false);
    expect(canName(wrong.play)).toBe(false);
    const right = feed(wrong.play, places(wrong.play, true)[0]!, 1)!;
    expect(isSolved(right.play)).toBe(true);
    // The others stay where they are.
    expect(clear(right.play)).toBe(right.play);
  });
  it('17: both taste every bite, and each has answers of its own', () => {
    let play = open(17);
    expect(everybody(play)).toBe(3);
    for (let n = 0; n < 3; n++) play = feed(play, n, everybody(play))!.play;
    expect(play.misses).toBe(0);
    expect(isFed(play)).toBe(true);
    for (const rule of play.task.rules) play = name(play, rule).play;
    expect(isSolved(play)).toBe(true);
  });
  it('18: the third one has a plate and answers, too', () => {
    const start = open(18);
    const third = start.table.findIndex((id) => whoEats(start, id!) === 4);
    expect(feed(start, third, 4)).toMatchObject({ right: true });
    expect(feed(start, third, 1)).toMatchObject({ right: false, served: { who: 4 } });
    const fed = feedAll(start);
    expect(possible(fed, 2).map(ruleKey)).toEqual([ruleKey(start.task.rules[2]!)]);
  });
});

describe('saying what it is', () => {
  it.each(pickyStages.map(({ stage }) => stage))(
    'level %i: one answer is left after the meal, and a wrong one is shown to be wrong',
    (stage) => {
      for (let seed = 1; seed < 12; seed++) {
        const play = clear(feedAll(open(stage, seed)));
        const { task } = play;
        task.rules.forEach((right, monster) => {
          if (task.kind === 'last') return;
          if (task.kind !== 'bites')
            expect(possible(play, monster).map(ruleKey)).toEqual([ruleKey(right)]);
          for (const rule of task.cards[monster]!) {
            if (ruleKey(rule) === ruleKey(right)) continue;
            const proof = proofFor(play, rule, monster)!;
            expect(proof, `level ${stage} seed ${seed}`).not.toBeNull();
            expect(likes(right, proof.id, task.names)).toBe(proof.liked);
            expect(likes(rule, proof.id, task.names)).toBe(!proof.liked);
          }
        });
      }
    },
  );

  it('crosses out a wrong answer and goes on with the next monster after a right one', () => {
    let play = clear(feedAll(open(9)));
    const [first, second] = play.task.rules as [
      (typeof play.task.rules)[0],
      (typeof play.task.rules)[0],
    ];
    const wrong = play.task.cards[0]!.find((rule) => ruleKey(rule) !== ruleKey(first))!;
    const missed = name(play, wrong);
    expect(missed).toMatchObject({ right: false, play: { wrong: 1, named: 0 } });
    expect(isCrossed(missed.play, wrong)).toBe(true);
    play = name(missed.play, first).play;
    expect(isSolved(play)).toBe(false);
    // The other one has answers of its own.
    expect(isCrossed(play, wrong)).toBe(false);
    expect(isSolved(name(play, second).play)).toBe(true);
  });

  it('lets the monster try something when nothing yet shows that an answer is wrong', () => {
    const play = open(6);
    const [right] = play.task.rules;
    const wrong = play.task.cards[0]!.find((rule) => ruleKey(rule) !== ruleKey(right!))!;
    const { play: after, proof } = name(play, wrong);
    expect(proof).toMatchObject({ fresh: true });
    expect(after.table).not.toContain(proof!.id);
    expect(after.served.map(({ id }) => id)).toContain(proof!.id);
  });
});

describe('the little cook', () => {
  for (const { stage } of pickyStages)
    it(`never names the answer on level ${stage}, and crosses out only wrong ones`, () => {
      for (let seed = 1; seed < 20; seed++)
        for (const start of [open(stage, seed), clear(feedAll(open(stage, seed)))]) {
          if (isSolved(start)) continue;
          let play = start;
          for (let asks = 0; asks < 6; asks++) {
            const { help, play: next } = helpFor(play, asks > 0);
            const right = play.task.rules[play.named]!;
            if (help.rule) expect(ruleKey(help.rule)).not.toBe(ruleKey(right));
            // Where the thing itself is the answer, that is never the one that is lit up.
            if (play.task.kind === 'last') {
              for (const n of help.places) expect(whoEats(play, play.table[n]!)).toBe(0);
              play = next;
              continue;
            }
            const left = next.task.cards[next.named]!.filter((rule) => !isCrossed(next, rule));
            expect(left.length, `level ${stage} seed ${seed}`).toBeGreaterThan(1);
            expect(left.map(ruleKey)).toContain(ruleKey(right));
            // Something is lit up, or the plates themselves are what to look at.
            if (help.key !== 'plates')
              expect(help.look.length + help.places.length).toBeGreaterThan(0);
            play = next;
          }
        }
    });
  it('shows a bite that tells something', () => {
    const play = open(7);
    const { help } = helpFor(play, false);
    expect(help.key).toBe('test');
    const id = play.table[help.places[0]!]!;
    const yes = possible(play).filter((rule) => likes(rule, id, play.task.names));
    expect(yes.length).toBeGreaterThan(0);
    expect(yes.length).toBeLessThan(possible(play).length);
  });
});

describe('the bell, stars and paces', () => {
  it('changes places, and nothing goes missing', () => {
    const play = feed(open(4), 0, 1)!.play;
    const mixed = mixUp(play, seeded(5));
    expect(mixed.table).not.toEqual(play.table);
    expect(mixed.table).toHaveLength(play.table.length);
    expect(new Set(mixed.table)).toEqual(new Set(play.table));
  });
  it('gives a star for playing, two for half of them, three for all', () => {
    expect(starsFor([false, false, false])).toBe(1);
    expect(starsFor([true, false])).toBe(2);
    expect(starsFor([true, true])).toBe(3);
  });
  it('forgives two tries where nobody can know, and has none where a bite is a question', () => {
    expect(freeMisses({ kind: 'taste' })).toBe(2);
    expect(freeMisses({ kind: 'two' })).toBe(2);
    expect(freeMisses({ kind: 'bites' })).toBe(0);
    expect(freeMisses({ kind: 'last' })).toBe(0);
  });
  it('knows its paces, and has none for anything else', () => {
    for (const { id } of PICKY_PACES) expect(parsePickyPace(id)).toBe(id);
    expect(parsePickyPace('hurry')).toBe('off');
    expect(clockSeconds('off', 40)).toBe(0);
    expect(clockSeconds('relaxed', 40)).toBeGreaterThan(clockSeconds('normal', 40));
    expect(clockSeconds('fast', 40)).toBeLessThan(40);
  });
});
