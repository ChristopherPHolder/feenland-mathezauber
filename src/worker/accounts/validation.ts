import {
  AVATAR_BOTTOMS,
  AVATAR_CAPES,
  AVATAR_DRAGONS,
  AVATAR_FIGURES,
  AVATAR_GLASSES,
  AVATAR_HAIRS,
  AVATAR_HATS,
  AVATAR_HELD,
  AVATAR_KINDS,
  AVATAR_SHOES,
  AVATAR_TOPS,
  AVATAR_WINGS,
  COLOURS,
  FIRST_AVATAR_CREATURES,
  FIRST_AVATAR_HATS,
  GENDERS,
  GROUP_KINDS,
  SAVE_KEY_PATTERN,
  type Avatar,
  type FirstAvatar,
  type StoredAvatar,
  type Colour,
  type Gender,
  type GroupKind,
} from '../../app/core/accounts/accounts-api';
import { MAX_PICKS, PICK_LEVEL } from '../../app/core/accounts/practice-picks';
import { badRequest, isObject } from './http';
import { isPattern, type Pattern } from './patterns';
import { isUsername } from './usernames';

/**
 * Pure validation of request bodies. Each parser returns clean values or throws a 400 whose code
 * names the field (`invalid_age`). Keys a parser does not know are ignored, never stored.
 */

export const MAX_NAME_LENGTH = 30;
export const MAX_GROUP_NAME_LENGTH = 40;
export const MAX_LABEL_LENGTH = 60;
export const MAX_AVATAR_BYTES = 1024;
export const MAX_KIDS_PER_CALL = 40;
export const MAX_SAVE_DOCS_PER_PUSH = 200;
export const MAX_SAVE_KEYS_PER_PLAYER = 500;
export const MAX_SAVE_VALUE_BYTES = 256 * 1024;
export const MAX_SAVE_BODY_BYTES = 1024 * 1024;
export const MAX_EVENTS_PER_PUSH = 100;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const HEX_COLOUR = /^#[0-9a-f]{6}$/i;
// Control characters, and the bidirectional overrides that can make a name read differently.
const UNSAFE_TEXT = /[\p{Cc}‪-‮⁦-⁩]/u;

const bytes = (text: string) => new TextEncoder().encode(text).length;

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value);
}

/** Trimmed text of 1 to `max` characters, without control characters. */
export function text(value: unknown, max: number, code: string): string {
  if (typeof value !== 'string') throw badRequest(code);
  const trimmed = value.normalize('NFC').trim().replace(/\s+/g, ' ');
  const length = [...trimmed].length;
  if (length < 1 || length > max || UNSAFE_TEXT.test(trimmed)) throw badRequest(code);
  return trimmed;
}

function optionalLabel(value: unknown): string {
  if (value === undefined || value === null || value === '') return '';
  return text(value, MAX_LABEL_LENGTH, 'invalid_label');
}

function oneOf<T extends string>(list: readonly T[], value: unknown, code: string): T | null {
  if (value === null) return null;
  if (typeof value === 'string' && (list as readonly string[]).includes(value)) return value as T;
  throw badRequest(code);
}

function intIn(value: unknown, min: number, max: number, code: string): number | null {
  if (value === null) return null;
  if (typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max) {
    return value;
  }
  throw badRequest(code);
}

const isIn = (list: readonly string[], value: unknown): value is string =>
  typeof value === 'string' && list.includes(value);
const isColour = (value: unknown): value is string =>
  typeof value === 'string' && HEX_COLOUR.test(value);

/** The parts every avatar has, and their lists. */
const AVATAR_CHOICES = {
  kind: AVATAR_KINDS,
  figure: AVATAR_FIGURES,
  hair: AVATAR_HAIRS,
  glasses: AVATAR_GLASSES,
  top: AVATAR_TOPS,
  bottom: AVATAR_BOTTOMS,
  shoes: AVATAR_SHOES,
  hat: AVATAR_HATS,
  wings: AVATAR_WINGS,
  dragon: AVATAR_DRAGONS,
} as const;
const AVATAR_COLOURS = [
  'skin',
  'eyes',
  'hairColour',
  'topColour',
  'bottomColour',
  'shoesColour',
  'wingColour',
  'dragonColour',
] as const;
/**
 * Parts added after the first child avatars: a client a little older may leave them out, and
 * gets these (no cape, no gear, empty hands; a cape colour like the top's).
 */
