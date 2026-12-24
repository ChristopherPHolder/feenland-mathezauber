import type { RaceLevel, RaceMode, RaceStage } from './race-questions';
/**
 * How quickly the other racers run. Everyone is always moving; this sets the rivals' pace. Auto
 * sets it from how the child has been racing, so every race is close; the other three are fixed.
 */
export type Pace = 'auto' | 'relaxed' | 'normal' | 'fast';
export type FixedPace = Exclude<Pace, 'auto'>;
export const paces: readonly Pace[] = ['auto', 'relaxed', 'normal', 'fast'];
/** Lumi, her three friends, Storm the key thief and Lumi's own shadow. */
export type RacerId = 'player' | 'cloud' | 'mint' | 'peach' | 'storm' | 'shadow';
export const friends: readonly RacerId[] = ['cloud', 'mint', 'peach'];
export const racerIds: readonly RacerId[] = ['player', ...friends, 'storm', 'shadow'];
/** Who lines up for each kind of race, in lane order. */
export const LINEUP: Readonly<Record<RaceMode, readonly RacerId[]>> = {
  race: ['player', 'cloud', 'mint', 'peach'],
  chase: ['player', 'storm'],
  shadow: ['player', 'shadow'],
};
export const RAINBOW_STREAK = 3;
/**
 * Lumi never stands still: she trots at a cruising speed from the start. Every right answer
 * raises her cruising speed (so a streak snowballs into a gallop) and gives a short sprint; a
 * wrong one makes her stumble, which cuts her speed and holds it down for a moment. The gains
 * are small on purpose: a race is won by answering steadily for a minute, not by a quick burst.
 */
export const CRUISE = 1.5;
export const MIN_SPEED = 0.8;
const GAIN = 0.5;
const RAINBOW_GAIN = 0.9;
export const MAX_SPEED = 6;
const SPRINT = 2;
const RAINBOW_SPRINT = 3.5;
/** Units per second a sprint plays out at, so a boost reads as a run, not a jump. */
const DASH_RATE = 14;
/** Speed eases toward its target so a gallop builds up visibly and a stumble bites at once. */
const ACCEL = 4.5;
const BRAKE = 9;
/** Without an answer for a while, Lumi eases back toward her cruising trot. */
const IDLE_MS = 4000;
const IDLE_DECAY_PER_S = 0.6;
export const STUMBLE_MS = 1000;
export const SPARKLES_PER_ANSWER = 10;
export const SPARKLES_RAINBOW = 20;
export const PLACE_BONUS: Readonly<Record<1 | 2 | 3 | 4, number>> = { 1: 50, 2: 30, 3: 15, 4: 5 };
/** A win by less than this is a photo finish, worth a few sparkles more. */
export const PHOTO_FINISH_MS = 2000;
export const PHOTO_BONUS = 25;
/** Finishing this close behind Storm or the shadow still earns two stars. */
const CLOSE_MS = 5000;
const SHADOW_CLOSE = 1.25;
export interface RacerState {
  readonly id: RacerId;
  readonly position: number;
  /** Track units still to be run as a sprint. */
  readonly dash: number;
  /** Current steady units per second. */
  readonly speed: number;
  /** Steady speed this racer is working toward. */
  readonly target: number;
  readonly finishedAt?: number;
  /** Where a rival's surge-and-ease rhythm starts; drawn afresh for every race. */
  readonly phase?: number;
}
export interface RaceState {
  readonly pace: Pace;
  readonly level: RaceLevel;
  readonly mode: RaceMode;
  readonly length: number;
  /** A cup final must be won outright. */
  readonly final: boolean;
  /** Chases: the track units Storm starts ahead. */
  readonly headStart: number;
  /** Shadow races: the time the shadow needs for the whole track. */
  readonly shadowMs?: number;
  readonly racers: readonly RacerState[];
  readonly elapsedMs: number;
  readonly stumbleMs: number;
  readonly sinceAnswerMs: number;
  /** The longest the race went without an answer: a child who walked away is not on form. */
  readonly longestWaitMs: number;
  readonly streak: number;
  readonly correct: number;
  readonly mistakes: number;
  /** Sums by their first try, each counted once, for the play history. */
  readonly tally: { readonly correct: number; readonly mistakes: number };
  /** The sum on screen has already been missed once; it is answered until it is right. */
  readonly slipped: boolean;
  readonly sparkles: number;
  readonly done: boolean;
}
type Random = () => number;
/** Base rival speeds (units per second) per pace, before each rival's character. */
const BASE_SPEED: Readonly<Record<FixedPace, number>> = { relaxed: 2.0, normal: 3.3, fast: 4.9 };
/**
 * The three friends run as one keen, one steady and one dreamy pony. Who is which is drawn for
 * every race, so Cloud does not always win and Peach does not always trail. At a fixed pace the
 * spread is wide, as it always was; in Auto the three stay close enough to swap places.
 */
