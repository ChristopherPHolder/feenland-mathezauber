import type { AdminGroupRef } from '../../core/accounts/admin-people';

/** The admin pages speak English whatever language the app is set to, as the dashboard does. */
const DAY = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });

export const day = (iso: string) => DAY.format(new Date(iso));

export const played = (iso: string | null) => (iso ? `last played ${day(iso)}` : 'never played');

export const kindLabel = (kind: AdminGroupRef['kind']) =>
  kind === 'family' ? 'Family' : 'Classroom';

export const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

export const childCount = (n: number) => (n ? many(n, 'child', 'children') : 'no children');

const LIST = new Intl.ListFormat('en', { type: 'conjunction' });

export const names = (list: readonly string[]) => LIST.format(list);

export const groupNames = (groups: readonly AdminGroupRef[]) =>
  groups.length ? names(groups.map((group) => group.name)) : 'in no family or class';
