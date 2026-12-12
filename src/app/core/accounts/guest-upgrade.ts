import { DOCUMENT } from '@angular/common';
import { computed, inject, Service } from '@angular/core';
import type { PlayerProfile } from '../players/player-storage';
import { Players } from '../players/players';
import { pushed, updateAccount } from './account-storage';
import type { Player } from './accounts-api';
import { AccountsClient } from './accounts-client';
import { AccountsError } from './accounts-http';
import { GrownUpApi, type KidWithPictures, type NewKid } from './grown-up-api';
import { guestSaves, guestsOf, needsName, uploadSaves } from './guest-saves';
import { PlayerAccounts } from './player-accounts';
import { SavesSync } from './saves-sync';

/** The ages the server takes (`age` 4–11); a guest's other ages stay on the device only. */
const MIN_AGE = 4;
const MAX_AGE = 11;

export type UpgradeOutcome =
  | {
      readonly kind: 'ok';
      /** The kid as the server made them, with the picture password for the login card. */
      readonly kid: KidWithPictures;
      /** The group the kid is in: on a retry, the one the first try put them in. */
      readonly groupId: string;
      /** False when some saves still wait on the device; they go with the next sync. */
      readonly uploaded: boolean;
    }
  /** Not an unlinked guest on this device (the trial, a linked player, or gone). */
  | { readonly kind: 'not-guest' }
  /** A guest from older saves who has no name yet. */
  | { readonly kind: 'needs-name' }
  /** The guest's id belongs to a player this grown-up cannot see. */
  | { readonly kind: 'taken' }
  | { readonly kind: 'failed'; readonly error: unknown };

/**
 * "Keep my progress everywhere" (issue #514): a grown-up moves a guest on this device into one of
 * their families or classrooms. The guest becomes a kid on the server **under its own background
 * id**, gets a username and a picture password, and is linked on this device in place: the same
 * player, the same saves, which all upload at once.
 *
 * The order keeps every failure safe: nothing on the device changes until the server has the kid
 * and a token for them, so going offline midway leaves the guest as it was. Trying again after
 * the server made the kid finds it again (`409 id_taken` for an id in one of the grown-up's own
 * groups) instead of making a second one.
 */
@Service()
export class GuestUpgrade {
  private readonly document = inject(DOCUMENT);
  private readonly players = inject(Players);
  private readonly api = inject(GrownUpApi);
  private readonly client = inject(AccountsClient);
  private readonly accounts = inject(PlayerAccounts);
  private readonly sync = inject(SavesSync);

  /** Guests on this device who could keep their progress: never the trial or a linked player. */
  readonly guests = computed(() => guestsOf(this.players.players()));
  /** Of those, the ones ready to go now (they have a name). */
  readonly ready = computed(() => this.guests().filter((guest) => !needsName(guest)));

  async upgrade(guestId: string, groupId: string): Promise<UpgradeOutcome> {
    const guest = this.guests().find((candidate) => candidate.id === guestId);
    if (!guest) return { kind: 'not-guest' };
    if (needsName(guest)) return { kind: 'needs-name' };
    let kid: KidWithPictures;
    let home = groupId;
    try {
      [kid] = (await this.api.addKids(groupId, [newKidFrom(guest)])) as [KidWithPictures];
    } catch (error) {
      if (!(error instanceof AccountsError) || error.code !== 'id_taken') {
        return { kind: 'failed', error };
      }
      // A try before this one made the kid; its picture password was never shown, so draw anew.
      try {
        const found = await this.findOwnKid(guest.id);
        if (!found) return { kind: 'taken' };
        kid = { ...found.kid, pictures: await this.api.resetPictures(guest.id) };
        home = found.groupId;
      } catch (failure) {
        return { kind: 'failed', error: failure };
      }
    }
    let token: string;
    let player: Player;
    try {
      ({ token, player } = await this.api.kidToken(kid.id, this.client.deviceLabel()));
    } catch (error) {
      return { kind: 'failed', error };
    }
    // From here the guest is the account's player on this device, with every save it had.
    this.accounts.linkHere(token, player);
    const uploaded = await this.upload(guest.id, token);
    if (this.players.active() === guest.id) this.sync.start();
    return { kind: 'ok', kid, groupId: home, uploaded };
  }

  /** Sends all of a linked guest's saves now, so other devices see them at the next login. */
  private async upload(id: string, token: string): Promise<boolean> {
    const local = this.local();
    if (!local) return false;
    const docs = guestSaves(local, id, this.players.active() === id);
    const result = await uploadSaves(this.client, token, docs);
    updateAccount(local, id, (record) => pushed(record, result.sent));
    return result.status === 'done';
  }

  private async findOwnKid(id: string) {
    for (const group of await this.api.groups()) {
      const kid = group.kids.find((candidate) => candidate.id === id);
      if (kid) return { kid, groupId: group.id };
    }
    return undefined;
  }

  private local(): Storage | undefined {
    try {
      return this.document.defaultView?.localStorage;
    } catch {
      return undefined;
    }
  }
}

/** What the server needs to make a kid from a guest: its id, name, look and what fits. */
export function newKidFrom(guest: PlayerProfile): NewKid {
  const age = guest.age !== null && guest.age >= MIN_AGE && guest.age <= MAX_AGE ? guest.age : null;
  return {
    id: guest.id,
    name: guest.name.trim().slice(0, 30),
    readAloud: guest.readAloud,
    ...(age !== null ? { age } : {}),
    ...(guest.gender ? { gender: guest.gender } : {}),
    ...(guest.colour ? { colour: guest.colour } : {}),
    ...(guest.avatar ? { avatar: guest.avatar } : {}),
  };
}
