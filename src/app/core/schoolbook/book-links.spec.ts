import { describe, expect, it } from 'vite-plus/test';
import { findLevel } from '../catalog';
import { worlds } from '../../game-catalog';
import { practiceConfig, questionPool } from '../practice';
import { bakeryStage, createRound as bakeryRound } from '../../pages/bakery/bakery-levels';
import {
  bridgeStage,
  createRound as bridgeRound,
  type LengthUnit,
  RULERS,
  partMm,
  wholeGap,
} from '../../pages/bridge/bridge-levels';
import { calendarStage, createGuests, type TaskKind } from '../../pages/calendar/calendar-tasks';
import { clockStage, createRound as clockRound } from '../../pages/clock/clock-levels';
import { comparisonStage, createComparisonRound } from '../../pages/crocodile/comparison';
import { duelSprite } from '../../pages/dragon-duel/duel';
import { quickSum } from '../facts/quick-sums';
import { buildRound } from '../../pages/drums/drum-patterns';
import { drumStage } from '../../pages/drums/drum-stages';
import { createJourney, expressStage } from '../../pages/express/express-riddles';
import { SIDES, SIGNS, squareSteps } from '../../pages/express/express-squares';
import { glassStage } from '../../pages/glass/glass-levels';
import { createCommission } from '../../pages/glass/glass-tasks';
import { isSolidTask } from '../../pages/glass/solid-tasks';
import { gondolaStage } from '../../pages/gondola/gondola-stages';
import {
  CHANGE,
  createRound as gardenRound,
  GardenItem,
  gardenStage,
  nextBlank,
  wayTo,
} from '../../pages/garden/garden-math';
import { fewestCoins } from '../../pages/market/market-money';
import { marketStage, MarketTurn } from '../../pages/market/market-levels';
import {
  createRound as meadowRound,
  makeQuestions,
  meadowStage,
} from '../../pages/meadow/meadow-stages';
import { createRound as mineRound, mineLevel, target } from '../../pages/mine/mine-math';
import { generateWorld, isWallLevel } from '../../pages/number-wall/number-wall';
import { createRound as scalesRound, scalesStage, Load } from '../../pages/scales/scales-levels';
import { fewestWeights } from '../../pages/scales/scales-math';
import {
  createRound as starRound,
  starStage,
  sumValue,
} from '../../pages/star-catcher/star-levels';
import { createRound as theatreRound, theatreStage } from '../../pages/theatre/theatre-rounds';
import { sumKey } from '../../pages/theatre/theatre-sums';
import { cast, lockStage } from '../../pages/treasure-lock/lock-puzzles';
import { raceQuestion, raceStage } from '../../pages/unicorn-race/race-questions';
import { BookLink, bookLinks, linkPage, wallLevelOf } from './book-links';
import { Knowledge, knowledgeAt } from './knowledge';
import { beyond } from './statement';
import { lessons } from './syllabus';

type Random = () => number;

/** A repeatable random sequence (mulberry32). */
function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A sum a level asks, in the castle's form: `7 + □ = 12`, `Half of 18 = □`, `9 > 4`. */
interface Ask {
  readonly text: string;
  readonly answer: number;
}
const ask = (text: string, answer = 0): Ask => ({ text, answer });
/** `a + b + c = □` or `a − b − c = □`, with its answer. */
const chain = (op: '+' | '−', numbers: readonly number[]) =>
  ask(
    `${numbers.join(` ${op} `)} = □`,
    numbers.reduce((total, n, index) => (index === 0 ? n : op === '+' ? total + n : total - n), 0),
  );
/** A number the level shows: it must be in the class's number range. */
const shown = (n: number) => ask(`${n} = □`, n);
const times = (a: number, b: number) => ask(`${a} × ${b} = □`, a * b);

/** A sum written as a game shows it ("7 + ? = 12", "half of 18", "42 ÷ 6") in castle form. */
function castleForm(text: string, answer: number): Ask {
  const halving = /^half of (\d+)$/.exec(text);
  if (halving) return ask(`Half of ${halving[1]} = □`, answer);
  if (text.includes('?')) return ask(text.replace('?', '□'), answer);
  return ask(`${text} = □`, answer);
}

/** Every sum one round of the level can ask, and the rules beyond sums it breaks at `page`. */
interface Round {
  readonly asks: readonly Ask[];
  readonly problems: readonly string[];
}
const sums = (asks: readonly Ask[]): Round => ({ asks, problems: [] });

