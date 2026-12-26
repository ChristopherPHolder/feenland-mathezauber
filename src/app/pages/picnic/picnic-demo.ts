import { Component, computed, inject, input } from '@angular/core';
import { FilmCaption, StackedFraction } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { Hero } from '../../core/players/hero';
import { demoFilm } from '../../shared/demo-film';
import { equalSizes, frac, Fraction, pieceSizes, TICKS } from './fractions';
import { PicnicDeal } from './picnic-deal';
import { AnimalFace } from '../../shared/animals/animal-face';
import { PicnicFood } from './picnic-food';
import { PicnicMeasure } from './picnic-measure';
import { FRIENDS } from './picnic-friends';
import { Food, Measure, MEASURES, roundFood } from './picnic-levels';
import { fractionWords, picnicText, PicnicMessageKey } from './picnic-messages';

/** What the film shows: the made-up example, never the share on screen. */
export type DemoCard =
  | { readonly kind: 'cut'; readonly food: Food; readonly parts: number }
  | {
      readonly kind: 'name';
      readonly food: Food;
      readonly share: Fraction;
      readonly others: readonly Fraction[];
    }
  | {
      readonly kind: 'compare';
      readonly food: Food;
      readonly left: Fraction;
      readonly right: Fraction;
    }
  | {
      readonly kind: 'deal';
      readonly total: number;
      readonly plates: number;
      readonly others: readonly number[];
      /** The other way round: one plate is full, how many berries are there in all? */
      readonly whole?: boolean;
    }
  /** What is left (`second` null) or two friends' pieces together. */
  | {
      readonly kind: 'parts';
      readonly food: Food;
      readonly first: Fraction;
      readonly second: Fraction | null;
      readonly share: Fraction;
      /** The second friend takes pieces instead of adding them. */
      readonly take?: boolean;
    }
  | {
      readonly kind: 'measure';
      readonly unit: Measure;
      readonly share: Fraction;
      readonly answer: number;
      readonly others: readonly number[];
    };

interface Step {
  readonly caption: PicnicMessageKey;
  readonly ms: number;
}

/** The film's steps, in order. */
export function demoSteps(card: DemoCard): readonly Step[] {
  const yum = { caption: 'demoYum', ms: 2200 } as const;
  switch (card.kind) {
    case 'cut':
      return [
        { caption: 'demoFriends', ms: 1300 },
        ...Array.from({ length: card.parts - 1 }, () => ({
          caption: 'demoTapCut' as const,
          ms: 1200,
        })),
        { caption: 'demoShare', ms: 1300 },
        yum,
      ];
    case 'name':
      return [{ caption: 'demoLook', ms: 1800 }, { caption: 'demoTapFraction', ms: 1600 }, yum];
    case 'compare':
      return [{ caption: 'demoBlankets', ms: 2000 }, { caption: 'demoTapBigger', ms: 1600 }, yum];
    case 'deal':
      if (card.whole)
        return [
          { caption: 'demoOnePlate', ms: 2200 },
          { caption: 'demoAllPlates', ms: 2400 },
          { caption: 'demoTapNumber', ms: 1600 },
          yum,
        ];
      return [
        ...Array.from({ length: card.total / card.plates + 1 }, () => ({
          caption: 'demoDeal' as const,
          ms: 1000,
        })),
        { caption: 'demoCount', ms: 1600 },
        { caption: 'demoTapFraction', ms: 1500 },
        yum,
      ];
    case 'parts':
      return [
        { caption: card.take ? 'demoTake' : card.second ? 'demoJoin' : 'demoRest', ms: 2400 },
        { caption: 'demoTapFraction', ms: 1600 },
        yum,
      ];
    case 'measure':
      return [{ caption: 'demoMeasure', ms: 2200 }, { caption: 'demoTapNumber', ms: 1600 }, yum];
  }
}

/**
 * A tiny "how to share" film in the picnic's own pieces with made-up numbers: friends sit down
 * and a finger slices a pie like a knife and taps Share, or taps a fraction, a blanket, or deals berries and
 * counts a plate. It plays once by itself and waits on the last picture; the button plays it
 * again or pauses it.
 */
