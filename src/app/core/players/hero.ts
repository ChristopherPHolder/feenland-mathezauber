import { computed, inject, Service } from '@angular/core';
import type { AvatarSpec } from './avatar-spec';
import { type HeroForm, type HeroWords, heroText } from './hero-words';
import { defaultAvatar } from './player-colours';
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
  readonly avatar = computed<AvatarSpec>(() => {
    const own = this.players.avatar();
    if (own) return own;
    const colour = this.players.current()?.colour ?? null;
    return colour ? defaultAvatar(colour) : LUMI_AVATAR;
  });
  readonly creature = computed(() => this.avatar().creature);

  /** `text` told about (or to) the hero, if it is a hero line. */
  say(text: string): string {
    return heroText(text, this.words());
  }
}
