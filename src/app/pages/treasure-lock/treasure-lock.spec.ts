import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ProgressService } from '../../core/progress';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { GameMusic } from '../../shared/game-music';
import { lockTranslations } from './lock-messages';
import { bestPath, cast, LockPuzzle, spellText } from './lock-puzzles';
import { CAST_STEP } from './treasure-lock';
import { LockScores } from './lock-scores';
import { TreasureLock } from './treasure-lock';
import { recordedRounds } from '../../testing/recorded-rounds';
import { TREASURE_MUSIC } from './treasure-music';

/** Moves time on in quarter seconds, letting the page and its effects catch up at each step. */
function step(fixture: ComponentFixture<unknown>, ms: number) {
  for (let t = 0; t < ms; t += 250) {
    vi.advanceTimersByTime(Math.min(250, ms - t));
    fixture.detectChanges();
  }
}

const en = lockTranslations.en;

interface Internals {
  lock(): LockPuzzle;
  frame(): { lock: number; target: number; opened: boolean };
  round: WritableSignal<{
    locks: readonly LockPuzzle[];
    index: number;
    value: number;
    keys: readonly number[];
    encore: boolean;
    misses: number;
    stepByStep: boolean;
  }>;
}

/** Puts `lock` in every chest of the round, so a test knows each lock's way. */
function useLock(fixture: ComponentFixture<TreasureLock>, lock: LockPuzzle) {
  internals(fixture).round.update((round) => ({
    ...round,
    locks: round.locks.map(() => lock),
    value: lock.start,
  }));
  fixture.detectChanges();
}

function hops(fixture: ComponentFixture<TreasureLock>, ...spells: string[]) {
  for (const spell of spells) {
    spellButton(fixture, spell).click();
    fixture.detectChanges();
  }
}

function nextChest(fixture: ComponentFixture<TreasureLock>) {
  (fixture.nativeElement as HTMLElement)
    .querySelector<HTMLButtonElement>('.lock-actions .primary')!
    .click();
  fixture.detectChanges();
}