const ROLES: readonly number[] = [1.0, 0.88, 0.76];
const AUTO_ROLES: readonly number[] = [1.0, 0.95, 0.9];
/** In Auto every friend also has a slightly better or worse day. */
const DAY_FORM = 0.04;
/** Storm is the sneaky one: slower than the keenest friend, but he starts ahead. */
const STORM = 0.86;
/** Rivals surge and ease in their own slow rhythm, so the field keeps shuffling. */
const RHYTHM_HZ: Readonly<Record<RacerId, number>> = {
  player: 0,
  cloud: 0.09,
  mint: 0.13,
  peach: 0.11,
  storm: 0.1,
  shadow: 0,
};
/**
 * Later cups mean slower sums, so the rivals ease off a touch to keep races close; their tracks
 * are shorter too, so a heat stays inside 60 to 90 seconds. The rainbow cup's sums are as slow
 * as the castle's, but its rivals ease off less: it is the top of the race. Tuned with a
 * simulated child who needs about 4 s a sum and gets 85% right: about half the big races at
 * Normal in every later cup, a little less in the rainbow cup.
 */
export const CUP_EASE: Readonly<Record<RaceStage['cup'], number>> = {
  meadow: 1,
  sky: 0.86,
  star: 0.79,
  castle: 0.765,
  rainbow: 0.82,
};
/** Past this fraction of the track the final stretch begins. */
export const FINAL_STRETCH = 0.8;
/**
 * The shadow's par is set for Normal. Relaxed gives it a slower par and Fast a quicker one, so a
 * shadow run is as fair as the other heats at every pace. A best time is the child's own and
 * stays as it is.
 */
const PAR_PACE: Readonly<Record<FixedPace, number>> = { relaxed: 1.3, normal: 1, fast: 0.7 };
/** What a race is set up with besides its pace and stage. */
export interface RaceSetup {
  /**
   * Auto: the time the rival to beat is planned to take, worked out from the child's form. It is
   * the keenest friend's time for the track, Storm's from his head start to the gate, or the
   * shadow's. Left out, Auto plans for a child exactly on par.
   */
  readonly rivalMs?: number;
  /** Draws the friends' roles, their day and their rhythm; inject one to make a race repeatable. */
  readonly random?: Random;
}
function shuffled<T>(items: readonly T[], random: Random): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.min(index, Math.floor(random() * (index + 1)));
    [copy[index], copy[other]] = [copy[other]!, copy[index]!];
  }
  return copy;
}
/**
 * How fast each friend runs compared with the keenest one, who is always exactly 1: the rival to
 * beat keeps the speed the pace or the plan gives it, whoever that is today.
 */
