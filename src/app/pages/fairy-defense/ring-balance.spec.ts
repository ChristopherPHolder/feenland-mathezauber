import { describe, expect, it } from 'vite-plus/test';
import type { Pace } from '../../core/practice';
import { practiceLevels } from '../../core/practice';
import { seeded, type Random } from '../../core/random';
import { advance, cast, resolveSpell, spellsFor, timeOut, type Battle } from './battle';
import { practiceBattle } from './practice-battle';
import { lightningSeconds, thinkingSeconds } from './thinking-time';

/**
 * A rough model of a child recalling times facts, to check the recall ring and the lightning
 * line on the big times tables (×6 to ×9). Think time is log-normal around the child's median,
 * longer for the facts with bigger numbers (7 × 8 takes longer than 6 × 2). Run with BALANCE=1
 * to print the table; `docs/games/fairy-castle-campaign.md` quotes it.
 */
interface Child {
  readonly name: string;
  /** Median seconds for a middling fact, reading the sum included. */
  readonly median: number;
  /** Spread of the log-normal think time. */
  readonly spread: number;
  /** How often the first spell is right. */
  readonly right: number;
}
const LEARNING: Child = { name: 'learning', median: 8, spread: 0.5, right: 0.72 };
const TYPICAL: Child = { name: 'typical', median: 5, spread: 0.5, right: 0.85 };
const FLUENT: Child = { name: 'fluent', median: 2.5, spread: 0.45, right: 0.95 };

/** The ×6, ×7, ×8 and ×9 stages, and the one mixing all four rows. */
const BIG_TIMES = practiceLevels
  .filter((level) => level.group === 'castleBigTimes' && level.practice?.skill === 'times')
  .map((level) => level.practice!)
  .filter((config) => config.rows?.every((row) => row >= 6 && row <= 9));

/** A standard normal draw (Box–Muller). */
function normal(random: Random): number {
  return Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
}

/** Seconds this child needs for this fact. */
function thinkTime(child: Child, text: string, random: Random): number {
  const [a, b] = (text.match(/\d+/g) ?? ['5', '5']).map(Number);
  const size = Math.max(0.7, 1 + 0.08 * (Math.min(a, 10) + Math.min(b, 10) - 12));
  return child.median * size * Math.exp(child.spread * normal(random));
}

interface Round {
  readonly facts: number;
  readonly ranOut: number;
  readonly lightning: number;
  readonly lost: boolean;
  readonly seconds: number;
}

function playRound(child: Child, pace: Pace, config: (typeof BIG_TIMES)[number], random: Random) {
  const ring = pace === 'relaxed' ? Infinity : thinkingSeconds(pace, config.skill);
  const quickLine = lightningSeconds(pace, config.skill);
  let state: Battle = practiceBattle(config, 'medium', [], random);
  let ranOut = 0;
  let seconds = 0;
  let facts = 0;
  while (state.phase === 'ready') {
    const encounter = state.wave.encounters[state.encounter]!;
    const question = encounter.question!;
    facts++;
    let ringOut = false;
    let left = thinkTime(child, question.text, random);
    let first = true;
    // Each run-out ring is one step closer; the child keeps thinking with a fresh ring.
    while (state.phase === 'ready') {
      if (left > ring) {
        seconds += ring;
        left -= ring;
        ringOut = true;
        state = timeOut(state);
        if (state.phase === 'lost') break;
        state = advance(state);
        continue;
      }
      seconds += left;
      const right = random() < (first ? child.right : 0.8);
      const wrong = spellsFor(state.wave, encounter).find((gem) => gem !== question.answer)!;
      state = resolveSpell(
        cast(state, right ? question.answer : wrong, first && left <= quickLine),
      );
      if (state.phase === 'transforming') break;
      if (state.phase === 'lost') break;
      state = advance(state);
      first = false;
      // A second look is quicker: the child has already been thinking about it.
      left = thinkTime(child, question.text, random) * 0.6;
    }
    if (ringOut) ranOut++;
    if (state.phase === 'lost') break;
    seconds += 2.1;
    state = advance(state, random);
  }
  return {
    facts,
    ranOut,
    lightning: state.lightning,
    lost: state.phase === 'lost',
    seconds,
  } satisfies Round;
}

