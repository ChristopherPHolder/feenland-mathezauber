import { describe, expect, it } from 'vite-plus/test';
import type { SumKind } from '../../core/facts/quick-sums';
import { randomInt, seeded, type Random } from '../../core/random';
import {
  answerTug,
  matchOver,
  mayAnswer,
  nextRound,
  pass,
  SEATS,
  startTug,
  type Tug,
  type TugMode,
} from './tug';

/** A child as the round sees them: how long a sum takes them, and how often the first try is right. */
interface Child {
  readonly kind: SumKind;
  readonly seconds: number;
  readonly sure: number;
}
const STEP = 0.1;
/** No round may last longer than this. */
const LIMIT = 240;

/** Thinking times spread like children's do: mostly near their usual, now and then twice that. */
const thinks = (child: Child, random: Random) =>
  child.seconds * Math.exp(0.76 * (random() + random() + random() - 1.5) - 0.05);

function play(mode: TugMode, children: readonly [Child, Child], seed: number) {
  const random = seeded(seed);
  let tug: Tug = startTug(mode, children, random);
  const seconds: number[] = [];
  while (!matchOver(tug)) {
    if (tug.winner !== null) tug = nextRound(tug, random);
    const due = children.map((child) => thinks(child, random));
    while (tug.winner === null) {
      if (tug.time > LIMIT) throw new Error('a round that never ends');
      tug = pass(tug, STEP);
      for (const seat of SEATS) {
        if (tug.time < due[seat] || !mayAnswer(tug, seat)) continue;
        const { sum, struck } = tug.sides[seat];
        const wrong = sum.choices.filter(
          (choice) => choice !== sum.answer && !struck.includes(choice),
        );
        const right = random() < children[seat].sure || !wrong.length;
        const value = right ? sum.answer : wrong[randomInt(random, 0, wrong.length - 1)];
        tug = answerTug(tug, seat, value, random);
        due[seat] = tug.sides[seat].waitUntil + thinks(children[seat], random) * (right ? 1 : 0.6);
      }
    }
    seconds.push(tug.time);
  }
  return { won: tug.wins[0] > tug.wins[1], seconds };
}

function many(mode: TugMode, left: Child, right: Child, matches = 300) {
  const played = Array.from({ length: matches }, (_, seed) => play(mode, [left, right], seed + 1));
  const rounds = played.flatMap(({ seconds }) => seconds).sort((a, b) => a - b);
  const at = (share: number) => Math.round(rounds[Math.floor(rounds.length * share)]);
  return {
    share: played.filter(({ won }) => won).length / matches,
    short: at(0.05),
    median: at(0.5),
    long: at(0.95),
  };
}
const quick: Child = { kind: 'times', seconds: 3, sure: 0.92 };
const slow: Child = { kind: 'add10', seconds: 6.5, sure: 0.88 };
const usual: Child = { kind: 'plusMinus20', seconds: 5, sure: 0.9 };
const guesser: Child = { kind: 'add10', seconds: 0.7, sure: 0.25 };

/** Children playing against each other, and the share of matches the left one wins. */
describe('two children against each other', () => {
  it('is even for two alike', () => {
    const { share, short, median, long } = many('rivals', usual, usual);
    expect(share).toBeGreaterThan(0.4);
    expect(share).toBeLessThan(0.6);
    // Long enough to swing back and forth, never endless.
    expect(short).toBeGreaterThan(35);
    expect(median).toBeGreaterThan(60);
    expect(median).toBeLessThan(100);
    expect(long).toBeLessThan(135);
  });

  it('is even for a quick child and one who needs twice or five times as long', () => {
    for (const [left, right] of [
      [quick, slow],
      [
        { ...quick, seconds: 2 },
        { ...slow, seconds: 10 },
      ],
    ] as const) {
      const { share } = many('rivals', left, right);
      expect(share).toBeGreaterThan(0.36);
      expect(share).toBeLessThan(0.64);
    }
  });

  it('is won by the careful one, and never by tapping at random', () => {
    expect(many('rivals', usual, { ...usual, sure: 0.7 }).share).toBeGreaterThan(0.75);
    expect(many('rivals', usual, guesser).share).toBeGreaterThan(0.98);
  });
});

describe('two children against Grumble', () => {
  it('is won most of the time by two who try, whatever their pace', () => {
    for (const [left, right] of [
      [usual, usual],
      [quick, slow],
    ]) {
      const { share, median, long } = many('team', left, right);
      expect(share).toBeGreaterThan(0.85);
      expect(median).toBeGreaterThan(40);
      expect(long).toBeLessThan(110);
    }
  });

  it('forgives slips and a child who is away for a while, but not tapping at random', () => {
    const careless = { ...usual, sure: 0.7 };
    expect(many('team', careless, careless).share).toBeGreaterThan(0.45);
    expect(many('team', usual, { ...usual, seconds: 40 }).share).toBeGreaterThan(0.75);
    expect(many('team', guesser, guesser).share).toBeLessThan(0.05);
  });
});