function friendPaces(auto: boolean, random: Random): Readonly<Partial<Record<RacerId, number>>> {
  const roles = shuffled(auto ? AUTO_ROLES : ROLES, random).map((role) =>
    auto ? role * (1 + (random() * 2 - 1) * DAY_FORM) : role,
  );
  const keenest = Math.max(...roles);
  return Object.fromEntries(friends.map((id, index) => [id, roles[index]! / keenest]));
}
export function createRace(
  pace: Pace,
  stage: RaceStage,
  bestMs?: number,
  setup: RaceSetup = {},
): RaceState {
  const random = setup.random ?? Math.random;
  const auto = pace === 'auto';
  const planMs = Math.max(1000, setup.rivalMs ?? stage.parMs);
  const par = Math.round(pace === 'auto' ? planMs : stage.parMs * PAR_PACE[pace]);
  const shadowMs = stage.mode === 'shadow' ? Math.min(par, bestMs ?? Infinity) : undefined;
  const start = Math.round(stage.length * stage.headStart);
  const fixed = pace === 'auto' ? 0 : BASE_SPEED[pace] * CUP_EASE[stage.cup] * stage.rivals;
  const friend = friendPaces(auto, random);
  return {
    pace,
    level: stage.stage,
    mode: stage.mode,
    length: stage.length,
    final: stage.final ?? false,
    headStart: stage.mode === 'chase' ? start : 0,
    ...(shadowMs !== undefined ? { shadowMs } : {}),
    racers: LINEUP[stage.mode].map((id) => {
      if (id === 'player') return { id, position: 0, dash: 0, speed: CRUISE, target: CRUISE };
      if (id === 'shadow') {
        const speed = stage.length / (shadowMs! / 1000);
        return { id, position: 0, dash: 0, speed, target: speed };
      }
      const position = id === 'storm' ? start : 0;
      const speed = auto
        ? ((stage.length - position) / (planMs / 1000)) * (friend[id] ?? 1)
        : fixed * (friend[id] ?? STORM);
      return { id, position, dash: 0, speed, target: speed, phase: random() * Math.PI * 2 };
    }),
    elapsedMs: 0,
    stumbleMs: 0,
    sinceAnswerMs: 0,
    longestWaitMs: 0,
    streak: 0,
    correct: 0,
    mistakes: 0,
    tally: { correct: 0, mistakes: 0 },
    slipped: false,
    sparkles: 0,
    done: false,
  };
}
export function racer(state: Pick<RaceState, 'racers'>, id: RacerId): RacerState {
  return state.racers.find((racer) => racer.id === id)!;
}
/**
 * Auto keeps a race close while it runs. A rival ahead of the child eases off a little for every
 * unit of its lead, one behind pushes a little for every unit it trails, and neither by more than
 * a set share. The rival always gives back less than the child gained, so every right answer
 * still moves her up the field and every stumble still costs her.
 */
