import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { TOTAL_STAGES } from './agent-levels';

const KEY = 'feenland.agent.v1';

export interface AgentRecord {
  readonly version: 1;
  /** Most points per level. A level that is in here has given its gadget. */
  readonly best: Readonly<Record<string, number>>;
}
const LEVEL_IDS = Array.from({ length: TOTAL_STAGES }, (_, n) => `agent-${n + 1}`);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function parseAgent(value: unknown): AgentRecord {
  const best = isRecord(value) && value['version'] === 1 ? value['best'] : null;
  return {
    version: 1,
    best: Object.fromEntries(
      Object.entries(isRecord(best) ? best : {}).filter(
        (entry): entry is [string, number] =>
          LEVEL_IDS.includes(entry[0]) &&
          Number.isInteger(entry[1]) &&
          (entry[1] as number) >= 0 &&
          (entry[1] as number) < 1e6,
      ),
    ),
  };
}

/** What the game keeps between visits: the best round of every level, and so the gadgets in the case. */
@Service()
export class AgentScores {
  private readonly state = saved(KEY, parseAgent);
  readonly best = computed(() => this.state().best);
  /** The gadgets won, by the number of their level. */
  readonly found = computed(() => LEVEL_IDS.flatMap((id, n) => (id in this.best() ? [n + 1] : [])));
  readonly saveFailed = this.state.saveFailed;

  finish(position: number, score: number): { best: boolean; first: boolean } {
    const levelId = LEVEL_IDS[position - 1]!;
    const { best } = this.state();
    const first = !(levelId in best);
    const better = first || best[levelId]! < score;
    if (better) this.state.set({ version: 1, best: { ...best, [levelId]: score } });
    return { best: better, first };
  }
}
