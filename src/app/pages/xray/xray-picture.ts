import { Component, computed, input } from '@angular/core';
import { XrayBody } from './xray-body';
import { FILM } from './xray-looks';
import type { PatientId } from './xray-parts';

/** The patient of every photo in the collection, and whether it shows the organs. */
export const PHOTOS: readonly PatientId[] = ['dog', 'cat', 'child', 'rabbit', 'fish', 'child', 'elephant', 'snake', 'frog', 'bat', 'giraffe', 'turtle', 'parrot', 'penguin']; // prettier-ignore
export const HEART_PHOTO = 6;

/** A small picture: a patient for a card, or an X-ray photo for the collection. */
@Component({
  selector: 'app-xray-picture',
  imports: [XrayBody],
  template: `
    <svg [attr.viewBox]="box()" aria-hidden="true">
      @if (photo()) {
        <rect width="120" height="120" [attr.fill]="film.dark" />
        <g appXrayBody class="shadow" look="shape" [patient]="patient()" />
        <g
          appXrayBody
          class="inside"
          [look]="organs() ? 'organs' : 'bones'"
          [patient]="patient()"
        />
      } @else {
        <g appXrayBody [patient]="patient()" />
      }
    </svg>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      aspect-ratio: 1;
    }
    svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
    }
    .shadow {
      opacity: 0.3;
    }
  `,
})
export class XrayPicture {
  readonly patient = input.required<PatientId>();
  readonly photo = input(false);
  readonly organs = input(false);
  protected readonly film = FILM;
  protected readonly box = computed(() => (this.organs() ? '18 4 84 84' : '-2 -2 124 124'));
}