function setup(id: string) {
  TestBed.configureTestingModule({
    imports: [TreasureLock],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(TreasureLock);
  fixture.detectChanges();
  return fixture;
}

function start(fixture: ComponentFixture<TreasureLock>) {
  (fixture.nativeElement as HTMLElement)
    .querySelector<HTMLButtonElement>('.start-dock button')!
    .click();
  fixture.detectChanges();
}

function internals(fixture: ComponentFixture<TreasureLock>) {
  return fixture.componentInstance as unknown as Internals;
}

function spellButton(fixture: ComponentFixture<TreasureLock>, text: string) {
  return [
    ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.spell'),
  ].find((button) => button.textContent!.trim() === text)!;
}

function castButton(fixture: ComponentFixture<TreasureLock>) {
  return (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.cast');
}

/** Casts the plan on the scroll and lets Pip hop it to the end. */
function castPlan(fixture: ComponentFixture<TreasureLock>, length: number) {
  castButton(fixture)!.click();
  fixture.detectChanges();
  step(fixture, CAST_STEP * (length + 1) + 600);
}

/**
 * Walks the current lock's best way, one button press per hop. On a planning level the spells go
 * on the scroll and are cast in one go.
 */
function solve(fixture: ComponentFixture<TreasureLock>) {
  const lock = internals(fixture).lock();
  let value = lock.start;
  const path = bestPath(lock);
  for (const step of path) {
    const spell = lock.spells.find((candidate) => cast(value, candidate, lock.max) === step)!;
    spellButton(fixture, spellText(spell)).click();
    fixture.detectChanges();
    value = step;
  }
  if (castButton(fixture)) castPlan(fixture, path.length);
}

describe('the treasure lock game', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('teaches the trick, opens six chests in the fewest hops and records three stars', () => {
    const rounds = recordedRounds();
    const fixture = setup('treasure-lock-4');
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain(en.nines);
    expect(element.textContent).toContain('Level 6 of 20');
    expect(element.querySelectorAll('.ui-level').length).toBe(20);
    const warm = vi.spyOn(TestBed.inject(HatcheryStore), 'warm');
    const play = vi.spyOn(GameMusic.prototype, 'play');
    const intensity = vi.spyOn(GameMusic.prototype, 'intensity');
    const win = vi.spyOn(GameMusic.prototype, 'win');
    start(fixture);
    expect(play).toHaveBeenLastCalledWith(TREASURE_MUSIC, 1);
    expect(TestBed.inject(ProgressService).progress().explored).toContain('tens');
    expect([...element.querySelectorAll('.spell')].map((b) => b.textContent!.trim())).toEqual([
      '+10',
      '+1',
      '−1',
    ]);
    for (let chest = 0; chest < 6; chest++) {
      solve(fixture);
      expect(element.querySelector('.status')!.textContent).toContain('Three golden keys');
      element.querySelector<HTMLButtonElement>('.lock-actions .primary')!.click();
      fixture.detectChanges();
    }
    expect(element.querySelector('.outcome h2')!.textContent).toContain(en.perfectRound);
    expect(element.textContent).toContain('18 golden keys');
    expect(warm).toHaveBeenCalledExactlyOnceWith(15);
    // A fever of perfect chests and the big chest bring the whole band in; the end is a real
    // winner's fanfare with the crowd.
    expect(intensity).toHaveBeenCalledWith(2);
    expect(win).toHaveBeenCalledExactlyOnceWith(3);
    const progress = TestBed.inject(ProgressService).progress();
    expect(progress.stars?.['treasure-lock-4']).toBe(3);
    expect(progress.mastered).toContain('treasure-lock-4');
    expect(rounds()).toEqual([{ levelId: 'treasure-lock-4', stars: 3, correct: 6, mistakes: 0 }]);
    expect(TestBed.inject(LockScores).best()['treasure-lock-4']).toBeGreaterThan(0);
  });

  it('bounces Pip back off a thorn and still counts the hop', () => {
    const fixture = setup('treasure-lock-4');
    start(fixture);
    const lock: LockPuzzle = {
      start: 0,
      target: 19,
      max: 50,
      spells: internals(fixture).lock().spells,
      thorns: [10],
      gem: null,
      par: 5,
    };
    internals(fixture).round.update((round) => ({
      ...round,
      locks: [lock, ...round.locks.slice(1)],
    }));
    fixture.detectChanges();
    spellButton(fixture, '+10').click();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.status')!.textContent).toContain(en.thorn);
    vi.advanceTimersByTime(600);
    fixture.detectChanges();
    expect(internals(fixture).round().value).toBe(0);
    expect(element.querySelector('.hop-meter .sr-only')!.textContent).toBe('1');
  });

  it('collects the gem on the way and greys out hops that leave the dial', () => {
    const fixture = setup('treasure-lock-1');
    start(fixture);
    const lock: LockPuzzle = {
      start: 0,
      target: 9,
      max: 20,
      spells: internals(fixture).lock().spells,
      thorns: [],
      gem: 5,
      par: 3,
    };
    internals(fixture).round.update((round) => ({
      ...round,
      locks: [lock, ...round.locks.slice(1)],
    }));
    fixture.detectChanges();
    expect(spellButton(fixture, '−1').disabled).toBe(true);
    spellButton(fixture, '+5').click();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.status')!.textContent).toContain(
      en.gem,
    );
    spellButton(fixture, '+5').click();
    spellButton(fixture, '−1').click();
    fixture.detectChanges();
    // 30 coins for three keys and 10 for the gem.
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.points strong')!.textContent,
    ).toBe('40');
  });

  it('celebrates an opened chest over the dial with the cheer, the keys won and the coins', () => {
    const fixture = setup('treasure-lock-1');
    start(fixture);
    const element = fixture.nativeElement as HTMLElement;
    const lock: LockPuzzle = {
      start: 0,
      target: 9,
      max: 20,
      spells: internals(fixture).lock().spells,
      thorns: [],
      gem: null,
      par: 3,
    };
    internals(fixture).round.update((round) => ({
      ...round,
      locks: [lock, lock, ...round.locks.slice(2)],
    }));
    fixture.detectChanges();
    expect(element.querySelector('app-lock-reward')).toBeNull();
    for (const hop of ['+5', '+5', '−1']) {
      spellButton(fixture, hop).click();
      fixture.detectChanges();
    }
    const reward = element.querySelector('.board app-lock-reward')!;
    expect(reward.getAttribute('aria-hidden')).toBe('true');
    expect(reward.querySelector('.cheer')!.textContent).toBe(en.rewardPerfect);
    expect(reward.querySelectorAll('.key.won').length).toBe(3);
    expect(reward.querySelector('.gain')!.textContent).toBe('+30 coins');
    // The card goes away with the next chest.
    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
    expect(element.querySelector('app-lock-reward')).toBeNull();
    // Five hops on a three-hop lock still opens it, for two keys.
    for (const hop of ['+1', '+1', '+1', '+1', '+5']) {
      spellButton(fixture, hop).click();
      fixture.detectChanges();
    }
    expect(element.querySelector('.cheer')!.textContent).toBe(en.rewardOpened);
    expect(element.querySelectorAll('app-lock-reward .key.won').length).toBe(2);
    expect(element.querySelector('app-lock-reward .gain')!.textContent).toBe('+20 coins');
  });

  it('numbers a slotted-in level by its place and greys out halving on odd numbers', () => {
    const fixture = setup('treasure-lock-8');
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Level 13 of 20');
    expect(element.textContent).toContain(en.halving);
    const pills = [...element.querySelectorAll<HTMLAnchorElement>('.ui-level')];
    expect(pills.map((pill) => pill.textContent!.trim())).toEqual(
      Array.from({ length: 20 }, (_, index) => String(index + 1)),
    );
    expect(pills[12].getAttribute('href')).toBe('/adventure/treasure-lock-8');
    expect(pills[12].getAttribute('aria-current')).toBe('page');
    expect(pills[13].getAttribute('href')).toBe('/adventure/treasure-lock-16');
    start(fixture);
    expect([...element.querySelectorAll('.spell')].map((b) => b.textContent!.trim())).toEqual([
      '÷2',
      '−1',
      '+1',
    ]);
    const lock: LockPuzzle = {
      start: 40,
      target: 9,
      max: 50,
      spells: internals(fixture).lock().spells,
      thorns: [],
      gem: null,
      par: 3,
    };
    // Halving is only greyed out when hopping one spell at a time: a plan is checked on casting.
    expect(spellButton(fixture, '÷2').disabled).toBe(false);
    internals(fixture).round.update((round) => ({
      ...round,
      locks: [lock, ...round.locks.slice(1)],
      stepByStep: true,
    }));
    fixture.detectChanges();
    expect(element.querySelector('.halve-note')).toBeNull();
    spellButton(fixture, '÷2').click();
    spellButton(fixture, '÷2').click();
    spellButton(fixture, '÷2').click();
    fixture.detectChanges();
    expect(internals(fixture).round().value).toBe(5);
    const halve = spellButton(fixture, '÷2');
    expect(halve.disabled).toBe(true);
    expect(element.querySelector('.halve-note')!.textContent).toContain('5 is odd');
    expect(halve.getAttribute('aria-describedby')).toBe('halve-note');
    expect(halve.title).toContain('5 is odd');
    spellButton(fixture, '−1').click();
    fixture.detectChanges();
    expect(element.querySelector('.halve-note')).toBeNull();
    expect(spellButton(fixture, '÷2').disabled).toBe(false);
  });

  it('says which ÷ spell cannot split a number, and into how many parts', () => {
    const fixture = setup('treasure-lock-19');
    start(fixture);
    const element = fixture.nativeElement as HTMLElement;
    internals(fixture).round.update((round) => ({ ...round, stepByStep: true, value: 40 }));
    fixture.detectChanges();
    expect(spellButton(fixture, '÷3').disabled).toBe(true);
    expect(element.querySelector('.halve-note')!.textContent).toContain(
      '40 can’t be shared into 3',
    );
    expect(spellButton(fixture, '÷3').getAttribute('aria-describedby')).toBe('halve-note');
    expect(spellButton(fixture, '÷2').disabled).toBe(false);
    expect(spellButton(fixture, '÷2').getAttribute('aria-describedby')).toBeNull();
  });

  it.each([10, 14, 16, 17, 18, 19])('opens all six chests of the new level %i', (stage) => {
    const fixture = setup(`treasure-lock-${stage}`);
    start(fixture);
    const element = fixture.nativeElement as HTMLElement;
    for (let chest = 0; chest < 6; chest++) {
      solve(fixture);
      element.querySelector<HTMLButtonElement>('.lock-actions .primary')!.click();
      fixture.detectChanges();
    }
    expect(element.querySelector('.outcome h2')!.textContent).toContain(en.perfectRound);
  });

  it('plays the last level to the end and offers no next level', () => {
    const fixture = setup('treasure-lock-20');
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Level 20 of 20');
    start(fixture);
    for (let chest = 0; chest < 6; chest++) {
      solve(fixture);
      element.querySelector<HTMLButtonElement>('.lock-actions .primary')!.click();
      fixture.detectChanges();
    }
    expect(element.querySelector('.outcome h2')!.textContent).toContain(en.perfectRound);
    expect(element.querySelector('.outcome a.primary')).toBeNull();
  });

  it('sends the slotted-in halving level on to the dragon hops', () => {
    const fixture = setup('treasure-lock-8');
    start(fixture);
    const element = fixture.nativeElement as HTMLElement;
    for (let chest = 0; chest < 6; chest++) {
      solve(fixture);
      element.querySelector<HTMLButtonElement>('.lock-actions .primary')!.click();
      fixture.detectChanges();
    }
    expect(element.querySelector('.outcome a.primary')!.getAttribute('href')).toBe(
      '/adventure/treasure-lock-16',
    );
  });

  it('reminds the child of the trick after extra hops, without showing the answer', () => {
    const fixture = setup('treasure-lock-3');
    start(fixture);
    const element = fixture.nativeElement as HTMLElement;
    const lock = internals(fixture).lock();
    for (let hop = 0; hop < lock.par + 2; hop++) {
      // Hop +1 and come back to the start, so the lock never opens by accident.
      if (internals(fixture).round().value + 1 === lock.target) {
        element.querySelector<HTMLButtonElement>('.restart')!.click();
        fixture.detectChanges();
      }
      spellButton(fixture, '+1').click();
      fixture.detectChanges();
    }
    expect(element.querySelector('.status')!.textContent).toContain(en.hintLead);
    expect(element.querySelector('.status')!.textContent).toContain(en.tens);
  });

  it('lets the crystal fade when the hourglass runs out, without blocking the chest', () => {
    localStorage.setItem('feenland.treasure-lock-pace.v1', 'fast');
    const fixture = setup('treasure-lock-2');
    start(fixture);
    const element = fixture.nativeElement as HTMLElement;
    const track = () => element.querySelector<HTMLElement>('ui-time-track');
    expect(track()!.dataset['state']).toBe('running');
    const hurry = vi.spyOn(GameMusic.prototype, 'hurry');
    const tick = vi.spyOn(GameMusic.prototype, 'tick');
    step(fixture, 60_000);
    // The band hurried and the clock ticked through the last seconds, then calmed down.
    expect(hurry).toHaveBeenCalledWith(true);
    expect(hurry).toHaveBeenLastCalledWith(false);
    expect(tick.mock.calls).toEqual([[false], [false], [true]]);
    fixture.detectChanges();
    expect(element.querySelector('.status')!.textContent).toContain(en.sandOut);
    expect(track()!.dataset['state']).toBe('over');
    expect(element.querySelector('.bats')).not.toBeNull();
    solve(fixture);
    // Opened late: the sand and the track are gone.
    expect(track()).toBeNull();
    expect(element.querySelector('.bats')).toBeNull();
    expect(element.querySelector('.lock-actions .primary')).not.toBeNull();
    // Three keys, maybe a gem, but no crystal: no 15-coin crystal bonus.
    expect(['30', '40']).toContain(element.querySelector('.points strong')!.textContent);
  });

  it('sends the bonus off for a chest in time, and has no track without an hourglass', () => {
    localStorage.setItem('feenland.treasure-lock-pace.v1', 'fast');
    const fixture = setup('treasure-lock-2');
    start(fixture);
    solve(fixture);
    const track = () =>
      (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('ui-time-track');
    expect(track()!.dataset['state']).toBe('won');
    track()!.querySelector<HTMLButtonElement>('.off')!.click();
    fixture.detectChanges();
    expect(track()).toBeNull();
  });

  it('says when Pip has hopped past the keyhole and lights up the way back', () => {
    const fixture = setup('treasure-lock-3');
    start(fixture);
    const element = fixture.nativeElement as HTMLElement;
    useLock(fixture, {
      start: 0,
      target: 23,
      max: 50,
      spells: internals(fixture).lock().spells,
      thorns: [],
      gem: null,
      par: 5,
    });
    const restart = () => element.querySelector<HTMLButtonElement>('.restart')!;
    hops(fixture, '+10', '+10');
    expect(element.querySelector('.status')!.textContent).not.toContain('23 from here');
    expect(restart().classList).not.toContain('nudge');
    hops(fixture, '+10');
    const status = element.querySelector('.status')!.textContent!;
    expect(status).toContain('No hop spell can get Pip to 23 from here');
    // The message names the keyhole, never a hop that would have worked.
    expect(status).not.toMatch(/[+−×÷]\d/);
    expect(restart().classList).toContain('nudge');
    restart().click();
    fixture.detectChanges();
    expect(restart().classList).not.toContain('nudge');
    expect(element.querySelector('.status')!.textContent).toContain(en.restarted);
  });

  it('shows the keys the chest still gives, and that hops keep counting after a restart', () => {
    const fixture = setup('treasure-lock-1');
    start(fixture);
    const element = fixture.nativeElement as HTMLElement;
    useLock(fixture, {
      start: 0,
      target: 9,
      max: 20,
      spells: internals(fixture).lock().spells,
      thorns: [],
      gem: null,
      par: 3,
    });
    const keys = () => element.querySelectorAll('.chest-keys .key.won').length;
    const used = () => element.querySelectorAll('.hop-dot.used').length;
    expect(element.querySelectorAll('.hop-dot')).toHaveLength(5);
    expect(element.querySelectorAll('.hop-dot.extra')).toHaveLength(2);
    expect(keys()).toBe(3);
    hops(fixture, '+1', '+1', '+1');
    expect(keys()).toBe(3);
    expect(used()).toBe(3);
    // The fourth hop is one more than the fewest: a key greys out and the child hears why.
    hops(fixture, '+1');
    expect(keys()).toBe(2);
    expect(element.querySelectorAll('.chest-keys .key.lost')).toHaveLength(1);
    expect(element.querySelector('.status')!.textContent).toContain(en.keyLost);
    // Back to the start keeps the hops: the dots stay filled and the message says so.
    element.querySelector<HTMLButtonElement>('.restart')!.click();
    fixture.detectChanges();
    expect(internals(fixture).round().value).toBe(0);
    expect(used()).toBe(4);
    expect(keys()).toBe(2);
    expect(element.querySelector('.status')!.textContent).toContain(en.restarted);
    hops(fixture, '+5', '+5', '−1');
    expect(internals(fixture).round().keys).toEqual([1]);
  });

  it('brings the lock that cost keys back before the big chest, and keeps the better try', () => {
    const rounds = recordedRounds();
    const fixture = setup('treasure-lock-1');
    start(fixture);
    const element = fixture.nativeElement as HTMLElement;
    useLock(fixture, {
      start: 0,
      target: 9,
      max: 20,
      spells: internals(fixture).lock().spells,
      thorns: [],
      gem: null,
      par: 3,
    });
    const turns = [internals(fixture).frame().lock];
    // Chest 2 takes six extra hops: one key.
    for (let chest = 0; chest < 5; chest++) {
      if (chest === 1) hops(fixture, '+1', '+1', '+1', '+1', '+1', '+1', '+1', '+1', '+1');
      else hops(fixture, '+5', '+5', '−1');
      nextChest(fixture);
      turns.push(internals(fixture).frame().lock);
    }
    expect(internals(fixture).round().keys).toEqual([3, 1, 3, 3, 3]);
    // Chest 2 is back, before the big chest.
    expect(internals(fixture).round().index).toBe(1);
    expect(element.querySelector('.chest-name')!.textContent).toContain('Chest 2 again!');
    expect(element.querySelector('.status')!.textContent).toContain(en.encore);
    expect(element.querySelector('.chest-slot.current.again')).not.toBeNull();
    expect(element.querySelector('.hop-meter .sr-only')!.textContent).toBe('0');
    // Every turn is a new lock for the 3D dial, even when the same lock comes back.
    expect(new Set(turns).size).toBe(turns.length);
    expect(internals(fixture).frame().opened).toBe(false);
    hops(fixture, '+5', '+5', '−1');
    expect(internals(fixture).round().keys).toEqual([3, 3, 3, 3, 3]);
    expect(element.querySelector('.status')!.textContent).toContain(
      'Keys won back! This chest has 3 golden keys now.',
    );
    // The won-back moment: the chest's HUD slot flashes and the card shows one key becoming three.
    expect(element.querySelectorAll('.chest-slot.won-back')).toHaveLength(1);
    expect(element.querySelector('.chest-slot.won-back')).toBe(
      element.querySelectorAll('.chest-slot')[1],
    );
    const card = element.querySelector('app-lock-reward')!;
    expect(card.textContent).toContain(en.rewardWonBack);
    expect(card.querySelector('.back-count')!.textContent!.replace(/\s+/g, ' ').trim()).toBe(
      '1 → 3',
    );
    expect(card.querySelectorAll('.key.had')).toHaveLength(1);
    expect(card.querySelectorAll('.key.back')).toHaveLength(2);
    expect(element.querySelector('.lock-actions .primary')!.textContent).toContain(en.next);
    nextChest(fixture);
    expect(internals(fixture).round().index).toBe(5);
    expect(element.querySelector('.chest-name')!.textContent).toContain(en.bigChest);
    hops(fixture, '+5', '+5', '−1');
    expect(element.querySelector('.lock-actions .primary')!.textContent).toContain(en.toTreasure);
    nextChest(fixture);
    expect(element.querySelector('.outcome h2')!.textContent).toContain(en.perfectRound);
    expect(element.textContent).toContain('18 golden keys');
    expect(TestBed.inject(ProgressService).progress().stars?.['treasure-lock-1']).toBe(3);
    // The keys came back, but the history keeps the chest that took nine hops.
    expect(rounds()).toEqual([{ levelId: 'treasure-lock-1', stars: 3, correct: 5, mistakes: 1 }]);
  });

  it('keeps the first try when the second one is worse, and brings back only one lock', () => {
    const fixture = setup('treasure-lock-1');
    start(fixture);
    useLock(fixture, {
      start: 0,
      target: 9,
      max: 20,
      spells: internals(fixture).lock().spells,
      thorns: [],
      gem: null,
      par: 3,
    });
    for (let chest = 0; chest < 5; chest++) {
      if (chest === 3) hops(fixture, '+5', '+1', '+1', '+1', '+1');
      else hops(fixture, '+5', '+5', '−1');
      nextChest(fixture);
    }
    expect(internals(fixture).round().keys).toEqual([3, 3, 3, 2, 3]);
    expect(internals(fixture).round().index).toBe(3);
    hops(fixture, '+1', '+1', '+1', '+1', '+1', '+1', '+1', '+1', '+1');
    expect(internals(fixture).round().keys).toEqual([3, 3, 3, 2, 3]);
    // Nothing was won back, so nothing flashes.
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.chest-slot.won-back')).toBeNull();
    expect(element.querySelector('app-lock-reward .back-count')).toBeNull();
    expect(element.querySelector('app-lock-reward')!.textContent).not.toContain(en.rewardWonBack);
    nextChest(fixture);
    expect(internals(fixture).round().index).toBe(5);
    expect(internals(fixture).round().encore).toBe(false);
  });

  it('plans the hops on a scroll on the later levels and opens the lock with one cast', () => {
    const fixture = setup('treasure-lock-6');
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain(en.planRule);
    start(fixture);
    useLock(fixture, {
      start: 1,
      target: 10,
      max: 40,
      spells: internals(fixture).lock().spells,
      thorns: [],
      gem: 6,
      par: 4,
    });
    // Four gold slots for the fewest hops and two to spare; nothing is greyed out.
    expect(element.querySelectorAll('.scroll-slot')).toHaveLength(6);
    expect(element.querySelectorAll('.scroll-slot.par-slot')).toHaveLength(4);
    expect([...element.querySelectorAll<HTMLButtonElement>('.spell')].some((b) => b.disabled)).toBe(
      false,
    );
    expect(spellButton(fixture, '×2').getAttribute('aria-label')).toBe('Put ×2 on the scroll');
    expect(castButton(fixture)!.disabled).toBe(true);
    // Planning moves nothing: Pip waits on the start until the cast.
    hops(fixture, '+1', '×2', '−1');
    expect(internals(fixture).round().value).toBe(1);
    // A spell tapped on the scroll comes off again.
    element.querySelectorAll<HTMLButtonElement>('.scroll-spell')[2].click();
    fixture.detectChanges();
    hops(fixture, '×2', '+1');
    expect(
      [...element.querySelectorAll('.scroll-spell')].map((b) => b.textContent!.trim()),
    ).toEqual(['+1', '×2', '×2', '+1']);
    expect(element.querySelector('.status')!.textContent).toContain('Your plan: +1 ×2 ×2 +1');
    castButton(fixture)!.click();
    fixture.detectChanges();
    expect(element.querySelector('.status')!.textContent).toContain(en.planCasting);
    // Pip hops the plan one spell at a time: 2, 4, 8, 9 … and that misses 10.
    step(fixture, CAST_STEP);
    expect(internals(fixture).round().value).toBe(2);
    step(fixture, CAST_STEP * 5);
    expect(internals(fixture).round().value).toBe(9);
    expect(element.querySelector('.status .landed')!.textContent).toBe('1 → 2 → 4 → 8 → 9');
    expect(element.querySelector('.status')!.textContent).toContain(
      'Not 10 yet. Change your plan and cast again!',
    );
    expect(element.querySelector('.hop-count')!.textContent).toContain('Try 2');
    // The scroll stays for changing; the next cast starts from the start again.
    element.querySelectorAll<HTMLButtonElement>('.scroll-spell')[3].click();
    fixture.detectChanges();
    expect(internals(fixture).round().value).toBe(1);
    // A missed plan brings back the trick, never the route.
    expect(element.querySelector('.status')!.textContent).toContain(en.hintLead);
    expect(element.querySelector('.status')!.textContent).toContain(en.doubles);
    element.querySelectorAll<HTMLButtonElement>('.scroll-spell')[2].click();
    fixture.detectChanges();
    hops(fixture, '+1', '×2');
    castPlan(fixture, 4);
    // +1 ×2 +1 ×2 lands on 2, 4, 5 and 10 on the second try: two keys.
    expect(internals(fixture).round().keys).toEqual([2]);
    expect(element.querySelector('app-lock-reward')).not.toBeNull();
    expect(element.querySelector('.lock-actions .primary')!.textContent).toContain(en.next);
  });

  it('shows the keys a cast plan really wins when the plan has spells after the keyhole', () => {
    const fixture = setup('treasure-lock-6');
    const element = fixture.nativeElement as HTMLElement;
    start(fixture);
    useLock(fixture, {
      start: 1,
      target: 8,
      max: 40,
      spells: internals(fixture).lock().spells,
      thorns: [],
      gem: null,
      par: 3,
    });
    const keys = () => element.querySelectorAll('.chest-keys .key.won').length;
    // While written, every spell on the scroll counts: four is one more than the fewest.
    hops(fixture, '×2', '×2', '×2', '+1');
    expect(keys()).toBe(2);
    // The cast stops on 8 after three hops, so the chest and the keys shown agree on three.
    castPlan(fixture, 4);
    expect(internals(fixture).round().keys).toEqual([3]);
    expect(keys()).toBe(3);
  });

  it('stops a plan on a thorn or a spell that cannot work, and offers hopping after two misses', () => {
    const fixture = setup('treasure-lock-8');
    const element = fixture.nativeElement as HTMLElement;
    start(fixture);
    useLock(fixture, {
      start: 40,
      target: 9,
      max: 50,
      spells: internals(fixture).lock().spells,
      thorns: [20],
      gem: null,
      par: 5,
    });
    hops(fixture, '÷2');
    castPlan(fixture, 1);
    expect(internals(fixture).round().value).toBe(40);
    expect(element.querySelector('.status .landed')!.textContent).toBe('40 → 20');
    expect(element.querySelector('.status')!.textContent).toContain('Ouch, thorns!');
    expect(element.querySelector('.step-by-step')).toBeNull();
    element.querySelector<HTMLButtonElement>('.scroll-spell')!.click();
    fixture.detectChanges();
    hops(fixture, '−1', '÷2');
    castPlan(fixture, 2);
    expect(internals(fixture).round().value).toBe(39);
    expect(element.querySelector('.status')!.textContent).toContain(
      'Pip can’t hop ÷2 from 39. Change your plan and cast again!',
    );
    expect(internals(fixture).round().misses).toBe(2);
    element.querySelector<HTMLButtonElement>('.step-by-step')!.click();
    fixture.detectChanges();
    expect(element.querySelector('.scroll')).toBeNull();
    expect(element.querySelector('.cast')).toBeNull();
    hops(fixture, '−1', '−1', '÷2', '−1', '÷2');
    // Hopped step by step after two misses: the chest opens with one key.
    expect(internals(fixture).round().keys).toEqual([1]);
  });

  it('plans with the keyboard and stays out of the way of focused buttons', () => {
    const fixture = setup('treasure-lock-7');
    const element = fixture.nativeElement as HTMLElement;
    start(fixture);
    const press = (key: string) => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key }));
      fixture.detectChanges();
    };
    press('1');
    press('2');
    press('2');
    expect(
      [...element.querySelectorAll('.scroll-spell')].map((b) => b.textContent!.trim()),
    ).toEqual(['+10', '×2', '×2']);
    press('Backspace');
    press('0');
    expect(element.querySelectorAll('.scroll-spell')).toHaveLength(2);
    expect(element.querySelector('.scroll')!.getAttribute('aria-label')).toContain('2 of');
    expect(internals(fixture).round().value).toBe(0);
  });

  it('shows a made-up demo film on the level card and again behind the ? button', () => {
    const fixture = setup('treasure-lock-1');
    const element = fixture.nativeElement as HTMLElement;
    const film = element.querySelector('.intro app-lock-demo')!;
    expect(film).not.toBeNull();
    expect(film.textContent).toContain(en.demoSummaryHop);
    expect(film.textContent).toContain(en.demoGoal);
    // The film plays by itself: +5 is tapped next.
    step(fixture, 1500);
    expect(film.querySelector('.demo-spell.tap')!.textContent!.trim()).toBe('+5');
    expect(element.querySelector('.intro .trick-card')).not.toBeNull();
    start(fixture);
    expect(element.querySelector('ui-coach-dialog')).toBeNull();
    element.querySelector<HTMLButtonElement>('.help')!.click();
    fixture.detectChanges();
    expect(element.querySelector('ui-coach-dialog app-lock-demo')).not.toBeNull();
    // The film holds play: number keys do nothing behind it.
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '1' }));
    fixture.detectChanges();
    expect(internals(fixture).round().value).toBe(0);
    element.querySelector<HTMLButtonElement>('ui-coach-dialog .button')!.click();
    fixture.detectChanges();
    expect(element.querySelector('ui-coach-dialog')).toBeNull();
  });

  it('shows the scroll film on the planning levels', () => {
    const fixture = setup('treasure-lock-9');
    const film = (fixture.nativeElement as HTMLElement).querySelector('.intro app-lock-demo')!;
    expect(film.textContent).toContain(en.demoSummaryPlan);
    step(fixture, 5000);
    expect(
      [...film.querySelectorAll('.demo-scroll li[data-op]')].map((li) => li.textContent!.trim()),
    ).toEqual(['×2', '×2', '+1']);
  });
});