const AVATAR_LATER = { cape: 'none', gear: false, held: 'none' } as const;

/**
 * An avatar as clients send it: the child they made (every part from its list, colours as
 * `#rrggbb`, stored lower case), or a first-version creature avatar from a client that is not
 * updated yet, kept as it is (clients turn it into a new one when they read it).
 */
export function parseAvatar(value: unknown): StoredAvatar | null {
  if (value === null) return null;
  if (!isObject(value)) throw badRequest('invalid_avatar');
  const avatar = value['v'] === 2 ? childAvatar(value) : firstAvatar(value);
  if (bytes(JSON.stringify(avatar)) > MAX_AVATAR_BYTES) throw badRequest('invalid_avatar');
  return avatar;
}

function childAvatar(value: Record<string, unknown>): Avatar {
  const choices = Object.fromEntries(
    Object.entries(AVATAR_CHOICES).map(([part, list]) => {
      if (!isIn(list, value[part])) throw badRequest('invalid_avatar');
      return [part, value[part]];
    }),
  );
  const colours = Object.fromEntries(
    AVATAR_COLOURS.map((part) => {
      const colour = value[part];
      if (!isColour(colour)) throw badRequest('invalid_avatar');
      return [part, colour.toLowerCase()];
    }),
  );
  const { cape = AVATAR_LATER.cape, capeColour = value['topColour'] } = value;
  const { gear = AVATAR_LATER.gear, held = AVATAR_LATER.held, freckles } = value;
  if (
    typeof freckles !== 'boolean' ||
    typeof gear !== 'boolean' ||
    !isIn(AVATAR_CAPES, cape) ||
    !isIn(AVATAR_HELD, held) ||
    !isColour(capeColour)
  ) {
    throw badRequest('invalid_avatar');
  }
  return {
    v: 2,
    ...choices,
    ...colours,
    freckles,
    cape,
    capeColour: capeColour.toLowerCase(),
    gear,
    held,
  } as Avatar;
}

function firstAvatar(value: Record<string, unknown>): FirstAvatar {
  const { creature, body, accent, hat } = value;
  if (
    !isIn(FIRST_AVATAR_CREATURES, creature) ||
    !isIn(FIRST_AVATAR_HATS, hat) ||
    !isColour(body) ||
    !isColour(accent)
  ) {
    throw badRequest('invalid_avatar');
  }
  return {
    creature: creature as FirstAvatar['creature'],
    body: body.toLowerCase(),
    accent: accent.toLowerCase(),
    hat: hat as FirstAvatar['hat'],
  };
}

/** Profile fields as a request names them; `undefined` means "not given, leave as it is". */
export interface KidFields {
  name?: string;
  username?: string;
  age?: number | null;
  gender?: Gender | null;
  colour?: Colour | null;
  readAloud?: boolean;
  birthMonth?: number | null;
  classYear?: number | null;
  avatar?: StoredAvatar | null;
}

const KID_FIELD_PARSERS: { [K in keyof KidFields]-?: (value: unknown) => KidFields[K] } = {
  name: (v) => text(v, MAX_NAME_LENGTH, 'invalid_name'),
  username: (v) => {
    if (!isUsername(v)) throw badRequest('invalid_username');
    return v;
  },
  age: (v) => intIn(v, 4, 11, 'invalid_age'),
  gender: (v) => oneOf(GENDERS, v, 'invalid_gender'),
  colour: (v) => oneOf(COLOURS, v, 'invalid_colour'),
  readAloud: (v) => {
    if (typeof v !== 'boolean') throw badRequest('invalid_read_aloud');
    return v;
  },
  birthMonth: (v) => intIn(v, 1, 12, 'invalid_birth_month'),
  classYear: (v) => intIn(v, 1, 4, 'invalid_class_year'),
  avatar: parseAvatar,
};

