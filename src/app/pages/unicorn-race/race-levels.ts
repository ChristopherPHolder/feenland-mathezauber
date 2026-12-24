import type { Level, Translate } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The levels as the menu knows them. This file is part of the start download, so nothing that
// makes puzzles belongs here.

export type RaceSkill =
  | 'bonds10'
  | 'plus10'
  | 'minus10'
  | 'plusMinus20'
  | 'crossTen'
  | 'doubles'
  | 'plusMinus100'
  | 'twoDigit'
  | 'twoDigitCarry'
  | 'easyTimes'
  | 'times34'
  | 'times6789'
  | 'missingFactor'
  | 'missingAddend'
  | 'hardTimes'
  | 'halves'
  | 'shareEasy'
  | 'shareHard'
  | 'mixed'
  | 'bigTimes'
  | 'bigMix'
  | 'grandMix';
/** Five cups of three races each; every cup has its own scenery. */
export type RaceCup = 'meadow' | 'sky' | 'star' | 'castle' | 'rainbow';
/** A track: one piece of maths with its own name and scenery, run in six heats. */
export interface RaceTrack {
  readonly stage: RaceLevel;
  readonly cup: RaceCup;
  readonly skill: RaceSkill;
  readonly example: string;
  /** Track units at the middle heat; heats scale it. */
  readonly length: number;
  /**
   * Eases the rivals and the shadow's par for maths that is slower to answer than the rest of
   * its cup, so the race stays a coin flip at Normal. 1 when left out.
   */
  readonly ease?: number;
}
/** Track numbers are saved with results, so a track keeps its number when the list grows. */
export type RaceLevel =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17
  | 18
  | 19
  | 20
  | 21
  | 22;
/**
 * Every track in play order, easiest first, cup by cup. Tracks 1 to 15 are the original five
 * cups; 16 to 19 filled the gaps: bonds to ten, crossing ten, the big times tables and carrying;
 * 20 to 22 brought halving and sharing. Track numbers are saved, so a track keeps its number when
 * its maths changes.
 */
export const raceTracks: readonly RaceTrack[] = [
  { stage: 16, cup: 'meadow', skill: 'bonds10', example: '6 + ? = 10', length: 200 },
  { stage: 1, cup: 'meadow', skill: 'plus10', example: '3 + 4', length: 200 },
  { stage: 2, cup: 'meadow', skill: 'minus10', example: '9 − 4', length: 200 },
  { stage: 3, cup: 'meadow', skill: 'plusMinus20', example: '15 − 7', length: 210 },
  { stage: 4, cup: 'sky', skill: 'doubles', example: '7 + 7', length: 220 },
  { stage: 20, cup: 'sky', skill: 'halves', example: 'half of 18', length: 220 },
  { stage: 17, cup: 'sky', skill: 'crossTen', example: '8 + 5', length: 220 },
  { stage: 5, cup: 'sky', skill: 'plusMinus100', example: '48 + 30', length: 220 },
  { stage: 6, cup: 'sky', skill: 'twoDigit', example: '34 + 25', length: 220 },
  { stage: 7, cup: 'star', skill: 'easyTimes', example: '5 × 4', length: 200 },
  { stage: 8, cup: 'star', skill: 'times34', example: '4 × 6', length: 200 },
  { stage: 21, cup: 'star', skill: 'shareEasy', example: '35 ÷ 5', length: 200 },
  { stage: 9, cup: 'star', skill: 'missingFactor', example: '5 × ? = 20', length: 200 },
  { stage: 18, cup: 'star', skill: 'times6789', example: '7 × 8', length: 200 },
  { stage: 10, cup: 'castle', skill: 'missingAddend', example: '7 + ? = 12', length: 200 },
  // The hard tables to 9 × 9 with hidden factors are a little slower than the castle's sums.
  { stage: 11, cup: 'castle', skill: 'hardTimes', example: '7 × 8', length: 190, ease: 0.93 },
  { stage: 19, cup: 'castle', skill: 'twoDigitCarry', example: '37 + 25', length: 200 },
  // Sharing by 3 to 9 takes a child about a sixth longer than the castle's other sums.
  { stage: 22, cup: 'castle', skill: 'shareHard', example: '42 ÷ 6', length: 185, ease: 0.9 },
  { stage: 12, cup: 'castle', skill: 'mixed', example: '6 × 4', length: 200 },
  // The rainbow cup is the top of the race: every table to 10 × 10, carrying, sharing by every
  // row and filling up to a whole ten, so it is harder than the castle cup before it.
  { stage: 13, cup: 'rainbow', skill: 'bigTimes', example: '8 × 7', length: 210 },
  { stage: 14, cup: 'rainbow', skill: 'bigMix', example: '46 + ? = 80', length: 210 },
  { stage: 15, cup: 'rainbow', skill: 'grandMix', example: '63 ÷ 9', length: 220 },
];
/** Topic of each cup for the games hub. */
export const cupGroup: Readonly<Record<RaceCup, MessageKey>> = {
  meadow: 'raceGroupMeadow',
  sky: 'raceGroupSky',
  star: 'raceGroupStar',
  castle: 'raceGroupCastle',
  rainbow: 'raceGroupRainbow',
};
/** Every race is open from the start; stars only reward where you finish. */
export const raceLevelEntries: readonly Level[] = raceTracks.map((config) => ({
  id: `unicorn-race-${config.stage}`,
  example: (t: Translate) =>
    raceSumText(config.example, (n) => t('raceHalfOf', { n }), t('divide')),
  title: `race${config.stage}` as MessageKey,
  description: `race${config.stage}Help` as MessageKey,
  skills: ['fluency', config.skill],
  format: 'unicorn-race',
  group: cupGroup[config.cup],
}));
/** Halves are written in words, so the screen shows them in the child's language. */
const HALF_OF = /^half of (\d+)/;
/**
 * The question or example as shown: `half of 18` becomes `halfOf('18')`, and ÷ becomes the
 * division sign the child's school writes (German and French use `:`).
 */
export function raceSumText(text: string, halfOf: (n: string) => string, divide = '÷'): string {
  return text.replace(HALF_OF, (_, n: string) => halfOf(n)).replace('÷', divide);
}
