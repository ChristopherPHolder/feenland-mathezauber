import { Component, computed, inject, input, output } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { FigureArt, OrderPicture } from './globe-art';
import { legKm, reaches, type TourPlay, waits } from './globe-game';
import { globeText, goalText, subjectName } from './globe-messages';
import type { Goal, Landmark } from './globe-places';

/** What is wanted for the album: a picture and a word, or a riddle. */
@Component({
  selector: 'app-globe-order',
  imports: [OrderPicture],
  template: `
    <app-order-picture class="picture" [goal]="goal()" [secret]="secret()" />
    <p>
      <small>{{ wanted() }}</small
      ><strong [class.long]="text().length > 24">{{ text() }}</strong>
    </p>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 14px;
      box-sizing: border-box;
      min-width: 0;
      padding: 6px 16px 6px 8px;
      border-radius: 18px;
      background: var(--paper);
      box-shadow:
        inset 0 0 0 3px #f0c34e,
        var(--shadow-rest);
    }
    .picture {
      flex: none;
      height: 100%;
      box-sizing: border-box;
      aspect-ratio: 1.12;
      padding: 5px;
      border-radius: 13px;
      background: #d5effb;
    }
    p {
      display: grid;
      gap: 1px;
      flex: 1 1 auto;
      min-width: 0;
      margin: 0;
    }
    small {
      color: #7a4a00;
      font-size: 14px;
      font-weight: 600;
    }
    strong {
      font-size: 30px;
      line-height: 1.1;
      hyphens: auto;
      overflow-wrap: anywhere;
    }
    strong.long {
      font-size: 21px;
      line-height: 1.18;
    }
    @media (max-width: 520px), (max-height: 520px) {
      :host {
        gap: 10px;
        padding: 5px 10px 5px 5px;
      }
      small {
        font-size: 13px;
      }
      strong {
        font-size: 23px;
      }
      strong.long {
        font-size: 16px;
        line-height: 1.14;
      }
    }
    /* Beside the globe: a narrow, high card, so the words go below the picture. Not in the
       film, which keeps its own shape. */
    @media (orientation: landscape) {
      :host(.cards) {
        flex-direction: column;
        justify-content: center;
        gap: 3px;
        padding: 6px;
        text-align: center;
      }
      :host(.cards) .picture {
        flex: 0 1 max(120px, 22dvh);
        min-height: 0;
        height: auto;
      }
      :host(.cards) p {
        flex: none;
        width: 100%;
      }
    }
    @media (max-width: 520px) and (max-height: 640px), (max-height: 340px) {
      small {
        font-size: 12px;
      }
      strong {
        font-size: 19px;
      }
      strong.long {
        font-size: 14px;
      }
    }
  `,
})
export class GlobeOrder {
  private readonly i = inject(LocaleService);
  readonly goal = input.required<Goal>();
  /** Somebody has got lost: who that is, is the first question. */
  readonly secret = input(false);
  protected readonly text = computed(() => {
    const locale = this.i.locale();
    return this.secret() ? globeText(locale, 'whoLost') : goalText(locale, this.goal());
  });
  protected readonly wanted = computed(() => globeText(this.i.locale(), 'wanted'));
}

