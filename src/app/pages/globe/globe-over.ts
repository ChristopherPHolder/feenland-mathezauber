import type { Locale } from '../../core/messages';
import { EQUATOR, lineOver, type Pin } from './globe-frame';
import {
  carries,
  isDone,
  isHop,
  isTour,
  nextTo,
  type OrderPlay,
  type Play,
  ringsOf,
} from './globe-game';
import { CONTINENTS, goFrom, type Place, type Spot } from './globe-geo';
import { apart, type Label } from './globe-labels';
import { globeText, roundKm } from './globe-messages';
import { AREAS, COUNTRIES, say } from './globe-names';
import {
  type Animal,
  ANIMAL_HOME,
  CONTINENT_AT,
  COUNTRY_AT,
  FIELD,
  fieldName,
  fieldOf,
  type Goal,
  LANDMARK_AT,
  type Subject,
} from './globe-places';
import type { GlobeStage } from './globe-stages';
import { type GlobeLayout, show, type View } from './globe-view';

/**
 * What a task puts on the globe, above the land: who stands where, the lines and the names. The game
 * and its film both get it from here.
 */

/** Whoever stands on the globe. `standing` are those of the first level, `found` their photos. */
export function pinsOf(
  play: Play,
  standing: readonly Animal[] = [],
  found: readonly Subject[] = [],
): readonly Pin[] {
  if (isHop(play)) return [];
  if (isTour(play))
    return play.task.stops.map((subject) => ({
      subject,
      at: LANDMARK_AT[subject],
      done: play.done.includes(subject),
    }));
  const { goal, stray } = play.task;
  if (!stray || goal.kind !== 'animal')
    return standing.map((subject) => ({
      subject,
      at: ANIMAL_HOME[subject].at,
      done: found.includes(subject),
    }));
  const { animal: subject } = goal;
  const last = play.landings.at(-1);
  return [
    ...stray.others.map((one) => ({ subject: one, at: ANIMAL_HOME[one].at, done: false })),
    ...(play.aboard ? [] : [{ subject, at: stray.at, done: false }]),
    ...(last?.hit ? [{ subject, at: last.place, done: true }] : []),
  ];
}
/** A parcel lies beside the place where it has to be fetched. */
export function parcelsOf(play: Play): readonly Pin[] {
  const from = isTour(play) && play.task.parcel?.from;
  if (!from || (isTour(play) && play.done.includes(from))) return [];
  return [{ subject: 'parcel', at: goFrom(LANDMARK_AT[from], 115, 1150), done: true }];
}
/** Who or what stands in the basket with Ria. */
export function riderOf(play: Play): Subject | null {
  if (isTour(play)) return carries(play) ? 'parcel' : null;
  if (isHop(play) || !play.task.stray || !play.aboard || isDone(play)) return null;
  return play.task.goal.kind === 'animal' ? play.task.goal.animal : null;
}

// ---- Lines ------------------------------------------------------------------------------------------------

/** Every line of an atlas, from pole to pole and round the globe. */
const ATLAS: readonly (readonly Place[])[] = [
  ...Array.from({ length: 12 }, (_, n) =>
    Array.from({ length: 31 }, (__, m) => ({ lat: 90 - m * 6, lon: n * FIELD - 180 })),
  ),
  ...[-60, -30, 0, 30, 60].map((lat) => EQUATOR.map(({ lon }) => ({ lat, lon }))),
];
export interface OverLines {
  readonly equator: string | null;
  readonly fields: string | null;
  /** How far away the suitcase is from everywhere it was heard, the last one at the end. */
  readonly rings: readonly string[];
  /** The way from country to country. */
  readonly trail: string | null;
  /** How far the gas of a tour reaches. */
  readonly reach: string | null;
}
export function linesOver(
  play: Play,
  phase: 'seek' | 'fly' | 'photo' | 'party',
  grid: GlobeStage['grid'],
  view: View,
  at: GlobeLayout,
): OverLines {
  const circle = (middle: Place, km: number) =>
    lineOver(
      Array.from({ length: 121 }, (_, n) => goFrom(middle, n * 3, km)),
      view,
      at,
    );
  const order = isTour(play) || isHop(play) ? null : play;
  return {
    equator: grid === 'equator' ? lineOver(EQUATOR, view, at) : null,
    fields: grid === 'fields' ? ATLAS.map((line) => lineOver(line, view, at)).join('') : null,
    rings:
      order && phase !== 'party'
        ? ringsOf(order).map(({ at: middle, km }) => circle(middle, km))
        : [],
    trail: isHop(play)
      ? lineOver(
          play.path.map((one) => COUNTRY_AT[one]),
          view,
          at,
        )
      : null,
    reach: isTour(play) && phase === 'seek' && play.gas < 19_000 ? circle(play.at, play.gas) : null,
  };
}

// ---- Names ------------------------------------------------------------------------------------------------