/** The minute marks the book has taught by a page: o'clock (128), half past (130), quarters. */
function bookMinutes(page: number): readonly number[] {
  if (page < 128) return [];
  if (page < 130) return [0];
  if (page < 131) return [0, 30];
  return [0, 15, 30, 45];
}

/** From which page the book asks this on a calendar; the seasons and going on into the next
 * month are not in it. */
const CALENDAR_PAGES: Readonly<Partial<Record<TaskKind, number>>> = {
  next: 126,
  sign: 126,
  long: 126,
  withDays: 126,
  shortest: 126,
  door: 126,
  weekday: 126,
  near: 127,
  nearBack: 127,
  days: 127,
  nth: 127,
  place: 127,
  after: 127,
  sleeps: 127,
  fake: 127,
  monthEnd: 127,
  weeks: 176,
  nthDay: 176,
  weekLater: 176,
  lastDay: 176,
};

const euros = (cents: number) => cents / 100;

function marketRound(turns: readonly MarketTurn[], page: number): Round {
  const asks: Ask[] = [];
  const problems: string[] = [];
  for (const turn of turns) {
    const purse = turn.purse.reduce((total, coin) => total + coin, 0);
    const amounts = [
      turn.price,
      purse,
      ...(turn.paid ?? []),
      ...(turn.items ?? []).map((item) => item.price),
    ];
    // Cents come on page 117: before it, every price and purse is whole euros.
    if (page < 117 && amounts.some((amount) => amount % 100 !== 0))
      problems.push(`cents before page 117: ${amounts.join(', ')}`);
    if (turn.write) {
      // Every amount is read as euros and cents; making up the euro is a sum: 45 + □ = 100.
      for (const amount of amounts)
        asks.push(shown(Math.floor(euros(amount))), shown(amount % 100));
      if (turn.unit === 'cent')
        asks.push(ask(`${turn.price} + □ = ${turn.paid![0]}`, turn.paid![0]! - turn.price));
    } else if (amounts.every((amount) => amount % 100 === 0)) {
      if (turn.items && turn.items.length > 1)
        asks.push(
          chain(
            '+',
            turn.items.map((item) => euros(item.price)),
          ),
        );
      for (const step of turn.steps) {
        if (step === 'pay') asks.push(chain('+', (fewestCoins(turn.price) ?? []).map(euros)));
        if (step === 'enough') {
          const relation = purse > turn.price ? '>' : purse < turn.price ? '<' : '=';
          asks.push(ask(`${euros(purse)} ${relation} ${euros(turn.price)}`));
        }
        if (step === 'left' && purse >= turn.price)
          asks.push(chain('−', [purse, turn.price].map(euros)));
        if (step === 'need' && turn.price > purse)
          asks.push(chain('−', [turn.price, purse].map(euros)));
        if (step === 'change' || step === 'give') {
          const paid = (turn.paid ?? []).reduce((total, coin) => total + coin, 0);
          asks.push(chain('−', [paid, turn.price].map(euros)));
        }
        if (step === 'plan')
          for (const offer of turn.offers ?? [])
            asks.push(chain('+', [turn.price, offer.price].map(euros)));
      }
    }
  }
  return { asks, problems };
}

/** One pan as a sum: weights and boxes added, three sacks of 4 kg as 3 × 4. */
function panText(loads: readonly Load[]): string {
  const sacks = loads.filter((load) => load.kind === 'sack');
  const rest = loads
    .filter((load) => load.kind !== 'sack')
    .map((load) => (load.kind === 'mystery' ? '□' : `${load.amount}`));
  return [...(sacks.length ? [`${sacks.length} × ${sacks[0]!.amount}`] : []), ...rest].join(' + ');
}

/** One step on the hundred square as a sum: 46 + 10, 40 − 1. */
const squareStep = (from: number, change: number) =>
  chain(change > 0 ? '+' : '−', [from, Math.abs(change)]);

/**
 * A turn in the hundred garden as the steps a child takes: every blank of a cut-out from a
 * stone already known, every arrow of a way, every row a riddle counts up or down.
 */
