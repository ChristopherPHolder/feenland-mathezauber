import type { RaceStage } from './race-questions';

/**
 * A child's form is her finish time divided by the heat's par, so 1 is the reference child, 0.6 a
 * quick one and 1.3 one who takes her time. Her time does not depend on the rivals, and par is
 * longer where the maths is slower, so form means the same on every track.
 */
export interface TrackForm {
  /** Weighted mean of her form on this track; recent races count most. */
  readonly form: number;
  readonly races: number;
  /** Her best (lowest) form on the track, for the personal-best badge. */
  readonly best?: number;
  /** The rivals are at their ceiling and she still wins easily, so some sums are stretch sums. */
  readonly stretch?: boolean;
}
export interface RaceForm {
  /** Weighted mean of her form across every track; absent until a race has counted. */
  readonly overall?: number;
  /**
   * How much the rivals are eased on top of her form, as a share of her time. Each lost race adds
   * to it and each win takes a little back, so it settles where she wins about four in five.
   */
  readonly ease: number;
  /** Keyed by track number, or by lesson id for a school-book lesson. */
  readonly tracks: Readonly<Record<string, TrackForm>>;
}
export const NO_FORM: RaceForm = { ease: 0, tracks: {} };

/** A child with no races yet is planned for as the reference child. */
export const START_FORM = 1;
/**
 * The rivals never plan for a child quicker than this: about a sum every two seconds with hardly a
 * slip. A child who is quicker still beats them, and gets stretch sums instead of faster ponies.
 */
export const FORM_FLOOR = 0.42;
export const FORM_CEILING = 2.4;
/** Each race pulls the estimate this far toward what she just ran, and never by more than `STEP`. */
const LEARN = 0.5;
const STEP = 0.15;
/** A track's own form counts for half after this many races there, and for nearly all after six. */
const TRACK_TRUST = 2;
/** Longer than this without an answer and the race says nothing about her form. */
export const AWAY_MS = 15_000;

/**
 * How much longer than her expected time the rival to beat is planned to take. A quick child is
 * also a steady one: she rarely stumbles, so her races differ little and a small edge is enough.
 * A child who takes her time slips more often and her races differ more, so she gets more room.
 * The room grows from `QUICK_ROOM` at `QUICK_FORM` to `STEADY_ROOM` at `STEADY_FORM`.
 */
const QUICK_FORM = 0.46;
const STEADY_FORM = 0.88;
const QUICK_ROOM = -0.04;
const STEADY_ROOM = 0.07;
/** A cup final must be won outright, so it is set a little easier, again more so for the slower. */
const QUICK_FINAL = 0.03;
const STEADY_FINAL = 0.06;
/** The shadow is her own typical run made a touch quicker: beating yourself takes a good race. */
const SHADOW_EDGE = 0.98;
/**
 * The staircase on top of her form. A lost race eases the next ones by `EASE_UP`, so two in a row
 * ease them clearly; a win takes `EASE_DOWN` back. Up is about three and a half times down, which
 * is where such a staircase settles at 78% wins, however steady or streaky the child is.
 */
const EASE_UP = 0.035;
const EASE_DOWN = 0.01;
const EASE_MIN = -0.05;
const EASE_MAX = 0.2;
/** Stretch sums stop once she is this far off the ceiling again. */
const STRETCH_OFF = 1.12;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Her expected form on a track: its own form once she has raced there, the overall one before. */
export function expectedForm(form: RaceForm, key: string): number {
  const overall = form.overall ?? START_FORM;
  const track = form.tracks[key];
  if (!track) return overall;
  const trust = track.races / (track.races + TRACK_TRUST);
  return track.form * trust + overall * (1 - trust);
}

export interface RacePlan {
  /** The time she is expected to need for this heat. */
  readonly expectedMs: number;
  /** The time the rival to beat is given: the keenest friend, Storm or the shadow. */
  readonly rivalMs: number;
  /** The rivals are as fast as they ever get. */
  readonly capped: boolean;
  /** Ask a share of this race's sums from the harder end of the skill. */
  readonly stretch: boolean;
}

/** Sets the rivals for an Auto race: just slower than she is expected to be, so it stays close. */
export function planRace(form: RaceForm, key: string, stage: RaceStage): RacePlan {
  const raw = expectedForm(form, key);
  const expected = clamp(raw, FORM_FLOOR, FORM_CEILING);
  const slow = clamp((expected - QUICK_FORM) / (STEADY_FORM - QUICK_FORM), 0, 1);
  const room = QUICK_ROOM + (STEADY_ROOM - QUICK_ROOM) * slow;
  const final = stage.final ? QUICK_FINAL + (STEADY_FINAL - QUICK_FINAL) * slow : 0;
  const edge = (stage.mode === 'shadow' ? SHADOW_EDGE : 1 + room + final) + form.ease;
  const expectedMs = Math.round(stage.parMs * expected);
  return {
    expectedMs,
    rivalMs: Math.round(expectedMs * edge),
    capped: raw <= FORM_FLOOR,
    stretch: form.tracks[key]?.stretch === true,
  };
}

