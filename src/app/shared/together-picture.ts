import { Component } from '@angular/core';
import { DragonFace } from '@feenland/ui';
import { dragonById } from '../core/dragons/dragons';

/** Two dragons on one rope: the sign of the game for two. The size follows the font size. */
@Component({
  selector: 'app-together-picture',
  imports: [DragonFace],
  template: `<ui-dragon-face [colors]="left" /><i></i><ui-dragon-face [colors]="right" />`,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
    }
    i {
      width: 0.8em;
      height: 0.22em;
      border-radius: 0.1em;
      background: repeating-linear-gradient(90deg, #d9b679 0 0.2em, #b98f4f 0.2em 0.4em);
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class TogetherPicture {
  protected readonly left = dragonById('ember')!;
  protected readonly right = dragonById('splash')!;
}
