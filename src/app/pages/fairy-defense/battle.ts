import { spellChoices } from './spell-choices';
import { createWave, Encounter, Wave } from './waves';
export type { Encounter } from './waves';
export const WAVE_ONE = createWave(1).encounters;
export type Phase = 'ready' | 'casting' | 'wrong' | 'transforming' | 'lost' | 'complete';
export interface Battle {
  readonly wave: Wave;
  readonly encounter: number;
  readonly hearts: number;
  readonly mistakes: number;
  readonly attempts: number;
  readonly hintVisible: boolean;
  readonly helpUsed: boolean;
  readonly independent: readonly boolean[];
  /** Per creature freed so far: freed on the first try. Encores are in it too. */
  readonly clean: readonly boolean[];
  readonly phase: Phase;
  readonly spell: number | null;
  readonly damaged: boolean;
  /** Gems in the pouch this wave: one per rescued creature, one more for a first try. */
  readonly gems: number;
  /** First-try answers in a row; any slip starts it again. */
  readonly streak: number;
  /**
   * Lightning spells this wave: right on the first try within the first third of the ring.
   * They are a reward of their own and never add gems, so the stars stay the same for everyone.
   */
  readonly lightning: number;
  /** The spell being cast left the hand quickly, on the first try (see `cast`). */
  readonly quick?: boolean;
}
/** Gems one rescue drops: a first try is worth double. */
export const gemsFor = (attempts: number) => (attempts === 1 ? 2 : 1);
export const freshBattle = (number = 1): Battle => ({
  wave: createWave(number),
  encounter: 0,
  hearts: 3,
  mistakes: 0,
  attempts: 0,
  hintVisible: number <= 4,
  helpUsed: number <= 4,
  independent: [],
  clean: [],
  phase: 'ready',
  spell: null,
  damaged: false,
  gems: 0,
  streak: 0,
  lightning: 0,
});
export function revealHint(state: Battle): Battle {
  return state.phase === 'ready' ? { ...state, hintVisible: true, helpUsed: true } : state;
}
/** The gems on offer for an encounter: its own choices, or the wave's spells. */
export const spellsFor = (wave: Wave, encounter: Encounter | undefined): readonly number[] =>
  encounter?.choices ?? wave.spells;
/** `quick`: the spell came within the first third of the ring, which only counts on a first try. */
export function cast(state: Battle, spell: number, quick = false): Battle {
  if (
    state.phase !== 'ready' ||
    !spellsFor(state.wave, state.wave.encounters[state.encounter]).includes(spell)
  )
    return state;
  return {
    ...state,
    spell,
    attempts: state.attempts + 1,
    damaged: false,
    phase: 'casting',
    quick: quick && state.attempts === 0,
  };
}
/** The creature just rescued was a lightning spell: right, first try, and fast. */
export const struckLightning = (state: Battle): boolean =>
  state.phase === 'transforming' && state.attempts === 1 && !!state.quick;
export function resolveSpell(state: Battle): Battle {
  if (state.phase !== 'casting') return state;
  const encounter = state.wave.encounters[state.encounter];
  if (
    encounter.question
      ? state.spell === encounter.question.answer
      : encounter.energy + (state.spell ?? 0) === 10
  )
    return {
      ...state,
      phase: 'transforming',
      independent: [...state.independent, state.attempts === 1 && !state.helpUsed],
      clean: [...state.clean, state.attempts === 1],
      gems: state.gems + gemsFor(state.attempts),
      streak: state.attempts === 1 ? state.streak + 1 : 0,
      lightning: state.lightning + Number(state.attempts === 1 && !!state.quick),
    };
  return slip(state);
}
/**
 * Thinking time ran out: the monster takes one step closer, exactly like one wrong
 * spell and never more. It counts as a try, so the rescue is no longer a first try.
 */
export function timeOut(state: Battle): Battle {
  if (state.phase !== 'ready') return state;
  return slip({
    ...state,
    attempts: state.attempts + 1,
    spell: null,
    damaged: false,
    quick: false,
  });
}
function slip(state: Battle): Battle {
  const damaged = state.mistakes === 2;
  const hearts = state.hearts - Number(damaged);
  return {
    ...state,
    mistakes: damaged ? 0 : state.mistakes + 1,
    hearts,
    damaged,
    streak: 0,
    hintVisible: true,
    helpUsed: true,
    phase: hearts === 0 ? 'lost' : 'wrong',
  };
}
/**
 * The creatures freed on the first try and the ones that needed another, for the play history.
 * An encore is the same fact again, so it counts for neither; the creature that took the last
 * heart counts as missed.
 */
export function battleCounts(state: Battle): {
  readonly correct: number;
  readonly mistakes: number;
} {
  const { encounters } = state.wave;
  const asked = state.clean.filter((_, index) => !encounters[index]?.encore);
  const correct = asked.filter(Boolean).length;
  const lost = state.phase === 'lost' && !encounters[state.encounter]?.encore ? 1 : 0;
  return { correct, mistakes: asked.length - correct + lost };
}
/** Facts that can come back in one round, so a shaky round stays a few minutes long. */
export const MAX_ENCORES = 3;
/** Creatures between a missed fact and its return: long enough to have to remember it. */
export const ENCORE_GAP = 2;
/**
 * A fact rescued only after a slip (a wrong spell or a run-out ring) comes back as the same
 * creature a little later in the round, with its gems in a new order, so the child has to recall
 * it again instead of remembering where the right gem was.
 */
function withEncore(state: Battle, random: () => number): Wave {
  const { wave } = state;
  const current = wave.encounters[state.encounter];
  if (
    !wave.encores ||
    !current?.question ||
    state.attempts <= 1 ||
    wave.encounters.filter((encounter) => encounter.encore).length >= MAX_ENCORES
  )
    return wave;
  const encounters = [...wave.encounters];
  encounters.splice(Math.min(state.encounter + 1 + ENCORE_GAP, encounters.length), 0, {
    ...current,
    encore: true,
    choices: spellChoices(current.question, wave.range ?? 100, random),
  });
  return { ...wave, encounters };
}
export function advance(state: Battle, random: () => number = Math.random): Battle {
  if (state.phase === 'wrong') return { ...state, phase: 'ready' };
  if (state.phase !== 'transforming') return state;
  const wave = withEncore(state, random);
  if (state.encounter + 1 === wave.encounters.length)
    return { ...state, wave, hearts: 3, phase: 'complete' };
  return {
    ...state,
    wave,
    encounter: state.encounter + 1,
    mistakes: 0,
    attempts: 0,
    hintVisible: state.wave.assistance === 'guided',
    helpUsed: state.wave.assistance === 'guided',
    spell: null,
    damaged: false,
    quick: false,
    phase: 'ready',
  };
}
