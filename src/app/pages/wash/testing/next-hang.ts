import { isFull, lineOf, type Play } from '../wash-game';
import { easiestWay, kindOf } from '../wash-lines';

/**
 * For specs: a sock that is not where it ends up, and the line it goes to, or -1 when it has to
 * wait in the basket until there is room. Null when all hang.
 */
export function nextHang(play: Play): { readonly id: number; readonly to: number } | null {
  const way = easiestWay(play.lines, play.basket, play)!;
  // Every line of the plan gets a line of the garden: the one that becomes it, or a free one.
  const free = play.lines.flatMap((_, n) => (way.becomes[n] === null ? [n] : []));
  const home = way.plan.map((_, at) => {
    const line = way.becomes.indexOf(at);
    return line >= 0 ? line : free.shift()!;
  });
  const wants = way.plan.map((kinds) => [...kinds]);
  // A frozen sock takes its own place before another of its kind does.
  const lines = play.lines.map((line) => [...line].sort((a, b) => +!!b.ice - +!!a.ice));
  const loose = [...lines.flat(), ...play.basket].filter((sock) => {
    const at = home.indexOf(lineOf(play, sock.id));
    const kind = at < 0 ? -1 : wants[at]!.indexOf(kindOf(sock));
    if (kind >= 0) wants[at]!.splice(kind, 1);
    return kind < 0;
  });
  for (const sock of loose) {
    const at = wants.findIndex((kinds) => kinds.includes(kindOf(sock)));
    if (at >= 0 && !isFull(play, home[at]!)) return { id: sock.id, to: home[at]! };
  }
  const waits = loose.find((sock) => lineOf(play, sock.id) >= 0);
  return waits ? { id: waits.id, to: -1 } : null;
}
