import { Service } from '@angular/core';
import type {
  Avatar,
  Colour,
  StoredAvatar,
  Gender,
  GroupKind,
  Kid,
  Player,
  SaveDoc,
} from './accounts-api';
import { ADMIN_ACCESS_PATH, type AdminAccess } from '../analytics/usage-report';
import { accountsFetch } from './accounts-http';
import type { Pattern } from './pattern-lock';

/**
 * A thin, typed client for the accounts API's grown-up routes (docs/architecture/accounts.md,
 * "Grown-up endpoints"). Every call rides on the Better Auth session cookie; failures reject
 * with an `AccountsError`.
 */

export type GroupRole = 'owner' | 'co-owner';
export type { Pattern };

export interface Group {
  readonly id: string;
  readonly kind: GroupKind;
  readonly name: string;
  readonly role: GroupRole;
  readonly createdAt: string;
  readonly kids: readonly Kid[];
}

export interface ClassroomDeviceInfo {
  readonly id: string;
  readonly label: string;
  readonly createdAt: string;
  readonly lastUsedAt: string | null;
}

export interface GroupDetail extends Group {
  readonly owners: readonly { readonly name: string; readonly role: GroupRole }[];
  readonly devices: readonly ClassroomDeviceInfo[];
}

/** What a grown-up gives when adding a kid; `id` keeps a guest's background id. */
export interface NewKid {
  readonly id?: string;
  readonly name: string;
  readonly age?: number;
  readonly gender?: Gender | null;
  readonly classYear?: number;
  readonly birthMonth?: number;
  readonly colour?: Colour;
  readonly readAloud?: boolean;
  readonly avatar?: Avatar;
}

/** A kid just created or reset: the only time the pattern lock is ever sent. */
export interface KidWithPattern extends Kid {
  readonly pattern: Pattern;
}

/** What a grown-up may change about a kid later. `null` clears an optional field. */
export interface KidChange {
  readonly name?: string;
  readonly username?: string;
  readonly age?: number | null;
  readonly gender?: Gender | null;
  readonly classYear?: number | null;
  readonly birthMonth?: number | null;
  readonly readAloud?: boolean;
}

export interface Invite {
  readonly code: string;
  readonly expiresAt: string;
}

export interface PairingCode {
  /** Six digits. */
  readonly code: string;
  readonly expiresAt: string;
}

export interface SignedInPlayer {
  readonly token: string;
  readonly player: Player;
}

export interface ClassroomDeviceToken {
  readonly id: string;
  readonly deviceToken: string;
  readonly group: { readonly id: string; readonly name: string };
}

export interface KidToken {
  readonly id: string;
  /** `player`: the kid signed in with their pattern; `device`: a grown-up or a pairing code did. */
  readonly kind: 'player' | 'device';
  readonly label: string;
  readonly createdAt: string;
  readonly lastUsedAt: string | null;
}

export interface LevelPlay {
  readonly game: string;
  readonly level: string;
  readonly rounds: number;
  readonly seconds: number;
  readonly correct: number;
  readonly mistakes: number;
  readonly bestStars: number;
  readonly lastPlayedAt: string;
}

export interface KidOverview {
  readonly id: string;
  readonly name: string;
  readonly avatar: StoredAvatar | null;
  readonly seconds: number;
  readonly rounds: number;
  readonly stars: number;
  /** Most recent first. */
  readonly levels: readonly LevelPlay[];
  /** Best stars per level from the synced saves; only when asked for, and not from older servers. */
  readonly savedStars?: Readonly<Record<string, number>>;
}

export interface Overview {
  readonly from: string;
  readonly to: string;
  readonly days: number;
  readonly kids: readonly KidOverview[];
}

/** What the grown-ups of a group picked for a kid this week. */
export interface KidPractice {
  readonly id: string;
  readonly name: string;
  readonly picks: readonly {
    readonly level: string;
    /** The day it quietly disappears. */
    readonly until: string;
    /** Played since it was picked. */
    readonly played: boolean;
  }[];
}

export interface PlayerExport {
  readonly format: 'feenland-player';
  readonly version: 1;
  readonly exportedAt: string;
  readonly player: Player;
  readonly saves: readonly SaveDoc[];
  readonly events: readonly unknown[];
}

const path = (strings: TemplateStringsArray, ...ids: readonly string[]) =>
  strings.reduce((url, part, index) => url + encodeURIComponent(ids[index - 1] ?? '') + part);

@Service()
export class GrownUpApi {
  /** Whether this grown-up may open the private usage dashboard; `false` when asking fails. */
  isAdmin() {
    return accountsFetch<AdminAccess>('GET', ADMIN_ACCESS_PATH).then(
      (body) => body.admin === true,
      () => false,
    );
  }

