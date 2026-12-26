import { Component, computed, input } from '@angular/core';
import { bodyOf } from './xray-bodies';
import { halfOf } from './xray-draw';
import type { Gap, Half } from './xray-frame';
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
            @if (one.found) {
              <svg:path [attr.d]="one.found" [attr.fill]="found" />
            }
            @if (one.holes) {
              <svg:path [attr.d]="one.holes" [attr.fill]="film" />
            }
          </svg:g>
        }
        @if (missing(); as gap) {
          @if (gap.d) {
            <svg:path [attr.d]="gap.d" class="missing" />
          }
          <svg:g [attr.transform]="'translate(' + gap.at + ')'">
            <svg:circle class="asks" r="4.6" />
            <svg:path
              class="mark"
              d="M-1.500 -1.300A1.600 1.600 0 1 1 .6 .1Q0 .5 0 1.100M0 2.600V2.700"
            />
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
    .missing {
      fill: ${FILM.dark};
      stroke: ${LIT};
      stroke-width: 0.8;
      stroke-dasharray: 1.8 1.4;
    }
    .asks {
      fill: ${LIT};
    }
    .mark {
      fill: none;
      stroke: ${EDGE};
      stroke-width: 1.3;
      stroke-linecap: round;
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
  /** A bone is not there. */
  readonly gap = input<Gap | null>(null);
  /** Of what is lit only one of two. */
  readonly half = input<Half | null>(null);
  readonly behind = input(false);
  protected readonly film = FILM.dark;
  protected readonly found = LIT;

  protected readonly missing = computed(() => {
    const gap = this.gap();
    if (!gap) return null;
    const { d } = bodyOf(this.patient()).bones.find(({ id }) => id === gap.part)!;
    return { at: gap.at, d: gap.outline ? (gap.half ? halfOf(d, gap.half) : d) : null };
  });

  protected readonly parts = computed(() => {
    const body = bodyOf(this.patient());
    const { bones, organs } = body;
    const [look, behind] = [this.look(), this.behind()];
    const outside = (behind && body.back) || body.outside;
    const [gap, half] = [this.gap(), this.half()];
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
        const other = half === 'low' ? 'high' : 'low';
        const colour = organ ? ORGAN_COLOURS[one.id as OrganId] : FILM.bone;
        return {
          ...one,
          ...is,
          d: gap?.part === one.id ? (gap.half ? halfOf(one.d, other) : '') : one.d,
          // From behind nobody has eyes and teeth.
          holes: gap?.part === one.id || behind ? undefined : one.holes,
          found: is.lit && half ? halfOf(one.d, half) : null,
          pale: look === 'organs' && !organ,
          fill: is.lit && !half ? LIT : is.wrong ? WRONG : colour,
        };
      }),
    };
  });
}