const CATCH_UP_PER_UNIT = 0.018;
const CATCH_UP_EASE = 0.22;
const CATCH_UP_PUSH = 0.18;
/** Friends never run away or wait up by much; Storm only ever slows a little when far ahead. */
function rubberBand(state: RaceState, rival: RacerState): number {
  const gap = rival.position - racer(state, 'player').position;
  if (state.pace === 'auto') {
    // Storm starts ahead on purpose: his lead is measured against the head start he has left.
    const start = rival.id === 'storm' ? state.headStart : 0;
    const planned = start * (1 - (rival.position - start) / (state.length - start));
    const ahead = (gap - planned) * CATCH_UP_PER_UNIT;
    return 1 - Math.max(-CATCH_UP_PUSH, Math.min(CATCH_UP_EASE, ahead));
  }
  if (rival.id === 'storm') return gap > 45 ? 0.8 : 1;
  if (gap > 40) return 0.85;
  if (gap < -40) return 1.15;
  return 1;
}
function approach(value: number, target: number, step: number): number {
  return value < target ? Math.min(target, value + step) : Math.max(target, value - step);
}
/** Advances every racer by `dtMs`; sprints play out at a steady rate on top of the gallop. */
export function tick(state: RaceState, dtMs: number, random: Random = Math.random): RaceState {
  if (state.done || dtMs <= 0) return state;
  const dt = dtMs / 1000;
  const elapsedMs = state.elapsedMs + dtMs;
  const stumbleMs = Math.max(0, state.stumbleMs - dtMs);
  const sinceAnswerMs = state.sinceAnswerMs + dtMs;
  const racers = state.racers.map((current) => {
    if (current.finishedAt !== undefined) return current;
    let target = current.target;
    let speed = current.speed;
    let steady: number;
    let sprint = 0;
    if (current.id === 'player') {
      const stumbling = state.stumbleMs > 0;
      if (sinceAnswerMs > IDLE_MS && target > CRUISE)
        target = Math.max(CRUISE, target - (target - CRUISE) * IDLE_DECAY_PER_S * dt);
      if (!stumbling) speed = approach(speed, target, (speed < target ? ACCEL : BRAKE) * dt);
      steady = speed;
      sprint = stumbling ? 0 : Math.min(current.dash, DASH_RATE * dt);
    } else if (current.id === 'shadow') {
      // The shadow is a recording: it runs the same time every race, no matter what.
      steady = speed;
    } else {
      const beat = (elapsedMs / 1000) * RHYTHM_HZ[current.id] * Math.PI * 2;
      const wave = 1 + 0.14 * Math.sin((current.phase ?? 0) + beat);
      const jitter = 0.96 + random() * 0.08;
      steady = speed * wave * jitter * rubberBand(state, current);
    }
    // The shadow is a recording, so it crosses the line exactly on its time, not a hair late.
    const snapped =
      current.id === 'shadow' && state.shadowMs !== undefined && elapsedMs >= state.shadowMs;
    const position = snapped
      ? state.length
      : Math.min(state.length, current.position + steady * dt + sprint);
    return {
      ...current,
      position,
      speed,
      target,
      dash: current.dash - sprint,
      ...(position >= state.length ? { finishedAt: elapsedMs } : {}),
    };
  });
  const player = racers.find((current) => current.id === 'player')!;
  return {
    ...state,
    racers,
    elapsedMs,
    stumbleMs,
    sinceAnswerMs,
    longestWaitMs: Math.max(state.longestWaitMs, sinceAnswerMs),
    done: player.finishedAt !== undefined,
  };
}
/**
 * A correct answer speeds the unicorn up; a wrong one makes her stumble and lose pace. `isBack`
 * says the sum was missed earlier and is back, so the play history has counted it already.
 */
export function answer(state: RaceState, correct: boolean, isBack = false): RaceState {
  if (state.done) return state;
  const counts = state.slipped || isBack ? 0 : 1;
  const streak = correct ? state.streak + 1 : 0;
  const rainbow = correct && streak >= RAINBOW_STREAK;
  const racers = state.racers.map((current) => {
    if (current.id !== 'player' || current.finishedAt !== undefined) return current;
    if (!correct)
      return {
        ...current,
        dash: 0,
        // Another slip on the same sum stumbles again but does not cut the gallop twice, so
        // one hard sum costs a few seconds instead of the whole race.
        target: state.slipped ? current.target : Math.max(MIN_SPEED, current.target * 0.55),
        speed: Math.max(MIN_SPEED * 0.5, current.speed * 0.3),
      };
    return {
      ...current,
      dash: current.dash + (rainbow ? RAINBOW_SPRINT : SPRINT),
      target: Math.min(MAX_SPEED, current.target + (rainbow ? RAINBOW_GAIN : GAIN)),
    };
  });
  return {
    ...state,
    racers,
    streak,
    sinceAnswerMs: 0,
    correct: state.correct + (correct ? 1 : 0),
    mistakes: state.mistakes + (correct ? 0 : 1),
    tally: {
      correct: state.tally.correct + (correct ? counts : 0),
      mistakes: state.tally.mistakes + (correct ? 0 : counts),
    },
    slipped: !correct,
    sparkles: state.sparkles + (correct ? (rainbow ? SPARKLES_RAINBOW : SPARKLES_PER_ANSWER) : 0),
    stumbleMs: correct ? state.stumbleMs : STUMBLE_MS,
  };
}
export function isRainbow(state: RaceState): boolean {
  return state.streak >= RAINBOW_STREAK;
}
/** 1 for the leader; ties go to whoever finished first, then to the player. */
export function place(state: Pick<RaceState, 'racers'>, id: RacerId): 1 | 2 | 3 | 4 {
  const me = racer(state, id);
  const ahead = state.racers.filter((other) => {
    if (other.id === id) return false;
    if (me.finishedAt !== undefined && other.finishedAt !== undefined)
      return other.finishedAt < me.finishedAt;
    if (other.finishedAt !== undefined) return true;
    if (me.finishedAt !== undefined) return false;
    return other.position > me.position + 0.001;
  }).length;
  return (ahead + 1) as 1 | 2 | 3 | 4;
}
export function playerPlace(state: RaceState): 1 | 2 | 3 | 4 {
  return place(state, 'player');
}
/** Every racer with its place, leader first; ties keep the lane order. */
export function standings(
  state: Pick<RaceState, 'racers'>,
): readonly { id: RacerId; place: 1 | 2 | 3 | 4 }[] {
  return state.racers
    .map((current) => ({ id: current.id, place: place(state, current.id) }))
    .sort((a, b) => a.place - b.place);
}
/** How far the player is behind (positive) or ahead (negative) of the rival, in track units. */
export function gapTo(state: RaceState, id: RacerId): number {
  return Math.round(racer(state, id).position - racer(state, 'player').position);
}
/**
 * Three stars for a win, two for a close second, one always rewards crossing the line. In a
 * chase, close means within a few seconds of Storm; against the shadow, within a quarter of
 * its time.
 */
