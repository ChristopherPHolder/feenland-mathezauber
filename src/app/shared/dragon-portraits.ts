import { DOCUMENT } from '@angular/common';
import { effect, inject, Service, signal, untracked } from '@angular/core';
import { Dragon, DRAGONS } from '../core/dragons/dragons';
import { TREASURES } from '../core/dragons/treasures';
import { HatcheryStore } from '../core/dragons/hatchery-store';

/**
 * Pictures of every dragon at its current stage and in what it wears, rendered once in 3D and kept as images, so
 * the dragon book and the home screen can show them without a live WebGL scene each. A dragon
 * that grows or dresses up gets a new picture. Empty where WebGL is missing.
 */
@Service()
export class DragonPortraits {
  private readonly document = inject(DOCUMENT);
  private readonly store = inject(HatcheryStore);
  readonly pictures = signal<Readonly<Record<string, string>>>({});
  /** Pictures of the treasures, once a page asked for them. */
  readonly treasures = signal<Readonly<Record<string, string>>>({});
  private readonly loaded = signal(false);
  /** The form and outfit each picture shows. */
  private readonly drawn = new Map<string, string>();
  private pending?: ReturnType<typeof setTimeout>;
  private treasuresStarted = false;
  private started = false;

  constructor() {
    effect(() => {
      if (!this.loaded()) return;
      const changed = this.all().filter(
        (dragon) => this.look(dragon) !== this.drawn.get(dragon.id),
      );
      clearTimeout(this.pending);
      // Trying on one hat after another only needs a picture of the last one.
      if (changed.length)
        this.pending = setTimeout(() => untracked(() => void this.render(changed)), 400);
    });
  }

  load() {
    const view = this.document.defaultView;
    if (this.started || !view || typeof view.WebGL2RenderingContext === 'undefined') return;
    this.started = true;
    // Render after the page has painted, so it never delays the first view.
    view.setTimeout(async () => {
      await this.render(this.all());
      this.loaded.set(true);
    }, 300);
  }

  /** Draws the treasures for the dressing-up box. */
  loadTreasures() {
    const view = this.document.defaultView;
    if (this.treasuresStarted || typeof view?.WebGL2RenderingContext === 'undefined') return;
    this.treasuresStarted = true;
    view.setTimeout(async () => {
      try {
        const { renderTreasures } = await import('./three/dragons/dragon-portrait-render');
        this.treasures.set(renderTreasures(TREASURES));
      } catch {
        /* Without pictures the shelf shows emoji. */
      }
    }, 300);
  }

  /** The twelve of the book, and the mixed ones that have hatched. */
  private all(): readonly Dragon[] {
    return [...DRAGONS, ...this.store.mixes()];
  }

  private look(dragon: Dragon): string {
    const { head, neck } = this.store.outfit(dragon);
    return `${this.store.stage(dragon)} ${head ?? ''} ${neck ?? ''}`;
  }

  private async render(dragons: readonly Dragon[]) {
    try {
      const { renderPortraits } = await import('./three/dragons/dragon-portrait-render');
      for (const dragon of dragons) this.drawn.set(dragon.id, this.look(dragon));
      const pictures = renderPortraits(
        dragons,
        (dragon) => this.store.stage(dragon),
        (dragon) => this.store.outfit(dragon),
      );
      this.pictures.update((current) => ({ ...current, ...pictures }));
    } catch {
      /* Without pictures the book falls back to coloured eggs. */
    }
  }
}
