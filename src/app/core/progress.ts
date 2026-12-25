import { DOCUMENT } from '@angular/common';
import { computed, inject, Service, signal } from '@angular/core';
import {
  emptyProgress,
  findLevel,
  nextLevel,
  parseProgress,
  Progress,
  WORLD_CATALOG,
} from './catalog';
import { HatcheryStore } from './dragons/hatchery-store';
import { TripStore } from './valley/trip-store';
import { VoyageStore } from './valley/voyage-store';
import { ValleyStore } from './valley/valley-store';
import { applyResult, LevelResult } from './results';
const WARMTH_PER_STAR = 5;

const starTotal = (progress: Progress) =>
  Object.values(progress.stars ?? {}).reduce((sum, stars) => sum + stars, 0);

@Service()
export class ProgressService {
  private readonly hatchery = inject(HatcheryStore);
  private readonly valley = inject(ValleyStore);
  private readonly trips = inject(TripStore);
  private readonly voyage = inject(VoyageStore);
  private readonly catalog = inject(WORLD_CATALOG);
  private readonly document = inject(DOCUMENT);
  private readonly state = signal<Progress>(this.load());
  readonly progress = this.state.asReadonly();
  readonly saveFailed = signal(false);
  /** Level stars earned in all; playing a level again never lowers it. */
  readonly totalStars = computed(() => starTotal(this.state()));
  readonly next = computed(() => nextLevel(this.catalog, this.progress()));
  readonly nextWorld = computed(() => findLevel(this.catalog, this.next()?.id ?? null)?.world);
  explore(worldId: string) {
    if (
      !this.catalog.some((world) => world.id === worldId) ||
      this.progress().explored.includes(worldId)
    )
      return;
    this.state.update((progress) => ({ ...progress, explored: [...progress.explored, worldId] }));
    this.save(this.progress());
  }
  record(result: LevelResult): boolean {
    const previous = this.progress();
    const progress = applyResult(this.catalog, previous, result);
    if (!progress) return false;
    this.state.set(progress);
    this.save(progress);
    const newStars =
      (progress.stars?.[result.levelId] ?? 0) - (previous.stars?.[result.levelId] ?? 0);
    if (newStars > 0) this.hatchery.warm(newStars * WARMTH_PER_STAR);
    // A replay is told too: it won nothing, and the dialog after it says so by saying nothing.
    this.valley.earn(Math.max(0, newStars), starTotal(previous));
    this.trips.travel(newStars);
    this.voyage.build(newStars);
    return true;
  }
  private save(progress: Progress) {
    const key = 'feenland.progress';
    try {
      const storage = this.document.defaultView?.localStorage;
      const original = storage?.getItem(key);
      if (original !== null && original !== undefined) {
        let supported = false;
        try {
          const value: unknown = JSON.parse(original);
          supported =
            !!value &&
            typeof value === 'object' &&
            'version' in value &&
            value.version === 1 &&
            'mastered' in value &&
            Array.isArray(value.mastered) &&
            'chapters' in value &&
            Array.isArray(value.chapters) &&
            'explored' in value &&
            Array.isArray(value.explored);
        } catch {
          /* Keep the original corrupt save recoverable before replacing it. */
        }
        if (!supported) storage?.setItem(key + '.recovery', original);
      }
      storage?.setItem(key, JSON.stringify(progress));
      this.saveFailed.set(false);
    } catch {
      this.saveFailed.set(true);
    }
  }
  private load(): Progress {
    try {
      return parseProgress(
        JSON.parse(this.document.defaultView?.localStorage.getItem('feenland.progress') ?? 'null'),
      );
    } catch {
      return emptyProgress;
    }
  }
}
