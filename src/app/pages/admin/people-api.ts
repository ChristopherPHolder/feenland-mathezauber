import { Service } from '@angular/core';
import { accountsFetch, AccountsError } from '../../core/accounts/accounts-http';
import {
  ADMIN_PEOPLE_PATH,
  PEOPLE_PAGE,
  type AdminDirectory,
  type AdminGroup,
  type AdminGrownUp,
  type AdminKid,
} from '../../core/accounts/admin-people';

/** The people admin's requests (docs/architecture/admin.md); the Worker answers only the owner. */
@Service()
export class PeopleApi {
  directory(q: string, limit = PEOPLE_PAGE) {
    const query = new URLSearchParams({ q, limit: String(limit) });
    return accountsFetch<AdminDirectory>('GET', `${ADMIN_PEOPLE_PATH}?${query}`);
  }

  group(id: string) {
    return accountsFetch<AdminGroup>('GET', `${ADMIN_PEOPLE_PATH}/groups/${id}`);
  }

  grownUp(id: string) {
    return accountsFetch<AdminGrownUp>('GET', `${ADMIN_PEOPLE_PATH}/grown-ups/${id}`);
  }

  kid(id: string) {
    return accountsFetch<AdminKid>('GET', `${ADMIN_PEOPLE_PATH}/kids/${id}`);
  }

  /** Puts a child or a grown-up (as co-owner) into a group. */
  addToGroup(group: string, who: MemberKind, id: string) {
    return accountsFetch<void>('PUT', `${ADMIN_PEOPLE_PATH}/groups/${group}/${who}/${id}`);
  }

  /** Takes them out of the group; their account or profile stays. */
  takeOut(group: string, who: MemberKind, id: string) {
    return accountsFetch<void>('DELETE', `${ADMIN_PEOPLE_PATH}/groups/${group}/${who}/${id}`);
  }

  /** Deletes a group, a grown-up's account or a child for good. */
  remove(what: 'groups' | MemberKind, id: string) {
    return accountsFetch<void>('DELETE', `${ADMIN_PEOPLE_PATH}/${what}/${id}`);
  }
}

export type MemberKind = 'kids' | 'grown-ups';

/** What went wrong, in words for the owner. */
export function peopleError(error: unknown): string {
  if (!(error instanceof AccountsError)) return 'That didn’t work. Please try again.';
  if (error.code === 'offline') return 'This device is offline. Nothing was changed.';
  if (error.code === 'last_grown_up') {
    return 'They are the only grown-up there. Add another grown-up first, or delete the group.';
  }
  if (error.code === 'admin_account') return 'An admin’s account can’t be deleted here.';
  if (error.status === 404) return 'That is no longer there. It may have been removed already.';
  return 'The server didn’t manage that. Please try again.';
}
