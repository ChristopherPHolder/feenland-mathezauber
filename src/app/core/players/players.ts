import { DOCUMENT } from '@angular/common';
import { computed, inject, InjectionToken, Service, signal } from '@angular/core';
import type { AvatarSpec } from './avatar-spec';
import {
  accountKey,
  type ActivePlayer,
  BUNDLE_PREFIX,
  EMPTY_REGISTRY,
  freshProfile,
  type PlayerProfile,
  type PlayerRegistry,
  readRegistry,
  TRIAL,
  TRIAL_MARK,
  writeRegistry,
} from './player-storage';

/** Starts the app afresh at `url`, so the next player's saves are read from the start. */
export const RESTART_APP = new InjectionToken<(url: string) => void>('RESTART_APP', {
  factory: () => {
    const document = inject(DOCUMENT);
    return (url) => document.location.assign(url);
  },
});

export type PlayerDetails = Partial<Omit<PlayerProfile, 'id' | 'createdAt'>>;

/**
 * The players on this device and who is playing now (issue #514). The saves themselves move
 * between players while the app starts (`bootPlayers` in player-storage.ts); this service only
 * keeps the list and asks for a switch, which restarts the app.
 */
@Service()
export class Players {
  private readonly document = inject(DOCUMENT);
  private readonly restart = inject(RESTART_APP);
  private readonly registry = signal<PlayerRegistry>(readRegistry(this.local()) ?? EMPTY_REGISTRY);

  readonly players = computed(() => this.registry().players);
  readonly active = computed<ActivePlayer>(() => this.registry().active);
  readonly trying = computed(() => this.active() === TRIAL);
  /** The player who is playing now; null on the start screen and in a trial. */
  readonly current = computed(
    () => this.players().find((player) => player.id === this.active()) ?? null,
  );
  readonly avatar = computed<AvatarSpec | null>(() =>
    this.trying() ? this.registry().trialAvatar : (this.current()?.avatar ?? null),
  );
  /** A player made from saves older than players still needs a name. */
  readonly needsSetUp = computed(() => this.current()?.setUp === false);
  /**
   * The saves from before players existed, while nobody has claimed them yet: the guest made
   * from them that still has no name. They wait behind "Play as a guest" on the welcome screen.
   */
  readonly unclaimed = computed(
    () => this.players().find((player) => player.setUp === false && !player.account) ?? null,
  );
  /** Players someone has made or logged in as; saves from before don't count until claimed. */
  readonly ready = computed(() => this.players().filter((player) => player.setUp !== false));

  /**
   * Adds a player and makes them the one playing. With nobody playing yet the app carries on;
   * otherwise it restarts at `next` with the new player's (empty) saves.
   */
  create(details: PlayerDetails, next = '/'): PlayerProfile {
    const player = freshProfile(this.newId(), Date.now(), { ...details, setUp: true });
    const players = [...this.players(), player];
    if (this.active() === null) {
      this.save({ ...this.registry(), players, active: player.id });
      return player;
    }
    this.save({ ...this.registry(), players, pending: { to: player.id } });
    this.restart(next);
    return player;
  }

  /**
   * Adds a player who logged in, under their account's id, without switching to them; a player
   * already on the device with that id is updated instead. Their saves arrive with the next
   * switch (core/accounts).
   */
  addLinked(id: string, details: PlayerDetails): PlayerProfile {
    const existing = this.players().find((player) => player.id === id);
    if (existing) {
      this.update(id, details);
      return { ...existing, ...details, id };
    }
    const player = freshProfile(id, Date.now(), { ...details, setUp: true });
    this.save({ ...this.registry(), players: [...this.players(), player] });
    return player;
  }

  update(id: string, details: PlayerDetails) {
    this.save({
      ...this.registry(),
      players: this.players().map((player) =>
        player.id === id ? { ...player, ...details, id: player.id } : player,
      ),
    });
  }

  /**
   * A guest whose stars went into an account under another id (a child who logged in brought
   * them along): the account's player takes the guest's place, saves and creation time, and the
   * guest is gone. Nothing restarts; the account's link and token come next (core/accounts).
   * Returns false, changing nothing, when the guest is not an unlinked guest here, the id is
   * already on the device, or storage refuses.
   */
  adoptGuest(guestId: string, id: string, details: PlayerDetails): boolean {
    const guest = this.players().find((player) => player.id === guestId);
    const local = this.local();
    if (!guest || guest.account || !local || guestId === TRIAL || id === TRIAL) return false;
    if (this.players().some((player) => player.id === id)) return false;
    const playing = this.active() === guestId;
    if (!playing) {
      // A waiting guest's saves are packed in their bundle; the account's player takes it over.
      try {
        const bundle = local.getItem(BUNDLE_PREFIX + guestId);
        if (bundle !== null) local.setItem(BUNDLE_PREFIX + id, bundle);
        local.removeItem(BUNDLE_PREFIX + guestId);
      } catch {
        return false;
      }
    }
    const adopted: PlayerProfile = { ...guest, ...details, id, setUp: true };
    const registry = this.registry();
    const pending = registry.pending;
    this.save({
      ...registry,
      active: playing ? id : registry.active,
      players: this.players().map((player) => (player.id === guestId ? adopted : player)),
      ...(pending ? { pending: { ...pending, to: pending.to === guestId ? id : pending.to } } : {}),
    });
    return true;
  }

  /** Plays as another player (or nobody: back to the start screen), restarting at `next`. */
  switchTo(to: string | null, next = '/') {
    if (to === this.active()) {
      this.restart(next);
      return;
    }
    this.save({ ...this.registry(), pending: { to } });
    this.restart(next);
  }

  /** Plays without keeping anything, as `avatar`, until the child leaves or closes the tab. */
  tryIt(avatar: AvatarSpec, next = '/') {
    const registry = { ...this.registry(), trialAvatar: avatar };
    if (this.active() === null) {
      try {
        this.document.defaultView?.sessionStorage.setItem(TRIAL_MARK, '1');
      } catch {
        /* Without session storage the trial ends with the next start. */
      }
      this.save({ ...registry, active: TRIAL });
      return;
    }
    this.save({ ...registry, pending: { to: TRIAL } });
    this.restart(next);
  }

  /** Removes a player and every save of theirs on this device. */
  remove(id: string) {
    if (id === this.active()) {
      this.save({ ...this.registry(), pending: { to: null, discard: true } });
      this.restart('/start');
      return;
    }
    try {
      this.local()?.removeItem(BUNDLE_PREFIX + id);
      this.local()?.removeItem(accountKey(id));
    } catch {
      /* Already gone. */
    }
    this.save({ ...this.registry(), players: this.players().filter((player) => player.id !== id) });
  }

  private save(registry: PlayerRegistry) {
    this.registry.set(registry);
    writeRegistry(this.local(), registry);
  }

  private newId(): string {
    const crypto = this.document.defaultView?.crypto;
    if (crypto?.randomUUID) return crypto.randomUUID();
    return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  private local(): Storage | undefined {
    try {
      return this.document.defaultView?.localStorage;
    } catch {
      return undefined;
    }
  }
}