/** The stops of a tour with their distances from here, and what is left in the tank. */
@Component({
  selector: 'app-globe-stops',
  imports: [FigureArt],
  template: `
    @let left = play().gas;
    <p class="gas" [class.low]="share() < 0.35">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2q7 9 7 14a7 7 0 0 1-14 0q0-5 7-14z" />
      </svg>
      <span class="bar" aria-hidden="true"
        ><i [style.inline-size.%]="share() * 100"></i>
        @if (!locked()) {
          @for (stop of stops(); track stop.at) {
            @if (!stop.done && stop.mark <= 1) {
              <b [style.inset-inline-start.%]="stop.mark * 100"></b>
            }
          }
        }
      </span>
      <span>{{ t('gas', { n: format(left) }) }}</span>
    </p>
    <ul
      [attr.aria-label]="t('stops')"
      [class.many]="stops().length > 3"
      [style.--stops]="stops().length"
    >
      @for (stop of stops(); track stop.at) {
        <li>
          <button
            type="button"
            [class.done]="stop.done"
            [class.far]="stop.far"
            [disabled]="locked() || stop.done"
            [attr.aria-label]="stop.label"
            (click)="chosen.emit(stop.at)"
          >
            <svg [appFigure]="stop.at" />
            <span class="name">{{ stop.name }}</span
            >&ngsp;
            <span class="km">{{ stop.done ? '✓' : stop.km }}</span>
            @if (stop.parcel) {
              <span class="parcel" [class.waits]="stop.parcel === 'to'">
                <svg [appFigure]="'parcel'" />
              </span>
            }
          </button>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-rows: auto minmax(0, 1fr);
      gap: 8px;
      min-width: 0;
      min-height: 0;
    }
    .gas {
      display: flex;
      align-items: center;
      gap: 8px;
      height: 28px;
      margin: 0;
      padding: 0 12px 0 5px;
      border-radius: var(--radius-pill);
      background: #17365c;
      color: #fff;
      font-size: 16px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .gas svg {
      flex: none;
      width: 20px;
      height: 20px;
      fill: #ffb52e;
    }
    .bar {
      position: relative;
      flex: 1 1 auto;
      height: 12px;
      border-radius: 6px;
      background: #41608a;
    }
    .bar i {
      position: absolute;
      inset: 0 auto 0 0;
      border-radius: 6px;
      background: #ffb52e;
    }
    /* So much a stop would take. */
    .bar b {
      position: absolute;
      inset-block: -3px;
      width: 3px;
      border-radius: 2px;
      background: #fff;
    }
    .low svg {
      fill: #ff8a6c;
    }
    .low .bar i {
      background: #ff8a6c;
    }
    ul {
      display: grid;
      grid-template-columns: repeat(var(--stops, 3), minmax(0, 1fr));
      gap: 8px;
      min-height: 0;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      min-width: 0;
      min-height: 0;
    }
    button {
      position: relative;
      display: grid;
      grid-template-rows: minmax(0, 1fr) auto auto;
      justify-items: center;
      min-width: 0;
      min-height: 0;
      padding: 4px 4px 5px;
      border: 0;
      border-radius: 14px;
      background: var(--paper);
      box-shadow: inset 0 0 0 3px #f0c34e;
      color: var(--ink);
      font: inherit;
      cursor: pointer;
    }
    button svg {
      width: 100%;
      height: 100%;
      min-height: 0;
    }
    /* White walls on white paper. */
    button > svg {
      filter: drop-shadow(0 0 1px #4d6280);
    }
    .name {
      max-width: 100%;
      font-size: 15px;
      font-weight: 700;
      line-height: 1.1;
      text-align: center;
      hyphens: auto;
      overflow-wrap: anywhere;
    }
    .km {
      font-size: 14px;
      font-variant-numeric: tabular-nums;
    }
    /* It lies there, or there somebody waits for it. */
    .parcel {
      position: absolute;
      top: 5px;
      right: 5px;
      width: 38px;
      height: 34px;
    }
    .parcel.waits {
      box-sizing: border-box;
      padding: 2px;
      border: 3px dashed #b4442f;
      border-radius: 9px;
      background: #fff;
    }
    .waits svg {
      filter: grayscale(1) opacity(0.45);
    }
    .far {
      background: #ece9e2;
      box-shadow: inset 0 0 0 3px #a79f8d;
    }
    .done {
      background: #dff3e2;
      box-shadow: inset 0 0 0 3px #2f8a4a;
      cursor: default;
    }
    button:focus-visible {
      outline: 4px solid var(--focus);
      outline-offset: 2px;
    }
    /* A wide window: one under the other, the words beside the picture. Not in the film, which keeps its own shape. */
    @media (orientation: landscape) and (min-height: 521px) {
      :host(.cards) ul {
        grid-template: repeat(var(--stops, 3), minmax(0, 1fr)) / minmax(0, 1fr);
      }
      :host(.cards) button {
        grid-template: 'picture name' 1fr 'picture km' 1fr / 84px minmax(0, 1fr);
        align-items: end;
        justify-items: start;
        padding: 5px 12px 5px 8px;
      }
      :host(.cards) button svg {
        grid-area: picture;
      }
      :host(.cards) .name {
        grid-area: name;
        font-size: 18px;
        text-align: start;
      }
      :host(.cards) .km {
        grid-area: km;
        align-self: start;
        font-size: 17px;
      }
    }
    @media (orientation: landscape) and (min-height: 521px) and (max-height: 640px) {
      :host(.cards) button {
        padding-block: 3px;
      }
      :host(.cards) .name {
        font-size: 15px;
      }
      :host(.cards) .km {
        font-size: 14px;
      }
    }
    @media (max-width: 520px), (max-height: 520px) {
      :host {
        gap: 5px;
      }
      ul {
        gap: 5px;
      }
      .gas {
        height: 24px;
        font-size: 14px;
      }
      .name {
        font-size: 13px;
      }
      .km {
        font-size: 13px;
      }
    }
    @media (max-width: 520px) and (max-height: 520px), (max-height: 340px) {
      .gas {
        height: 20px;
        font-size: 13px;
      }
      .name {
        font-size: 12px;
      }
      .km {
        font-size: 12px;
      }
    }
    @media (max-width: 520px) and (max-height: 520px), (max-height: 420px) {
      .many .parcel {
        width: 27px;
        height: 24px;
      }
      .many .waits {
        padding: 0;
        border-width: 2px;
        border-radius: 7px;
      }
    }
    /* Four on the smallest phone: the picture says it, and the label for a screen reader. */
    @media (max-width: 400px) and (max-height: 520px) {
      .many .name {
        display: none;
      }
    }
    /* The film has very small cards: a picture, how far, and the parcel. */
    :host(.is-tiny) {
      gap: 4px;
    }
    :host(.is-tiny) .gas {
      height: 20px;
      font-size: 13px;
    }
    :host(.is-tiny) ul {
      gap: 4px;
    }
    :host(.is-tiny) button {
      grid-template: 'picture .' minmax(0, 1fr) 'picture km' auto / 42px minmax(0, 1fr);
      padding: 3px 6px 4px;
    }
    :host(.is-tiny) button > svg {
      grid-area: picture;
      align-self: center;
      height: 34px;
    }
    :host(.is-tiny) .name {
      display: none;
    }
    :host(.is-tiny) .km {
      grid-area: km;
      justify-self: end;
      font-size: 13px;
      white-space: nowrap;
    }
    :host(.is-tiny) .parcel {
      top: 4px;
      right: 6px;
      width: 25px;
      height: 21px;
    }
    :host(.is-tiny) .parcel.waits {
      padding: 0;
      border-width: 2px;
      border-radius: 6px;
    }
  `,
})
export class GlobeStops {
  private readonly i = inject(LocaleService);
  readonly play = input.required<TourPlay>();
  readonly locked = input(false);
  readonly chosen = output<Landmark>();
  protected readonly share = computed(() => {
    const { gas, task } = this.play();
    return gas / task.gas;
  });
  protected readonly stops = computed(() => {
    const play = this.play();
    const locale = this.i.locale();
    return play.task.stops.map((at) => {
      const done = play.done.includes(at);
      const name = subjectName(locale, at);
      const km = legKm(play, at);
      const n = this.format(km);
      const { parcel } = play.task;
      const post =
        done || !parcel ? null : parcel.from === at ? 'from' : parcel.to === at ? 'to' : null;
      const says = post ? `. ${this.t(post === 'from' ? 'parcelFrom' : 'parcelTo')}` : '';
      return {
        at,
        done,
        name,
        parcel: post,
        far: !done && (!reaches(play, at) || waits(play, at)),
        km: this.t('km', { n }),
        mark: km / play.task.gas,
        label: done ? this.t('stopDone', { name }) : this.t('flyTo', { name, n }) + says,
      };
    });
  });
  protected format(km: number) {
    return this.i.format(Math.round(km / 100) * 100);
  }
  protected t(key: Parameters<typeof globeText>[1], values: Record<string, string | number> = {}) {
    return globeText(this.i.locale(), key, values);
  }
}
