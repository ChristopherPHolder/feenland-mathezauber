import { computed, inject, Service } from '@angular/core';
import type { AvatarSpec } from './avatar-spec';
import { type HeroForm, type HeroWords, heroText } from './hero-words';
import { defaultAvatar } from './player-colours';
import { type PlayerColour, readRegistry, TRIAL } from './player-storage';
import { Players } from './players';

/**
 * The look the hero has when nobody has made one yet: Lumi, the fairy the games started with
 * (mint leaf dress, golden hair, a pink flower in it).
 */
export const LUMI_AVATAR: AvatarSpec = {
  creature: 'fairy',
  body: '#bde8cf',
  accent: '#f4d27a',
  hat: 'flower',
};

/** The hero's look: their own avatar, else one in their favourite colour, else Lumi's. */
export function heroLook(avatar: AvatarSpec | null, colour: PlayerColour | null): AvatarSpec {
  return avatar ?? (colour ? defaultAvatar(colour) : LUMI_AVATAR);
}

/**
 * The hero's look read straight from device storage, for a 3D loading scene that runs before
 * the app's services: the player who is playing, or the trial's creature.
 */
export function storedHeroLook(local: Storage | undefined): AvatarSpec {
  const registry = readRegistry(local);
  if (registry?.active === TRIAL) return heroLook(registry.trialAvatar, null);
  const player = registry?.players.find((one) => one.id === registry.active);
  return heroLook(player?.avatar ?? null, player?.colour ?? null);
}

/**
 * The hero of the games: the player who is playing now (issue #514). Games read the hero's
 * name, how to speak about them and how they look from here, never from `Players` directly.
 *
 * - `words` goes with hero lines in messages (`heroLine` in hero-words.ts).
 * - `avatar` is always a look: the player's own, else one in their favourite colour, else Lumi's.
 */
@Service()
export class Hero {
  private readonly players = inject(Players);

  /** The player's name; null in a trial or before they picked one. */
  readonly name = computed(() => {
    if (this.players.trying()) return null;
    return this.players.current()?.name.trim() || null;
  });
  readonly gender = computed(() => (this.name() ? (this.players.current()?.gender ?? null) : null));
  readonly words = computed<HeroWords>(() => ({ name: this.name(), gender: this.gender() }), {
    equal: (a, b) => a.name === b.name && a.gender === b.gender,
  });
  /** How hero lines are told now; `named` lines with a she/he choice still speak to "you". */
  readonly form = computed<HeroForm>(() => {
    if (!this.name()) return 'you';
    return this.gender() ?? 'named';
  });
  readonly avatar = computed<AvatarSpec>(() =>
    heroLook(this.players.avatar(), this.players.current()?.colour ?? null),
  );
  readonly creature = computed(() => this.avatar().creature);

  /** `text` told about (or to) the hero, if it is a hero line. */
  say(text: string): string {
    return heroText(text, this.words());
  }
}
