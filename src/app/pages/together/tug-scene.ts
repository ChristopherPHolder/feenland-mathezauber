import { Component, input } from '@angular/core';
import { DragonFace } from '@feenland/ui';
import { SpriteFace } from '../../shared/sprite-face';
import type { TugFrame } from './tug-frame';

/**
 * The flat rope pull, for devices without WebGL and for the tests: the rope with its pennant
 * slides over the puddle, and the two dragons (or both dragons and Grumble) slide along.
 */
@Component({
  selector: 'app-tug-scene',
  imports: [DragonFace, SpriteFace],
  host: { 'aria-hidden': 'true' },
  template: `
    <span class="puddle"></span>
    <div
      class="line"
      [style.translate]="frame().rope * (frame().mode === 'team' ? 16 : 24) + '% 0'"
    >
      <span class="rope"><span class="flag"></span></span>
      <span class="end">
        <ui-dragon-face [colors]="frame().pullers[0].dragon" [form]="frame().pullers[0].form" />
        @if (frame().mode === 'team') {
          <ui-dragon-face [colors]="frame().pullers[1].dragon" [form]="frame().pullers[1].form" />
        }
      </span>
      <span class="end is-other">
        @if (frame().mode === 'team') {
          <app-sprite-face sprite="grumble" />
        } @else {
          <ui-dragon-face [colors]="frame().pullers[1].dragon" [form]="frame().pullers[1].form" />
        }
      </span>
    </div>
  `,
  styles: `
    :host {
      position: relative;
      display: grid;
      align-items: center;
      height: 100%;
      overflow: hidden;
      background: linear-gradient(transparent 52%, #93d487 52%);
    }
    .puddle {
      position: absolute;
      top: 62%;
      left: 50%;
      width: 24%;
      height: 12%;
      border-radius: 50%;
      background: #8a5f3c;
      translate: -50% 0;
    }
    .line {
      position: relative;
      display: flex;
      justify-content: space-between;
      align-items: center;
      width: 74%;
      margin: 0 auto;
      transition: translate 0.35s ease-out;
    }
    .rope {
      position: absolute;
      right: 8%;
      left: 8%;
      height: 8px;
      border-radius: 4px;
      background: repeating-linear-gradient(90deg, #f3dcae 0 12px, #d9b679 12px 24px);
    }
    .flag {
      position: absolute;
      left: 50%;
      width: 26px;
      height: 34px;
      background: #e8385f;
      clip-path: polygon(0 0, 100% 0, 50% 100%);
      translate: -50% 4px;
    }
    .end {
      position: relative;
      display: flex;
      font-size: clamp(30px, 6vw, 54px);
    }
    .end app-sprite-face {
      width: 2.2em;
    }
  `,
})
export class TugScene {
  readonly frame = input.required<TugFrame>();
}
