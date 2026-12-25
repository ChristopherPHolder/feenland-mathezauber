import {
  Component,
  computed,
  inject,
  Injector,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '@feenland/ui';
import { entryLevel, WORLD_CATALOG } from '../../core/catalog';
import { GAME_COLLECTIONS, type GameCollection, goalFor } from '../../core/collections';
import { LocaleService } from '../../core/locale';
import { ProgressService } from '../../core/progress';
import { RouteLoader } from '../../shared/loading/route-loader';
import { Medallion } from './medallion';
import { COLLECTION_NAMES, type TreasureKey, treasureText } from './treasure-messages';

/** One game's collection, ready to show. */
export interface Shelf {
  readonly game: string;
  readonly fallback: string;
  readonly name: string;
  readonly have: number;
  /** How many are missing until it is full; null for a collection without an end. */
  readonly left: number | null;
  readonly share: number;
  readonly count: string;
  readonly label: string;
  readonly route: readonly string[];
}

/** From here on a collection is nearly full, or when this few are missing from half of it. */
const NEARLY = 0.7;
const FEW = 3;
/** The nearly full collections on top. */
const HIGHLIGHTS = 3;

/** The collections that need the fewest things more, the fullest first. */
export function nearlyFull(shelves: readonly Shelf[]): readonly Shelf[] {
  return shelves
    .filter(
      ({ left, share }) =>
        left !== null && left > 0 && (share >= NEARLY || (left <= FEW && share >= 0.5)),
    )
    .sort((a, b) => a.left! - b.left! || b.share - a.share)
    .slice(0, HIGHLIGHTS);
}

/**
 * My treasures: one medallion per game, with a ring that fills up with what the child has
 * collected there. The ones that are nearly full stand on top. Every medallion leads into its
 * game. Nothing is stored here: the numbers are the games' own.
 */
@Component({
  selector: 'app-treasures',
  imports: [Icon, Medallion, RouteLoader, RouterLink],
  templateUrl: './treasures.html',
  styleUrl: './treasures.css',
})
export class Treasures {
  protected readonly i = inject(LocaleService);
  private readonly progress = inject(ProgressService);
  private readonly catalog = inject(WORLD_CATALOG);
  private readonly collections = signal<readonly GameCollection[] | null>(null);

  protected readonly shelves = computed<readonly Shelf[] | null>(() => {
    const names = COLLECTION_NAMES[this.i.locale()];
    const chapters = this.catalog.flatMap((world) => world.chapters);
    return (
      this.collections()?.flatMap(({ game, have, total }) => {
        const chapter = chapters.find(({ id }) => id === game);
        if (!chapter) return [];
        const found = have();
        const goal = goalFor(total, found);
        const full = found >= goal;
        const count =
          found === 0
            ? this.t('toFind', { n: this.i.format(goal) })
            : total === null
              ? this.i.format(found)
              : full
                ? this.t('full')
                : this.t('count', { n: this.i.format(found), total: this.i.format(goal) });
        return {
          game,
          fallback: chapter.emblem,
          name: names[game] ?? this.i.t(chapter.title),
          have: found,
          left: total === null ? null : Math.max(0, goal - found),
          share: Math.min(1, found / goal),
          count,
          label: this.t('label', {
            name: names[game] ?? '',
            game: this.i.t(chapter.title),
            count,
          }),
          route: ['/adventure', entryLevel(chapter, this.progress.progress())?.id ?? ''],
        };
      }) ?? null
    );
  });
  protected readonly nearly = computed(() => nearlyFull(this.shelves() ?? []));
  protected readonly intro = computed(() => {
    const n = (this.shelves() ?? []).reduce((sum, { have }) => sum + have, 0);
    return n === 0
      ? this.t('none')
      : n === 1
        ? this.t('one')
        : this.t('some', { n: this.i.format(n) });
  });

  constructor() {
    const injector = inject(Injector);
    // A download that fails goes to the app's error handler, which loads the page afresh.
    void inject(GAME_COLLECTIONS)().then((gather) =>
      this.collections.set(runInInjectionContext(injector, gather)),
    );
  }

  protected t(key: TreasureKey, values?: Record<string, string | number>) {
    return treasureText(this.i.locale(), key, values);
  }
  protected missing({ left }: Shelf) {
    return left === 1 ? this.t('leftOne') : this.t('left', { n: left ?? 0 });
  }
}