@Component({
  selector: 'app-picnic-demo',
  imports: [FilmCaption, PicnicFood, AnimalFace, PicnicDeal, PicnicMeasure, StackedFraction],
  template: `
    <div class="film" [attr.data-kind]="card().kind" aria-hidden="true">
      @switch (card().kind) {
        @case ('cut') {
          <div class="faces">
            @for (friend of friends(); track $index) {
              <app-animal-face [kind]="friend" [class.munch]="yum()" />
            }
          </div>
          <app-picnic-food
            class="food"
            [class.strip]="!round()"
            [food]="food()"
            [sizes]="cutSizes()"
            [apart]="shared()"
          />
          <span class="pill share-pill" [class.lit]="caption() === 'demoShare'">{{
            t('shareButton')
          }}</span>
        }
        @case ('name') {
          <div class="row">
            <app-animal-face [kind]="friends()[0]" />
            <app-picnic-food
              class="food small"
              [food]="food()"
              [sizes]="nameSizes()"
              [shaded]="nameJam()"
            />
          </div>
          <div class="chips">
            @for (option of nameOptions(); track $index) {
              <span class="chip" [class.lit]="tapped() && $index === 0"
                ><ui-fraction [numerator]="option.n" [denominator]="option.d" label=""
              /></span>
            }
          </div>
        }
        @case ('parts') {
          <div class="row">
            @if (partsSecond().length && !takes()) {
              <app-animal-face [kind]="friends()[0]" />
            }
            <app-picnic-food
              class="food small"
              [food]="food()"
              [sizes]="partsSizes()"
              [shaded]="partsFirst()"
              [second]="partsSecond()"
              [gone]="partsGone()"
            />
            @if (partsSecond().length) {
              <app-animal-face [kind]="friends()[1]" />
            }
          </div>
          <div class="chips">
            @for (option of nameOptions(); track $index) {
              <span class="chip" [class.lit]="tapped() && $index === 0"
                ><ui-fraction [numerator]="option.n" [denominator]="option.d" label=""
              /></span>
            }
          </div>
        }
        @case ('measure') {
          @if (measure(); as measure) {
            <div class="row">
              <ui-fraction
                class="big"
                [numerator]="measure.share.n"
                [denominator]="measure.share.d"
                label=""
              />
              <app-picnic-measure
                class="food"
                [class.strip]="measure.unit === 'metre'"
                [unit]="measure.unit"
                [share]="measure.share"
              />
            </div>
            <div class="chips">
              @for (option of measure.options; track option) {
                <span class="chip" [class.lit]="tapped() && option === measure.answer"
                  >{{ option }} {{ measure.sign }}</span
                >
              }
            </div>
          }
        }
        @case ('compare') {
          <div class="blankets">
            @for (side of sides(); track $index) {
              <div class="blanket" [class.lit]="tapped() && side.big">
                <div class="faces mini">
                  @for (friend of side.friends; track $index) {
                    <app-animal-face [kind]="friend" />
                  }
                </div>
                <app-picnic-food
                  class="food small"
                  [food]="food()"
                  [sizes]="side.sizes"
                  [shaded]="side.jam"
                />
                <ui-fraction [numerator]="side.n" [denominator]="side.d" label="" />
              </div>
            }
          </div>
        }
        @case ('deal') {
          <app-picnic-deal
            [total]="dealTotal()"
            [dealt]="dealt()"
            [filled]="dealFilled()"
            [before]="Math.max(0, dealt() - 1)"
            [guests]="friends()"
            basketLabel=""
            [plateLabels]="[]"
          />
          <div class="chips">
            @for (option of dealOptions(); track option) {
              <span class="chip" [class.lit]="tapped() && option === dealAnswer()">{{
                option
              }}</span>
            }
          </div>
        }
      }
      @if (finger(); as finger) {
        <!-- A knife stroke starts afresh at every cut. -->
        @for (key of [step()]; track key) {
          <svg
            class="finger"
            viewBox="0 0 48 50"
            [class.swipe]="!!finger.from"
            [style.left.%]="finger.x"
            [style.top.%]="finger.y"
            [style.--from-x.%]="finger.from?.x"
            [style.--from-y.%]="finger.from?.y"
          >
            <path
              d="M15 25V7a4.5 4.5 0 0 1 9 0v13l9.5 2.2A5 5 0 0 1 37 27.6L35 40a9 9 0 0 1-9 7.5h-8.6a9 9 0 0 1-7.3-3.8L4 35.4a4 4 0 0 1 6-5.2l5 4.3z"
            />
          </svg>
        }
      }
      @if (yum()) {
        <span class="heart">♥</span>
      }
    </div>
    <div class="controls">
      <ol class="steps" aria-hidden="true">
        @for (n of numbers(); track n) {
          <li [class.on]="step() === n" [class.done]="step() > n">{{ n }}</li>
        }
      </ol>
      <button
        type="button"
        class="replay"
        [attr.aria-label]="t(playing() ? 'demoPause' : 'demoReplay')"
        [title]="t(playing() ? 'demoPause' : 'demoReplay')"
        (click)="toggle()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          @if (playing()) {
            <path d="M8 5v14M16 5v14" />
          } @else {
            <path d="M7 4v16l13-8z" />
          }
        </svg>
      </button>
    </div>
    <p class="caption" aria-hidden="true">
      <ui-film-caption [text]="t(caption())" [all]="captions()" />
    </p>
    <p class="sr-only">{{ t('demoSummary') }}</p>
  `,
  styleUrl: './picnic-demo.css',
})
export class PicnicDemo {
  private readonly i = inject(LocaleService);
  private readonly hero = inject(Hero).words;
  readonly card = input.required<DemoCard>();

