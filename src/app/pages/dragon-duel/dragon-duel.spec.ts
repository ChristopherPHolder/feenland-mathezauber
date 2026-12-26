import { LocaleService } from '../../core/locale';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { CompletionService } from '../../core/completion';
import { GameMusic } from '../../shared/game-music';
import { DRAGONS } from '../../core/dragons/dragons';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { Duel } from './duel';
import { DragonDuel } from './dragon-duel';
import { duelTranslations } from './duel-messages';
import { DuelScores } from './duel-scores';
import { recordedRounds } from '../../testing/recorded-rounds';
import { DUEL_MUSIC } from './duel-music';

/** A progress save where these duels are already won. */
function beaten(stars: Record<string, number>) {
  localStorage.setItem(
    'feenland.progress',
    JSON.stringify({
      version: 1,
      mastered: [],
      chapters: [],
      explored: [],
      completed: Object.keys(stars),
      stars,
    }),
  );
}

const en = duelTranslations.en;

interface Internals {
  duel: WritableSignal<Duel>;
}

function setup(id = 'dragon-duel-1') {
  TestBed.configureTestingModule({
    imports: [DragonDuel],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(DragonDuel);
  fixture.detectChanges();
  return fixture;
}

const el = (fixture: ComponentFixture<DragonDuel>) => fixture.nativeElement as HTMLElement;
const duel = (fixture: ComponentFixture<DragonDuel>) =>
  (fixture.componentInstance as unknown as Internals).duel;

/** Starts the duel and taps the entrance away, so the sprite charges at once. */
function start(fixture: ComponentFixture<DragonDuel>) {
  el(fixture).querySelector<HTMLButtonElement>('.start-dock button')!.click();
  fixture.detectChanges();
  el(fixture).querySelector('.play-area')!.dispatchEvent(new Event('pointerdown'));
  fixture.detectChanges();
}

function answers(fixture: ComponentFixture<DragonDuel>) {
  return [...el(fixture).querySelectorAll<HTMLButtonElement>('button.answer')];
}

function tap(fixture: ComponentFixture<DragonDuel>, right: boolean) {
  const question = duel(fixture)().question;
  const target = answers(fixture).find((button) =>
    right
      ? button.textContent!.trim() === String(question.answer)
      : button.textContent!.trim() !== String(question.answer) && !button.disabled,
  )!;
  target.click();
  fixture.detectChanges();
  return target;
}

describe('Dragon Duels', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('opens on the intro with the sprite, its weak spot, a guest dragon and the paces', () => {
    const fixture = setup('dragon-duel-2');
    const text = el(fixture).textContent!;
    expect(text).toContain('Puddle Pixie');
    expect(text).toContain('Weak spot: leaf');
    expect(text).toContain(en.guest.replace('{name}', 'Ember'));
    const book = el(fixture).querySelectorAll('app-duel-book a');
    expect(book).toHaveLength(20);
    const current = el(fixture).querySelector('app-duel-book [aria-current="page"]')!;
    expect(current.getAttribute('aria-label')).toBe('Duel 2 of 20 · Puddle Pixie · not beaten yet');
    expect(el(fixture).querySelector('.rematch-toggle')).toBeNull();
    expect(text).toContain(en.rematchLocked);
    expect(el(fixture).querySelectorAll('input[name="duel-pace"]')).toHaveLength(4);
    expect(el(fixture).querySelector('app-duel-demo')).not.toBeNull();
  });

  it('lets the child pick any hatched dragon and marks the weak-spot ones', () => {
    localStorage.setItem(
      'feenland.hatchery',
      JSON.stringify({
        version: 1,
        egg: 'fern',
        warmth: 0,
        hatched: ['ember', 'splash'],
        hatches: 2,
        favorite: 'ember',
        answers: 40,
      }),
    );
    const fixture = setup('dragon-duel-1');
    const picks = [...el(fixture).querySelectorAll<HTMLButtonElement>('.team-pick')];
    expect(picks).toHaveLength(2);
    expect(picks[0].getAttribute('aria-pressed')).toBe('true');
    expect(picks[1].querySelector('.weak-mark')).not.toBeNull();
    picks[1].click();
    fixture.detectChanges();
    expect(picks[1].getAttribute('aria-pressed')).toBe('true');
    start(fixture);
    expect(duel(fixture)().element).toBe('water');
  });

  it('takes a mixed favourite into the duel, with its body’s element', () => {
    localStorage.setItem(
      'feenland.hatchery',
      JSON.stringify({
        version: 1,
        hatched: DRAGONS.map(({ id }) => id),
        hatches: 12,
        mixes: ['mix:splash+ember'],
        favorite: 'mix:splash+ember',
      }),
    );
    const fixture = setup('dragon-duel-1');
    const picks = [...el(fixture).querySelectorAll<HTMLButtonElement>('.team-pick')];
    expect(picks).toHaveLength(13);
    expect(picks[0].getAttribute('aria-pressed')).toBe('true');
    start(fixture);
    expect(duel(fixture)().element).toBe('water');
  });

  it('attacks on a right answer and asks a new sum after the attack', () => {
    const fixture = setup();
    const hatchery = TestBed.inject(HatcheryStore);
    start(fixture);
    expect(answers(fixture)).toHaveLength(4);
    const before = duel(fixture)();
    const warmth = hatchery.hatchery().warmth;
    const button = tap(fixture, true);
    expect(duel(fixture)().energy).toBeLessThan(before.energy);
    expect(hatchery.hatchery().warmth).toBe(warmth);
    expect(button.classList).toContain('is-right');
    expect(el(fixture).querySelector('[role="status"]')!.textContent).toContain('Fire ball!');
    vi.advanceTimersByTime(1000);
    fixture.detectChanges();
    expect(el(fixture).querySelector('.answer.is-right')).toBeNull();
  });

  it('strikes out a wrong answer, keeps the sum and only gives a tip after two slips', () => {
    const fixture = setup();
    start(fixture);
    const question = duel(fixture)().question;
    const first = tap(fixture, false);
    expect(first.disabled).toBe(true);
    expect(duel(fixture)().question).toBe(question);
    expect(el(fixture).querySelector('.tip')).toBeNull();
    tap(fixture, false);
    const tip = el(fixture).querySelector('.tip')!;
    expect(tip.textContent).toContain(en.tip1);
    // The tip names a way to think, never the answer.
    expect(tip.textContent).not.toMatch(/\d/);
  });

  it('stops the tap-here halo once an answer is struck, so it never rings the right one alone', () => {
    const fixture = setup();
    start(fixture);
    expect(el(fixture).querySelector('.deck.guide')).not.toBeNull();
    tap(fixture, false);
    expect(el(fixture).querySelector('.deck.guide')).toBeNull();
    tap(fixture, false);
    tap(fixture, false);
    // Only the right answer is still open, and nothing points at it.
    expect(answers(fixture).filter((button) => !button.disabled)).toHaveLength(1);
    expect(el(fixture).querySelector('.deck.guide')).toBeNull();
  });

  it('charges the sprite while the child thinks and zaps a heart when it is full', () => {
    localStorage.setItem('feenland.duel-pace.v1', 'fast');
    const fixture = setup();
    start(fixture);
    expect(el(fixture).querySelector('.charge')).not.toBeNull();
    vi.advanceTimersByTime(10_500);
    fixture.detectChanges();
    expect(duel(fixture)().hearts).toBe(2);
    expect(el(fixture).querySelectorAll('.hearts .is-empty')).toHaveLength(1);
  });

  it('introduces both fighters first, and the sprite only charges afterwards', () => {
    localStorage.setItem('feenland.duel-pace.v1', 'fast');
    const fixture = setup('dragon-duel-2');
    el(fixture).querySelector<HTMLButtonElement>('.start-dock button')!.click();
    fixture.detectChanges();
    const names = [...el(fixture).querySelectorAll('.entrance .fighter')];
    expect(names.map((name) => name.textContent)).toEqual(['Ember', 'Puddle Pixie']);
    vi.advanceTimersByTime(1500);
    fixture.detectChanges();
    expect(duel(fixture)().charge).toBe(0);
    vi.advanceTimersByTime(1500);
    fixture.detectChanges();
    expect(el(fixture).querySelector('.entrance')).toBeNull();
    expect(duel(fixture)().charge).toBeGreaterThan(0);
  });

  it('lets an answer end the entrance and count at once', () => {
    const fixture = setup();
    el(fixture).querySelector<HTMLButtonElement>('.start-dock button')!.click();
    fixture.detectChanges();
    tap(fixture, true);
    expect(el(fixture).querySelector('.entrance')).toBeNull();
    expect(duel(fixture)().hits).toBe(1);
  });

  it('puts the right number into the sum once it is answered', () => {
    const fixture = setup();
    start(fixture);
    const { answer } = duel(fixture)().question;
    const sum = () => el(fixture).querySelector('.sum [aria-hidden]')!.textContent;
    expect(sum()).toContain('?');
    tap(fixture, true);
    expect(sum()).not.toContain('?');
    expect(sum()).toContain(String(answer));
  });

  it('charges at a relaxed pace for a new player', () => {
    const fixture = setup();
    start(fixture);
    expect(el(fixture).querySelector('.charge')).not.toBeNull();
    vi.advanceTimersByTime(12_000);
    expect(duel(fixture)().charge).toBeCloseTo(0.5, 1);
  });

  it('never charges with no zaps', () => {
    localStorage.setItem('feenland.duel-pace.v1', 'off');
    const fixture = setup();
    start(fixture);
    expect(el(fixture).querySelector('.charge')).toBeNull();
    vi.advanceTimersByTime(60_000);
    expect(duel(fixture)().hearts).toBe(3);
  });

  it('sends the dragon for a nap after three zaps and offers another try', () => {
    const rounds = recordedRounds();
    localStorage.setItem('feenland.duel-pace.v1', 'fast');
    const hurry = vi.spyOn(GameMusic.prototype, 'hurry');
    const lose = vi.spyOn(GameMusic.prototype, 'lose');
    const win = vi.spyOn(GameMusic.prototype, 'win');
    const fixture = setup();
    start(fixture);
    vi.advanceTimersByTime(35_000);
    fixture.detectChanges();
    expect(el(fixture).querySelector('.outcome h2')!.textContent).toContain('needs a nap');
    // The band hurried while the zap charged, and the lost duel gets the sad trombone.
    expect(hurry).toHaveBeenCalledWith(true);
    expect(hurry).toHaveBeenLastCalledWith(false);
    expect(lose).toHaveBeenCalledTimes(1);
    // The lost duel is practice without stars; a sum nobody answered counts as nothing.
    expect(rounds()).toEqual([{ levelId: 'dragon-duel-1', stars: 0, correct: 0, mistakes: 0 }]);
    expect(win).not.toHaveBeenCalled();
    el(fixture).querySelector<HTMLButtonElement>('.outcome .button.primary')!.click();
    fixture.detectChanges();
    expect(duel(fixture)().hearts).toBe(3);
    expect(answers(fixture)).toHaveLength(4);
  });

  it('wins with right answers, records the stars and warms the egg for the new stars', () => {
    const rounds = recordedRounds();
    const fixture = setup();
    const hatchery = TestBed.inject(HatcheryStore);
    const completion = TestBed.inject(CompletionService);
    const play = vi.spyOn(GameMusic.prototype, 'play');
    const win = vi.spyOn(GameMusic.prototype, 'win');
    const lose = vi.spyOn(GameMusic.prototype, 'lose');
    expect(play).not.toHaveBeenCalledWith(DUEL_MUSIC, 1);
    start(fixture);
    expect(play).toHaveBeenLastCalledWith(DUEL_MUSIC, 1);
    for (let turn = 0; turn < 40 && duel(fixture)().phase === 'fighting'; turn++) {
      tap(fixture, true);
      vi.advanceTimersByTime(1000);
      fixture.detectChanges();
    }
    expect(duel(fixture)().phase).toBe('won');
    expect(duel(fixture)().lastHit!.ko).toBe(true);
    // The knock-out plays first; the reward card must not hide it.
    expect(el(fixture).querySelector('ui-reward-burst')).toBeNull();
    vi.advanceTimersByTime(600);
    fixture.detectChanges();
    expect(el(fixture).querySelector('ui-reward-burst')).not.toBeNull();
    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
    expect(el(fixture).querySelector('.outcome h2')!.textContent).toContain(en.perfectTitle);
    expect(completion.result()).toMatchObject({ levelId: 'dragon-duel-1', stars: 3 });
    const { answered } = duel(fixture)();
    expect(rounds()).toEqual([
      { levelId: 'dragon-duel-1', stars: 3, correct: answered, mistakes: 0 },
    ]);
    expect(win).toHaveBeenCalledExactlyOnceWith(3);
    expect(lose).not.toHaveBeenCalled();
    expect(hatchery.hatchery().answers).toBe(15);
    expect(el(fixture).querySelector('.outcome a.button')!.getAttribute('href')).toBe(
      '/adventure/dragon-duel-2',
    );
    // The best duel is kept: points on the finish card, then on the intro.
    const points = TestBed.inject(DuelScores).duels()['dragon-duel-1']!;
    expect(points.points).toBeGreaterThan(100);
    expect(el(fixture).querySelector('.outcome-points')!.textContent).toContain(
      `${points.points} points`,
    );
    expect(el(fixture).querySelector('.new-best')).not.toBeNull();
    el(fixture).querySelector<HTMLButtonElement>('.outcome .button.secondary')!.click();
    fixture.detectChanges();
    expect(duel(fixture)().phase).toBe('fighting');
  });

  it('collects beaten sprites in the book with their stars and a crown for three', () => {
    beaten({ 'dragon-duel-1': 3, 'dragon-duel-2': 1 });
    localStorage.setItem(
      'feenland.duel-scores.v1',
      JSON.stringify({
        version: 1,
        best: { 'dragon-duel-1': { points: 230, hearts: 3, criticals: 5 } },
        rematch: { 'dragon-duel-1': 2 },
      }),
    );
    const fixture = setup('dragon-duel-1');
    const cards = [...el(fixture).querySelectorAll('app-duel-book a')];
    expect(cards[0]!.getAttribute('aria-label')).toBe(
      'Duel 1 of 20 · Pebble Pixie · 3 of 3 stars · crowned · rematch won',
    );
    expect(cards[0]!.querySelector('.crown')).not.toBeNull();
    expect(cards[0]!.querySelector('.medal')).not.toBeNull();
    expect(cards[1]!.querySelector('.medal')).toBeNull();
    expect(cards[1]!.classList).toContain('is-beaten');
    expect(cards[1]!.querySelectorAll('.stars .is-on')).toHaveLength(1);
    expect(cards[2]!.classList).not.toContain('is-beaten');
    expect(el(fixture).querySelector('.best-line')!.textContent).toContain('230 points');
    expect(el(fixture).querySelector('.best-line')!.textContent).toContain('5 critical hits');
  });

  it('follows the order of the book, not the number in the address', () => {
    const fixture = setup('dragon-duel-9');
    expect(el(fixture).querySelector('app-duel-book [aria-current="page"] .number')).not.toBeNull();
    expect(el(fixture).textContent).toContain('Duel 3 of 20 · Acorn Imp');
  });

  it('writes sharing as the child’s school does', () => {
    const fixture = setup('dragon-duel-12');
    TestBed.inject(LocaleService).select('de');
    fixture.detectChanges();
    expect(el(fixture).querySelector('.example')!.textContent).toBe('20 : 5');
    start(fixture);
    const shown = el(fixture).querySelector('.question-row')!.textContent!;
    expect(shown).toMatch(/\d+ : \d+ = \?/);
    expect(shown).not.toContain('÷');
  });

  it('opens rematches once any eight are beaten: a tougher sprite whose win is kept', () => {
    beaten(Object.fromEntries([1, 2, 9, 3, 4, 5, 14].map((n) => [`dragon-duel-${n}`, 2])));
    expect(el(setup('dragon-duel-4')).querySelector('.rematch-toggle')).toBeNull();
    TestBed.resetTestingModule();
    beaten(Object.fromEntries([1, 2, 9, 3, 4, 5, 14, 20].map((n) => [`dragon-duel-${n}`, 2])));
    const fixture = setup('dragon-duel-4');
    const toggle = el(fixture).querySelector<HTMLButtonElement>('.rematch-toggle')!;
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    start(fixture);
    const sprite = duel(fixture)().sprite;
    expect(duel(fixture)()).toMatchObject({ rematch: true, tier: sprite.tier + 1 });
    expect(duel(fixture)().full).toBeGreaterThan(sprite.energy);
    expect(el(fixture).querySelector('.rematch-tag')!.textContent).toContain(en.rematch);
    for (let turn = 0; turn < 60 && duel(fixture)().phase === 'fighting'; turn++) {
      tap(fixture, true);
      vi.advanceTimersByTime(1000);
      fixture.detectChanges();
    }
    vi.advanceTimersByTime(5000);
    fixture.detectChanges();
    expect(el(fixture).querySelector('.outcome h2')!.textContent).toContain(en.rematchTitle);
    expect(TestBed.inject(DuelScores).rematches()).toEqual({ 'dragon-duel-4': 3 });
    el(fixture).querySelector<HTMLButtonElement>('.outcome .button.secondary')!.click();
    fixture.detectChanges();
    expect(duel(fixture)().rematch).toBe(true);
  });

  it('pauses the charge while the how-to-duel film is open', () => {
    localStorage.setItem('feenland.duel-pace.v1', 'fast');
    const fixture = setup();
    start(fixture);
    el(fixture).querySelector<HTMLButtonElement>('.help')!.click();
    fixture.detectChanges();
    expect(el(fixture).querySelector('ui-coach-dialog app-duel-demo')).not.toBeNull();
    vi.advanceTimersByTime(30_000);
    expect(duel(fixture)().charge).toBe(0);
    expect(duel(fixture)().hearts).toBe(3);
  });

  it('picks answers with keys 1 to 4', () => {
    const fixture = setup();
    start(fixture);
    const question = duel(fixture)().question;
    const index = question.choices.indexOf(question.answer);
    const before = duel(fixture)().energy;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: String(index + 1) }));
    fixture.detectChanges();
    expect(duel(fixture)().energy).toBeLessThan(before);
    // Other keys and keys while the attack flies do nothing.
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '1' }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '7' }));
    expect(duel(fixture)().hits).toBe(1);
  });

  it('fills the power streak with first tries and shows the sum level', () => {
    const fixture = setup();
    start(fixture);
    expect(el(fixture).querySelectorAll('.streak .pip.is-on')).toHaveLength(0);
    tap(fixture, true);
    vi.advanceTimersByTime(1000);
    fixture.detectChanges();
    tap(fixture, true);
    fixture.detectChanges();
    expect(el(fixture).querySelectorAll('.streak .pip.is-on')).toHaveLength(2);
    // Two quick first tries step the sums up.
    expect(el(fixture).querySelector('.tier')!.getAttribute('aria-label')).toBe('Sum level 2 of 3');
    vi.advanceTimersByTime(1000);
    fixture.detectChanges();
    tap(fixture, true);
    expect(el(fixture).querySelector('[role="status"]')!.textContent).toContain(en.powerHit);
  });

  it('shows the flat arena where WebGL is missing', () => {
    const fixture = setup();
    start(fixture);
    expect(el(fixture).querySelector('app-duel-arena')).not.toBeNull();
  });
});
