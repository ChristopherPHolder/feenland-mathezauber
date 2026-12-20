import { DOCUMENT } from '@angular/common';
import { computed, inject, Service, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CanActivateChildFn, NavigationEnd, Router, UrlTree } from '@angular/router';
import { filter } from 'rxjs';
import { findLevel, WORLD_CATALOG } from '../catalog';
import { CompletionService } from '../completion';
import { bookChapters, BookStop } from './book-stops';

const STORAGE_KEY = 'feenland.bookStop';

/** Where a link goes: router commands with their query and fragment. */
export interface BookLinkTarget {
  readonly link: readonly string[];
  readonly query: Readonly<Record<string, number>> | null;
  readonly fragment: string | undefined;
}

/**
 * Keeps a child inside the school book. A game opened from `/book` belongs to the book until the
 * child leaves the games: its ways back to the games hub lead to the book instead, landing on
 * the card they played. The card's level is the one its pages teach, so until the round is
 * finished no other level can take its place (the games hide their level pickers with
 * `OutsideBook`); once it is finished, the way on to another level leads to the next card of the
 * same chapter, whatever game that card is played in. After the chapter's last card the way on
 * goes back to the book. A game opened from the hub never notices any of it.
 *
 * The router asks `bookTrailGuard` about every page change, so the games' own links (All games,
 * Next level, the castle's way back) need no changes. The game bar, the winnings dialog and the
 * magic walls read `back` and `onward` to say where they lead.
 */
@Service()
export class BookTrail {
  private readonly router = inject(Router);
  private readonly catalog = inject(WORLD_CATALOG);
  private readonly completion = inject(CompletionService);
  private readonly document = inject(DOCUMENT);
  /** The book's chapters and their cards, in book order. */
  readonly chapters = bookChapters(this.catalog);
  private readonly stops = [...this.chapters.values()].flat();
  private readonly current = signal<string | null>(this.restore());
  /** The last recorded result when the stop began: a newer one means the round is finished. */
  private readonly baseline = signal(this.completion.result());
  /** The card being played from the book, or undefined outside the book. */
  readonly stop = computed(() => this.stops.find((stop) => stop.id === this.current()));
  /** The chapter's card after this one; undefined at the end of the chapter. */
  readonly next = computed(() => {
    const stop = this.stop();
    if (!stop) return undefined;
    const chapter = this.chapters.get(stop.chapter) ?? [];
    return chapter[chapter.indexOf(stop) + 1];
  });
  /** The game recorded a result since the card began. */
  readonly finished = computed(() => {
    const result = this.completion.result();
    return result !== null && result !== this.baseline();
  });
  /** The way back to the book, on the card being played. */
  readonly back = computed<BookLinkTarget | null>(() => {
    const stop = this.stop();
    return stop ? { link: ['/book'], query: null, fragment: stop.id } : null;
  });
  /** The way on: the next card of the chapter, or back to the book after its last card. */
  readonly onward = computed<BookLinkTarget | null>(() => {
    const next = this.next();
    return next ? { link: next.link, query: next.query, fragment: undefined } : this.back();
  });

  constructor() {
    // Any page outside a game (the book itself, the hub, home) ends the trail.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        const stop = this.stop();
        if (!stop) return;
        if (!this.inGame()) return this.set(null);
        // A change of the query alone (the walls' `?level=4` → `?level=10`) passes no guard, so
        // the card it landed on is picked up here.
        const card = this.stopAt(this.router.parseUrl(this.router.url), stop.chapter);
        if (card && card !== stop) this.set(card.id);
      });
  }

  /**
   * Decides a page change while the book is open: true lets it through, a URL tree sends it
   * elsewhere. Going back in the browser is never redirected.
   */
  check(target: string): true | UrlTree {
    if (this.router.currentNavigation()?.trigger === 'popstate') return true;
    const from = this.router.parseUrl(this.router.url);
    const to = this.router.parseUrl(target);
    if (pathOf(from) === '/book') {
      this.set(this.stopAt(to)?.id ?? null);
      return true;
    }
    const stop = this.stop();
    if (!stop) return true;
    if (pathOf(to) === '/games') return this.bookTree(stop);
    const card = this.stopAt(to, stop.chapter);
    if (card === stop) return true;
    // Another card of the chapter while playing, or the next one after the round (the winnings'
    // or the walls' "next in the book"). After the round, any other level, even a later card of
    // the chapter like the clock's own next level, still goes to the next card.
    if (card && (!this.finished() || card === this.next())) {
      this.set(card.id);
      return true;
    }
    if (!this.isLevel(to)) return true;
    // The card plays the level its pages teach: before the round ends, no other level of any
    // game, harder or easier, takes its place.
    if (!this.finished()) return this.cardTree(stop);
    const next = this.next();
    if (!next) return this.bookTree(stop);
    this.set(next.id);
    return this.cardTree(next);
  }

  private bookTree(stop: BookStop) {
    return this.router.createUrlTree(['/book'], { fragment: stop.id });
  }

  private cardTree(stop: BookStop) {
    return this.router.createUrlTree([...stop.link], { queryParams: stop.query ?? {} });
  }

  /** The card a URL plays, if any; only in the given chapter when one is given. */
  private stopAt(url: UrlTree, chapter?: number) {
    const path = pathOf(url);
    return this.stops.find(
      (stop) =>
        (chapter === undefined || stop.chapter === chapter) &&
        stop.link.join('/') === path &&
        (stop.query === null || url.queryParams['level'] === String(stop.query['level'])),
    );
  }

  /** A game's level: `/adventure/<level id>` or a lesson in a game, `/lesson/zr2-31/race`. */
  private isLevel(url: UrlTree) {
    const [first, second, third] = url.root.children['primary']?.segments ?? [];
    if (first?.path === 'lesson') return !!third;
    return first?.path === 'adventure' && !!findLevel(this.catalog, second?.path ?? null);
  }

  private inGame() {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    return route.data['focusedGame'] === true;
  }

  private set(id: string | null) {
    this.current.set(id);
    this.baseline.set(this.completion.result());
    try {
      const storage = this.document.defaultView?.sessionStorage;
      if (id) storage?.setItem(STORAGE_KEY, id);
      else storage?.removeItem(STORAGE_KEY);
    } catch {
      /* The trail still holds for this page. */
    }
  }

  /** A reload in the middle of a book game keeps the book. */
  private restore(): string | null {
    try {
      return this.document.defaultView?.sessionStorage.getItem(STORAGE_KEY) ?? null;
    } catch {
      return null;
    }
  }
}

/** Every page change passes through here, so games played from the book stay in the book. */
export const bookTrailGuard: CanActivateChildFn = (_route, state) =>
  inject(BookTrail).check(state.url);

/** The path of a URL without query or fragment: `/adventure/clock-2`. */
function pathOf(url: UrlTree): string {
  return (
    '/' + (url.root.children['primary']?.segments.map((segment) => segment.path) ?? []).join('/')
  );
}
