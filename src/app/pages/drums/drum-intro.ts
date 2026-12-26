import { Component, computed, inject, input, model, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { CollectionRow, Icon, LevelRow, PaceChooser } from '@feenland/ui';
import { OutsideBook } from '../../shared/outside-book';
import { EXTRA_IDS, extrasJoined, finishedLevels } from './drum-band';
import { DrumBandStrip } from './drum-band-strip';
import { DrumCalibration } from './drum-calibration';
import { DrumChart } from './drum-chart';
import { drumText, DrumMessageKey } from './drum-messages';
import { DrumDemo } from './drum-demo';
import { barSeconds } from './drum-patterns';
import { chartRows, DrumStage, drumStages } from './drum-stages';
import { DRUM_TEMPOS, DrumTempo } from './drum-levels';
import { DrumScores, PatternPicture } from './drum-scores';

const TEMPO_LABELS: Readonly<Record<DrumTempo, DrumMessageKey>> = {
  free: 'tempoFree',
  slow: 'tempoSlow',
  medium: 'tempoMedium',
  quick: 'tempoQuick',
};

/** The words for a saved pattern, like "Tens from 7"; a pattern with a twist has its level's name. */
export function patternName(i: LocaleService, stage: DrumStage, picture: PatternPicture) {
  const { twist } = stage.verses[0];
  if (twist && twist !== 'gaps') return i.t(`drums${stage.stage}` as MessageKey);
  const locale = i.locale();
  return drumText(locale, picture.step < 0 ? 'patternBackFrom' : 'patternFrom', {
    step: drumText(locale, `short${Math.abs(picture.step)}` as DrumMessageKey),
    start: i.format(picture.start),
  });
}

/**
 * The drums' start screen: the level strip, the story and today's pattern, the tempo cards
 * (free play first and the default), an optional tap-along to set the timing, the forest band's
 * extras the finished levels brought, and the pattern gallery of hundred charts lit so far.
 */
@Component({
  selector: 'app-drum-intro',
  imports: [
    OutsideBook,
    CollectionRow,
    LevelRow,
    RouterLink,
    Icon,
    PaceChooser,
    DrumDemo,
    DrumChart,
    DrumCalibration,
    DrumBandStrip,
  ],
  templateUrl: './drum-intro.html',
  styleUrl: './drum-intro.css',
})
export class DrumIntro {
  readonly stage = input.required<DrumStage>();
  readonly tempo = model.required<DrumTempo>();
  readonly start = output();
  protected readonly i = inject(LocaleService);
  protected readonly scores = inject(DrumScores);
  private readonly p = inject(ProgressService);
  /** Drums levels finished so far, and the band extras they brought. */
  protected readonly finished = computed(() => finishedLevels(this.p.progress().completed));
  protected readonly joined = computed(() => extrasJoined(this.finished()));
  protected readonly bandSize = EXTRA_IDS.length;
  protected readonly total = drumStages.length;
  protected readonly tempos = DRUM_TEMPOS;
  protected readonly levelLinks = drumStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `drums-${stage.stage}`],
  }));
  protected readonly levelId = computed(() => `drums-${this.stage().stage}`);
  protected readonly best = computed(() => this.scores.bestFor(this.levelId(), this.tempo()));
  protected readonly gallery = computed(() => {
    const pictures = this.scores.gallery();
    return drumStages
      .filter((stage) => pictures[`drums-${stage.stage}`])
      .map((stage) => {
        const picture = pictures[`drums-${stage.stage}`];
        return {
          id: `drums-${stage.stage}`,
          rows: chartRows(stage),
          first: stage.first ?? 1,
          unit: stage.unit ?? 1,
          picture,
          name: patternName(this.i, stage, picture),
        };
      });
  });

  protected readonly tempoOptions = computed(() =>
    this.tempos.map((option) => ({
      id: option.id,
      title: this.t(TEMPO_LABELS[option.id]),
      detail:
        option.id === 'free'
          ? undefined
          : this.t('tempoShort', {
              n: this.i.format(Math.round(barSeconds(option.id) * 10) / 10),
            }),
    })),
  );

  protected t(key: DrumMessageKey, values: Record<string, string | number> = {}) {
    return drumText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `drums${stage}` as MessageKey;
  }
}
