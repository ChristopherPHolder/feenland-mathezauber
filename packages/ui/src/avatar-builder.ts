import { Component, computed, input, model, signal } from '@angular/core';
import { Avatar } from './avatar';
import {
  AVATAR_CREATURES,
  AVATAR_HATS,
  type AvatarCreature,
  type AvatarHat,
  type AvatarSpec,
} from './avatar/spec';
import { Icon } from './icon';

/** Every word the builder shows or speaks, already translated by the caller. */
export interface AvatarBuilderLabels {
  /** The big preview's name, e.g. "Your avatar". */
  readonly preview: string;
  /** The creature group's legend, e.g. "Who are you?". */
  readonly creature: string;
  readonly creatures: Readonly<Record<AvatarCreature, string>>;
  /** The body colour group's legend, e.g. "Colour". */
  readonly body: string;
  /** The accent colour group's legend, e.g. "Hair, mane and wings". */
  readonly accent: string;
  /** The hat group's legend, e.g. "Hat". */
  readonly hat: string;
  readonly hats: Readonly<Record<AvatarHat, string>>;
}

/** A colour swatch: its hex value and its name, read to screen readers. */
export interface AvatarColour {
  readonly hex: string;
  readonly label: string;
}

let nextBuilder = 0;

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Makes an avatar: a big live preview that cheers after every change, and four groups of
 * choices (creature, body colour, accent colour, hat), each a set of native radio buttons in a
 * fieldset, drawn as cards and swatches. The creature and hat cards preview the choice in the
 * current colours. It stacks on a phone and puts the preview beside the choices when its own
 * width allows, so it fits a page or a dialog alike. Being a size container it has no width of
 * its own content: put it where it gets a width (a block, or a stretched grid or flex item), not
 * in a shrink-to-fit box. Every word comes from `labels` and `colours`.
 */
