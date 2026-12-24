import { computed, effect, inject, Service, untracked } from '@angular/core';
import { findLevel, WORLD_CATALOG } from '../catalog';
import { levelForFacts } from '../facts/fact-levels';
import { FactMemory } from '../facts/fact-memory';
import { Players } from '../players/players';
import { ProgressService } from '../progress';
import { seeded } from '../random';
import { saved } from '../saved';
import { adventureLevels, ageYear } from './level-years';
import { Picks } from './picks';
import { placePicks, planAdventure, type PlannedStop, type StopKind } from './plan-adventure';
import { STORY_PAGES, storyPlace, storyPlaces } from './story-length';

export interface AdventureStop extends PlannedStop {
  readonly done: boolean;
}

export interface AdventureSave {
  readonly version: 1;
  /** The local day the stops belong to, like "2026-12-24". */
  readonly day: string;
  readonly stops: readonly AdventureStop[];
  /** How many pages of the story were found. */
  readonly pages: number;
  /** Games of the last adventures, newest first. */
  readonly recent: readonly string[];
}

const EMPTY: AdventureSave = { version: 1, day: '', stops: [], pages: 0, recent: [] };
/** How many games are remembered as recently played: four adventures' worth. */
const RECENT = 12;
const KINDS: readonly StopKind[] = ['warmup', 'new', 'again', 'tricky', 'picked', 'surprise'];
/** This many due facts in one level make it a stop. */
const ENOUGH_DUE = 3;

/**
 * Today's adventure: three stops picked for this child, the same ones all day, and one page of
 * the story when all three are done. It never counts days in a row and nothing runs out: a day
 * without playing simply leaves the next page waiting.
 */
@Service()
export class AdventureStore {
  private readonly catalog = inject(WORLD_CATALOG);
  private readonly progress = inject(ProgressService);
  private readonly players = inject(Players);
  private readonly facts = inject(FactMemory);
  private readonly picks = inject(Picks);
  private readonly levels = adventureLevels(this.catalog);
  private readonly state = saved('feenland.adventure.v1', parseAdventure);

  readonly stops = computed(() => this.state().stops);
  readonly done = computed(() => this.stops().filter((stop) => stop.done).length);
  readonly finished = computed(
    () => this.stops().length > 0 && this.done() === this.stops().length,
  );
  readonly pages = computed(() => this.state().pages);
  /**
   * The story today's page belongs to: the page just found, or the one still waiting. `found` is
   * how many of its pages are here.
   */
  readonly story = computed(() => {
    const pages = this.pages();
    const place = storyPlace(this.finished() ? pages : pages + 1);
    return { ...place, found: Math.max(0, Math.min(place.pages, pages - place.first + 1)) };
  });
  /** Stories read to the end, to read again while another one goes on. */
  readonly oldStories = computed(() =>
    storyPlaces().filter(({ id, last }) => last <= this.pages() && id !== this.story().id),
  );
  /** The stop to play now: the first one still open. */
  readonly next = computed(() => this.stops().find((stop) => !stop.done));

  /** A grown-up's picks that are still to play and no stop of today, for a child who wants more. */
  readonly morePicks = computed(() =>
    this.picks.open().filter((id) => !this.stops().some((stop) => stop.levelId === id)),
  );

  constructor() {
    // Picks may arrive from the server when today's stops are there already.
    effect(() => {
      const picks = this.picks.open();
      untracked(() => {
        if (this.state().day === localDay(new Date())) this.place(picks);
      });
    });
  }

  /** Makes sure today has its stops. Home and the adventure page call it when they open. */
  open(now: Date = new Date()) {
    const day = localDay(now);
    const save = this.state();
    const known = save.stops.every((stop) => this.gameOf(stop.levelId));
    if (save.day === day && save.stops.length && known) return this.place(this.picks.open(now));
    const { stars, completed } = this.progress.progress();
    const recent = [
      ...new Set([...save.stops.map((stop) => this.gameOf(stop.levelId) ?? ''), ...save.recent]),
    ]
      .filter(Boolean)
      .slice(0, RECENT);
    const stops = planAdventure({
      levels: this.levels,
      stars: stars ?? {},
      completed: new Set(completed ?? []),
      start: ageYear(this.players.current()?.age ?? null),
      recent,
      tricky: this.dueLevel(now),
      random: seeded(hash(day + (this.players.current()?.id ?? ''))),
    });
    this.state.set({
      ...save,
      day,
      recent,
      stops: stops.map((stop) => ({ ...stop, done: false })),
    });
    this.place(this.picks.open(now));
  }

  private place(picks: readonly string[]) {
    const save = this.state();
    const stops = placePicks(
      save.stops,
      picks,
      (id) => this.gameOf(id),
      (stop) => stop.done,
      (stop) => ({ ...stop, done: false }),
    );
    if (stops.some((stop, index) => stop !== save.stops[index])) this.state.set({ ...save, stops });
  }

  /** Is this level one of today's stops? */
  has(levelId: string): boolean {
    return this.stops().some((stop) => stop.levelId === levelId);
  }

  /**
   * A level was finished: if it is an open stop, it is done now. The finish card's winnings call
   * it. True when that was the last stop and a new page of the story was found.
   */
  finish(levelId: string): boolean {
    this.picks.finish(levelId);
    const save = this.state();
    if (!save.stops.some((stop) => stop.levelId === levelId && !stop.done)) return false;
    const stops = save.stops.map((stop) =>
      stop.levelId === levelId ? { ...stop, done: true } : stop,
    );
    const found = stops.every((stop) => stop.done) && save.pages < STORY_PAGES;
    this.state.set({ ...save, stops, pages: save.pages + (found ? 1 : 0) });
    return found;
  }

  private dueLevel(now: Date): string | undefined {
    const due = this.facts.due(now);
    if (due.length < ENOUGH_DUE) return undefined;
    const level = levelForFacts(due);
    return level && level.facts >= ENOUGH_DUE ? level.id : undefined;
  }

  private gameOf(levelId: string): string | undefined {
    // A pick may come from the school book, which the planner itself never picks from.
    return findLevel(this.catalog, levelId)?.chapter.id;
  }
}

/** The day where the child is, not in Greenwich. */
export function localDay(now: Date): string {
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

function hash(text: string): number {
  let value = 7;
  for (const letter of text) value = (value * 31 + letter.codePointAt(0)!) >>> 0;
  return value;
}

export function parseAdventure(stored: unknown): AdventureSave {
  if (!stored || typeof stored !== 'object') return EMPTY;
  const save = stored as Record<string, unknown>;
  if (save['version'] !== 1) return EMPTY;
  const stops = Array.isArray(save['stops']) ? save['stops'].flatMap(parseStop) : [];
  const pages = save['pages'];
  return {
    version: 1,
    day: typeof save['day'] === 'string' ? save['day'] : '',
    stops,
    pages:
      typeof pages === 'number' && Number.isInteger(pages)
        ? Math.max(0, Math.min(STORY_PAGES, pages))
        : 0,
    recent: Array.isArray(save['recent'])
      ? save['recent'].filter((id): id is string => typeof id === 'string').slice(0, RECENT)
      : [],
  };
}

function parseStop(stored: unknown): AdventureStop[] {
  if (!stored || typeof stored !== 'object') return [];
  const { levelId, kind, done } = stored as Record<string, unknown>;
  const known = KINDS.find((entry) => entry === kind);
  return typeof levelId === 'string' && known
    ? [{ levelId, kind: known, done: done === true }]
    : [];
}
