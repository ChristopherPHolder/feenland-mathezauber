import { lay, letGo, type NutPlay } from './nuts-game';
import type { Part, PartId, Way } from './nuts-machine';
import { builds } from './nuts-stages';

// Only for the specs: somebody who tries everything out, and knows every answer.

const WAYS: Readonly<Record<PartId, readonly Way[]>> = {
  board: [-1, 1],
  switch: [-1, 1],
  cross: [-1],
};

/**
 * Every way to build this machine so that it works, nut by nut: where one falls through, each part of
 * the tray is tried. A place that no nut comes by stays empty.
 */
export function* solutions(play: NutPlay): Generator<NutPlay> {
  const { run } = letGo(play);
  if (run.good) return yield play;
  const wrong = run.each.indexOf(false);
  const last = run.rolls[wrong]!.steps.at(-1)!;
  if (last.way !== null) return;
  for (const id of Object.keys(WAYS) as PartId[])
    if (play.tray[id])
      for (const way of WAYS[id]) yield* solutions(lay(play, last.place, { id, way } as Part));
}
/** Where the squirrel has to stand. */
export function answerOf(play: NutPlay): number {
  const { rows } = play.task;
  for (let spot = 0; spot <= rows; spot++) if (letGo({ ...play, spot }).run.good) return spot;
  throw new Error('No nut comes out there');
}
/** The machine as somebody would leave it who knows the answer. */
export function solved(play: NutPlay): NutPlay {
  if (!builds(play.task)) return { ...play, spot: answerOf(play) };
  const [first] = solutions(play);
  if (!first) throw new Error('This machine cannot work');
  return first;
}
