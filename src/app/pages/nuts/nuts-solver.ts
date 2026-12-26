import { lay, letGo, lineUp, type NutPlay, touch } from './nuts-game';
import { type Part, type PartId, rollAll, turnings, type Way } from './nuts-machine';
import { watches } from './nuts-stages';

// Only for the specs: somebody who tries everything out, and knows every answer.

const WAYS: Readonly<Partial<Record<PartId, readonly Way[]>>> = {
  board: [-1, 1],
  switch: [-1, 1],
  cross: [-1],
};

/** Every way to turn as many boards as may be turned, so that the nut gets home. */
export function* repairs(play: NutPlay): Generator<NutPlay> {
  const { rows, turns } = play.task;
  for (const { places } of turnings(rows, play.parts, turns)) {
    const next = places.reduce((now, place) => touch(now, place, null).play, play);
    if (letGo(next).run.good) yield next;
  }
}
/** The only row of nuts in which each of them gets home. */
function ordered(play: NutPlay): NutPlay {
  const { rows, nuts, baskets } = play.task;
  const { rolls } = rollAll(rows, play.parts, nuts.length);
  return rolls.reduce<NutPlay>((now, { lands }) => lineUp(now, baskets[lands!]!), {
    ...play,
    nuts: [],
  });
}
/** Every number of nuts that gives the basket what it wants. */
export function* numbers(play: NutPlay): Generator<NutPlay> {
  for (const n of play.task.nuts.keys()) {
    const next = { ...play, nuts: play.task.nuts.slice(0, n + 1) };
    if (letGo(next).run.good) yield next;
  }
}
/**
 * Every way to build this machine so that it works, nut by nut: where one falls through, each part of
 * the tray is tried. A place that no nut comes by stays empty.
 */
export function* solutions(play: NutPlay): Generator<NutPlay> {
  const { run } = letGo(play);
  if (run.good) return yield play;
  const wrong = run.each.indexOf(false);
  const last = run.rolls[wrong]!.steps.at(-1)!;
  if (last.way !== null || last.owl) return;
  for (const id of Object.keys(WAYS) as PartId[])
    if (play.tray[id])
      for (const way of WAYS[id]!) yield* solutions(lay(play, last.place, { id, way } as Part));
}
/** Where the squirrel has to stand. */
export function answerOf(play: NutPlay): number {
  const { rows } = play.task;
  for (let spot = 0; spot <= rows; spot++) if (letGo({ ...play, spot }).run.good) return spot;
  throw new Error('No nut comes out there');
}
/** The machine as somebody would leave it who knows the answer. */
export function solved(play: NutPlay): NutPlay {
  const { kind } = play.task;
  if (watches(play.task)) return { ...play, spot: answerOf(play) };
  if (kind === 'order') return ordered(play);
  const [first] =
    kind === 'fix' ? repairs(play) : kind === 'many' ? numbers(play) : solutions(play);
  if (!first) throw new Error('This machine cannot work');
  return first;
}