@Component({
  selector: 'ui-avatar-builder',
  imports: [Avatar, Icon],
  template: `<div class="layout">
    <div class="preview">
      @for (change of [changes()]; track change) {
        <ui-avatar [spec]="spec()" [label]="labels().preview" [mood]="change ? 'cheer' : 'idle'" />
      }
    </div>
    <div class="choices">
      <fieldset>
        <legend>{{ labels().creature }}</legend>
        <div class="cards creatures">
          @for (option of creatureOptions(); track option.value) {
            <label class="card" [class.is-chosen]="option.chosen">
              <input
                type="radio"
                [name]="name + '-creature'"
                [value]="option.value"
                [checked]="option.chosen"
                (change)="choose({ creature: option.value })"
              />
              <ui-avatar [spec]="option.spec" />
              <span class="name">{{ labels().creatures[option.value] }}</span>
              <ui-icon kind="check" class="tick" />
            </label>
          }
        </div>
      </fieldset>
      <fieldset>
        <legend>{{ labels().body }}</legend>
        <div class="swatches">
          @for (colour of colours(); track colour.hex) {
            <label class="swatch" [class.is-chosen]="isBody(colour.hex)">
              <input
                type="radio"
                [name]="name + '-body'"
                [value]="colour.hex"
                [checked]="isBody(colour.hex)"
                (change)="choose({ body: colour.hex })"
              />
              <span class="paint" [style.background]="colour.hex"></span>
              <span class="sr-only">{{ colour.label }}</span>
              <ui-icon kind="check" class="tick" />
            </label>
          }
        </div>
      </fieldset>
      <fieldset>
        <legend>{{ labels().accent }}</legend>
        <div class="swatches">
          @for (colour of colours(); track colour.hex) {
            <label class="swatch" [class.is-chosen]="isAccent(colour.hex)">
              <input
                type="radio"
                [name]="name + '-accent'"
                [value]="colour.hex"
                [checked]="isAccent(colour.hex)"
                (change)="choose({ accent: colour.hex })"
              />
              <span class="paint" [style.background]="colour.hex"></span>
              <span class="sr-only">{{ colour.label }}</span>
              <ui-icon kind="check" class="tick" />
            </label>
          }
        </div>
      </fieldset>
      <fieldset>
        <legend>{{ labels().hat }}</legend>
        <div class="cards hats">
          @for (option of hatOptions(); track option.value) {
            <label class="card" [class.is-chosen]="option.chosen">
              <input
                type="radio"
                [name]="name + '-hat'"
                [value]="option.value"
                [checked]="option.chosen"
                (change)="choose({ hat: option.value })"
              />
              <ui-avatar [spec]="option.spec" />
              <span class="name">{{ labels().hats[option.value] }}</span>
              <ui-icon kind="check" class="tick" />
            </label>
          }
        </div>
      </fieldset>
    </div>
  </div>`,
  styles: `
    :host {
      display: block;
      container-type: inline-size;
      color: var(--ink);
    }
    .layout {
      display: grid;
      gap: var(--space-large);
    }
    .preview {
      justify-self: center;
      width: min(62cqi, 240px);
      overflow: hidden;
      border: 2px solid var(--paper);
      border-radius: var(--radius-panel);
      background: linear-gradient(var(--paper), var(--lagoon-ground));
      box-shadow: var(--shadow-panel);
    }
    .preview ui-avatar {
      width: 100%;
    }
    .choices {
      display: grid;
      gap: var(--space-roomy);
    }
    fieldset {
      min-width: 0;
      margin: 0;
      padding: 0;
      border: 0;
    }
    legend {
      padding: 0;
      margin-bottom: var(--space-small);
      font-size: 1.15rem;
      font-weight: 600;
      line-height: 1.3;
    }
    .cards {
      display: grid;
      gap: var(--space-small);
    }
    .creatures {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .hats {
      grid-template-columns: repeat(auto-fill, minmax(76px, 1fr));
    }
    .card,
    .swatch {
      position: relative;
      cursor: pointer;
    }
    .card {
      display: grid;
      justify-items: center;
      align-content: start;
      gap: var(--space-tiny);
      min-height: 44px;
      padding: var(--space-small) var(--space-tiny);
      border: 2px solid #c9d6e0;
      border-radius: var(--radius-surface);
      background: var(--paper);
      box-shadow: var(--shadow-rest);
    }
    .card ui-avatar {
      width: min(64px, 100%);
    }
    .hats ui-avatar {
      width: min(56px, 100%);
    }
    .name {
      font-size: 0.95rem;
      line-height: 1.25;
      text-align: center;
      overflow-wrap: break-word;
      hyphens: auto;
    }
    input {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      margin: 0;
      opacity: 0;
      cursor: pointer;
    }
    .card.is-chosen {
      border: 3px solid var(--pink);
      padding: calc(var(--space-small) - 1px) calc(var(--space-tiny) - 1px);
      background: var(--pink-ground);
    }
    .card:hover {
      border-color: var(--pink);
    }
    .card:has(input:focus-visible),
    .swatch:has(input:focus-visible) {
      outline: 3px solid var(--focus);
      outline-offset: 3px;
    }
    .tick {
      display: none;
      position: absolute;
      width: 24px;
      height: 24px;
      padding: 3px;
      border-radius: var(--radius-round);
      color: var(--paper);
      background: var(--pink);
      stroke-width: 3px;
      pointer-events: none;
    }
    .is-chosen .tick {
      display: block;
    }
    .card .tick {
      top: -8px;
      right: -8px;
    }
    .swatches {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-compact);
    }
    .swatch {
      display: grid;
      place-items: center;
      width: 48px;
      height: 48px;
      border-radius: var(--radius-round);
    }
    .paint {
      width: 100%;
      height: 100%;
      border: 2px solid color-mix(in srgb, var(--ink) 60%, transparent);
      border-radius: var(--radius-round);
    }
    .swatch.is-chosen .paint {
      box-shadow:
        0 0 0 3px var(--paper),
        0 0 0 6px var(--ink);
    }
    .swatch .tick {
      color: var(--ink);
      background: var(--paper);
      box-shadow: 0 1px 3px color-mix(in srgb, var(--ink) 35%, transparent);
    }
    @container (min-width: 380px) {
      .creatures {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
    }
    @container (min-width: 600px) {
      .layout {
        grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
        align-items: start;
      }
      .preview {
        width: 100%;
        max-width: 320px;
        position: sticky;
        top: var(--space-medium);
      }
    }
  `,
})
export class AvatarBuilder {
  readonly spec = model.required<AvatarSpec>();
  /** The swatches for both colour groups, in the order to show them. */
  readonly colours = input.required<readonly AvatarColour[]>();
  readonly labels = input.required<AvatarBuilderLabels>();

  protected readonly name = `ui-avatar-builder-${nextBuilder++}`;
  /** Counts the choices made, so the preview cheers again after each one. */
  protected readonly changes = signal(0);

  protected readonly creatureOptions = computed(() =>
    AVATAR_CREATURES.map((value) => ({
      value,
      chosen: this.spec().creature === value,
      spec: { ...this.spec(), creature: value },
    })),
  );
  protected readonly hatOptions = computed(() =>
    AVATAR_HATS.map((value) => ({
      value,
      chosen: this.spec().hat === value,
      spec: { ...this.spec(), hat: value },
    })),
  );

  protected isBody(hex: string): boolean {
    return same(this.spec().body, hex);
  }

  protected isAccent(hex: string): boolean {
    return same(this.spec().accent, hex);
  }

  protected choose(change: Partial<AvatarSpec>): void {
    this.spec.update((spec) => ({ ...spec, ...change }));
    this.changes.update((count) => count + 1);
  }
}
