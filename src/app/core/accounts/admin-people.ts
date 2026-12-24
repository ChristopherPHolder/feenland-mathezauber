import type { GroupKind } from './accounts-api';

/**
 * The owner's people admin (docs/architecture/admin.md): what `/api/admin/people` answers. The
 * Worker builds it (src/worker/admin/admin-people.ts) and `/admin/people` shows it.
 *
 * It carries only what tells people and groups apart: names, emails, usernames, who belongs
 * where and when a child last played. Never saves, patterns, ages or other profile details.
 */
export const ADMIN_PEOPLE_PATH = '/api/admin/people';

/** How many rows of each list one answer holds, unless asked for more. */
export const PEOPLE_PAGE = 50;
export const MAX_PEOPLE_ROWS = 500;

export interface AdminGroupRef {
  readonly id: string;
  readonly kind: GroupKind;
  readonly name: string;
}

export interface AdminGroupRow extends AdminGroupRef {
  readonly createdAt: string;
  /** The grown-ups' names, the owner first. */
  readonly grownUps: readonly string[];
  /** How many children are in it. */
  readonly kids: number;
}

export interface AdminGrownUpRow {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly createdAt: string;
  readonly groups: readonly AdminGroupRef[];
}

export interface AdminKidRow {
  readonly id: string;
  readonly name: string;
  readonly username: string;
  readonly createdAt: string;
  readonly lastPlayedAt: string | null;
  readonly groups: readonly AdminGroupRef[];
}

/** The first rows of a list and how many there are in all. */
export interface AdminList<T> {
  readonly total: number;
  readonly items: readonly T[];
}

/** `GET /api/admin/people?q=&limit=` */
export interface AdminDirectory {
  readonly groups: AdminList<AdminGroupRow>;
  readonly grownUps: AdminList<AdminGrownUpRow>;
  readonly kids: AdminList<AdminKidRow>;
  /** Children in no family or class: only their login card and this admin reach them. */
  readonly loose: AdminList<AdminKidRow>;
}

export type AdminRole = 'owner' | 'co-owner';

/** `GET /api/admin/people/groups/:id` */
export interface AdminGroup extends AdminGroupRef {
  readonly createdAt: string;
  readonly grownUps: readonly {
    readonly id: string;
    readonly name: string;
    readonly email: string;
    readonly role: AdminRole;
  }[];
  readonly kids: readonly {
    readonly id: string;
    readonly name: string;
    readonly username: string;
    readonly lastPlayedAt: string | null;
    /** In no other group, so deleting this group deletes the child too. */
    readonly onlyHere: boolean;
  }[];
}

export interface AdminMembership extends AdminGroupRef {
  readonly role: AdminRole;
  /** Nobody else runs it: they can't be taken out, and it goes when their account goes. */
  readonly alone: boolean;
}

/** `GET /api/admin/people/grown-ups/:id` */
export interface AdminGrownUp {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly createdAt: string;
  /** An admin's account, which can't be deleted here. */
  readonly admin: boolean;
  readonly groups: readonly AdminMembership[];
}

/** `GET /api/admin/people/kids/:id` */
export interface AdminKid extends AdminKidRow {
  /** Rounds in the play history. */
  readonly rounds: number;
  /** Devices signed in as this child. */
  readonly devices: number;
}