/** Reads the listed fields of `body`; a field that is present must be valid. */
export function parseKidFields(
  body: Record<string, unknown>,
  allowed: readonly (keyof KidFields)[],
): KidFields {
  const fields: Record<string, unknown> = {};
  for (const key of allowed) {
    if (body[key] !== undefined) fields[key] = KID_FIELD_PARSERS[key](body[key]);
  }
  return fields as KidFields;
}

/** Fields a grown-up sets when adding a kid. */
export const NEW_KID_FIELDS = [
  'name',
  'age',
  'gender',
  'classYear',
  'birthMonth',
  'colour',
  'readAloud',
  'avatar',
] as const satisfies readonly (keyof KidFields)[];

/** Fields a grown-up may change later: identity and membership details. */
export const GROWN_UP_KID_FIELDS = [
  'name',
  'username',
  'age',
  'gender',
  'classYear',
  'birthMonth',
  'readAloud',
] as const satisfies readonly (keyof KidFields)[];

/** Fields a child may change: how they look and hear the app. */
export const CHILD_FIELDS = [
  'avatar',
  'colour',
  'readAloud',
] as const satisfies readonly (keyof KidFields)[];

export interface NewKid extends KidFields {
  readonly id: string | null;
  readonly name: string;
}

export function parseNewKids(body: Record<string, unknown>): NewKid[] {
  const { kids } = body;
  if (!Array.isArray(kids) || kids.length < 1 || kids.length > MAX_KIDS_PER_CALL) {
    throw badRequest('invalid_kids');
  }
  const parsed = kids.map((kid: unknown) => {
    if (!isObject(kid)) throw badRequest('invalid_kids');
    if (kid['id'] !== undefined && kid['id'] !== null && !isUuid(kid['id'])) {
      throw badRequest('invalid_id');
    }
    const fields = parseKidFields(kid, NEW_KID_FIELDS);
    if (fields.name === undefined) throw badRequest('invalid_name');
    return { ...fields, name: fields.name, id: isUuid(kid['id']) ? kid['id'] : null };
  });
  const ids = parsed.flatMap((kid) => (kid.id ? [kid.id] : []));
  if (new Set(ids).size !== ids.length) throw badRequest('duplicate_id');
  return parsed;
}

export function parseGroupKind(value: unknown): GroupKind {
  const kind = oneOf(GROUP_KINDS, value, 'invalid_kind');
  if (!kind) throw badRequest('invalid_kind');
  return kind;
}

export function parseGroupName(value: unknown): string {
  return text(value, MAX_GROUP_NAME_LENGTH, 'invalid_name');
}

export function parseLabel(body: Record<string, unknown>): string {
  return optionalLabel(body['label']);
}

export function parsePattern(value: unknown, code = 'invalid_pattern'): Pattern {
  if (!isPattern(value)) throw badRequest(code);
  return value;
}

export interface SaveWrite {
  readonly key: string;
  readonly value: string | null;
}

/** `{ docs: [{ key, value }] }`; a key named twice keeps its last value. */
export function parseSaveDocs(body: Record<string, unknown>): SaveWrite[] {
  const { docs } = body;
  if (!Array.isArray(docs) || docs.length > MAX_SAVE_DOCS_PER_PUSH)
    throw badRequest('invalid_docs');
  const byKey = new Map<string, string | null>();
  for (const doc of docs as unknown[]) {
    if (!isObject(doc)) throw badRequest('invalid_docs');
    const { key, value } = doc;
    if (typeof key !== 'string' || !SAVE_KEY_PATTERN.test(key)) throw badRequest('invalid_key');
    if (value !== null && typeof value !== 'string') throw badRequest('invalid_value');
    if (value !== null && bytes(value) > MAX_SAVE_VALUE_BYTES) throw badRequest('value_too_large');
    byKey.delete(key);
    byKey.set(key, value);
  }
  return [...byKey].map(([key, value]) => ({ key, value }));
}

