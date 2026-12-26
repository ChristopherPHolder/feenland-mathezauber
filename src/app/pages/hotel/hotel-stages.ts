import { stagesFrom } from '../../core/level-cards';
import type { MessageKey } from '../../core/messages';
import { type Random, shuffle } from '../../core/random';
import {
  EVERYWHERE,
  type LetterPlan,
  type LineKind,
  PLACES,
  SIDES,
  SOFA,
  writeLetter,
} from './hotel-letters';
import { hotelLevels } from './hotel-levels';
import type { ClaimRel } from './hotel-room';
import type { Letter } from './hotel-wishes';

export type FilmKind =
  | 'put'
  | 'beside'
  | 'sofa'
  | 'not'
  | 'neither'
  | 'about'
  | 'same'
  | 'need'
  | 'blot'
  | 'all'
  | 'chat'
  | 'fix'
  | 'swap'
  | 'if'
  | 'ps';
export interface Stage {
  /** The number of the level. It stays, wherever the level stands in the game. */
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
  readonly film: FilmKind;
  readonly plans: (random: Random) => readonly LetterPlan[];
}

const plan = (lines: readonly LineKind[], rels: readonly ClaimRel[], more: Partial<LetterPlan> = {}): LetterPlan => ({ lines, rels, ...more }); // prettier-ignore
type Rules = Omit<Stage, 'group' | 'example'>;
const stage = (film: FilmKind, plans: Stage['plans']): Omit<Rules, 'stage'> => ({ film, plans });
const LEFT_RIGHT: readonly ClaimRel[] = ['left', 'right'];
const ALL: readonly ClaimRel[] = [...EVERYWHERE, ...LEFT_RIGHT];

const ROUND_SOFA: readonly ClaimRel[] = [...SOFA, 'on'];

