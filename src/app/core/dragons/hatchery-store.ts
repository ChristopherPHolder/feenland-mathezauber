import { computed, inject, Service } from '@angular/core';
import { saved } from '../saved';
import { LocaleService } from '../locale';
import {
  bookComplete,
  canEvolve,
  ChestResult,
  chestsWaiting,
  chooseFavorite,
  chooseRaising,
  Dragon,
  dragonById,
  evolve,
  EvolveResult,
  growthTarget,
  hatch,
  HatchResult,
  isReady,
  openChest,
  outfitOf,
  parseHatchery,
  stageOf,
  warm,
  warmthNeeded,
  wear,
} from './dragons';
import type { Outfit, TreasureId } from './treasures';
import { HatcheryMessageKey, hatcheryText } from './hatchery-messages';

const KEY = 'feenland.hatchery';

/**
 * New level stars warm the current egg, then help the collected dragons evolve.
 */
@Service()
export class HatcheryStore {
  private readonly locale = inject(LocaleService);
  /** A damaged or missing save starts a fresh egg. */
  private readonly state = saved(KEY, (stored) => parseHatchery(stored, Math.random));
  readonly hatchery = computed(() => this.state());
  readonly saveFailed = this.state.saveFailed;
  readonly totalPoints = computed(() => this.state().answers);
  /** Every dragon has hatched: points now evolve dragons instead of warming eggs. */
  readonly growing = computed(() => bookComplete(this.state()));
  /** Dragon points earned towards the egg, or towards the next stage of the dragon being raised, or the next chest. */
  readonly progress = computed(() => (this.growing() ? this.state().growth : this.state().warmth));
  /** What `progress` counts up to; 0 once every dragon is grand and every treasure chest filled. */
  readonly needed = computed(() =>
    this.growing() ? growthTarget(this.state()) : warmthNeeded(this.state().hatches),
  );
  /** Something waits in the hatchery: an egg to crack, or a dragon ready to evolve. */
  readonly ready = computed(() =>
    this.growing() ? canEvolve(this.state()) : isReady(this.state()),
  );
  /** Dragon points earned while something waits in the hatchery, saved for the next egg or form. */
  readonly spare = computed(() => (this.ready() ? this.state().spare : 0));
  readonly egg = computed(() => dragonById(this.state().egg)!);
  readonly favorite = computed(() => dragonById(this.state().favorite));
  readonly raising = computed(() => dragonById(this.state().raising));

  /** Treasure chests waiting to be opened. */
  readonly chests = computed(() => chestsWaiting(this.state()));

  /** Apply the points earned from new level stars. */
  warm(amount = 1) {
    this.state.update((state) => warm(state, amount));
  }

  hatch(): HatchResult | undefined {
    const result = hatch(this.state(), Math.random);
    if (!result) return undefined;
    this.state.set(result.state);
    return result;
  }

  /** The dragon being raised evolves into its next form. */
  evolve(): EvolveResult | undefined {
    const result = evolve(this.state());
    if (!result) return undefined;
    this.state.set(result.state);
    return result;
  }

  /** Opens a waiting treasure chest. */
  openChest(): ChestResult | undefined {
    const result = openChest(this.state(), Math.random);
    if (!result) return undefined;
    this.state.set(result.state);
    return result;
  }

  /** Puts a treasure on a dragon, or takes it off again. */
  wear(id: string, treasure: TreasureId) {
    this.state.update((state) => wear(state, id, treasure));
  }

  outfit(dragon: Dragon): Outfit {
    return outfitOf(this.state(), dragon.id);
  }

  choose(id: string) {
    this.state.update((state) => chooseFavorite(state, id));
  }

  raise(id: string) {
    this.state.update((state) => chooseRaising(state, id));
  }

  stage(dragon: Dragon): number {
    return stageOf(this.state(), dragon.id);
  }

  /** A dragon's name in the current language: each form has its own, `stage` defaults to its current one. */
  name(dragon: Dragon, stage = this.stage(dragon)): string {
    const locale = this.locale.locale();
    const family = dragon.id.replace('-starlight', '');
    const base = hatcheryText(locale, `${family}${stage || ''}` as HatcheryMessageKey);
    return dragon.starlight ? hatcheryText(locale, 'starlightName', { name: base }) : base;
  }
}
