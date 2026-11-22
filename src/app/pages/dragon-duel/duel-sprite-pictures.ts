import { DOCUMENT } from '@angular/common';
import { inject, Service, signal } from '@angular/core';
import { SPRITES } from './duel';

/**
 * Pictures of the eight sprites, rendered once in 3D and kept as images for the sprite book.
 * Empty where WebGL is missing; the book then draws flat faces.
 */
@Service()
export class DuelSpritePictures {
  private readonly document = inject(DOCUMENT);
  readonly pictures = signal<Readonly<Record<string, string>>>({});
  private started = false;

  load() {
    const view = this.document.defaultView;
    if (this.started || !view || typeof view.WebGL2RenderingContext === 'undefined') return;
    this.started = true;
    // Render after the page has painted, so it never delays the first view.
    view.setTimeout(async () => {
      try {
        const { renderSpritePictures } = await import('./duel-sprite-render');
        this.pictures.set(renderSpritePictures(SPRITES.map((sprite) => sprite.id)));
      } catch {
        /* The book keeps its flat faces. */
      }
    }, 400);
  }
}