const STAGES: readonly Rules[] = [
  stage('put', () => [
    plan(['plain'], PLACES, { more: 2 }),
    plan(['plain'], PLACES, { more: 2 }),
    plan(['plain', 'plain'], PLACES, { more: 1 }),
    plan(['plain', 'plain'], PLACES, { more: 1 }),
    plan(['plain', 'plain'], PLACES, { more: 2 }),
  ]),
  stage('put', () => [
    plan(['color'], PLACES, { more: 1 }),
    plan(['color', 'plain'], PLACES, { more: 1 }),
    plan(['color', 'size'], PLACES),
    plan(['color', 'color'], PLACES),
  ]),
  stage('beside', () => [
    plan(['plain', 'plain'], SIDES, { more: 1 }),
    plan(['color', 'plain'], SIDES, { more: 1 }),
    plan(['color', 'size'], EVERYWHERE),
    plan(['plain', 'color', 'plain'], EVERYWHERE),
  ]),
  stage('beside', () => [
    plan(['plain', 'plain'], LEFT_RIGHT, { more: 1 }),
    plan(['notThere', 'plain'], LEFT_RIGHT, { more: 1 }),
    plan(['notThere', 'color'], ALL, { more: 1 }),
    plan(['notThere', 'color', 'plain'], ALL),
  ]),
  stage('not', () => [
    plan(['notThis', 'plain'], PLACES, { more: 1 }),
    plan(['notThis', 'notThere'], EVERYWHERE, { more: 1 }),
    plan(['notThis', 'notThis'], EVERYWHERE),
    plan(['notThis', 'notThere', 'away'], EVERYWHERE),
  ]),
  stage('about', () => [
    plan(['about', 'plain'], PLACES, { more: 1 }),
    plan(['about', 'about'], EVERYWHERE),
    plan(['pair', 'plain'], EVERYWHERE),
    plan(['about', 'pair'], EVERYWHERE),
  ]),
  stage('need', () => [
    plan(['need'], PLACES, { more: 3 }),
    plan(['need', 'need'], EVERYWHERE, { more: 2 }),
    plan(['need', 'mind'], EVERYWHERE, { more: 2 }),
    plan(['need', 'need', 'mind'], EVERYWHERE, { more: 1 }),
  ]),
  stage('all', () => [
    plan(['allKind', 'plain'], PLACES, { more: 1 }),
    plan(['empty', 'color'], PLACES, { more: 1 }),
    plan(['allColor'], PLACES, { more: 1 }),
    plan(['allKind', 'empty'], EVERYWHERE, { more: 1 }),
  ]),
  stage('chat', () => [
    plan(['chat', 'color', 'chat'], EVERYWHERE, { more: 1, ordered: true }),
    plan(['chat', 'rather', 'plain'], EVERYWHERE, { more: 1, ordered: true }),
    plan(['rather', 'chat', 'about'], EVERYWHERE, { ordered: true }),
    plan(['chat', 'rather', 'chat', 'need'], EVERYWHERE, { more: 1, ordered: true }),
  ]),
  stage('fix', () => [
    plan(['plain', 'plain', 'plain'], EVERYWHERE, { muddled: 1 }),
    plan(['plain', 'color', 'plain'], EVERYWHERE, { muddled: 1 }),
    plan(['about', 'plain', 'plain'], EVERYWHERE, { muddled: 1 }),
    plan(['pair', 'plain', 'plain'], ALL, { muddled: 1 }),
  ]),
  stage('if', () => [
    plan(['if'], PLACES, { more: 2 }),
    plan(['if', 'plain'], EVERYWHERE, { more: 1 }),
    plan(['if', 'color'], EVERYWHERE, { more: 1 }),
    plan(['if', 'notThis'], EVERYWHERE),
  ]),
  stage('fix', () => [
    plan(['plain', 'color', 'plain'], ALL, { muddled: 2 }),
    plan(['need', 'plain', 'notThis'], ALL, { muddled: 2 }),
    plan(['about', 'need', 'plain', 'plain'], ALL, { muddled: 2 }),
    plan(['pair', 'plain', 'need'], ALL, { muddled: 2 }),
  ]),
  stage('need', () => [
    plan(['mind', 'need', 'notThis'], EVERYWHERE, { more: 1 }),
    plan(['need', 'need', 'empty'], EVERYWHERE, { more: 1 }),
    plan(['mind', 'need', 'rather'], EVERYWHERE, { more: 1 }),
    plan(['need', 'need', 'mind', 'chat'], ALL, { more: 1 }),
  ]),
  stage('chat', (random) => [
    ...shuffle(random, [
      plan(['chat', 'rather', 'if', 'mind'], EVERYWHERE, { ordered: true }),
      plan(['allKind', 'need', 'empty'], EVERYWHERE, { more: 1 }),
      plan(['about', 'need', 'pair', 'plain'], ALL, { muddled: 2 }),
      plan(['neither', 'blot', 'there'], EVERYWHERE, { lying: 1 }),
      plan(['swap', 'move', 'need'], EVERYWHERE),
    ]).slice(0, 3),
    plan(['chat', 'notThis', 'need', 'notThere', 'mind'], EVERYWHERE, { ordered: true }),
  ]),
  // 15: in the same place as something else, which is there or comes there
  stage('same', () => [
    plan(['there'], PLACES, { lying: 1, more: 1 }),
    plan(['there', 'plain'], PLACES, { lying: 1, more: 1 }),
    plan(['plain', 'sameAs'], EVERYWHERE, { lying: 1, more: 1, ordered: true }),
    plan(['color', 'sameAs', 'there'], EVERYWHERE, { lying: 1 }),
  ]),
  // 16: a sofa has a back and a front
  stage('sofa', () => [
    plan(['plain', 'plain'], SOFA, { sofa: true, more: 1 }),
    plan(['plain', 'color'], ROUND_SOFA, { sofa: true, more: 1 }),
    plan(['notThere', 'plain'], ROUND_SOFA, { sofa: true, more: 1 }),
    plan(['notThere', 'color', 'plain'], [...ROUND_SOFA, ...SIDES], { sofa: true }),
  ]),
  // 17: three of a kind, and the letter says which ones are not meant
  stage('neither', () => [
    plan(['neither'], PLACES, { more: 1 }),
    plan(['neither', 'plain'], EVERYWHERE, { more: 1 }),
    plan(['neither', 'notThis'], EVERYWHERE, { more: 1 }),
    plan(['neither', 'neither'], EVERYWHERE),
  ]),
  // 18: a word is under a blot, and the next sentence says what it was
  stage('blot', () => [
    plan(['blot'], PLACES, { more: 2 }),
    plan(['blot', 'blot'], PLACES, { more: 1 }),
    plan(['blot', 'color'], EVERYWHERE, { more: 1 }),
    plan(['blot', 'need', 'blot'], EVERYWHERE, { more: 1 }),
  ]),
  // 19: everything is there, and changes places
  stage('swap', () => [
    plan(['swap'], EVERYWHERE, { lying: 1 }),
    plan(['move', 'stay'], EVERYWHERE, { lying: 1 }),
    plan(['swap', 'move'], EVERYWHERE, { lying: 1 }),
    plan(['swap', 'move', 'stay', 'plain'], EVERYWHERE),
  ]),
  // 20: the last line takes something back
  stage('ps', () => [
    plan(['plain', 'plain'], PLACES, { more: 1, ps: 'place' }),
    plan(['color', 'plain'], EVERYWHERE, { more: 1, ps: 'other' }),
    plan(['plain', 'about', 'plain'], EVERYWHERE, { ps: 'none' }),
    plan(['plain', 'color', 'need'], EVERYWHERE, { more: 1, ps: 'place' }),
  ]),
].map((one, index) => ({ ...one, stage: index + 1 }));

/** The levels in the order they are played. */
export const hotelStages = stagesFrom<Stage>(hotelLevels, STAGES);

export const hotelStage = (id: string | null | undefined): Stage | undefined =>
  hotelStages.find(({ stage: n }) => id === `hotel-${n}`);

/** The letters of a round. The last one is from the guest of the level. */
export function lettersOf({ stage: n, plans }: Stage, random: Random): readonly Letter[] {
  const some = plans(random);
  const others = shuffle(
    random,
    hotelStages.flatMap(({ stage: one }) => (one === n ? [] : [one])),
  );
  return some.map((one, k) => writeLetter(one, k === some.length - 1 ? n : others[k]!, random));
}
