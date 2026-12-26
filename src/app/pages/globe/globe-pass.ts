import { Component, computed, inject, input } from '@angular/core';
import { LocaleService } from '../../core/locale';
import type { HopPlay } from './globe-game';
import { stampsLeft } from './globe-game';
import { globeText } from './globe-messages';
import { COUNTRIES, say } from './globe-names';
import { LandArt } from './globe-shape';

/** A trip from country to country: where it goes, and the pass with a square for every stamp. */
@Component({
  selector: 'app-globe-pass',
  imports: [LandArt],
  template: `
    <span class="picture"><svg [appLand]="play().task.to" /></span>
    <div class="words">
      <p>
        <small>{{ t('goalIs') }}</small
        ><strong>{{ name() }}</strong>
      </p>
      <p class="pass">
        <span class="sr-only">{{ left() }}</span>
        @for (stamp of stamps(); track $index) {
          <span class="stamp" [class.used]="stamp" aria-hidden="true">
            @if (stamp) {
              <svg [appLand]="stamp" />
            }
          </span>
        }
      </p>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 14px;
      box-sizing: border-box;
      min-width: 0;
      padding: 6px 14px 6px 8px;
      border-radius: 18px;
      background: var(--paper);
      box-shadow:
        inset 0 0 0 3px #f0c34e,
        var(--shadow-rest);
    }
    .picture {
      display: grid;
      flex: none;
      height: 100%;
      box-sizing: border-box;
      aspect-ratio: 1.12;
      padding: 7px;
      border-radius: 13px;
      background: #d5effb;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      min-height: 0;
    }
    .words {
      display: flex;
      flex: 1 1 auto;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 18px;
      min-width: 0;
    }
    p {
      display: grid;
      margin: 0;
    }
    small {
      color: #7a4a00;
      font-size: 14px;
      font-weight: 600;
    }
    strong {
      font-size: 27px;
      line-height: 1.1;
    }
    .pass {
      display: flex;
      gap: 5px;
      padding: 5px;
      border-radius: 9px;
      background: #7c2f46;
    }
    .stamp {
      width: 38px;
      height: 38px;
      box-sizing: border-box;
      padding: 4px;
      border: 2px dashed #b98a95;
      border-radius: 6px;
      background: #fff8ea;
    }
    .used {
      border: 2px solid #2f8a4a;
      background: #dff3e2;
    }
    @media (max-width: 520px), (max-height: 520px) {
      :host {
        gap: 9px;
        padding: 5px 8px 5px 5px;
      }
      .words {
        gap: 3px 10px;
      }
      small {
        font-size: 13px;
      }
      strong {
        font-size: 19px;
      }
      .pass {
        gap: 3px;
        padding: 3px;
      }
      .stamp {
        width: 27px;
        height: 27px;
        padding: 2px;
      }
    }
    /* Beside the globe: a narrow, high card. */
    @media (orientation: landscape) {
      :host(.cards) {
        flex-direction: column;
        justify-content: center;
        gap: 6px;
        padding: 8px;
        text-align: center;
      }
      :host(.cards) .picture {
        flex: 0 1 max(96px, 15dvh);
        min-height: 0;
        height: auto;
      }
      :host(.cards) .words {
        flex: none;
        flex-direction: column;
      }
    }
  `,
})
export class GlobePass {
  private readonly i = inject(LocaleService);
  readonly play = input.required<HopPlay>();
  protected readonly name = computed(() =>
    say(COUNTRIES[this.play().task.to].name, this.i.locale()),
  );
  protected readonly left = computed(() => this.t('stampsLeft', { n: stampsLeft(this.play()) }));
  /** A stamp for every country so far, and the squares that are free. */
  protected readonly stamps = computed(() => {
    const { path, task } = this.play();
    return Array.from({ length: task.stamps }, (_, n) => path[n + 1] ?? null);
  });
  protected t(key: Parameters<typeof globeText>[1], values: Record<string, string | number> = {}) {
    return globeText(this.i.locale(), key, values);
  }
}