interface Mark {
  readonly key: string;
  readonly at: Place;
  readonly text: string;
  readonly kind: Exclude<Label['kind'], 'edge'>;
}
/** What a place is called: the country where countries are asked for, else the land or the sea. */
export function placeName(locale: Locale, spot: Spot, goal?: Goal): string {
  const { kind } = goal ?? {};
  const lands = !kind || ['country', 'capital', 'flag', 'shape', 'landmark'].includes(kind);
  if (lands && spot.country) return say(COUNTRIES[spot.country].name, locale);
  return say(AREAS[spot.water ?? spot.continents[0]!].name, locale);
}
/** The letters stay low and the numbers on the left, however the globe is turned. */
export const letterAt = (column: number, { lat }: View): Place => ({
  lat: Math.max(-78, lat - 58),
  lon: (column + 0.5) * FIELD - 180,
});
export const numberAt = (row: number, { lon }: View): Place => ({
  lat: 90 - (row + 0.5) * FIELD,
  lon: lon - 64,
});

export interface OverRules {
  readonly locale: Locale;
  readonly format: (value: number) => string;
  readonly phase: 'seek' | 'fly' | 'photo' | 'party';
  /** The names of the continents are written on the globe. */
  readonly names?: boolean | undefined;
  readonly grid?: GlobeStage['grid'];
}
/** Names and question marks, written on the globe. */
export function labelsOver(
  play: Play,
  { locale, format, phase, names, grid }: OverRules,
  view: View,
  layout: GlobeLayout,
): readonly Label[] {
  if (isTour(play) || phase === 'party') return [];
  const all: Mark[] = [];
  const add = (at: Place, text: string, kind: Mark['kind']) => {
    const known = all.findIndex((one) => one.text === text && text !== '?');
    if (known < 0) all.push({ key: `${kind} ${at.lat} ${at.lon}`, at, text, kind });
    else if (kind === 'tip') all[known] = { ...all[known]!, kind };
  };
  if (names)
    for (const one of CONTINENTS) add(CONTINENT_AT[one], say(AREAS[one].name, locale), 'name');
  if (grid === 'fields') {
    for (let n = 0; n < 12; n++) add(letterAt(n, view), String.fromCharCode(65 + n), 'grid');
    for (let n = 0; n < 6; n++) add(numberAt(n, view), String(n + 1), 'grid');
  }
  if (isHop(play)) {
    const { path, task, guide } = play;
    for (const one of path) add(COUNTRY_AT[one], say(COUNTRIES[one].name, locale), 'name');
    add(COUNTRY_AT[task.to], say(COUNTRIES[task.to].name, locale), 'goal');
    if (guide && phase === 'seek')
      for (const one of nextTo(play))
        if (one !== task.to && !path.includes(one)) add(COUNTRY_AT[one], '?', 'tip');
  } else {
    if (phase !== 'photo' || !isDone(play)) missesOver(play, add, { locale, format });
    for (const { at, name } of (phase === 'seek' && play.guide) || [])
      add(
        at,
        !name
          ? '?'
          : say(
              name.kind === 'area' ? AREAS[name.area].name : COUNTRIES[name.country].name,
              locale,
            ),
        'tip',
      );
  }
  const { width, height } = layout;
  return apart(
    all.flatMap((mark) => labelOf(mark, view, layout)),
    Math.min(width, height),
  );
}
/** Where one has been already, and how far off the suitcase was there. */
function missesOver(
  play: OrderPlay,
  add: (at: Place, text: string, kind: Mark['kind']) => void,
  { locale, format }: Pick<OverRules, 'locale' | 'format'>,
) {
  const { goal } = play.task;
  if (goal.kind !== 'zone' && goal.kind !== 'case')
    for (const { place, spot, hit } of play.landings)
      if (!hit)
        add(
          place,
          goal.kind === 'field' ? fieldName(fieldOf(place)) : placeName(locale, spot, goal),
          'miss',
        );
  for (const { at, km } of ringsOf(play))
    add(at, globeText(locale, 'km', { n: format(roundKm(km)) }), 'ring');
}
function labelOf({ key, at, text, kind }: Mark, view: View, layout: GlobeLayout): readonly Label[] {
  const { x, y, front } = show(at, view, layout);
  if (front > 0.1)
    return [{ key, text, kind, x, y, turn: null, fade: Math.min(1, (front - 0.1) * 6) }];
  if (kind !== 'tip') return [];
  // Round the corner: an arrow at the edge says which way to turn.
  const way = Math.atan2(y - layout.cy, x - layout.cx);
  const edge = layout.r * 0.9;
  return [
    {
      key,
      text: '',
      kind: 'edge',
      x: layout.cx + Math.cos(way) * edge,
      y: layout.cy + Math.sin(way) * edge,
      turn: way,
      fade: 1,
    },
  ];
}
