import { Component, computed, input } from '@angular/core';
import { ToyPicture } from '../../shared/toys/toy-picture';
import { PickyFace } from './picky-art';
import type { PickyMessageKey } from './picky-messages';
import type { Eaters, PickyTask } from './picky-stages';
import type { ThingId } from './picky-things';

/** What a plate in the desk is for: what was eaten, what was not, or whose it is. */
export type PlateKind = 'yum' | 'bah' | 'one' | 'both' | 'other' | 'third' | 'nobody';
export interface PlateThing {
  readonly id: ThingId;
  readonly name: string;
}

/** A plate for everybody who may have eaten something: it is called after a guest, or has a word. */
export interface PlateFor {
  readonly kind: PlateKind;
  readonly who: Eaters;
  readonly guest?: number;
  readonly words?: PickyMessageKey;
}
const ALONE: readonly PlateFor[] = [
  { kind: 'yum', who: 1, words: 'yumPlate' },
  { kind: 'bah', who: 0, words: 'bahPlate' },
];
const PAIR: readonly PlateFor[] = [
  { kind: 'one', who: 1, guest: 0 },
  { kind: 'both', who: 3, words: 'bothPlate' },
  { kind: 'other', who: 2, guest: 1 },
  { kind: 'nobody', who: 0, words: 'nobodyPlate' },
];
/** Three never share. */
const THREE: readonly PlateFor[] = [
  { kind: 'one', who: 1, guest: 0 },
  { kind: 'other', who: 2, guest: 1 },
  { kind: 'third', who: 4, guest: 2 },
  { kind: 'nobody', who: 0, words: 'nobodyPlate' },
];
export const platesFor = ({ rules }: PickyTask): readonly PlateFor[] =>
  [ALONE, PAIR, THREE][rules.length - 1]!;
/** What is said about a thing when there are several at the table. */
export const getsKey = (who: Eaters, guests: number): PickyMessageKey =>
  who === 3 ? 'gets3' : who ? 'gets1' : guests > 2 ? 'getsNone' : 'gets0';

/**
 * A plate in the desk with everything that landed on it, so that a child can compare. The picture
 * at its side says whose it is; whoever puts it on the page writes its label.
 */
@Component({
  selector: 'app-picky-plate',
  imports: [PickyFace, ToyPicture],
  template: `
    <span class="whose" aria-hidden="true">
      @switch (kind()) {
        @case ('yum') {
          <app-picky-face [look]="looks()[0]!" mouth="chew" />
        }
        @case ('bah') {
          <app-picky-face [look]="looks()[0]!" mouth="bah" />
        }
        @case ('one') {
          <app-picky-face [look]="looks()[0]!" />
        }
        @case ('other') {
          <app-picky-face [look]="looks()[1]!" />
        }
        @case ('third') {
          <app-picky-face [look]="looks()[2]!" />
        }
        @case ('both') {
          <app-picky-face class="pair" [look]="looks()[0]!" /><app-picky-face
            class="pair"
            [look]="looks()[1]!"
          />
        }
        @case ('nobody') {
          <svg viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="15" />
            <path d="M10 30L30 10" />
          </svg>
        }
      }
      <span class="name" [attr.data-text]="name()"></span>
    </span>
    <span class="pile" [class.words]="words()" [style.--s]="size()" aria-hidden="true">
      @for (thing of things(); track thing.id) {
        <span class="thing" [class.lit]="lit().includes(thing.id)">
          <app-toy-picture [toy]="thing.id" />
          @if (words()) {
            <span class="word" [attr.data-text]="thing.name"></span>
          }
        </span>
      }
    </span>
  `,
  styleUrl: './picky-plate.css',
  host: { '[attr.data-kind]': 'kind()' },
})
export class PickyPlate {
  readonly kind = input.required<PlateKind>();
  /** The monsters at the table, as numbers in `LOOKS`. */
  readonly looks = input.required<readonly number[]>();
  readonly name = input.required<string>();
  readonly things = input.required<readonly PlateThing[]>();
  readonly lit = input<readonly ThingId[]>([]);
  /** Here the words count, so they are to be read. */
  readonly words = input(false);
  /** As big as they can be: the best of one to six beside each other, always with room for four. */
  protected readonly size = computed(() => {
    const n = Math.max(4, this.things().length);
    const ways = [1, 2, 3, 4, 5, 6].map(
      (columns) => `min(100cqw / ${columns}, (100cqh - 28px) / ${Math.ceil(n / columns)})`,
    );
    return `min(64px, max(${ways.join(', ')}) - 3px)`;
  });
}