  protected readonly Math = Math;
  protected readonly steps = computed(() => demoSteps(this.card()));
  private readonly film = demoFilm(() => this.steps().map((s) => s.ms));
  protected readonly step = this.film.step;
  protected readonly playing = this.film.playing;
  protected readonly numbers = computed(() =>
    this.steps()
      .map((_, index) => index)
      .slice(1),
  );
  protected readonly caption = computed(
    () => this.steps()[Math.min(this.step(), this.steps().length - 1)].caption,
  );
  /** Every caption, so the box can hold the tallest one and the page never moves. */
  protected readonly captions = computed(() => this.steps().map((step) => this.t(step.caption)));
  protected readonly yum = computed(() => this.caption() === 'demoYum');
  protected readonly tapped = computed(
    () =>
      this.yum() || ['demoTapFraction', 'demoTapBigger', 'demoTapNumber'].includes(this.caption()),
  );
  protected readonly food = computed<Food>(() => {
    const card = this.card();
    return card.kind === 'deal' || card.kind === 'measure' ? 'pie' : card.food;
  });
  protected readonly round = computed(() => roundFood(this.food()));
  protected readonly friends = computed(() => {
    const card = this.card();
    const count =
      card.kind === 'cut'
        ? card.parts
        : card.kind === 'deal'
          ? card.plates
          : card.kind === 'parts'
            ? 2
            : 1;
    return FRIENDS.slice(4, 4 + count);
  });

  // ---- Cutting
  private readonly cutsMade = computed(() => {
    const card = this.card();
    if (card.kind !== 'cut') return 0;
    return Math.max(0, Math.min(card.parts - 1, this.step()));
  });
  protected readonly cutSizes = computed(() => {
    const card = this.card();
    if (card.kind !== 'cut') return [1];
    const step = TICKS / card.parts;
    const cuts = Array.from({ length: this.cutsMade() }, (_, index) => (index + 1) * step);
    return pieceSizes(this.round() ? 'round' : 'strip', cuts).map((size) => size / TICKS);
  });
  protected readonly shared = computed(() => this.caption() === 'demoShare' || this.yum());

  // ---- Naming
  protected readonly nameSizes = computed(() => {
    const card = this.card();
    return card.kind === 'name' ? equalSizes(card.share.d) : [1];
  });
  protected readonly nameJam = computed(() => {
    const card = this.card();
    return card.kind === 'name' ? this.nameSizes().map((_, i) => i < card.share.n) : [];
  });
  protected readonly nameOptions = computed(() => {
    const card = this.card();
    if (card.kind === 'parts') return [card.share, card.first, frac(1, 2)];
    return card.kind === 'name' ? [card.share, ...card.others] : [];
  });

  // ---- What is left, and pieces together
  private readonly parts = computed(() => {
    const card = this.card();
    return card.kind === 'parts' ? card : null;
  });
  protected readonly partsSizes = computed(() => equalSizes(this.parts()?.share.d ?? 1));
  private readonly partsMine = computed(() =>
    this.partsSizes().map((_, i) => i < (this.parts()?.first.n ?? 0)),
  );
  protected readonly takes = computed(() => !!this.parts()?.take);
  protected readonly partsFirst = computed(() => (this.parts()?.second ? this.partsMine() : []));
  protected readonly partsGone = computed(() =>
    this.takes()
      ? this.partsMine().map((there) => !there)
      : this.parts()?.second
        ? []
        : this.partsMine(),
  );
  protected readonly partsSecond = computed(() => {
    const { first, second, share } = this.parts() ?? {};
    if (!first || !second || !share) return [];
    if (this.takes()) return this.partsSizes().map((_, i) => i >= share.n && i < first.n);
    return this.partsSizes().map((_, i) => i >= first.n && i < first.n + second.n);
  });

