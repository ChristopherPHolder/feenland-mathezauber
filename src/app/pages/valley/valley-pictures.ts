import { DOCUMENT } from '@angular/common';
import { inject, Service, signal } from '@angular/core';
import type { LandId } from '../../core/valley/lands';

type Render = typeof import('./valley-picture-render');

/**
 * Pictures of the valley's lands, things and creatures, drawn once from their 3D models. Empty
 * where WebGL is missing: the page then shows emoji.
 */
@Service()
export class ValleyPictures {
  private readonly view = inject(DOCUMENT).defaultView;
  readonly all = signal<Readonly<Record<string, string>>>({});
  /** False where nothing can be drawn: the page then shows emoji instead of a loader. */
  readonly drawing = signal(typeof this.view?.WebGL2RenderingContext !== 'undefined');
  private readonly started = new Set<string>();
  /** One studio at a time: a phone has room for few of them. */
  private last: Promise<unknown> = Promise.resolve();

  /** The things and creatures of a land. */
  load(land: LandId) {
    if (this.first(land)) this.draw((render) => render.renderLand(land));
  }

  /** The lands themselves, each as a little island. */
  loadLands(lands: readonly LandId[]) {
    const missing = lands.filter((land) => this.first(`island ${land}`));
    if (missing.length) this.draw((render) => render.renderIslands(missing));
  }

  private first(key: string) {
    if (this.started.has(key) || !this.drawing()) return false;
    this.started.add(key);
    return true;
  }

  private draw(shoot: (render: Render) => Promise<Record<string, string>>) {
    this.last = this.last.then(async () => {
      try {
        // After the page has painted, so it never delays the first view.
        await new Promise((resolve) => this.view!.setTimeout(resolve, 100));
        const pictures = await shoot(await import('./valley-picture-render'));
        this.all.update((current) => ({ ...current, ...pictures }));
      } catch {
        this.drawing.set(false);
      }
    });
  }
}
