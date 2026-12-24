import { Component, inject } from '@angular/core';
import { Loader } from '@feenland/ui';
import { LocaleService } from '../../core/locale';

/**
 * Lies over a 3D scene, in the game's colours, until its first picture is drawn, then fades
 * (`animate.leave="is-leaving"`). It also lies over the labels and handles a game puts on its
 * scene; `--scene-cover-layer` is its z-index for a page that stacks things differently.
 *
 * The star fades in from the first frame: a delay would fall into the moment the world is built,
 * when the page cannot start an animation, and leave the cover empty. Hidden from screen
 * readers: the game's own controls and text are there all along.
 */
@Component({
  selector: 'app-scene-cover',
  imports: [Loader],
  template: `<ui-loader [label]="i.t('loading')" />`,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      z-index: var(--scene-cover-layer, 20);
      display: grid;
      container-type: size;
      border-radius: inherit;
      background: var(--loader-ground, linear-gradient(var(--ground), var(--lagoon-ground)));
    }
    ui-loader {
      --loader-size: clamp(40px, 24cqmin, 120px);
      animation: cover-star 260ms ease-out both;
    }
    :host(.is-leaving) {
      pointer-events: none;
      animation: cover-leave 320ms ease-out both;
    }
    @keyframes cover-star {
      from {
        opacity: 0;
      }
    }
    @keyframes cover-leave {
      to {
        opacity: 0;
      }
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class SceneCover {
  protected readonly i = inject(LocaleService);
}
