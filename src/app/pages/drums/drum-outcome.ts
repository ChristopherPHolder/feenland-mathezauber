import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  afterNextRender,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocaleService } from '../../core/locale';
import { Icon } from '@feenland/ui';
import { LevelWinnings } from '../../shared/level-winnings';
import { BandExtra } from './drum-band';
import { DrumBandIcon, DrumBandStrip, extraName } from './drum-band-strip';
import { DrumChart } from './drum-chart';
import { patternName } from './drum-intro';
import { drumText, DrumMessageKey } from './drum-messages';
import { PatternPicture } from './drum-scores';
import { chartRows, DrumStage } from './drum-stages';

export interface DrumResult {
  readonly stars: 1 | 2 | 3;
  readonly points: number;
  readonly best: number;
  readonly newBest: boolean;
  readonly bestStreak: number;
  readonly onBeat: number;
  readonly timed: boolean;
  readonly firstTry: number;
  readonly questions: number;
  readonly picture: PatternPicture;
  readonly saveFailed: boolean;
  /** The band's extras: how many have joined, levels finished, and who joined with this round. */
  readonly band: {
    readonly joined: number;
    readonly finished: number;
    readonly fresh: readonly BandExtra[];
  };
}

/**
 * The finish card: the stars, the points, tiles for the best streak, on-beat hits and first
 * tries, the hundred chart the round lit (saved to the pattern gallery), and the forest band
 * with whoever joined it because of this round. The winnings open over it as it appears.
 */
@Component({
  selector: 'app-drum-outcome',
  imports: [RouterLink, Icon, DrumChart, DrumBandIcon, DrumBandStrip, LevelWinnings],
  templateUrl: './drum-outcome.html',
  styleUrl: './drum-outcome.css',
  host: { tabindex: '-1', '[attr.aria-label]': "t('done')" },
})
export class DrumOutcome {
  readonly result = input.required<DrumResult>();
  /** The level just played, for the winnings shown over the card. */
  readonly levelId = input.required<string>();
  readonly stage = input.required<DrumStage>();
  protected readonly rows = computed(() => chartRows(this.stage()));
  readonly next = input<readonly string[] | null>(null);
  readonly again = output();
  protected readonly i = inject(LocaleService);
  protected readonly slots = [1, 2, 3];
  protected readonly pattern = computed(() =>
    patternName(this.i, this.stage(), this.result().picture),
  );

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => host.focus({ preventScroll: true }));
  }

  protected name(extra: BandExtra) {
    return extraName(this.i.locale(), extra);
  }

  protected t(key: DrumMessageKey, values: Record<string, string | number> = {}) {
    return drumText(this.i.locale(), key, values);
  }
}
