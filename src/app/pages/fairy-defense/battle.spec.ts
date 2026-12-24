import {
  advance,
  Battle,
  battleCounts,
  cast,
  freshBattle,
  resolveSpell,
  struckLightning,
  timeOut,
} from './battle';
import { applyResult } from '../../core/results';
import { emptyProgress } from '../../core/catalog';
import { worlds } from '../../game-catalog';
function answer(state: Battle, spell: number) {
  return advance(resolveSpell(cast(state, spell)));
}
describe('Wave 1 battle rules', () => {
  it('teaches 9 then 8, preserves hearts between monsters, and restores them on completion', () => {
    let state = answer(freshBattle(), 5);
    state = answer(state, 5);
    state = answer(state, 5);
    expect(state.hearts).toBe(2);
    expect(state.mistakes).toBe(0);
    state = answer(state, 1);
    expect(state.encounter).toBe(1);
    expect(state.hearts).toBe(2);
    state = answer(state, 2);
    expect(state.phase).toBe('complete');
    expect(state.hearts).toBe(3);
    expect(cast(state, 1)).toBe(state);
  });
  it('keeps the same number and moves closer on mistakes; every third mistake costs exactly one heart', () => {
    let state = freshBattle();
    for (let wrong = 1; wrong <= 8; wrong++) {
      state = answer(state, 4);
      expect(state.encounter).toBe(0);
      expect(state.hearts).toBe(3 - Math.floor(wrong / 3));
      expect(state.mistakes).toBe(wrong % 3);
    }
    state = answer(state, 4);
    expect(state.phase).toBe('lost');
    expect(state.hearts).toBe(0);
    expect(cast(state, 1)).toBe(state);
    expect(advance(state)).toBe(state);
    expect(freshBattle()).toMatchObject({
      encounter: 0,
      hearts: 3,
      mistakes: 0,
      phase: 'ready',
      spell: null,
      damaged: false,
      gems: 0,
      streak: 0,
      lightning: 0,
    });
  });
  it('fills the gem pouch: two gems for a first try, one after a slip, and counts the streak', () => {
    // Wave 1 is 9 then 8: the first creature needs 1, the second 2.
    let state = answer(freshBattle(), 1);
    expect(state.gems).toBe(2);
    expect(state.streak).toBe(1);
    state = answer(state, 5);
    expect(state.streak).toBe(0);
    expect(state.gems).toBe(2);
    state = answer(state, 2);
    expect(state.gems).toBe(3);
    expect(state.streak).toBe(0);
    expect(state.phase).toBe('complete');
  });
  it('builds a streak across creatures from first tries only', () => {
    let state = answer(freshBattle(), 1);
    state = answer(state, 2);
    expect(state.streak).toBe(2);
    expect(state.gems).toBe(4);
  });
  it('strikes lightning for a quick first try, without changing the gems', () => {
    // Wave 1 is 9 then 8: the first creature needs 1, the second 2.
    const quick = resolveSpell(cast(freshBattle(), 1, true));
    expect(struckLightning(quick)).toBe(true);
    expect(quick.lightning).toBe(1);
    expect(quick.gems).toBe(resolveSpell(cast(freshBattle(), 1)).gems);
    const slow = resolveSpell(cast(advance(quick), 2));
    expect(struckLightning(slow)).toBe(false);
    expect(slow.lightning).toBe(1);
    // A quick second try after a slip, or a quick wrong spell, is no lightning.
    const slipped = advance(resolveSpell(cast(freshBattle(), 5, true)));
    expect(slipped.lightning).toBe(0);
    const second = resolveSpell(cast(slipped, 1, true));
    expect(struckLightning(second)).toBe(false);
    expect(second.lightning).toBe(0);
    const late = resolveSpell(cast(advance(timeOut(freshBattle())), 1, true));
    expect(late.lightning).toBe(0);
  });
  it('turns a run-out timer into exactly one monster step, never more', () => {
    const first = timeOut(freshBattle());
    expect(first.phase).toBe('wrong');
    expect(first.mistakes).toBe(1);
    expect(first.hearts).toBe(3);
    expect(first.attempts).toBe(1);
    expect(timeOut(first)).toBe(first);
    let state = advance(first);
    state = advance(timeOut(state));
    const third = timeOut(state);
    expect(third.damaged).toBe(true);
    expect(third.hearts).toBe(2);
    expect(third.mistakes).toBe(0);
    // A rescue after the ring ran out is no longer a first try.
    expect(resolveSpell(cast(advance(first), 1)).gems).toBe(1);
    const casting = cast(freshBattle(), 1);
    expect(timeOut(casting)).toBe(casting);
  });
  it('locks input through cast, feedback, and transformation', () => {
    const casting = cast(freshBattle(), 1);
    expect(cast(casting, 5)).toBe(casting);
    const transforming = resolveSpell(casting);
    expect(cast(transforming, 5)).toBe(transforming);
    expect(resolveSpell(transforming)).toBe(transforming);
    const wrong = resolveSpell(cast(freshBattle(), 5));
    expect(cast(wrong, 1)).toBe(wrong);
    for (const invalid of [0, 6, -1, 1.5, NaN]) {
      const state = freshBattle();
      expect(cast(state, invalid)).toBe(state);
    }
  });
  it('rejects playtest learning rewards even if a result is submitted directly', () => {
    expect(
      applyResult(
        worlds.map((world) => ({
          ...world,
          chapters: world.chapters.map((chapter) => ({
            ...chapter,
            levels: chapter.levels.map((level) => ({ ...level, playtest: true })),
          })),
        })),
        emptyProgress,
        {
          levelId: 'defend-fairy-castle',
          completed: true,
          mastered: true,
          stars: 3,
        },
      ),
    ).toBeUndefined();
  });
});
describe('missed facts come back', () => {
  const practice = (): Battle => {
    const base = freshBattle(5);
    return {
      ...base,
      wave: {
        ...base.wave,
        encores: true,
        range: 100,
        encounters: [3, 4, 5, 6, 7].map((n) => ({
          energy: 0,
          appearance: 'monster-red',
          question: { text: `${n} × 8 = □`, answer: n * 8 },
          choices: [n * 8 - 2, n * 8 - 1, n * 8, n * 8 + 1, n * 8 + 2],
        })),
      },
      hintVisible: false,
      helpUsed: false,
    };
  };
  it('puts a fact rescued after a slip back two creatures later, with new gems', () => {
    let state = practice();
    state = answer(state, 23);
    expect(state.phase).toBe('ready');
    state = answer(state, 24);
    expect(state.encounter).toBe(1);
    expect(state.wave.encounters).toHaveLength(6);
    const back = state.wave.encounters[3]!;
    expect(back).toMatchObject({ encore: true, question: { text: '3 × 8 = □' } });
    expect(back.choices).toContain(24);
    expect(back.choices).not.toEqual([22, 23, 24, 25, 26]);
  });
  it('does not bring back first-try facts, campaign waves or more than three', () => {
    let state = practice();
    for (const n of [3, 4, 5, 6, 7]) state = answer(state, n * 8);
    expect(state.phase).toBe('complete');
    expect(state.wave.encounters).toHaveLength(5);
    let wave = freshBattle(5);
    wave = answer(answer(wave, 1), 10 - wave.wave.encounters[0]!.energy);
    expect(wave.wave.encounters).toHaveLength(freshBattle(5).wave.encounters.length);
    state = practice();
    for (let turn = 0; turn < 40 && state.phase !== 'complete'; turn++) {
      const { question } = state.wave.encounters[state.encounter]!;
      const wrong = state.wave.encounters[state.encounter]!.choices!.find(
        (c) => c !== question!.answer,
      )!;
      if (state.attempts === 0 && state.hearts > 1) state = answer(state, wrong);
      state = answer(state, question!.answer);
    }
    expect(state.wave.encounters.filter((e) => e.encore)).toHaveLength(3);
    // Five facts were asked; the three encores are facts already counted.
    expect(state.clean.length).toBe(8);
    expect(battleCounts(state)).toEqual({ correct: 0, mistakes: 5 });
  });
  it('counts a fact missed several times once, and the one that lost the battle', () => {
    let state = answer(practice(), 24);
    expect(battleCounts(state)).toEqual({ correct: 1, mistakes: 0 });
    state = answer(answer(answer(state, 31), 33), 32);
    expect(battleCounts(state)).toEqual({ correct: 1, mistakes: 1 });
    while (state.phase !== 'lost') state = timeOut(advance(state));
    expect(battleCounts(state)).toEqual({ correct: 1, mistakes: 2 });
  });
});