  groups() {
    return accountsFetch<{ groups: Group[] }>('GET', '/api/groups').then((body) => body.groups);
  }

  createGroup(kind: GroupKind, name: string) {
    return accountsFetch<Group>('POST', '/api/groups', { kind, name });
  }

  group(id: string) {
    return accountsFetch<GroupDetail>('GET', path`/api/groups/${id}`);
  }

  renameGroup(id: string, name: string) {
    return accountsFetch<Group>('PATCH', path`/api/groups/${id}`, { name });
  }

  deleteGroup(id: string) {
    return accountsFetch<void>('DELETE', path`/api/groups/${id}`);
  }

  /** 1–40 kids per call; resolves to them with their new pattern locks. */
  addKids(groupId: string, kids: readonly NewKid[]) {
    return accountsFetch<{ kids: KidWithPattern[] }>('POST', path`/api/groups/${groupId}/kids`, {
      kids,
    }).then((body) => body.kids);
  }

  invite(groupId: string) {
    return accountsFetch<Invite>('POST', path`/api/groups/${groupId}/invites`);
  }

  acceptInvite(code: string) {
    return accountsFetch<Group>('POST', path`/api/invites/${code}`);
  }

  classroomDevice(groupId: string, label?: string) {
    return accountsFetch<ClassroomDeviceToken>(
      'POST',
      path`/api/groups/${groupId}/device`,
      label ? { label } : {},
    );
  }

  removeClassroomDevice(deviceId: string) {
    return accountsFetch<void>('DELETE', path`/api/devices/${deviceId}`);
  }

  overview(groupId: string, days = 7, { savedStars = false } = {}) {
    const query = `?days=${days}${savedStars ? '&stars=1' : ''}`;
    return accountsFetch<Overview>('GET', path`/api/groups/${groupId}/overview` + query);
  }

  practice(groupId: string) {
    return accountsFetch<{ kids: KidPractice[] }>(
      'GET',
      path`/api/groups/${groupId}/practice`,
    ).then((body) => body.kids);
  }

  /** Levels per kid id; a kid who is not named keeps theirs. */
  setPractice(groupId: string, kids: Readonly<Record<string, readonly string[]>>) {
    return accountsFetch<{ kids: KidPractice[] }>('PUT', path`/api/groups/${groupId}/practice`, {
      kids,
    }).then((body) => body.kids);
  }

  updateKid(kidId: string, change: KidChange) {
    return accountsFetch<Kid>('PATCH', path`/api/kids/${kidId}`, change);
  }

  /** Takes the kid out of this grown-up's groups without deleting them (issue #610). */
  detachKid(kidId: string) {
    return accountsFetch<void>('POST', path`/api/kids/${kidId}/detach`);
  }

  removeKid(kidId: string) {
    return accountsFetch<void>('DELETE', path`/api/kids/${kidId}`);
  }

  /** A new random pattern lock; also lifts a lockout. */
  resetPattern(kidId: string) {
    return accountsFetch<{ pattern: Pattern }>('POST', path`/api/kids/${kidId}/pattern`).then(
      (body) => body.pattern,
    );
  }

  exportKid(kidId: string) {
    return accountsFetch<PlayerExport>('GET', path`/api/kids/${kidId}/export`);
  }

  /** Signs the kid in on this device. */
  kidToken(kidId: string, label?: string) {
    return accountsFetch<SignedInPlayer>(
      'POST',
      path`/api/kids/${kidId}/token`,
      label ? { label } : {},
    );
  }

  kidTokens(kidId: string) {
    return accountsFetch<{ tokens: KidToken[] }>('GET', path`/api/kids/${kidId}/tokens`).then(
      (body) => body.tokens,
    );
  }

  revokeKidToken(kidId: string, tokenId: string) {
    return accountsFetch<void>('DELETE', path`/api/kids/${kidId}/tokens/${tokenId}`);
  }

  /** A six-digit code another device can sign the kid in with, for ten minutes. */
  pairingCode(kidId: string) {
    return accountsFetch<PairingCode>('POST', path`/api/kids/${kidId}/pairing`);
  }

  ownPlayer() {
    return accountsFetch<Player>('GET', '/api/me/player');
  }

  ownPlayerToken(label?: string) {
    return accountsFetch<SignedInPlayer>('POST', '/api/me/player/token', label ? { label } : {});
  }

  deleteAccount() {
    return accountsFetch<void>('DELETE', '/api/account');
  }
}
