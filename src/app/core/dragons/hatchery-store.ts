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
  hatchMix,
  HatchResult,
  isReady,
  layMix,
  mixNeeded,
  mixReady,
  openChest,
  outfitOf,
  parseHatchery,
  stageOf,
  warm,
  warmthNeeded,
  wear,
} from './dragons';
import type { Outfit, TreasureId } from './treasures';
import { type DragonNameKey, dragonNames } from './dragon-names';
import { mixedName } from './mixed-names';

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
  /**
   * The mixed egg has its turn in the nest. A dragon ready to evolve goes before an egg that
   * still needs warmth, so nobody waits.
   */
  readonly mixing = computed(() => {
    const state = this.state();
    return !!state.nest && (mixReady(state) || !canEvolve(state));
  });
  /** The nest holds an egg: one of the book, or a mixed one. Otherwise it holds a dragon. */
  readonly hatching = computed(() => !this.growing() || this.mixing());
  /**
   * Dragon points earned towards the egg, or towards the next stage of the dragon being raised,
   * or the next chest.
   */
  readonly progress = computed(() => {
    const state = this.state();
    if (this.mixing()) return state.nest!.warmth;
    return this.growing() ? state.growth : state.warmth;
  });
  /** What `progress` counts up to; 0 once every dragon is grand and every treasure chest filled. */
  readonly needed = computed(() => {
    const state = this.state();
    if (this.mixing()) return mixNeeded(state.mixes.length);
    return this.growing() ? growthTarget(state) : warmthNeeded(state.hatches);
  });
  /** Something waits in the hatchery: an egg to crack, or a dragon ready to evolve. */
  readonly ready = computed(() => {
    const state = this.state();
    if (this.mixing()) return mixReady(state);
    return this.growing() ? canEvolve(state) : isReady(state);
  });
  /** Dragon points earned while something waits in the hatchery, saved for the next egg or form. */
  readonly spare = computed(() => (this.ready() && !this.mixing() ? this.state().spare : 0));
  /** The dragon inside the egg in the nest. */
  readonly egg = computed(() => {
    const { nest, egg } = this.state();
    return dragonById(nest && this.mixing() ? nest.id : egg)!;
  });
  /** The mixed dragons found, the newest first. */
  readonly mixes = computed(() =>
    this.state()
      .mixes.map((id) => dragonById(id)!)
      .reverse(),
  );
  /** Every dragon the child has, from the book and mixed. */
  readonly found = computed(() => this.state().hatched.length + this.state().mixes.length);
  readonly favorite = computed(() => dragonById(this.state().favorite));
  readonly raising = computed(() => dragonById(this.state().raising));

  /** Treasure chests waiting to be opened. */
  readonly chests = computed(() => chestsWaiting(this.state()));

  /** Apply the points earned from new level stars. */
  warm(amount = 1) {
    this.state.update((state) => warm(state, amount));
  }

  /** Hatches the egg in the nest, a mixed one when it has its turn. */
  hatch(): HatchResult | undefined {
    const state = this.state();
    const result = this.mixing() ? hatchMix(state) : hatch(state, Math.random);
    if (!result) return undefined;
    this.state.set(result.state);
    return result;
  }

  /** Lays the egg two dragons make in the nest. */
  mix(body: Dragon, wings: Dragon) {
    this.state.update((state) => layMix(state, body.id, wings.id));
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
    const names = dragonNames[locale];
    if (dragon.mix) return mixedName(locale, dragon.mix);
    const family = dragon.id.replace('-starlight', '');
    const base = names[`${family}${stage || ''}` as DragonNameKey];
    return dragon.starlight ? names.starlightName.replace('{name}', base) : base;
  }
}
