import { computed, inject, Service, signal } from '@angular/core';
import type { AvatarSpec } from '../players/avatar-spec';
import { avatarLook } from '../players/player-colours';
import { PLAYER_COLOURS } from '../players/player-storage';
import { Players } from '../players/players';
import { AccountsError } from './accounts-http';
import { GrownUpApi } from './grown-up-api';
import { GrownUps } from './grown-ups';
import { PlayerAccounts } from './player-accounts';

/** Someone a signed-in grown-up may play as on this device: a child of their families, or them. */
export interface FamilyMember {
  readonly id: string;
  readonly name: string;
  readonly kind: 'child' | 'adult';
  readonly avatar: AvatarSpec;
}

export type FamilyPlayOutcome = 'ok' | 'offline' | 'error';

/**
 * The players of the signed-in grown-up's families (issue #602). While a grown-up is signed in
 * on this device, "Who's playing?" and the account home offer every child of their families and
 * the grown-up's own player, also those who never played here. One tap signs that player in with
 * a token the grown-up's session hands out, so nobody has to log in a child by hand.
 *
 * Classrooms are left out: their pupils play on classroom devices, not in a teacher's picker.
 */
@Service()
export class FamilyPlayers {
  private readonly grownUps = inject(GrownUps);
  private readonly api = inject(GrownUpApi);
  private readonly accounts = inject(PlayerAccounts);
  private readonly players = inject(Players);
  private readonly loaded = signal<{ readonly userId: string; members: FamilyMember[] } | null>(
    null,
  );
  private loading: Promise<void> | null = null;

  /** Children first, in the order of their families, then the grown-up's own player. */
  readonly members = computed<readonly FamilyMember[]>(() => {
    const loaded = this.loaded();
    const user = this.grownUps.user();
    return loaded && user && loaded.userId === user.id ? loaded.members : [];
  });

  /** Family members who are not a player on this device yet. */
  readonly notHere = computed(() => {
    const here = new Set(this.players.players().map((player) => player.id));
    return this.members().filter((member) => !here.has(member.id));
  });

  /** Whether the signed-in grown-up may sign this player in on the device. */
  has(id: string): boolean {
    return this.members().some((member) => member.id === id);
  }

  /** Asks who is signed in, then for their families. Quietly keeps what it had when offline. */
  refresh(): Promise<void> {
    return (this.loading ??= this.load().finally(() => (this.loading = null)));
  }

  /**
   * Signs the member in on this device (a grown-up's token for a child, or the grown-up's own
   * player) and plays as them; the app restarts at `next`.
   */
  async playAs(id: string, label: string, next = '/'): Promise<FamilyPlayOutcome> {
    const member = this.members().find((candidate) => candidate.id === id);
    if (!member) return 'error';
    try {
      const signedIn =
        member.kind === 'adult'
          ? await this.api.ownPlayerToken(label)
          : await this.api.kidToken(member.id, label);
      await this.accounts.signIn(signedIn.token, signedIn.player, next);
      return 'ok';
    } catch (error) {
      return error instanceof AccountsError && error.status === 0 ? 'offline' : 'error';
    }
  }

  private async load() {
    const user = await this.grownUps.ready();
    if (!user) {
      this.loaded.set(null);
      return;
    }
    try {
      const [groups, own] = await Promise.all([
        this.api.groups(),
        this.api.ownPlayer().catch(() => null),
      ]);
      const members = new Map<string, FamilyMember>();
      for (const group of groups) {
        if (group.kind !== 'family') continue;
        for (const kid of group.kids) {
          if (!members.has(kid.id)) members.set(kid.id, member(kid, 'child'));
        }
      }
      // The grown-up can always play along: the token call makes their player if the lookup
      // failed, so a failed lookup still shows them, under their account name.
      const adult = own ?? { id: `me:${user.id}`, name: user.name, avatar: null, colour: null };
      members.set(adult.id, member(adult, 'adult'));
      this.loaded.set({ userId: user.id, members: [...members.values()] });
    } catch {
      // Offline or the accounts are down: the device's own players still work.
    }
  }
}

function member(
  player: { readonly id: string; readonly name: string; readonly avatar: unknown; colour: unknown },
  kind: FamilyMember['kind'],
): FamilyMember {
  const colour = PLAYER_COLOURS.find((name) => name === player.colour) ?? null;
  return { id: player.id, name: player.name, kind, avatar: avatarLook(player.avatar, colour) };
}
