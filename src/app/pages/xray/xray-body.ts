import { Component, computed, input } from '@angular/core';
import { bodyOf } from './xray-bodies';
import { EDGE, FILM, LIT, ORGAN_COLOURS, WRONG } from './xray-looks';
import { type OrganId, type PartId, type PatientId } from './xray-parts';

export type BodyLook =
  /** As everybody sees it; only its shape; its bones; its organs over pale bones. */
  'outside' | 'shape' | 'bones' | 'organs';

/** A patient, on its own sheet of 120 by 120. */
@Component({
  selector: 'g[appXrayBody]',
  template: `
    @let body = parts();
    @switch (look()) {
      @case ('outside') {
        <svg:path [attr.d]="body.edge" class="edge" />
        @for (one of body.paints; track $index) {
          @if (one.line === 'own') {
            <svg:path [attr.d]="one.d" class="own" />
          }
          <svg:path [attr.d]="one.d" [attr.fill]="one.fill" />
        }
      }
      @case ('shape') {
        <svg:path [attr.d]="body.edge" class="shape" />
      }
      @default {
        @for (one of body.inside; track one.id) {
          <svg:g [class.pale]="one.pale" [class.lit]="one.lit" [class.wrong]="one.wrong">
            <svg:path [attr.d]="one.d" class="gap" />
            <svg:path [attr.d]="one.d" [attr.fill]="one.fill" />
            @if (one.holes) {
              <svg:path [attr.d]="one.holes" [attr.fill]="film" />
            }
          </svg:g>
        }
      }
    }
  `,
  styles: `
    .edge,
    .own {
      fill: ${EDGE};
      stroke: ${EDGE};
      stroke-linejoin: round;
      stroke-width: 2.2;
    }
    .own {
      stroke-width: 1.8;
    }
    .shape {
      fill: ${FILM.shade};
      stroke: ${FILM.shade};
      stroke-width: 2.2;
    }
    .gap {
      fill: ${FILM.dark};
      stroke: ${FILM.dark};
      stroke-width: 1;
    }
    .pale {
      opacity: 0.26;
    }
  `,
})
export class XrayBody {
  readonly patient = input.required<PatientId>();
  readonly look = input<BodyLook>('outside');
  readonly lit = input<readonly PartId[]>([]);
  readonly wrong = input<PartId | null>(null);
  /** Nose and mouth are only shown when something goes through them. */
  readonly face = input(false);
  protected readonly film = FILM.dark;

  protected readonly parts = computed(() => {
    const { outside, bones, organs } = bodyOf(this.patient());
    const look = this.look();
    const [lit, wrong] = [this.lit(), this.wrong()];
    const seen = look === 'organs' ? organs : [];
    return {
      edge: outside.flatMap(({ d, line }) => (line === undefined ? [d] : [])).join(''),
      paints: look === 'outside' ? outside : [],
      inside: [
        ...(look === 'bones' || look === 'organs' ? bones : []),
        ...seen.filter(({ id }) => this.face() || (id !== 'nose' && id !== 'mouth')),
      ].map((one) => {
        const organ = (organs as readonly unknown[]).includes(one);
        const is = { lit: lit.includes(one.id), wrong: one.id === wrong };
        const colour = organ ? ORGAN_COLOURS[one.id as OrganId] : FILM.bone;
        return {
          ...one,
          ...is,
          pale: look === 'organs' && !organ,
          fill: is.lit ? LIT : is.wrong ? WRONG : colour,
        };
      }),
    };
  });
}
