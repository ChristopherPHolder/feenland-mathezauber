import type { Signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { Suitcase } from './suitcase';
import type { SuitcaseFrame } from './suitcase-frame';
import { suitcaseTranslations } from './suitcase-messages';
import { recordedRounds } from '../../testing/recorded-rounds';
import { SuitcaseScores } from './suitcase-scores';
import { thingName } from './suitcase-names';

const en = suitcaseTranslations.en;

interface Internals {
  round: Signal<{
    phase: string;
    list: readonly string[];
    places: readonly number[];
    packed: number;
    things: readonly { id: string }[];
    turns: readonly boolean[];
    score: number;
    streak: number;
    shown: string | null;
    target: number;
    left: readonly string[];
    byHeart: boolean;
    backwards: boolean;
    ways: readonly boolean[];
    pair: readonly string[];
    changed: boolean;
    longest: number;
  }>;
  others: Signal<readonly string[]>;
  order: Signal<readonly string[]>;
  frame: Signal<SuitcaseFrame>;
  stars: Signal<number>;
}
type Page = ComponentFixture<Suitcase>;
const inner = (page: Page) => page.componentInstance as unknown as Internals;
const el = (page: Page) => page.nativeElement as HTMLElement;
const round = (page: Page) => inner(page).round();
const text = (page: Page, selector: string) =>
  el(page).querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

function open(id: string): Page {
  TestBed.configureTestingModule({
    imports: [Suitcase],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const page = TestBed.createComponent(Suitcase);
  page.detectChanges();
  return page;
}

function wait(page: Page, ms: number) {
  for (let t = 0; t < ms; t += 100) {
    vi.advanceTimersByTime(100);
    page.detectChanges();
  }
}

function start(page: Page) {
  el(page).querySelector<HTMLButtonElement>('.start-dock button')!.click();
  page.detectChanges();
}

/** Taps a thing the way a finger does: through its button, if that is enabled. */
function tap(page: Page, id: string) {
  const { things, places } = round(page);
  // The buttons stand in shelf order; a shelf with gaps has none for an empty place.
  const place = places[things.findIndex((one) => one.id === id)];
  const at = places.filter((other) => other < place).length;
  el(page).querySelectorAll<HTMLButtonElement>('button.thing')[at].click();
  page.detectChanges();
}

/** Plays on until one of these phases, choosing whatever is free when it is the child's pick. */
function until(page: Page, ...phases: string[]) {
  for (let t = 0; t < 400; t++) {
    const now = round(page);
    if (phases.includes(now.phase)) return;
    if (now.phase === 'choose')
      tap(
        page,
        now.things.find((one) => !now.list.includes(one.id) && !now.left.includes(one.id))!.id,
      );
    wait(page, 100);
  }
  throw new Error(`Never got to ${phases.join()}; still in ${round(page).phase}`);
}

const pack = (page: Page) => {
  for (const id of inner(page).order().slice(round(page).packed)) tap(page, id);
};
const wrong = (page: Page) => {
  const due = inner(page).order()[round(page).packed];
  return round(page).things.find(
    (one) =>
      one.id !== due &&
      !inner(page)
        .frame()
        .things.find((other) => other.id === one.id)!.packed,
  )!.id;
};

describe('Pack My Suitcase', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('says the sentence, sneezes everything out and asks for it back', () => {
    const page = open('suitcase-1');
    start(page);
    until(page, 'add');
    wait(page, 900);
    const { shown, things } = round(page);
    expect(shown).not.toBeNull();
    const name = thingName('en', things.find((one) => one.id === shown) as never);
    expect(text(page, '.status')).toContain(name);
    expect(text(page, '.status')).toMatch(/^I’m packing my suitcase/);
    until(page, 'pack');
    expect(round(page).list).toHaveLength(1);
    expect(
      inner(page)
        .frame()
        .things.every((one) => !one.packed),
    ).toBe(true);
    expect(el(page).querySelectorAll('.slot')).toHaveLength(1);
    // The row of places must not give the list away.
    expect(el(page).querySelector('.slot-picture')).toBeNull();
  });

  it('grows the list by one a turn and pays for a trip packed by heart', () => {
    const rounds = recordedRounds();
    const page = open('suitcase-1');
    start(page);
    for (const length of [1, 2, 3, 4]) {
      until(page, 'pack');
      expect(round(page).list).toHaveLength(length);
      pack(page);
      expect(round(page).phase).toBe('close');
      wait(page, 200);
      until(page, 'add', 'leave');
    }
    until(page, 'done');
    expect(round(page).turns).toEqual([true, true, true, true]);
    expect(inner(page).stars()).toBe(3);
    expect(rounds()).toEqual([{ levelId: 'suitcase-1', stars: 3, correct: 4, mistakes: 0 }]);
    expect(el(page).querySelectorAll('.packing-list li')).toHaveLength(4);
    const scores = TestBed.inject(SuitcaseScores);
    expect(scores.stuck()[0]).toBe(true);
    expect(scores.longest()).toBe(4);
  });

  it('asks a question after a slip and shows the list again after a second one', () => {
    const page = open('suitcase-1');
    start(page);
    until(page, 'pack');
    pack(page);
    wait(page, 200);
    until(page, 'add');
    until(page, 'pack');
    tap(page, inner(page).order()[0]);
    tap(page, wrong(page));
    expect(round(page).packed).toBe(1);
    // It names the thing before, never the one that is due.
    const [before, due] = inner(page)
      .order()
      .map((id) => thingName('en', round(page).things.find((one) => one.id === id) as never));
    expect(text(page, '.status')).toContain(before);
    expect(text(page, '.status')).not.toContain(due);
    tap(page, wrong(page));
    expect(round(page).phase).toBe('peek');
    const seen: string[] = [];
    for (let t = 0; t < 60 && round(page).phase === 'peek'; t++) {
      const { shown } = round(page);
      if (shown && seen.at(-1) !== shown) {
        seen.push(shown);
        // A screen reader hears every thing by its place and name.
        const name = thingName('en', round(page).things.find((one) => one.id === shown) as never);
        expect(text(page, '.status')).toBe(`${seen.length}. ${name}`);
      }
      wait(page, 100);
    }
    expect(seen).toEqual(round(page).list);
    expect(round(page)).toMatchObject({ phase: 'pack', packed: 0 });
    pack(page);
    expect(round(page).turns).toEqual([true, false]);
  });

  it('waits with the first thing while the 3D scene is still hidden', () => {
    vi.stubGlobal('WebGL2RenderingContext', class {});
    const context = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue({} as unknown as ReturnType<HTMLCanvasElement['getContext']>);
    try {
      const page = open('suitcase-1');
      start(page);
      wait(page, 7900);
      expect(round(page)).toMatchObject({ phase: 'add', shown: null, list: [] });
      // The stage gives up waiting and shows the flat scene: now the trip begins.
      wait(page, 1000);
      expect(round(page).shown).not.toBeNull();
    } finally {
      context.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it('packs the last thing first on the way home', () => {
    const page = open('suitcase-6');
    start(page);
    until(page, 'pack');
    const { list } = round(page);
    expect(inner(page).order()).toEqual([...list].reverse());
    tap(page, list[0]);
    expect(round(page).packed).toBe(0);
    tap(page, list.at(-1)!);
    expect(round(page).packed).toBe(1);
    // The last place on the list is filled first.
    const slots = el(page).querySelectorAll('.slot');
    expect(slots[slots.length - 1].querySelector('.slot-picture')).not.toBeNull();
  });

  it('puts everything somewhere new on a trip where the sneeze shuffles', () => {
    const page = open('suitcase-3');
    start(page);
    until(page, 'sneeze');
    const before = round(page).places;
    until(page, 'pack');
    round(page).places.forEach((place, index) => expect(place).not.toBe(before[index]));
  });

  it('keeps the never-ending suitcase going until three tickets are used', () => {
    const page = open('suitcase-10');
    start(page);
    for (let turn = 1; turn <= 4; turn++) {
      until(page, 'pack');
      expect(round(page).list).toHaveLength(turn + 2);
      if (turn > 1) {
        el(page).querySelector<HTMLButtonElement>('.peek')!.click();
        page.detectChanges();
        until(page, 'pack');
      }
      pack(page);
      expect(el(page).querySelectorAll('.ticket.used')).toHaveLength(turn - 1);
      wait(page, 200);
      until(page, 'add', 'leave');
    }
    expect(round(page).phase).toBe('leave');
    until(page, 'done');
    expect(inner(page).stars()).toBe(1);
  });

  /** Packs this turn's list and waits for the next turn, or for the end of the trip. */
  const nextTurn = (page: Page) => {
    until(page, 'pack');
    pack(page);
    wait(page, 200);
    until(page, 'add', 'home', 'leave');
  };

  it('adds two things a turn on the night train', () => {
    const page = open('suitcase-11');
    start(page);
    for (const length of [2, 4, 6, 8]) {
      until(page, 'pack');
      expect(round(page).list).toHaveLength(length);
      nextTurn(page);
    }
    expect(round(page).phase).toBe('leave');
  });

  it('shows only after the sneeze which way round to pack', () => {
    const page = open('suitcase-12');
    start(page);
    for (let turn = 0; turn < 5; turn++) {
      until(page, 'sneeze');
      expect(el(page).querySelector('.sign')).toBeNull();
      until(page, 'pack');
      const { list, backwards } = round(page);
      expect(inner(page).order()).toEqual(backwards ? [...list].reverse() : list);
      expect(text(page, '.sign')).toBe(`1${list.length}`);
      // The packing starts at the marked number, and the arrow leads away from it.
      expect(text(page, '.sign .is-start')).toBe(backwards ? `${list.length}` : '1');
      expect(text(page, '.status')).toBe(backwards ? en.statusBack : en.statusPack);
      // Looking again does not turn the list round.
      if (turn === 1) {
        el(page).querySelector<HTMLButtonElement>('.peek')!.click();
        page.detectChanges();
        until(page, 'pack');
        expect(round(page).backwards).toBe(backwards);
      }
      nextTurn(page);
    }
    expect(new Set(round(page).ways).size).toBe(2);
    expect(round(page).phase).toBe('leave');
  });

  it('takes a thing off the list when it stays at home, and says so after a slip on it', () => {
    const page = open('suitcase-13');
    start(page);
    until(page, 'pack');
    const before = round(page).list;
    nextTurn(page);
    until(page, 'home');
    const [gone] = round(page).left;
    expect(before).toContain(gone);
    expect(round(page).shown).toBe(gone);
    expect(inner(page).frame().takenOut).toBe(true);
    expect(text(page, '.sign')).toBe(en.signHome);
    const name = thingName('en', round(page).things.find((one) => one.id === gone) as never);
    expect(text(page, '.status')).toBe(en.sayHome.replace('{thing}', name));
    // The child cannot bring it back either, and asking for it costs nothing.
    until(page, 'choose', 'pack');
    expect(round(page).phase).toBe('choose');
    tap(page, gone);
    expect(round(page)).toMatchObject({ phase: 'choose', byHeart: true });
    expect(text(page, '.status')).toBe(en.hintHome);
    until(page, 'pack');
    const { list } = round(page);
    expect(list).toHaveLength(5);
    expect(list).not.toContain(gone);
    // The rest keeps its order, with the new things behind it.
    expect(list.slice(0, 3)).toEqual(before.filter((id) => id !== gone));
    tap(page, gone);
    expect(text(page, '.status')).toBe(en.hintHome);
    nextTurn(page);
    expect(round(page).turns).toEqual([true, false]);
  });

  it('starts a whole new list every turn in the desert', () => {
    const page = open('suitcase-15');
    start(page);
    for (const length of [3, 4, 5, 6]) {
      until(page, 'pack');
      expect(round(page).list).toHaveLength(length);
      nextTurn(page);
      if (length < 6) {
        expect(round(page).list).toEqual([]);
        expect(
          inner(page)
            .frame()
            .things.every((one) => !one.packed),
        ).toBe(true);
        expect(text(page, '.sign')).toBe(en.signFresh);
        expect(text(page, '.status')).toBe(en.statusFresh);
      }
    }
    until(page, 'done');
    expect(inner(page).stars()).toBe(3);
  });

  /** Packs everything that was not on the list, last one first: any order will do. */
  const packOthers = (page: Page) => {
    until(page, 'pack');
    for (const id of [...inner(page).others()].reverse()) tap(page, id);
  };

  it('packs everything that was not in the case, and then the list hops in too', () => {
    localStorage.setItem('feenland.suitcase-pace.v1', 'relaxed');
    const page = open('suitcase-19');
    expect(text(page, 'app-game-header')).toContain('Level 6 of 20');
    start(page);
    for (const [known, others] of [
      [3, 2],
      [4, 3],
      [5, 3],
      [6, 4],
    ]) {
      expect(round(page).things).toHaveLength(known + others);
      // As many places as there are things to find, from the start of the turn, and no numbers.
      expect(el(page).querySelectorAll('.slot')).toHaveLength(others);
      expect(text(page, '.slot')).toBe('?');
      until(page, 'pack');
      expect(round(page).list).toHaveLength(known);
      expect(inner(page).others()).toHaveLength(others);
      expect(text(page, '.sign')).toBe(en.signOthers);
      expect(text(page, '.status')).toBe(en.statusOthers);
      packOthers(page);
      expect(round(page).phase).toBe('along');
      expect(text(page, '.status')).toBe(en.statusAlong);
      // The timer has stopped: the hop at the end costs the child nothing.
      expect(el(page).querySelector<HTMLElement>('ui-time-track')!.dataset['state']).toBe('won');
      const filled = () => el(page).querySelectorAll('.slot-picture').length;
      expect(filled()).toBe(others);
      until(page, 'close');
      expect(filled()).toBe(others);
      expect(
        inner(page)
          .frame()
          .things.every((one) => one.packed),
      ).toBe(true);
      wait(page, 200);
      until(page, 'add', 'leave');
    }
    until(page, 'done');
    expect(inner(page).stars()).toBe(3);
    // Knowing what was there is not saying a list by heart.
    expect(TestBed.inject(SuitcaseScores).longest()).toBe(0);
    expect(el(page).querySelectorAll('.packing-list li')).toHaveLength(10);
    expect(el(page).querySelectorAll('.tiles li')).toHaveLength(3);
    expect(TestBed.inject(SuitcaseScores).stuck()[18]).toBe(true);
  });

  it('says after a slip that this one was in the case, and never which one was not', () => {
    const page = open('suitcase-19');
    start(page);
    until(page, 'pack');
    const [first] = inner(page).others();
    tap(page, first);
    tap(page, round(page).list[1]);
    expect(round(page)).toMatchObject({ packed: 1, byHeart: false });
    expect(text(page, '.status')).toBe(en.hintOthers);
    tap(page, round(page).list[0]);
    // The list is shown again, and only the list.
    expect(round(page).phase).toBe('peek');
    const seen = new Set<string>();
    for (let t = 0; t < 80 && round(page).phase === 'peek'; t++) {
      const { shown } = round(page);
      if (shown) seen.add(shown);
      expect(el(page).querySelector('.slot.shown')).toBeNull();
      wait(page, 100);
    }
    expect([...seen]).toEqual(round(page).list);
    expect(round(page)).toMatchObject({ phase: 'pack', packed: 0 });
    packOthers(page);
    until(page, 'close');
    expect(round(page).turns).toEqual([false]);
  });

  it('lets two things change places before the sneeze and wants the new order', () => {
    const page = open('suitcase-20');
    expect(text(page, 'app-game-header')).toContain('Level 15 of 20');
    start(page);
    for (const length of [3, 4, 5, 6]) {
      until(page, 'swap');
      const before = round(page).list;
      expect(before).toHaveLength(length);
      const { pair } = round(page);
      const places = pair.map((id) => before.indexOf(id) + 1);
      const names = pair.map((id) =>
        thingName('en', round(page).things.find((one) => one.id === id) as never),
      );
      expect(text(page, '.status')).toBe(
        en.saySwap.replace('{one}', names[0]).replace('{other}', names[1]),
      );
      const sign = () =>
        [...el(page).querySelectorAll('.sign b')].map((one) => Number(one.textContent));
      expect(sign()).toEqual(places);
      expect(inner(page).frame().pair).toEqual(pair);
      expect(el(page).querySelectorAll('.slot.shown')).toHaveLength(2);
      for (let t = 0; t < 40 && !round(page).changed; t++) wait(page, 100);
      expect(sign()).toEqual(places);
      expect(inner(page).frame().pair).toEqual([...pair].reverse());
      until(page, 'pack');
      const after = round(page).list;
      expect(after[places[0] - 1]).toBe(pair[1]);
      expect(after[places[1] - 1]).toBe(pair[0]);
      expect(text(page, '.status')).toBe(en.statusSwapped);
      if (length === 4) {
        // A slip is asked back in the new order, and looking again shows that order.
        tap(page, wrong(page));
        expect(text(page, '.status')).toContain(en.hintFirstNow);
        el(page).querySelector<HTMLButtonElement>('.peek')!.click();
        page.detectChanges();
        until(page, 'pack');
        expect(round(page).list).toEqual(after);
      }
      nextTurn(page);
    }
    expect(round(page).turns).toEqual([true, false, true, true]);
    expect(round(page).longest).toBe(6);
  });

  it('counts a turn of two new things as one turn', () => {
    const page = open('suitcase-11');
    start(page);
    nextTurn(page);
    expect(text(page, '.turn-count')).toBe('Turn 2 of 4');
  });

  it('goes on to the trip after this one, whatever its number', () => {
    const page = open('suitcase-5');
    const links = [...el(page).querySelectorAll('a.ui-level')];
    expect(links).toHaveLength(20);
    expect(links.map((one) => one.textContent!.trim())).toEqual(
      Array.from({ length: 20 }, (_, index) => `${index + 1}`),
    );
    expect(links[5].getAttribute('href')).toBe('/adventure/suitcase-19');
    expect(el(page).querySelectorAll('.stickers li')).toHaveLength(20);
  });

  it('keeps the length on the way to the stars until it is packed by heart', () => {
    const page = open('suitcase-18');
    start(page);
    nextTurn(page);
    expect(round(page).target).toBe(4);
    for (const used of [1, 2, 3]) {
      until(page, 'pack');
      expect(round(page).list).toHaveLength(4);
      el(page).querySelector<HTMLButtonElement>('.peek')!.click();
      page.detectChanges();
      nextTurn(page);
      expect(el(page).querySelectorAll('.ticket.used')).toHaveLength(used);
    }
    expect(round(page).phase).toBe('leave');
  });

  it('turns golden after three by heart and loses it with a slip', () => {
    const page = open('suitcase-2');
    start(page);
    for (let turn = 0; turn < 3; turn++) {
      until(page, 'pack');
      pack(page);
      wait(page, 200);
      until(page, 'add');
    }
    expect(inner(page).frame().golden).toBe(true);
    expect(text(page, '.golden-chip')).toBe(en.golden);
    until(page, 'pack');
    tap(page, wrong(page));
    expect(inner(page).frame().golden).toBe(false);
  });

  it('sends the balloon off only while the child packs, and never ends the turn', () => {
    localStorage.setItem('feenland.suitcase-pace.v1', 'fast');
    const page = open('suitcase-2');
    start(page);
    expect(inner(page).frame().timer).toBeNull();
    until(page, 'pack');
    wait(page, 500);
    expect(inner(page).frame().timer).toBeGreaterThan(0.5);
    const track = () => el(page).querySelector<HTMLElement>('ui-time-track');
    expect(track()!.dataset['state']).toBe('running');
    wait(page, 12_000);
    expect(round(page).phase).toBe('pack');
    expect(track()!.dataset['state']).toBe('over');
    expect(el(page).querySelector('.balloon.is-off')).toBeTruthy();
    expect(text(page, '.status')).toBe(en.statusLate);
    pack(page);
    expect(round(page).turns).toEqual([true]);
    // Packed late: no bonus flies off, and the balloon is back for the next list.
    expect(track()).toBeNull();
    expect(el(page).querySelector('.balloon.is-off')).toBeNull();
  });

  it('sends the bonus off for a case packed in time, and shows no track without a balloon', () => {
    localStorage.setItem('feenland.suitcase-pace.v1', 'fast');
    const page = open('suitcase-2');
    start(page);
    until(page, 'pack');
    pack(page);
    const track = () => el(page).querySelector<HTMLElement>('ui-time-track');
    expect(track()!.dataset['state']).toBe('won');
    until(page, 'pack');
    expect(track()!.dataset['state']).toBe('running');
    track()!.querySelector<HTMLButtonElement>('.off')!.click();
    page.detectChanges();
    expect(track()).toBeNull();
    expect(el(page).querySelector('.balloon')).toBeNull();
  });

  it('waits for the help film', () => {
    const page = open('suitcase-1');
    start(page);
    wait(page, 900);
    const before = round(page);
    el(page).querySelector<HTMLButtonElement>('.help')!.click();
    page.detectChanges();
    wait(page, 9000);
    expect(round(page).list).toEqual(before.list);
    expect(round(page).phase).toBe(before.phase);
  });

  it('names every thing on the shelf for a screen reader and lets only free ones be tapped', () => {
    const page = open('suitcase-4');
    start(page);
    until(page, 'pack');
    const names = [...el(page).querySelectorAll('button.thing')].map((one) =>
      one.textContent!.trim(),
    );
    expect(new Set(names).size).toBe(8);
    const id = inner(page).order()[0];
    tap(page, id);
    const at = round(page).places[round(page).things.findIndex((one) => one.id === id)];
    expect(el(page).querySelectorAll<HTMLButtonElement>('button.thing')[at].disabled).toBe(true);
  });
});