export interface RaceResult {
  readonly stage: Pick<RaceStage, 'parMs' | 'mode'>;
  readonly elapsedMs: number;
  /** The longest she went without answering. */
  readonly longestWaitMs: number;
  readonly won: boolean;
  /** The rivals were planned from her form: only then does the result say how to set them next. */
  readonly auto: boolean;
  /** The planned rivals stood at their ceiling. */
  readonly capped?: boolean;
}
export interface FormUpdate {
  readonly form: RaceForm;
  /** She beat her best form on this track. */
  readonly personalBest: boolean;
  /** False when the race said nothing about her form, like one she walked away from. */
  readonly counted: boolean;
}

/** Moves an estimate toward what she ran, by at most `STEP` either way. */
function learn(estimate: number, ran: number): number {
  const next = estimate + (ran - estimate) * LEARN;
  return clamp(next, estimate * (1 - STEP), estimate * (1 + STEP));
}

/** Takes a finished race into her form. */
export function recordForm(form: RaceForm, key: string, result: RaceResult): FormUpdate {
  if (result.longestWaitMs > AWAY_MS || result.elapsedMs <= 0 || result.stage.parMs <= 0)
    return { form, personalBest: false, counted: false };
  const ran = result.elapsedMs / result.stage.parMs;
  const before = form.tracks[key];
  // Her very first race is all there is to go on, so it is taken as it is.
  const overall = form.overall === undefined ? ran : learn(form.overall, ran);
  const onTrack = before ? learn(before.form, ran) : learn(form.overall ?? ran, ran);
  const personalBest = before?.best !== undefined && ran < before.best;
  const best = Math.min(before?.best ?? Infinity, ran);
  // Stretch sums come on when she outruns rivals at their ceiling, and go once she loses a race
  // or drifts off the ceiling again. A fixed pace says nothing either way.
  const stretch = !result.auto
    ? before?.stretch === true
    : result.won &&
      (result.capped && ran <= FORM_FLOOR
        ? true
        : before?.stretch === true && onTrack <= FORM_FLOOR * STRETCH_OFF);
  // Losing to your own best time is no reason to slow the friends down.
  const ease =
    !result.auto || result.stage.mode === 'shadow'
      ? form.ease
      : clamp(form.ease + (result.won ? -EASE_DOWN : EASE_UP), EASE_MIN, EASE_MAX);
  return {
    form: {
      overall: clamp(overall, FORM_FLOOR / 2, FORM_CEILING),
      ease,
      tracks: {
        ...form.tracks,
        [key]: {
          form: clamp(onTrack, FORM_FLOOR / 2, FORM_CEILING),
          races: (before?.races ?? 0) + 1,
          best,
          ...(stretch ? { stretch } : {}),
        },
      },
    },
    personalBest,
    counted: true,
  };
}

/** Reads form back from a save, dropping anything that is not a sane number. */
export function readForm(value: unknown, knownKey: (key: string) => boolean): RaceForm {
  if (!value || typeof value !== 'object') return NO_FORM;
  const record = value as Record<string, unknown>;
  const sane = (entry: unknown): entry is number =>
    typeof entry === 'number' && Number.isFinite(entry) && entry > 0;
  const tracks: Record<string, TrackForm> = {};
  const saved = record['tracks'];
  if (saved && typeof saved === 'object')
    for (const [key, entry] of Object.entries(saved as Record<string, unknown>)) {
      if (!knownKey(key) || !entry || typeof entry !== 'object') continue;
      const { form, races, best, stretch } = entry as Record<string, unknown>;
      if (!sane(form) || !sane(races)) continue;
      tracks[key] = {
        form: clamp(form, FORM_FLOOR / 2, FORM_CEILING),
        races: Math.floor(races),
        ...(sane(best) ? { best } : {}),
        ...(stretch === true ? { stretch } : {}),
      };
    }
  const overall = record['overall'];
  const ease = record['ease'];
  return {
    ...(sane(overall) ? { overall: clamp(overall, FORM_FLOOR / 2, FORM_CEILING) } : {}),
    ease: typeof ease === 'number' && Number.isFinite(ease) ? clamp(ease, EASE_MIN, EASE_MAX) : 0,
    tracks,
  };
}
