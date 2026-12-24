import { Service, signal } from '@angular/core';

export type PeopleTab = 'groups' | 'grownUps' | 'kids' | 'loose';

/**
 * What the people list is showing, kept while the owner opens somebody and comes back. It is
 * held here and not in the address, so no name or email ends up in the browser's history.
 */
@Service()
export class PeopleSearch {
  readonly text = signal('');
  readonly tab = signal<PeopleTab>('groups');
  /** What was just deleted, told once by the list. */
  readonly notice = signal('');
}
