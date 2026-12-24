import { Service } from '@angular/core';
import { saved } from './saved';

/** One finished round of the player on this device. */
export interface LoggedRound {
  readonly level: string;
  /** When it began, epoch milliseconds. */
  readonly startedAt: number;
  readonly seconds: number;
  /** Tasks right on the first try. */
  readonly correct: number;
  /** Tasks that needed another try, each once. */
  readonly mistakes: number;
  readonly stars: number;
}

/** What was played of one level over some days, the way the grown-ups' overview sums it up. */
export interface LevelSum {
  readonly level: string;
  readonly rounds: number;
  readonly seconds: number;
  readonly correct: number;
  readonly mistakes: number;
  readonly bestStars: number;
}

/** Rounds kept per player; the oldest go first. A month of daily play fits. */
export const MAX_LOGGED_ROUNDS = 300;

/** Stored as short rows, so a full log stays under 15 kB: level, start (s), seconds, right, wrong, stars. */
type Row = readonly [string, number, number, number, number, number];

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

function toRound(row: unknown): LoggedRound[] {
  if (!Array.isArray(row) || typeof row[0] !== 'string' || !row[0]) return [];
  const numbers: unknown[] = row.slice(1, 6);
  if (numbers.length < 5 || !numbers.every(isCount)) return [];
  const [start, seconds, correct, mistakes, stars] = numbers as [
    number,
    number,
    number,
    number,
    number,
  ];
  return [
    {
      level: row[0],
      startedAt: start * 1000,
      seconds,
      correct,
      mistakes,
      stars: Math.min(3, stars),
    },
  ];
}

interface Stored {
  readonly version: 1;
  readonly rounds: readonly Row[];
}

/** Reads a stored log; a damaged row is dropped and the rest is kept. */
export function parsePlayLog(stored: unknown): Stored {
  const rounds =
    stored && typeof stored === 'object' && 'rounds' in stored && Array.isArray(stored.rounds)
      ? stored.rounds
      : [];
  return { version: 1, rounds: rounds.flatMap(toRound).map(toRow).slice(-MAX_LOGGED_ROUNDS) };
}

function toRow(round: LoggedRound): Row {
  const { level, startedAt, seconds, correct, mistakes, stars } = round;
  return [level, Math.floor(startedAt / 1000), seconds, correct, mistakes, stars];
}

/**
 * The last rounds of the player on this device, guests included, so a grown-up sees how they are
 * getting on without an account. An ordinary save (`feenland.*`): it stays in the browser for a
 * guest and goes along with the other saves of a linked player.
 */
@Service()
export class PlayLog {
  private readonly state = saved('feenland.play-log.v1', parsePlayLog);

  rounds(): readonly LoggedRound[] {
    return this.state().rounds.flatMap(toRound);
  }

  add(round: LoggedRound) {
    this.state.update(({ rounds }) => ({
      version: 1,
      rounds: [...rounds, toRow(round)].slice(-MAX_LOGGED_ROUNDS),
    }));
  }
}

/** Sums up the rounds begun since `from` per level, the last played level first. */
export function levelSums(rounds: readonly LoggedRound[], from: number): readonly LevelSum[] {
  const sums = new Map<string, LevelSum>();
  for (const round of rounds.filter(({ startedAt }) => startedAt >= from)) {
    const sum = sums.get(round.level);
    // Set again at the end, so the last played level comes last here and first in the answer.
    sums.delete(round.level);
    sums.set(round.level, {
      level: round.level,
      rounds: (sum?.rounds ?? 0) + 1,
      seconds: (sum?.seconds ?? 0) + round.seconds,
      correct: (sum?.correct ?? 0) + round.correct,
      mistakes: (sum?.mistakes ?? 0) + round.mistakes,
      bestStars: Math.max(sum?.bestStars ?? 0, round.stars),
    });
  }
  return [...sums.values()].reverse();
}