function gardenAsks(item: GardenItem): { asks: Ask[]; problems: string[] } {
  const asks: Ask[] = [];
  const problems: string[] = [];
  if (item.task === 'way') {
    item.steps!.forEach((way, index) => asks.push(squareStep(item.route![index]!, CHANGE[way])));
  } else if (item.task === 'find') {
    const { kind, target, count = 0, anchor = 0 } = item.clue!;
    asks.push(shown(target));
    if (kind === 'rowsAbove' || kind === 'rowsBelow')
      for (let row = 0; row < count; row++)
        asks.push(
          kind === 'rowsAbove'
            ? squareStep(anchor - row * 10, -10)
            : squareStep(anchor + row * 10, 10),
        );
    if (kind === 'after') asks.push(squareStep(anchor, 1));
    if (kind === 'before') asks.push(squareStep(anchor, -1));
  } else {
    const filled: number[] = [];
    for (let stone = nextBlank(item, filled); stone !== null; stone = nextBlank(item, filled)) {
      const way = wayTo(stone, [...item.given, ...filled]);
      if (way) asks.push(squareStep(way.from, CHANGE[way.link]));
      else problems.push(`stone ${stone} touches no known number`);
      filled.push(stone);
    }
  }
  return { asks, problems };
}

/** One round of a level as sums, by game. Undefined for games without sums (shapes). */
function roundOf(levelId: string, page: number, random: Random): Round | undefined {
  const wall = wallLevelOf(levelId) ?? (levelId === 'number-wall' ? 1 : undefined);
  if (wall !== undefined && isWallLevel(wall)) {
    const asks: Ask[] = [];
    for (const { rows } of generateWorld(wall, random))
      rows.forEach((row, index) => {
        if (index === 0) return;
        row.forEach((brick, col) =>
          asks.push(chain('+', [rows[index - 1]![col]!, rows[index - 1]![col + 1]!]), shown(brick)),
        );
      });
    return sums(asks);
  }
  const practice = practiceConfig(levelId);
  if (practice)
    return sums(
      (['easy', 'medium', 'hard'] as const).flatMap((difficulty) =>
        questionPool(practice, difficulty),
      ),
    );
  const croc = comparisonStage(levelId);
  if (croc)
    return sums(
      createComparisonRound(croc, random).map((question) =>
        ask(
          `${question.left.text} ${question.answer} ${question.right.text}`.replaceAll(
            '½ of ',
            'Half of ',
          ),
        ),
      ),
    );
  const race = raceStage(levelId);
  if (race)
    return sums(
      Array.from({ length: 30 }, () => raceQuestion(race.skill, random)).map((q) =>
        castleForm(q.text, q.answer),
      ),
    );
  const duel = duelSprite(levelId);
  if (duel)
    return sums(
      // A duel climbs through all three steps of its topic as the child gets them right.
      ([0, 1, 2] as const).flatMap((tier) =>
        Array.from({ length: 20 }, () => quickSum(duel.skill, tier, random)).map((q) =>
          castleForm(q.text, q.answer),
        ),
      ),
    );
  const bakery = bakeryStage(levelId);
  if (bakery) {
    const asks = bakeryRound(bakery, [], random).map((fact) => times(fact.rows, fact.cols));
    // The row the trick builds on and the table it builds are both times tables to know.
    if (bakery.table) asks.push(times(bakery.table, 7));
    return sums(asks);
  }
  const drums = drumStage(levelId);
  if (drums) {
    const round = buildRound(drums, random);
    return sums(
      round.flatMap((mushroom, index) =>
        mushroom.fresh
          ? [shown(mushroom.value)]
          : [
              chain(mushroom.step > 0 ? '+' : '−', [
                round[index - 1]!.value,
                Math.abs(mushroom.step),
              ]),
            ],
      ),
    );
  }
  const mine = mineLevel(levelId);
  if (mine)
    return sums(
      mineRound(mine, random).map((order) =>
        order.kind === 'build'
          ? shown(order.a)
          : order.kind === 'round'
            ? ask(order.b === 10 ? `${order.a} ≈ □` : `rounding to ${order.b}`, target(order))
            : chain(order.kind === 'sub' || order.b < 0 ? '−' : '+', [order.a, Math.abs(order.b)]),
      ),
    );
  const gondola = gondolaStage(levelId);
  if (gondola)
    return sums(
      [...gondola.pool(), ...gondola.bigPool()].map((item) =>
        chain(item.kind === 'add' ? '+' : '−', [item.a, item.b]),
      ),
    );
  const lock = lockStage(levelId);
  if (lock) {
    // Any hop from any number on the dial: the child chooses the way.
    const asks: Ask[] = [];
    for (let value = 0; value <= lock.max; value++)
      for (const spell of lock.spells) {
        const next = cast(value, spell, lock.max);
        if (next !== null) asks.push(ask(`${value} ${spell.op} ${spell.n} = □`, next));
      }
    return sums(asks);
  }
  const meadow = meadowStage(levelId);
  if (meadow)
    return sums(
      meadowRound(meadow, random).flatMap(({ plan, values }) => [
        ...values.map((value) =>
          // Pictures and bar marks worth 2 or 5 are counted in twos or fives.
          plan.scale > 1 ? times(Math.floor(value / plan.scale), plan.scale) : shown(value),
        ),
        ...makeQuestions(plan.questions, values, random).flatMap((question) =>
          question.kind === 'pair'
            ? [chain('+', [values[question.a]!, values[question.b]!])]
            : question.kind === 'total'
              ? [chain('+', values)]
              : question.kind === 'more'
                ? [chain('−', [values[question.a]!, values[question.b]!])]
                : [],
        ),
      ]),
    );
  const scales = scalesStage(levelId);
  if (scales) {
    const asks: Ask[] = [];
    const problems: string[] = [];
    for (const task of scalesRound(scales, random)) {
      // The book weighs in kg and, from page 145, dag; grams and millilitres are not in it.
      if (task.unit !== 'kg' && task.unit !== 'block' && !(task.unit === 'dag' && page >= 145))
        problems.push(`weighs in ${task.unit}`);
      if (task.kind === 'compare')
        asks.push(
          ask(
            `${task.left.amount} ${task.left.amount > task.right.amount ? '>' : '<'} ${task.right.amount}`,
          ),
        );
      if (task.kind === 'dial') problems.push('reads a dial, which the book does not');
      if (task.kind === 'balance') {
        // 7 + □ = 4 + 5: the pan the child fills holds one weight, the other pan two.
        const own = task.side === 'left' ? task.left : task.right;
        const other = task.side === 'left' ? task.right : task.left;
        if (task.equation) asks.push(ask(`${panText(own)} + □ = ${panText(other)}`, task.need));
        else asks.push(chain('+', fewestWeights(task.need, task.sizes) ?? []));
      }
      if (task.kind === 'missing') {
        const boxes = [...task.left, ...task.right].filter(
          (load) => load.kind === 'mystery',
        ).length;
        if (task.unit === 'dag' && task.left[0].kind === 'sack') {
          // Twice the recipe, written as 24 dag + 24 dag = □.
          asks.push(
            chain(
              '+',
              task.left.map((load) => load.amount),
            ),
          );
          continue;
        }
        const beside = task.left.find((load) => load.kind === 'weight');
        if (boxes === 2 && beside && task.right[0].kind === 'weight') {
          // □ + □ + 40 dag = 1 kg: first what the boxes weigh together, then half of it.
          asks.push(ask(`□ + ${beside.amount} = ${task.right[0].amount}`, task.answer * 2));
          asks.push(ask(`Half of ${task.answer * 2} = □`, task.answer));
          continue;
        }
        const whole =
          [...task.left, ...task.right].find((load) => load.kind === 'weight')?.amount ?? 0;
        asks.push(
          boxes === 1
            ? ask(`${panText(task.left)} = ${panText(task.right)}`, task.answer)
            : boxes === 2
              ? ask(`Half of ${whole} = □`, task.answer)
              : ask(`${boxes} × □ = ${whole}`, task.answer),
        );
      }
    }
    return { asks, problems };
  }
  const market = marketStage(levelId);
  if (market) return marketRound(market.round(random), page);
  const clock = clockStage(levelId);
  if (clock) {
    const problems: string[] = [];
    const minutes = bookMinutes(page);
    for (const item of clockRound(clock, random)) {
      for (const time of [item.time, item.start ?? item.time])
        if (!minutes.includes(time % 60))
          problems.push(`${time % 60} minutes past by page ${page}`);
      if (item.task === 'until') problems.push('how long between two times is not in the book');
      if (item.hours) problems.push('hours later is not in the book');
      if (item.show === 'digital24' && page < 128) problems.push('24-hour times before page 128');
    }
    return { asks: [], problems };
  }
  const calendar = calendarStage(levelId);
  if (calendar) {
    const { tasks } = createGuests(calendar, random);
    return {
      asks: [],
      problems: tasks.flatMap(({ kind }) => {
        const from = CALENDAR_PAGES[kind];
        if (from === undefined) return [`${kind} is not in the book`];
        return from > page ? [`${kind} before page ${from}`] : [];
      }),
    };
  }
  const star = starStage(levelId);
  if (star)
    return sums(
      starRound(star, random).flatMap((item) => {
        const line = shown(item.line.max);
        if (item.kind !== 'place') return [line];
        if (item.between) {
          const [from, to] = item.between;
          // Halfway between two posts: half the gap, on from the first.
          return [
            line,
            chain('−', [to, from]),
            ask(`Half of ${to - from} = □`, (to - from) / 2),
            chain('+', [from, (to - from) / 2]),
          ];
        }
        return [line, ask(`${item.label} = □`, sumValue(item.label))];
      }),
    );
  const garden = gardenStage(levelId);
  if (garden) {
    const turns = gardenRound(garden, random).map(gardenAsks);
    return {
      asks: turns.flatMap((turn) => turn.asks),
      problems: turns.flatMap((turn) => turn.problems),
    };
  }
  const bridge = bridgeStage(levelId);
  if (bridge) {
    // The book measures in cm (page 61), m (page 64) and dm (page 66); it has no millimetres.
    const taught: Record<LengthUnit, number> = { cm: 61, m: 64, dm: 66, mm: Infinity };
    const asks: Ask[] = [];
    const problems: string[] = [];
    const needs = (unit: LengthUnit) => {
      if (page < taught[unit]) problems.push(`measures in ${unit}`);
    };
    for (const task of bridgeRound(bridge, random)) {
      const ruler = RULERS[task.ruler];
      const cm = (steps: number) => (steps * ruler.step) / 10;
      needs(ruler.step === 1 ? 'mm' : 'cm');
      if (ruler.band) needs(ruler.band.unit);
      // The length the child finds on the log's ruler, and the far end of that ruler.
      asks.push(shown(cm(task.length)), shown(cm(ruler.span)));
      if (task.tell.kind === 'ruler' && task.tell.from > 0)
        asks.push(chain('−', [cm(task.tell.from + task.length), cm(task.tell.from)]));
      if (task.tell.kind === 'sign') {
        for (const part of task.tell.parts) needs(part.unit);
        // "1 dm 4 cm" is 10 + 4, "1 m 30 cm" is 100 + 30.
        if (task.tell.parts.length > 1) {
          const [big, small] = task.tell.parts;
          const inCm = (value: number, unit: LengthUnit) =>
            value * { mm: 0.1, cm: 1, dm: 10, m: 100 }[unit];
          asks.push(chain('+', [inCm(big!.value, big!.unit), inCm(small!.value, small!.unit)]));
        }
      }
      if (task.tell.kind === 'body') {
        // "2 hands and 4 fingers" is 20 + 4, "1 step and 3 hands" is 100 + 30.
        const [big, small] = task.tell.parts.map((part) => (part.count * partMm(part)) / 10);
        asks.push(small === undefined ? shown(big!) : chain('+', [big!, small]));
        if (task.tell.parts.some(({ measure }) => measure === 'step')) needs('m');
      }
      if (task.tell.kind === 'rest')
        asks.push(
          ask(
            `${cm(task.placed + (task.after ?? 0))} + □ = ${cm(wholeGap(task))}`,
            cm(task.length),
          ),
        );
      // "Three equal pieces are 15 cm" is 15 ÷ 3; the book never writes half centimetres.
      if (task.tell.kind === 'equal')
        asks.push(ask(`${cm(wholeGap(task))} ÷ ${task.tell.pieces} = □`, cm(task.length)));
      if (task.rule === 'half') problems.push('measures in half centimetres');
    }
    return { asks, problems };
  }
  const theatre = theatreStage(levelId);
  if (theatre)
    // Every number a story tells is shown on a sign, and its one right sum is worked out.
    return sums(
      theatreRound(theatre, random).flatMap((story) => [
        ...Object.values(story.numbers).map((n: number) => shown(n)),
        ask(`${sumKey(story.sum)} = □`, story.answer),
      ]),
    );
  const express = expressStage(levelId);
  if (express) {
    // The book's clue puzzles: a train on page 115, heights and weights on 149, a race on 196.
    const asks: Ask[] = [];
    const problems: string[] = [];
    for (const riddle of createJourney(express, random).riddles) {
      if (riddle.mode === 'square') {
        // All four sides are added up, and a crate missing beside a sum is taken away from it.
        const taking = squareSteps(riddle.given).filter(({ minus }) => minus);
        for (const sign of SIGNS) {
          const [one, two] = SIDES[sign]!.map((at) => riddle.numbers[at]!) as [number, number];
          asks.push(shown(one), shown(two), chain('+', [one, two]));
        }
        for (const { sign, field } of taking) {
          const other = SIDES[sign]!.find((at) => at !== field)!;
          asks.push(chain('−', [riddle.numbers[sign]!, riddle.numbers[other]!]));
        }
        continue;
      }
      const { theme, setting, clues, cars, solution } = riddle;
      const from = {
        train: 115,
        luggage: 115,
        line: 149,
        height: 149,
        weight: 149,
        race: 196,
        you: 196,
      };
      if (page < from[theme]) problems.push(`clues about ${theme} before page ${from[theme]}`);
      for (const value of setting.values ?? []) asks.push(shown(value));
      if (!setting.values) continue;
      // "5 cm less than the fox": from the number of one to the number of the other.
      const valueOf = (who: (typeof cars)[number]) => setting.values![solution[who]!]!;
      for (const clue of clues) {
        if ((clue.kind !== 'more' && clue.kind !== 'less') || clue.by === null) continue;
        const known = valueOf(clue.of as (typeof cars)[number]);
        asks.push(chain(clue.kind === 'more' ? '+' : '−', [known, clue.by]));
      }
    }
    return { asks, problems };
  }
  const glass = glassStage(levelId);
  if (glass) {
    // The book mirrors across and down (pages 17, 51, 181), lays rectangles, squares and
    // triangles (page 53) and counts cubes in buildings (page 58). It has no diagonal mirror
    // lines, no parallelograms, no building plans and no views from the side or above. Solids
    // come on page 54, their corners, edges and faces on page 57 (the pyramid's on page 202)
    // and prints on page 59.
    const problems: string[] = [];
    for (const task of createCommission(glass, random)) {
      if (task.kind === 'mirror' && task.window.line === 'diagonal')
        problems.push('diagonal mirror line');
      if (task.kind === 'spot' && task.line === 'diagonal') problems.push('diagonal mirror line');
      if (task.kind === 'line' && task.options.includes('diagonal'))
        problems.push('diagonal mirror line');
      if (task.kind === 'pieces' && task.outline.kinds.includes('para'))
        problems.push('parallelogram');
      if (task.kind === 'build' || task.kind === 'view') problems.push(`tower ${task.kind}`);
      if (isSolidTask(task) && page < 54) problems.push('solids');
      if (task.kind === 'light' && page < 57) problems.push('corners and edges');
      if (task.kind === 'light' && task.solid === 'pyramid' && page < 202)
        problems.push('parts of a pyramid');
      if (task.kind === 'print' && page < 59) problems.push('prints');
      if (task.kind === 'riddle' && page < 202) problems.push('riddles about every solid');
    }
    return { asks: [], problems };
  }
  return undefined;
}

