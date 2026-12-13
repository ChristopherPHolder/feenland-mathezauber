import { DOCUMENT, inject, type Signal, signal, type WritableSignal } from '@angular/core';
import { Service } from '@angular/core';
import { type AvatarSpec, avatarKey } from '@feenland/ui';
import { supportsWebGL } from '../three-stage';
import type { AvatarFraming, AvatarRenderer } from './avatar-render';

/** How many pictures are kept; the oldest go first. */
const KEEP = 240;
/** How long one batch of drawing may take before the rest waits for the next frame, in ms. */
const BATCH_MS = 12;
/** How many times a lost renderer is replaced before the pictures stay flat for good. */
const RENEWALS = 4;

interface Job {
  readonly spec: AvatarSpec;
  readonly framing: AvatarFraming;
  readonly picture: WritableSignal<string | null>;
}

/**
 * Pictures of 3D avatars for portraits and option cards: each asked-for picture is a signal
 * that starts empty and fills in once it has been drawn off screen. Drawing waits for a free
 * moment, a few pictures per frame, so a tab of option cards never holds up a tap. The same
 * avatar in the same framing is drawn once and kept. Without WebGL every picture stays empty,
 * and whoever shows it falls back to the flat portrait.
 */
@Service()
export class AvatarPictures {
  private readonly document = inject(DOCUMENT);
  private readonly pictures = new Map<string, WritableSignal<string | null>>();
  private readonly queue: Job[] = [];
  private renderer?: Promise<AvatarRenderer | null>;
  private running = false;
  private renewals = 0;

  /** The avatar drawn in that framing: null until it is ready, or for good without WebGL. */
  picture(spec: AvatarSpec, framing: AvatarFraming = 'head'): Signal<string | null> {
    const key = `${framing}|${avatarKey(spec)}`;
    const known = this.pictures.get(key);
    if (known) {
      // Seen again: move it to the back, so it is the last to be forgotten.
      this.pictures.delete(key);
      this.pictures.set(key, known);
      return known;
    }
    const picture = signal<string | null>(null);
    this.pictures.set(key, picture);
    if (this.pictures.size > KEEP) this.pictures.delete(this.pictures.keys().next().value!);
    this.queue.push({ spec, framing, picture });
    void this.run();
    return picture.asReadonly();
  }

  private load(): Promise<AvatarRenderer | null> {
    this.renderer ??= supportsWebGL(this.document)
      ? Promise.all([import('./avatar-render'), import('./rig/avatar-kit')])
          .then(async ([render, rig]) => new render.AvatarRenderer(await rig.avatarKit()))
          .catch(() => {
            // The kit did not arrive: these pictures stay flat, the next ones ask again.
            this.renderer = undefined;
            return null;
          })
      : Promise.resolve(null);
    return this.renderer;
  }

  private async run() {
    if (this.running) return;
    this.running = true;
    const view = this.document.defaultView;
    while (this.queue.length) {
      const renderer = await this.load();
      if (!renderer || !view) {
        this.queue.length = 0;
        break;
      }
      await new Promise((resolve) => view.requestAnimationFrame(resolve));
      const until = view.performance.now() + BATCH_MS;
      // The latest asked for first: that is what is on screen now.
      while (this.queue.length && view.performance.now() < until) {
        const job = this.queue.pop()!;
        try {
          job.picture.set(renderer.draw(job.spec, job.framing));
        } catch {
          // Leave the flat portrait showing; a lost context gets a new renderer below.
          if (renderer.lost) {
            this.queue.push(job);
            this.renew(renderer);
            break;
          }
        }
      }
    }
    this.running = false;
  }

  /**
   * The browser took the renderer's GL context (iOS drops the oldest one when a page holds
   * too many): drop it and draw the rest with a new one, a few times at most.
   */
  private renew(renderer: AvatarRenderer) {
    try {
      renderer.dispose();
    } catch {
      // Already gone with its context.
    }
    if (++this.renewals > RENEWALS) {
      this.renderer = Promise.resolve(null);
      return;
    }
    this.renderer = undefined;
  }
}
