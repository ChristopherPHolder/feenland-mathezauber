import { DOCUMENT } from '@angular/common';
import { inject, Service, signal } from '@angular/core';
import type { PostcardScene } from './postcard-render';

/** Pictures of the islands and postcards, drawn when a page first asks. Empty without WebGL. */
@Service()
export class Postcards {
  private readonly view = inject(DOCUMENT).defaultView;
  readonly pictures = signal<Readonly<Record<string, string>>>({});
  /** False where nothing can be drawn: the page then shows an emoji instead of a loader. */
  readonly drawing = signal(typeof this.view?.WebGL2RenderingContext !== 'undefined');
  private readonly asked = new Set<string>();
  private queue: PostcardScene[] = [];
  private busy = false;

  load(scenes: readonly PostcardScene[]) {
    if (!this.drawing()) return;
    for (const scene of scenes) {
      if (this.asked.has(scene.key)) continue;
      this.asked.add(scene.key);
      this.queue.push(scene);
    }
    if (this.queue.length && !this.busy) void this.print();
  }

  /** One card per frame, so a full album never holds the page up. */
  private async print() {
    this.busy = true;
    try {
      const { PostcardPress } = await import('./postcard-render');
      const press = new PostcardPress();
      for (let next = this.queue.shift(); next; next = this.queue.shift()) {
        const { key } = next;
        const picture = press.print(next);
        this.pictures.update((all) => ({ ...all, [key]: picture }));
        await new Promise((resolve) => this.view!.setTimeout(resolve, 16));
      }
      press.close();
    } catch {
      this.queue = [];
      this.drawing.set(false);
    }
    this.busy = false;
  }
}
