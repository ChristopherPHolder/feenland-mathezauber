import { Component, computed, input } from '@angular/core';
import { bodyOf } from './xray-bodies';
import { XrayBody } from './xray-body';
import { boxOf, halfOf } from './xray-draw';
import { halfFor } from './xray-frame';
import { FILM } from './xray-looks';
import type { PartId, PatientId } from './xray-parts';

export interface Photo {
  readonly patient: PatientId;
  /** It shows this part from close by, and has its name. */
  readonly part?: PartId;
  readonly organs?: true;
  readonly box?: string;
}
const NEAR = '18 4 84 84';
/** The photo of every level, by its number. */
const PHOTOS: Readonly<Record<number, Photo>> = {
  1: { patient: 'dog' },
  2: { patient: 'cat' },
  3: { patient: 'child' },
  4: { patient: 'rabbit' },
  5: { patient: 'fish' },
  6: { patient: 'child', part: 'heart', organs: true, box: NEAR },
  7: { patient: 'elephant' },
  8: { patient: 'snake' },
  9: { patient: 'frog' },
  10: { patient: 'bat' },
  11: { patient: 'giraffe' },
  12: { patient: 'turtle' },
  13: { patient: 'parrot' },
  14: { patient: 'penguin' },
  15: { patient: 'child', part: 'smallGut', organs: true, box: '42 62 36 36' },
  16: { patient: 'child', part: 'shin', box: '38 84 30 30' },
  17: { patient: 'child', part: 'hand', box: '15 66 20 20' },
  18: { patient: 'child', part: 'lungs', organs: true, box: '41 38 38 38' },
  19: { patient: 'child', part: 'skull', box: '42 4 36 36' },
  20: { patient: 'child', part: 'brain', organs: true, box: '43 4 34 34' },
};
export const photoOf = (stage: number): Photo => PHOTOS[stage]!;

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
          [look]="photo()!.organs ? 'organs' : 'bones'"
          [lit]="lit()"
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
  readonly photo = input<Photo | null>(null);
  readonly lit = input<readonly PartId[]>([]);
  protected readonly film = FILM;
  protected readonly box = computed(() => this.photo()?.box ?? '-2 -2 124 124');
}

/** One bone alone, as large as it fits: for a card. */
@Component({
  selector: 'app-xray-bone',
  template: `
    <svg [attr.viewBox]="one().box" aria-hidden="true">
      <path [attr.d]="one().d" [attr.fill]="film.bone" />
      @if (one().holes) {
        <path [attr.d]="one().holes" [attr.fill]="film.dark" />
      }
    </svg>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      border-radius: 10px;
      background: ${FILM.dark};
    }
    svg {
      position: absolute;
      inset: 6%;
      width: 88%;
      height: 88%;
    }
  `,
})
export class XrayBone {
  readonly patient = input.required<PatientId>();
  readonly part = input.required<PartId>();
  protected readonly film = FILM;
  protected readonly one = computed(() => {
    const [patient, id] = [this.patient(), this.part()];
    const { d: whole, holes } = bodyOf(patient).bones.find((bone) => bone.id === id)!;
    const half = halfFor(patient, id);
    const d = half ? halfOf(whole, half) : whole;
    const { x, y, w, h } = boxOf(d);
    return { d, holes, box: [x - 1, y - 1, w + 2, h + 2].map((n) => n.toFixed(1)).join(' ') };
  });
}