function average(child: Child, pace: Pace) {
  const random = seeded(child.median * 1000 + pace.length);
  const rounds = BIG_TIMES.flatMap((config) =>
    Array.from({ length: 120 }, () => playRound(child, pace, config, random)),
  );
  const facts = rounds.reduce((sum, round) => sum + round.facts, 0);
  return {
    ranOut: rounds.reduce((sum, round) => sum + round.ranOut, 0) / facts,
    lightning: rounds.reduce((sum, round) => sum + round.lightning, 0) / facts,
    lost: rounds.filter((round) => round.lost).length / rounds.length,
    minutes: rounds.reduce((sum, round) => sum + round.seconds, 0) / rounds.length / 60,
  };
}

describe('recall ring balance on the big times tables', () => {
  const children = [LEARNING, TYPICAL, FLUENT];
  const paces: Pace[] = ['relaxed', 'steady', 'quick'];
  const table = children.flatMap((child) =>
    paces.map((pace) => ({ child: child.name, pace, ...average(child, pace) })),
  );
  const row = (child: Child, pace: Pace) =>
    table.find((entry) => entry.child === child.name && entry.pace === pace)!;
  if (process.env['BALANCE'])
    console.table(
      table.map((entry) => ({
        child: entry.child,
        pace: entry.pace,
        'ring ran out': `${Math.round(entry.ranOut * 100)}%`,
        lightning: `${Math.round(entry.lightning * 100)}%`,
        'round lost': `${Math.round(entry.lost * 100)}%`,
        minutes: entry.minutes.toFixed(1),
      })),
    );

  it('covers the four big rows and checks every pace in one pass', () => {
    // Collected first and asserted once, so the spec stays quick on CI.
    const problems: string[] = [];
    if (BIG_TIMES.length < 5) problems.push(`only ${BIG_TIMES.length} big-times stages`);
    // Steady is for a child still learning the rows: the ring rarely runs out.
    if (row(TYPICAL, 'steady').ranOut > 0.05) problems.push('steady runs out for a typical child');
    if (row(LEARNING, 'steady').ranOut > 0.15) problems.push('steady runs out for a learner');
    // Quick is a real challenge for a typical child, without running out on most facts.
    const quick = row(TYPICAL, 'quick').ranOut;
    if (quick < 0.05 || quick > 0.3) problems.push(`quick runs out on ${quick} for typical`);
    if (row(FLUENT, 'quick').ranOut > 0.03) problems.push('quick runs out for a fluent child');
    if (row(TYPICAL, 'quick').lost > 0.15) problems.push('quick loses too many typical rounds');
    // Lightning is something to chase: most facts for a fluent child, a fair share for a typical
    // one, and the same chance at Relaxed as at Steady.
    if (row(FLUENT, 'quick').lightning < 0.6) problems.push('fluent rarely strikes at quick');
    const typical = row(TYPICAL, 'steady').lightning;
    if (typical < 0.25 || typical > 0.75) problems.push(`typical strikes on ${typical} at steady`);
    if (row(LEARNING, 'steady').lightning > 0.4) problems.push('lightning comes too easily');
    if (Math.abs(row(TYPICAL, 'relaxed').lightning - typical) > 0.08)
      problems.push('relaxed and steady strike differently');
    // A round stays a two-to-four-minute chunk.
    for (const entry of table)
      if (entry.minutes < 0.8 || entry.minutes > 4.5)
        problems.push(`${entry.child} ${entry.pace} takes ${entry.minutes.toFixed(1)} min`);
    expect(problems).toEqual([]);
  });
});