/** `?since=<rev>`: a whole number, 0 when missing. */
export function parseSince(value: string | null): number {
  if (value === null || value === '') return 0;
  if (!/^\d{1,15}$/.test(value)) throw badRequest('invalid_since');
  return Number(value);
}

export interface PlayEvent {
  readonly game: string;
  readonly level: string;
  readonly startedAt: number;
  readonly seconds: number;
  readonly correct: number;
  readonly mistakes: number;
  readonly stars: number;
}

const GAME_ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
const LEVEL_ID = PICK_LEVEL;
/** Rounds before this cannot come from the app. */
const EARLIEST_ROUND = Date.UTC(2025, 0, 1);

function count(value: unknown, max: number, code: string): number {
  const parsed = intIn(value, 0, max, code);
  if (parsed === null) throw badRequest(code);
  return parsed;
}

function timestamp(value: unknown, now: number): number {
  const ms = typeof value === 'string' ? Date.parse(value) : value;
  if (
    typeof ms !== 'number' ||
    !Number.isFinite(ms) ||
    ms < EARLIEST_ROUND ||
    ms > now + 24 * 3600_000
  ) {
    throw badRequest('invalid_started_at');
  }
  return Math.floor(ms);
}

/** `{ events: [...] }` with `startedAt` as an ISO string or milliseconds. */
export function parsePlayEvents(body: Record<string, unknown>, now: number): PlayEvent[] {
  const { events } = body;
  if (!Array.isArray(events) || events.length > MAX_EVENTS_PER_PUSH) {
    throw badRequest('invalid_events');
  }
  return (events as unknown[]).map((event) => {
    if (!isObject(event)) throw badRequest('invalid_events');
    const { game, level } = event;
    if (typeof game !== 'string' || !GAME_ID.test(game)) throw badRequest('invalid_game');
    if (typeof level !== 'string' || !LEVEL_ID.test(level)) throw badRequest('invalid_level');
    return {
      game,
      level,
      startedAt: timestamp(event['startedAt'], now),
      seconds: count(event['seconds'], 6 * 3600, 'invalid_seconds'),
      correct: count(event['correct'], 10_000, 'invalid_correct'),
      mistakes: count(event['mistakes'], 10_000, 'invalid_mistakes'),
      stars: count(event['stars'], 3, 'invalid_stars'),
    };
  });
}

/**
 * `{ kids: { <kid id>: [<level id>, …] } }`: the levels to practise this week, per kid. A level
 * named twice counts once; the app knows which levels exist.
 */
export function parsePracticeChange(body: Record<string, unknown>): Map<string, string[]> {
  const { kids } = body;
  if (!isObject(kids)) throw badRequest('invalid_kids');
  const entries = Object.entries(kids);
  if (entries.length < 1) throw badRequest('invalid_kids');
  return new Map(
    entries.map(([id, levels]) => {
      if (!isUuid(id)) throw badRequest('invalid_id');
      if (!Array.isArray(levels)) throw badRequest('invalid_levels');
      const unique = [...new Set(levels as unknown[])].map((level) => {
        if (typeof level !== 'string' || !LEVEL_ID.test(level)) throw badRequest('invalid_level');
        return level;
      });
      if (unique.length > MAX_PICKS) throw badRequest('too_many_levels');
      return [id, unique];
    }),
  );
}

/** Best stars per level (1–3) from a synced progress save; anything else in it is dropped. */
export function parseSavedStars(json: unknown): Record<string, number> {
  if (typeof json !== 'string') return {};
  let stored: unknown;
  try {
    stored = JSON.parse(json);
  } catch {
    return {};
  }
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {};
  return Object.fromEntries(
    Object.entries(stored).filter(
      (entry): entry is [string, number] =>
        LEVEL_ID.test(entry[0]) && (entry[1] === 1 || entry[1] === 2 || entry[1] === 3),
    ),
  );
}

/** `?days=` for overviews: 1–90, 7 by default. */
export function parseDays(value: string | null): number {
  if (value === null || value === '') return 7;
  if (!/^\d{1,2}$/.test(value) || Number(value) < 1 || Number(value) > 90) {
    throw badRequest('invalid_days');
  }
  return Number(value);
}
