import type {
  StoredAvatar,
  Colour,
  Gender,
  GroupKind,
  Kid,
  Player,
} from '../../app/core/accounts/accounts-api';

/** Rows as D1 returns them, and how they turn into API shapes. Times are epoch milliseconds. */
export interface PlayerRow {
  readonly id: string;
  readonly kind: 'child' | 'adult';
  readonly owner_user_id: string | null;
  readonly name: string;
  readonly username: string | null;
  readonly age: number | null;
  readonly gender: Gender | null;
  readonly colour: Colour | null;
  readonly read_aloud: number;
  readonly birth_month: number | null;
  readonly class_year: number | null;
  readonly avatar: string | null;
  /** The pattern lock's salted hash (named for the picture passwords before #603). */
  readonly picture_hash: string | null;
  readonly save_rev: number;
  readonly created_at: number;
  readonly updated_at: number;
  readonly last_played_at: number | null;
}

export interface GroupRow {
  readonly id: string;
  readonly kind: GroupKind;
  readonly name: string;
  readonly created_at: number;
}

export type GroupRole = 'owner' | 'co-owner';

export const iso = (ms: number) => new Date(ms).toISOString();
export const isoOrNull = (ms: number | null) => (ms === null ? null : iso(ms));

function avatarOf(stored: string | null): StoredAvatar | null {
  if (!stored) return null;
  try {
    return JSON.parse(stored) as StoredAvatar;
  } catch {
    return null;
  }
}

export function toKid(row: PlayerRow): Kid {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    age: row.age,
    gender: row.gender,
    colour: row.colour,
    readAloud: row.read_aloud === 1,
    birthMonth: row.birth_month,
    classYear: row.class_year,
    avatar: avatarOf(row.avatar),
    createdAt: iso(row.created_at),
    lastPlayedAt: isoOrNull(row.last_played_at),
  };
}

export function toPlayer(
  row: PlayerRow,
  groups: readonly Pick<GroupRow, 'id' | 'kind' | 'name'>[],
): Player {
  return {
    ...toKid(row),
    kind: row.kind,
    groups: groups.map(({ id, kind, name }) => ({ id, kind, name })),
  };
}

/** A roster entry: what a shared classroom device may show, and nothing more. */
export function toRosterKid(row: PlayerRow) {
  return { id: row.id, name: row.name, username: row.username, avatar: avatarOf(row.avatar) };
}

/** Profile field names in the API, mapped to their columns. */
export const COLUMNS = {
  name: 'name',
  username: 'username',
  age: 'age',
  gender: 'gender',
  colour: 'colour',
  readAloud: 'read_aloud',
  birthMonth: 'birth_month',
  classYear: 'class_year',
  avatar: 'avatar',
} as const;
