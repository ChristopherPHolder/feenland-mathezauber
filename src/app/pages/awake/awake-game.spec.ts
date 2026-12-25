import { describe, expect, it } from 'vite-plus/test';
import { pick, type Random, seeded } from '../../core/random';
import {
  ask,
  AWAKE_PACES,
  isClever,
  isFound,
  magpieStep,
  nightSeconds,
  openRound,
  parseAwakePace,
  type Play,
  putOut,
  sleepersOf,
  splitOf,
  starsFor,
  startOf,
} from './awake-game';
import { bestQuestion, type Question, saysYes, worstLeft } from './awake-house';
import { awakeStages, dialQuestions, openSearch, type Search } from './awake-stages';

const random = seeded(818);
const searchOf = (stage: number, at = 0) =>
  openSearch(awakeStages[stage - 1]!.searches[at]!, random);
const litOf = ({ search, lit }: Play) => search.residents.filter(({ id }) => lit.includes(id));
const questionsOf = ({ dial, to, questions }: Search) => (dial ? dialQuestions(to) : questions);
const allOut = (play: Play): Play =>
  sleepersOf(play).reduce((now, id) => (now.lit.includes(id) ? putOut(now, id) : now), play);
/** Halves as well as possible, to the end. */
function clever(search: Search): Play {
  let play = startOf(search);
  while (!isFound(play)) play = allOut(ask(play, bestQuestion(litOf(play), questionsOf(search))!));
  return play;
}

describe('a search in Who Is Still Awake?', () => {
  it('leaves the lights to the child: an answer only opens the round of putting out', () => {
    const search = searchOf(1);
    const question = search.questions[0]!;
    const asked = ask(startOf(search), question);
    expect(asked.open).toBe(true);
    expect(asked.lit).toHaveLength(6);
    // Nothing else can be asked before the lights are out.
    expect(ask(asked, search.questions[1]!)).toBe(asked);
    const sleepers = sleepersOf(asked);
    const [yes, no] = splitOf(startOf(search), question);
    expect(sleepers).toHaveLength(asked.asked[0]!.yes ? no : yes);
    const answer = asked.asked[0]!.yes;
    for (const id of sleepers) expect(saysYes(search.residents[id]!, question)).toBe(!answer);
    const done = allOut(asked);
    expect(done).toMatchObject({ open: false, slips: 0 });
    expect(done.lit).toHaveLength(6 - sleepers.length);
    expect(done.lit).toContain(search.awake);
  });

  it('keeps the light of somebody who may still be the one, and counts a slip', () => {
    const search = searchOf(1);
    const asked = ask(startOf(search), search.questions[0]!);
    const next = putOut(asked, search.awake);
    expect(next).toMatchObject({ lit: asked.lit, slips: 1, open: true });
    // Two of them are forgiven.
    expect(isClever({ ...next, slips: 2 })).toBe(true);
    expect(isClever({ ...next, slips: 3 })).toBe(false);
  });

  it('puts out half a street with one tap', () => {
    const search = searchOf(10);
    const asked = ask(startOf(search), { kind: 'over', n: 5 });
    const next = putOut(asked, sleepersOf(asked)[0]!);
    expect(next).toMatchObject({ open: false });
    expect(next.lit).toHaveLength(5);
  });

  it('notices a question that tells nothing new', () => {
    const search = searchOf(10);
    const half = allOut(ask(startOf(search), { kind: 'over', n: 5 }));
    const again = ask(half, { kind: 'over', n: 5 });
    expect(again).toMatchObject({ open: false, lit: half.lit });
    expect(again.asked.at(-1)!.idle).toBe(true);
  });

  it('takes a guess: right ends the search, wrong costs a question and one light', () => {
    const search = searchOf(5);
    const right = ask(startOf(search), { kind: 'guess', id: search.awake });
    expect(isFound(right)).toBe(true);
    const other = (search.awake + 1) % search.residents.length;
    const wrong = ask(startOf(search), { kind: 'guess', id: other });
    expect(isFound(wrong)).toBe(false);
    expect(wrong.lit).toHaveLength(search.residents.length - 1);
    expect(wrong.open).toBe(false);
  });

  it.each(awakeStages.map((stage) => [stage.stage, stage] as const))(
    'level %i: whoever halves well is always clever',
    (_, stage) => {
      for (const search of openRound(stage, random)) {
        const done = clever(search);
        expect(done.lit).toEqual([search.awake]);
        expect(isClever(done)).toBe(true);
      }
    },
  );

  it('gives stars for clever searches, and the last one never fails', () => {
    expect(starsFor([true, true, true])).toBe(3);
    expect(starsFor([true, false, true])).toBe(2);
    expect(starsFor([true, false])).toBe(2);
    expect(starsFor([false, false, true])).toBe(1);
    expect(starsFor([false, false, false])).toBe(1);
  });

  it('gives a slower pace more time, and more windows more time', () => {
    const at = (pace: 'relaxed' | 'normal' | 'fast', windows = 12) =>
      nightSeconds(pace, 5, windows, false);
    expect(at('relaxed')).toBeGreaterThan(at('normal'));
    expect(at('normal')).toBeGreaterThan(at('fast'));
    expect(at('fast', 20)).toBeGreaterThan(at('fast'));
    expect(nightSeconds('fast', 5, 100, true)).toBe(nightSeconds('fast', 5, 10, true));
    for (const { id } of AWAKE_PACES) expect(parseAwakePace(id)).toBe(id);
    expect(parseAwakePace('warp')).toBe('off');
  });
});

/** A child that asks one of the better questions, but seldom the very best. */
function childAsks(play: Play, dice: Random): Question {
  const lit = litOf(play);
  const useful = questionsOf(play.search)
    .filter((question) => worstLeft(lit, question) < lit.length)
    .sort((a, b) => worstLeft(lit, a) - worstLeft(lit, b));
  return pick(dice, useful.slice(0, Math.max(1, Math.ceil(useful.length * 0.35))));
}
/** Who has found their window first? The magpie looks after every question, but not after the last. */
function race(search: Search, dice: Random): boolean {
  let play = startOf(search);
  let magpie: readonly number[] = search.residents.map(({ id }) => id);
  for (;;) {
    play = allOut(ask(play, childAsks(play, dice)));
    if (isFound(play)) return magpie.length > 1;
    magpie = magpieStep(search, magpie, dice);
  }
}

describe('the race with the magpie', () => {
  it('is won more often than lost by a child that thinks, and is not a gift', () => {
    const dice = seeded(13);
    const won = (stage: number, at: number) => {
      const rules = awakeStages[stage - 1]!.searches[at]!;
      const runs = 160;
      let wins = 0;
      for (let n = 0; n < runs; n++) if (race(openSearch(rules, dice), dice)) wins++;
      return wins / runs;
    };
    const dozy = won(13, 0);
    const careful = won(14, 1);
    const clever = won(14, 2);
    expect(dozy).toBeGreaterThan(0.75);
    expect(careful).toBeGreaterThan(0.6);
    expect(careful).toBeLessThan(0.95);
    expect(clever).toBeGreaterThan(0.45);
    expect(clever).toBeLessThan(0.85);
  });

  it('never takes the magpie further away', () => {
    const search = searchOf(14, 2);
    let left: readonly number[] = search.residents.map(({ id }) => id);
    while (left.length > 1) {
      const next = magpieStep(search, left, random);
      expect(next.length).toBeLessThan(left.length);
      expect(next).toContain(search.magpieSeeks);
      left = next;
    }
    expect(magpieStep(search, left, random)).toBe(left);
  });
});
