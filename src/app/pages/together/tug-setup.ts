import { computed, inject, Service } from '@angular/core';
import { type Dragon, DRAGONS, dragonById } from '../../core/dragons/dragons';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import type { SumKind } from '../../core/facts/quick-sums';
import { saved } from '../../core/saved';
import { type Seat, TUG_SUMS, type TugMode } from './tug';

/** Who sat where last time belongs to this device: the key is never sent to an account. */
const KEY = 'feenland.this-device.together.v1';

export interface SeatChoice {
  readonly dragon: string;
  readonly kind: SumKind;
}
export interface TogetherSetup {
  readonly mode: TugMode;
  readonly seats: readonly [SeatChoice, SeatChoice];
}

const FRESH: TogetherSetup = {
  mode: 'rivals',
  seats: [
    { dragon: 'ember', kind: 'add10' },
    { dragon: 'splash', kind: 'plusMinus20' },
  ],
};

export function parseSetup(value: unknown): TogetherSetup {
  const raw = value as { mode?: unknown; seats?: unknown } | null;
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.seats)) return FRESH;
  const seat = (index: Seat): SeatChoice => {
    const one = (raw.seats as unknown[])[index] as Partial<SeatChoice> | null | undefined;
    return {
      dragon: dragonById(one?.dragon)?.id ?? FRESH.seats[index].dragon,
      kind: TUG_SUMS.find(({ kind }) => kind === one?.kind)?.kind ?? FRESH.seats[index].kind,
    };
  };
  const seats = [seat(0), seat(1)] as const;
  return {
    mode: raw.mode === 'team' ? 'team' : 'rivals',
    // Two of the same dragon could not be told apart.
    seats: seats[0].dragon === seats[1].dragon ? FRESH.seats : seats,
  };
}

/** What the two children chose for Play together, kept for the next time on this device. */
@Service()
export class TogetherStore {
  private readonly hatchery = inject(HatcheryStore);
  private readonly state = saved(KEY, parseSetup);
  readonly setup = computed(() => this.state());

  /** The six day dragons lend a hand to everybody; a starlight one comes once it has hatched. */
  dragons(): readonly Dragon[] {
    const { hatched } = this.hatchery.hatchery();
    return DRAGONS.filter(({ id, starlight }) => !starlight || hatched.includes(id));
  }

  choose(mode: TugMode) {
    this.state.update((setup) => ({ ...setup, mode }));
  }

  /** The next or the last dragon that is not already at the other end of the rope. */
  turnDragon(seat: Seat, by: 1 | -1) {
    const other = this.setup().seats[seat === 0 ? 1 : 0].dragon;
    const free = this.dragons().filter(({ id }) => id !== other);
    const at = free.findIndex(({ id }) => id === this.setup().seats[seat].dragon);
    const next = free[(at + by + free.length) % free.length];
    this.change(seat, { dragon: next.id });
  }

  /** Easier or harder sums; the ends stay put. */
  turnSums(seat: Seat, by: 1 | -1) {
    const at = TUG_SUMS.findIndex(({ kind }) => kind === this.setup().seats[seat].kind);
    const next = TUG_SUMS[at + by];
    if (next) this.change(seat, { kind: next.kind });
  }

  private change(seat: Seat, change: Partial<SeatChoice>) {
    this.state.update((setup) => {
      const seats: [SeatChoice, SeatChoice] = [...setup.seats];
      seats[seat] = { ...seats[seat], ...change };
      return { ...setup, seats };
    });
  }
}
