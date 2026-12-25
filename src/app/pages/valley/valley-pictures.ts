import { DOCUMENT } from '@angular/common';
import { inject, Service, signal } from '@angular/core';
import type { LandId } from '../../core/valley/lands';

/**
 * Pictures of the valley's things and creatures, drawn once from their 3D models. Empty where
 * WebGL is missing: the page then shows emoji.
 */
@Service()
export class ValleyPictures {
  private readonly view = inject(DOCUMENT).defaultView;
  readonly all = signal<Readonly<Record<string, string>>>({});
  private readonly started = new Set<LandId>();

  load(land: LandId) {
    if (this.started.has(land) || typeof this.view?.WebGL2RenderingContext === 'undefined') return;
    this.started.add(land);
    // After the page has painted, so it never delays the first view.
    this.view.setTimeout(async () => {
      try {
        const { renderLand } = await import('./valley-picture-render');
        const pictures = renderLand(land);
        this.all.update((current) => ({ ...current, ...pictures }));
      } catch {
        /* Emoji stay. */
      }
    }, 100);
  }
}