/** Why the level asks more than the class knows by `page`, over several rounds. */
function problemsAt(levelId: string, page: number, rounds = 40): string[] {
  const known: Knowledge = knowledgeAt(page);
  const random = seeded(page * 7919 + levelId.length);
  const problems = new Set<string>();
  for (let round = 0; round < rounds; round++) {
    const played = roundOf(levelId, page, random);
    if (!played) break;
    for (const problem of played.problems) problems.add(problem);
    for (const { text, answer } of played.asks)
      for (const problem of beyond(text, answer, known)) problems.add(`${text}: ${problem}`);
  }
  return [...problems];
}

/** The first and last page of each chapter, from the lessons. */
function chapterPages(chapter: number): readonly [number, number] {
  const firsts = [7, 22, 42, 69, 85, 117, 135, 151, 166, 181, 198, 204];
  return [firsts[chapter - 1]!, firsts[chapter]! - 1];
}

const exists = (link: BookLink) => {
  const wall = wallLevelOf(link.levelId);
  if (wall !== undefined) return isWallLevel(wall) && !!findLevel(worlds, 'number-wall');
  return !!findLevel(worlds, link.levelId) && !link.levelId.startsWith('zr2-');
};

describe('book links', () => {
  it('point at existing game levels, never at a lesson', () => {
    for (const link of bookLinks) expect(exists(link), link.levelId).toBe(true);
  });

  it('list each level once', () => {
    const ids = bookLinks.map((link) => link.levelId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('sit in the chapter of the last page they name', () => {
    for (const link of bookLinks) {
      const [first, last] = chapterPages(link.chapter);
      const page = linkPage(link);
      expect(page >= first && page <= last, `${link.levelId} p. ${link.pages}`).toBe(true);
    }
  });

  it('name book pages the way lesson cards do', () => {
    for (const link of bookLinks)
      expect(link.pages, link.levelId).toMatch(/^\d+(–\d+)?(, \d+(–\d+)?)*$/);
    // Every chapter of the book has lessons, so a link always lands in a real tab.
    for (const link of bookLinks)
      expect(lessons.some((lesson) => lesson.chapter === link.chapter)).toBe(true);
  });
});

/**
 * The times tables and sharing rows a level is built on, as its game names them: the race's
 * "3 and 4" track, the bakery's ×6 trick, the castle's row stages. Each must be taught by the
 * page a link names, whichever facts a round happens to draw.
 */
function rowsOf(levelId: string): {
  readonly tables: readonly number[];
  readonly divisors: readonly number[];
} {
  const all = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const race = raceStage(levelId);
  if (race) {
    const rows: Partial<Record<string, readonly [readonly number[], readonly number[]]>> = {
      easyTimes: [[2, 5, 10], []],
      times34: [[3, 4], []],
      missingFactor: [[2, 3, 4, 5, 10], []],
      times6789: [[6, 7, 8, 9], []],
      hardTimes: [[3, 4, 6, 7, 8, 9], []],
      shareEasy: [[], [2, 5, 10]],
      shareHard: [[], [3, 4, 5, 6, 7, 8, 9]],
      mixed: [all, []],
    };
    const [tables, divisors] = rows[race.skill] ?? [[], []];
    return { tables, divisors };
  }
  const duel = duelSprite(levelId);
  if (duel)
    return {
      tables: duel.skill === 'times' || duel.skill === 'mixed' ? [2, 5, 10] : [],
      divisors: [],
    };
  const bakery = bakeryStage(levelId);
  if (bakery) return { tables: bakery.table ? [bakery.table] : [], divisors: [] };
  const croc = comparisonStage(levelId);
  if (croc) {
    const easy = croc.skill === 'easyTimes' || croc.skill === 'share';
    const times = ['easyTimes', 'times', 'times100', 'timesOrShare'].includes(croc.skill);
    const share = ['share', 'timesOrShare'].includes(croc.skill);
    return {
      tables: times ? (easy ? [2, 5, 10] : all) : [],
      divisors: share ? (easy ? [2, 5, 10] : all) : [],
    };
  }
  const drums = ({ 'drums-10': 3, 'drums-11': 4 } as Partial<Record<string, number>>)[levelId];
  if (drums) return { tables: [drums], divisors: [] };
  const castle = practiceConfig(levelId);
  if (castle && ['times', 'missingFactor', 'division', 'timesSharing'].includes(castle.skill)) {
    const rows = castle.rows ?? all;
    return castle.skill === 'division'
      ? { tables: [], divisors: rows }
      : { tables: rows, divisors: [] };
  }
  return { tables: [], divisors: [] };
}

describe.each(bookLinks.map((link) => [link.levelId, link] as const))(
  'book link %s',
  (id, link) => {
    it(`asks only what the book has taught by page ${linkPage(link)}`, () => {
      expect(problemsAt(id, linkPage(link))).toEqual([]);
    });

    it('uses only times tables and sharing rows taught by then', () => {
      const known = knowledgeAt(linkPage(link));
      const { tables, divisors } = rowsOf(id);
      for (const row of tables) expect(known.tables, `×${row}`).toContain(row);
      for (const row of divisors) expect(known.divisors, `÷${row}`).toContain(row);
    });
  },
);

describe('the knowledge checks', () => {
  it('catch a times table before the book teaches it', () => {
    expect(problemsAt('bakery-3', 119).some((problem) => problem.includes('× 7'))).toBe(true);
    expect(problemsAt('unicorn-race-8', 95).length).toBeGreaterThan(0);
    expect(problemsAt('dragon-duel-6', 59).length).toBeGreaterThan(0);
  });

  it('catch word problems beyond their page', () => {
    expect(problemsAt('theatre-3', 13).length).toBeGreaterThan(0);
    expect(problemsAt('theatre-7', 165).length).toBeGreaterThan(0);
    expect(problemsAt('theatre-9', 119).length).toBeGreaterThan(0);
    expect(problemsAt('theatre-8', 94).length).toBeGreaterThan(0);
  });

  it('catch clock times before their page', () => {
    expect(problemsAt('clock-3', 130).length).toBeGreaterThan(0);
    expect(problemsAt('clock-2', 129).length).toBeGreaterThan(0);
    expect(problemsAt('clock-5', 203).length).toBeGreaterThan(0);
  });

  it('catch calendar questions before their page, and those the book does not ask', () => {
    expect(problemsAt('calendar-5', 126)).toContain('nth before page 127');
    expect(problemsAt('calendar-3', 127)).toEqual(['weeks before page 176']);
    for (const level of [6, 12, 14])
      expect(problemsAt(`calendar-${level}`, 203).length).toBeGreaterThan(0);
  });

  it('catch grams, which the book does not use', () => {
    expect(problemsAt('scales-5', 203).length).toBeGreaterThan(0);
  });

  it('catch length units before their page, and millimetres always', () => {
    expect(problemsAt('bridge-1', 60)).toContain('measures in cm');
    expect(problemsAt('bridge-5', 65)).toContain('measures in dm');
    expect(problemsAt('bridge-6', 66).length).toBeGreaterThan(0);
    expect(problemsAt('bridge-7', 203)).toContain('measures in mm');
    expect(problemsAt('bridge-10', 203)).toContain('measures in mm');
    expect(problemsAt('bridge-13', 203)).toContain('measures in mm');
    expect(problemsAt('bridge-14', 203)).toContain('measures in mm');
    expect(problemsAt('bridge-11', 203)).toContain('measures in mm');
  });

  it('catch shapes the book does not teach', () => {
    expect(problemsAt('glass-3', 203)).toContain('diagonal mirror line');
    expect(problemsAt('glass-8', 203)).toContain('parallelogram');
    expect(problemsAt('glass-11', 203)).toContain('tower view');
    expect(problemsAt('glass-14', 53)).toContain('solids');
    expect(problemsAt('glass-15', 56)).toContain('corners and edges');
    expect(problemsAt('glass-16', 58)).toContain('prints');
    expect(problemsAt('glass-17', 57)).toContain('parts of a pyramid');
    expect(problemsAt('glass-18', 173)).toContain('riddles about every solid');
  });

  it('catch puzzle squares across ten and clues before their page', () => {
    expect(problemsAt('express-9', 13).length).toBeGreaterThan(0);
    expect(problemsAt('express-10', 13).length).toBeGreaterThan(0);
    expect(problemsAt('express-7', 146)).toContain('clues about weight before page 149');
    expect(problemsAt('express-7', 74).some((problem) => problem.includes('−'))).toBe(true);
    expect(problemsAt('express-8', 195)).toContain('clues about race before page 196');
  });

  it('catch cents before page 117', () => {
    const turn: MarketTurn = {
      good: 'cookie',
      price: 150,
      purse: [200],
      steps: ['enough'],
      look: 'tag',
    };
    expect(marketRound([turn], 116).problems).toHaveLength(1);
    expect(marketRound([turn], 117).problems).toEqual([]);
  });

  it('know which times tables a level is built on', () => {
    expect(rowsOf('unicorn-race-8').tables).toEqual([3, 4]);
    expect(rowsOf('bakery-6').tables).toEqual([8]);
    expect(rowsOf('practice-30-36').tables).toEqual([6]);
    expect(rowsOf('crocodile-16').divisors).toEqual([2, 5, 10]);
  });

  it('catch steps on the hundred square before page 47, and slanted steps after it', () => {
    expect(problemsAt('garden-2', 46).length).toBeGreaterThan(0);
    expect(problemsAt('garden-7', 48).length).toBeGreaterThan(0);
  });

  it('catch halving before the book teaches it', () => {
    expect(problemsAt('unicorn-race-20', 150).length).toBeGreaterThan(0);
  });
});