export function raceStars(state: RaceState): 1 | 2 | 3 {
  const finish = playerPlace(state);
  if (finish === 1) return 3;
  const me = racer(state, 'player');
  if (state.mode === 'chase') {
    const storm = racer(state, 'storm');
    return me.finishedAt !== undefined &&
      storm.finishedAt !== undefined &&
      me.finishedAt - storm.finishedAt <= CLOSE_MS
      ? 2
      : 1;
  }
  if (state.mode === 'shadow')
    return me.finishedAt !== undefined && me.finishedAt <= state.shadowMs! * SHADOW_CLOSE ? 2 : 1;
  return finish === 2 ? 2 : 1;
}
/**
 * A podium masters an ordinary race; a chase needs the key back and a shadow race a beaten
 * shadow. The castle cup final must be won outright.
 */
export function isMastered(state: RaceState): boolean {
  const finish = playerPlace(state);
  if (state.mode !== 'race' || state.final) return finish === 1;
  return finish <= 2;
}
/** True once Lumi is in the last fifth of the track. */
export function inFinalStretch(state: RaceState): boolean {
  return racer(state, 'player').position >= state.length * FINAL_STRETCH;
}
/**
 * How far apart the child and the best rival finished, in milliseconds: positive when she won,
 * negative when a rival was home first. The race stops as she crosses the line, so a beaten
 * rival's time is read off the ground it still had to cover at the pace it was running.
 */
export function finishMarginMs(state: RaceState): number {
  const me = racer(state, 'player');
  if (me.finishedAt === undefined) return 0;
  const rivals = state.racers.filter((other) => other.id !== 'player');
  const home = rivals.flatMap((other) => (other.finishedAt === undefined ? [] : other.finishedAt));
  if (home.length) return Math.min(...home) - me.finishedAt;
  if (state.mode === 'shadow' && state.shadowMs !== undefined)
    return state.shadowMs - me.finishedAt;
  const waits = rivals.map(
    (other) => (state.length - other.position) / (other.speed * rubberBand(state, other)),
  );
  return Math.round(Math.min(...waits) * 1000);
}
/** A win by a nose: the next racer was less than two seconds behind. */
export function isPhotoFinish(state: RaceState): boolean {
  if (!state.done || playerPlace(state) !== 1) return false;
  return finishMarginMs(state) < PHOTO_FINISH_MS;
}
/** Sparkles at the finish, including the place bonus and the one for a photo finish. */
export function finalSparkles(state: RaceState): number {
  const photo = isPhotoFinish(state) ? PHOTO_BONUS : 0;
  return state.sparkles + PLACE_BONUS[playerPlace(state)] + photo;
}
