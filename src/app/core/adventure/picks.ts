import { computed, inject, Service } from '@angular/core';
import { isActive, parsePicks, parsePicksText, PICKS_KEY } from '../accounts/practice-picks';
import { SavesSync } from '../accounts/saves-sync';
import { findLevel, WORLD_CATALOG } from '../catalog';
import { saved } from '../saved';

export interface Pick {
  readonly levelId: string;
  /** Played since it was picked, on any of the child's devices. */
  readonly played: boolean;
}

/** Levels a grown-up picked and when they were last finished here. */
type Played = Readonly<Record<string, number>>;

/**
 * What a grown-up picked for the child who plays now ("Practise this week", issue #637). A pick
 * is a suggestion: it shows up in today's adventure, and after a week it is simply gone.
 */
@Service()
export class Picks {
  private readonly sync = inject(SavesSync);
  private readonly catalog = inject(WORLD_CATALOG);
  /** As the app found it at the start. Only the server writes this save. */
  private readonly stored = saved(PICKS_KEY, parsePicks);
  private readonly played = saved('feenland.picks-played.v1', parsePlayed);

  private readonly all = computed(() => {
    const fresh = this.sync.arrived(PICKS_KEY);
    return fresh === undefined ? this.stored() : parsePicksText(fresh);
  });

  /** This week's picks, oldest first. A family and a class may pick the same level: it is one. */
  active(now: Date = new Date()): readonly Pick[] {
    const latest = new Map<string, number>();
    for (const pick of this.all())
      if (isActive(pick, now.getTime()) && findLevel(this.catalog, pick.level))
        latest.set(pick.level, Math.max(pick.at, latest.get(pick.level) ?? 0));
    return [...latest].map(([levelId, at]) => ({
      levelId,
      played: (this.played()[levelId] ?? 0) >= at,
    }));
  }

  /** The picks still to play. */
  open(now?: Date): readonly string[] {
    return this.active(now)
      .filter((pick) => !pick.played)
      .map((pick) => pick.levelId);
  }

  /** A level was finished: a pick is done with it. */
  finish(levelId: string, now: Date = new Date()) {
    const active = this.active(now);
    if (!active.some((pick) => pick.levelId === levelId && !pick.played)) return;
    // Marks of picks that are over are not needed any more.
    const kept = Object.entries(this.played()).filter(([id]) =>
      active.some((pick) => pick.levelId === id),
    );
    this.played.set({ ...Object.fromEntries(kept), [levelId]: now.getTime() });
  }
}

function parsePlayed(stored: unknown): Played {
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {};
  return Object.fromEntries(
    Object.entries(stored).filter(
      (entry): entry is [string, number] => typeof entry[1] === 'number',
    ),
  );
}