  // ---- A litre, an hour, a metre
  protected readonly measure = computed(() => {
    const card = this.card();
    if (card.kind !== 'measure') return null;
    const options = [card.answer, ...card.others].sort((a, b) => a - b);
    return { ...card, options, sign: MEASURES[card.unit].sign };
  });

  // ---- Comparing
  protected readonly sides = computed(() => {
    const card = this.card();
    if (card.kind !== 'compare') return [];
    return [card.left, card.right].map((f) => ({
      n: f.n,
      d: f.d,
      sizes: equalSizes(f.d),
      jam: equalSizes(f.d).map((_, i) => i < f.n),
      friends: f.n === 1 && card.left.d !== card.right.d ? FRIENDS.slice(0, f.d) : [],
      big: f.n / f.d >= Math.max(card.left.n / card.left.d, card.right.n / card.right.d),
    }));
  });

  // ---- Dealing
  protected readonly dealTotal = computed(() => {
    const card = this.card();
    return card.kind === 'deal' ? card.total : 0;
  });
  protected readonly dealt = computed(() => {
    const card = this.card();
    if (card.kind !== 'deal') return 0;
    if (card.whole) return card.total / card.plates;
    return Math.min(card.total / card.plates, this.step());
  });
  protected readonly dealAnswer = computed(() => {
    const card = this.card();
    return card.kind === 'deal' ? (card.whole ? card.total : card.total / card.plates) : 0;
  });
  /** Plates with berries: from the start only the first when the whole is asked. */
  protected readonly dealFilled = computed(() => {
    const card = this.card();
    return card.kind === 'deal' && card.whole && this.step() < 1 ? 1 : Infinity;
  });
  protected readonly dealOptions = computed(() => {
    const card = this.card();
    return card.kind === 'deal' ? [...card.others, this.dealAnswer()].sort((a, b) => a - b) : [];
  });

  /** Where the finger points, in percent of the film, and where a knife stroke starts. */
  protected readonly finger = computed<{
    x: number;
    y: number;
    from?: { x: number; y: number };
  } | null>(() => {
    const card = this.card();
    const caption = this.caption();
    if (card.kind === 'cut') {
      if (caption === 'demoTapCut') {
        const mark = (this.cutsMade() * TICKS) / card.parts / TICKS;
        // The finger slides like a knife: from the middle out to the rim, or down the bar.
        if (this.round()) {
          const angle = mark * Math.PI * 2 - Math.PI / 2;
          return {
            x: 46 + Math.cos(angle) * 26,
            y: 50 + Math.sin(angle) * 34,
            from: { x: 46, y: 50 },
          };
        }
        return { x: 14 + mark * 70, y: 64, from: { x: 14 + mark * 70, y: 36 } };
      }
      if (caption === 'demoShare') return { x: 70, y: 84 };
      return null;
    }
    if (card.kind === 'name' || card.kind === 'deal') {
      if (caption === 'demoTapFraction' || caption === 'demoTapNumber') {
        const options =
          card.kind === 'name' ? this.nameOptions().length : this.dealOptions().length;
        const at = card.kind === 'name' ? 0 : this.dealOptions().indexOf(this.dealAnswer());
        return { x: 50 + (at - (options - 1) / 2) * 22, y: 80 };
      }
      if (caption === 'demoCount') return { x: 30, y: 52 };
      if (caption === 'demoDeal' && this.step() > 0) return { x: 46, y: 6 };
      return null;
    }
    if (card.kind === 'parts') return caption === 'demoTapFraction' ? { x: 50 - 22, y: 80 } : null;
    if (card.kind === 'measure') {
      const at = this.measure()?.options.indexOf(card.answer) ?? 0;
      return caption === 'demoTapNumber' ? { x: 50 + (at - 1) * 26, y: 80 } : null;
    }
    if (caption === 'demoTapBigger') {
      const left = this.sides()[0]?.big;
      return { x: left ? 22 : 72, y: 60 };
    }
    return null;
  });

  protected t(key: PicnicMessageKey) {
    return picnicText(this.i.locale(), this.hero(), key);
  }

  protected words(f: Fraction) {
    return fractionWords(this.i.locale(), f);
  }

  protected toggle() {
    this.film.toggle();
  }
}
