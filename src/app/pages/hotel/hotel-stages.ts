import { type Random, shuffle } from '../../core/random';
import {
  EVERYWHERE,
  type LetterPlan,
  type LineKind,
  PLACES,
  SIDES,
  writeLetter,
} from './hotel-letters';
import type { ClaimRel } from './hotel-room';
import type { Letter } from './hotel-wishes';

export type FilmKind = 'put' | 'beside' | 'not' | 'about' | 'need' | 'all' | 'chat' | 'fix' | 'if';
export interface Stage {
  readonly stage: number;
  readonly film: FilmKind;
  readonly plans: (random: Random) => readonly LetterPlan[];
}

const plan = (lines: readonly LineKind[], rels: readonly ClaimRel[], more: Partial<LetterPlan> = {}): LetterPlan => ({ lines, rels, ...more }); // prettier-ignore
const stage = (film: FilmKind, plans: Stage['plans']): Omit<Stage, 'stage'> => ({ film, plans });
const LEFT_RIGHT: readonly ClaimRel[] = ['left', 'right'];
const ALL: readonly ClaimRel[] = [...EVERYWHERE, ...LEFT_RIGHT];

export const hotelStages: readonly Stage[] = [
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
    ]),
    plan(['chat', 'notThis', 'need', 'notThere', 'mind'], EVERYWHERE, { ordered: true }),
  ]),
].map((one, index) => ({ ...one, stage: index + 1 }));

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
