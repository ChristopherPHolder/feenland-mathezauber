import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { TOTAL_STAGES } from './lake-levels';
import { type Rival, RIVALS } from './lake-mind';

const KEY = 'feenland.lake.v1';
const LEVEL_IDS = Array.from({ length: TOTAL_STAGES }, (_, n) => `lake-${n + 1}`);

export interface LakeRecord {
  readonly version: 1;
  /** Most points per level. */
  readonly best: Readonly<Record<string, number>>;
  /** Who has been beaten on which level: each one is a light in the night sky. */
  readonly lights: Readonly<Record<string, readonly Rival[]>>;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function parseLake(value: unknown): LakeRecord {
  const state = isRecord(value) && value['version'] === 1 ? value : {};
  const entries = (of: unknown) =>
    Object.entries(isRecord(of) ? of : {}).filter(([id]) => LEVEL_IDS.includes(id));
  return {
    version: 1,
    best: Object.fromEntries(
      entries(state['best']).filter(
        (entry): entry is [string, number] =>
          Number.isInteger(entry[1]) && (entry[1] as number) >= 0,
      ),
    ),
    lights: Object.fromEntries(
      entries(state['lights']).flatMap(([id, who]) => {
        const known = Array.isArray(who) ? RIVALS.filter((rival) => who.includes(rival)) : [];
        return known.length ? [[id, known] as const] : [];
      }),
    ),
  };
}

/** What the Lantern Lake remembers: best points per level, and who was beaten there. */
@Service()
export class LakeScores {
  private readonly state = saved(KEY, parseLake);
  readonly best = computed(() => this.state().best);
  readonly lights = computed(() => this.state().lights);
  readonly lit = computed(() =>
    Object.values(this.lights()).reduce((n, { length }) => n + length, 0),
  );
  readonly saveFailed = this.state.saveFailed;

  /** Records a finished match. `beaten` is the rival, if the child has won. */
  finish(levelId: string, score: number, beaten: Rival | null): { best: boolean; light: boolean } {
    const { best, lights } = this.state();
    const better = score > (best[levelId] ?? 0);
    const have = lights[levelId] ?? [];
    const light = beaten !== null && !have.includes(beaten);
    this.state.set({
      version: 1,
      best: better ? { ...best, [levelId]: score } : best,
      lights: light
        ? { ...lights, [levelId]: RIVALS.filter((one) => one === beaten || have.includes(one)) }
        : lights,
    });
    return { best: better, light };
  }
}
/** All the lights there are to win. */
export const ALL_LIGHTS = TOTAL_STAGES * RIVALS.length;
