import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ProgressService } from '../../core/progress';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { GameMusic } from '../../shared/game-music';
import { potionTranslations } from './potion-messages';
import { hourglassSeconds, PotionOp, PotionPuzzle, potionStages, solve } from './potion-puzzles';
import { PotionScores } from './potion-scores';
import { PotionSounds } from './potion-sounds';
import { Potions } from './potions';
import { recordedRounds } from '../../testing/recorded-rounds';
import { POTIONS_MUSIC } from './potions-music';

/** Moves time on in quarter seconds, letting the page and its effects catch up at each step. */
function step(fixture: ComponentFixture<unknown>, ms: number) {
  for (let t = 0; t < ms; t += 250) {
    vi.advanceTimersByTime(Math.min(250, ms - t));
    fixture.detectChanges();
  }
}

const en = potionTranslations.en;

interface Internals {
  potion(): PotionPuzzle;
  round: WritableSignal<{
    potions: readonly PotionPuzzle[];
    bottles: readonly { id: number; value: number }[];
    nextId: number;
  }>;
}

function setup(id: string) {
  TestBed.configureTestingModule({
    imports: [Potions],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(Potions);
  fixture.detectChanges();
  return fixture;
}

function element(fixture: ComponentFixture<Potions>) {
  return fixture.nativeElement as HTMLElement;
}

function start(fixture: ComponentFixture<Potions>) {
  element(fixture).querySelector<HTMLButtonElement>('.start-dock button')!.click();
  fixture.detectChanges();
}

function internals(fixture: ComponentFixture<Potions>) {
  return fixture.componentInstance as unknown as Internals;
}

/** Puts a known potion first in the round. */
function usePotion(fixture: ComponentFixture<Potions>, values: number[], target: number) {
  const potion = { ...internals(fixture).potion(), values, target };
  internals(fixture).round.update((round) => ({
    ...round,
    potions: [potion, ...round.potions.slice(1)],
    bottles: values.map((value, index) => ({ id: 100 + index, value })),
  }));
  fixture.detectChanges();
}

function bottles(fixture: ComponentFixture<Potions>) {
  return [...element(fixture).querySelectorAll<HTMLButtonElement>('button.bottle')];
}

function bottle(fixture: ComponentFixture<Potions>, value: number, skipPicked = false) {
  return bottles(fixture).find(
    (button) =>
      button.textContent!.trim() === String(value) &&
      !(skipPicked && button.getAttribute('aria-pressed') === 'true'),
  )!;
}

function spell(fixture: ComponentFixture<Potions>, op: PotionOp) {
  return element(fixture).querySelector<HTMLButtonElement>(`.spell[data-op="${op}"]`)!;
}

function pour(fixture: ComponentFixture<Potions>, a: number, op: PotionOp, b: number) {
  bottle(fixture, a).click();
  fixture.detectChanges();
  spell(fixture, op).click();
  fixture.detectChanges();
  bottle(fixture, b, true).click();
  fixture.detectChanges();
}

/** Brews the current potion with the solver's recipe, one tap at a time. */
function brew(fixture: ComponentFixture<Potions>) {
  const potion = internals(fixture).potion();
  const values = internals(fixture)
    .round()
    .bottles.map((item) => item.value);
  const once = potion.once ? potion.ops : [];
  for (const step of solve(values, potion.target, potion.ops, potion.max, once)!)
    pour(fixture, step.a, step.op, step.b);
}

function status(fixture: ComponentFixture<Potions>) {
  return element(fixture).querySelector('.status')!.textContent!;
}

/** The mix line under the spells, read as the child sees it: "8 + 5 = 13 19". */
function mixLine(fixture: ComponentFixture<Potions>) {
  return [...element(fixture).querySelectorAll('.mix-line > span')]
    .map((span) => span.textContent!.trim() || '_')
    .join(' ');
}

function guide(fixture: ComponentFixture<Potions>) {
  return element(fixture).querySelector('.play-area')!.getAttribute('data-guide');
}

describe('the potion cauldron', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(potionStages)(
    'brews six solvable potions and records three stars in level $stage',
    (stage) => {
      const rounds = recordedRounds();
      const fixture = setup(`potion-${stage.stage}`);
      expect(element(fixture).textContent).toContain(en[stage.trick]);
      expect(element(fixture).textContent).toContain(
        `Level ${potionStages.indexOf(stage) + 1} of 20`,
      );
      expect(element(fixture).querySelectorAll('.ui-level').length).toBe(20);
      const warm = vi.spyOn(TestBed.inject(HatcheryStore), 'warm');
      start(fixture);
      expect(TestBed.inject(ProgressService).progress().explored).toContain('tens');
      expect(
        [...element(fixture).querySelectorAll('.spell')].map((b) => b.textContent!.trim()),
      ).toEqual(internals(fixture).potion().ops);
      for (let potion = 0; potion < 6; potion++) {
        brew(fixture);
        expect(status(fixture)).toContain(en.brewedPerfect);
        expect(status(fixture)).toContain(en.moon);
        element(fixture).querySelector<HTMLButtonElement>('.potion-actions .primary')!.click();
        fixture.detectChanges();
      }
      expect(element(fixture).querySelector('.outcome h2')!.textContent).toContain(en.perfectRound);
      expect(element(fixture).textContent).toContain('18 potion stars');
      expect(warm).toHaveBeenCalledExactlyOnceWith(15);
      const progress = TestBed.inject(ProgressService).progress();
      expect(progress.stars?.[`potion-${stage.stage}`]).toBe(3);
      expect(progress.mastered).toContain(`potion-${stage.stage}`);
      expect(rounds()).toEqual([
        { levelId: `potion-${stage.stage}`, stars: 3, correct: 6, mistakes: 0 },
      ]);
      expect(TestBed.inject(PotionScores).best()[`potion-${stage.stage}`]).toBeGreaterThan(0);
    },
  );

  it('burns out a spell once it was cast, on the levels where each works only once', () => {
    const fixture = setup('potion-15');
    start(fixture);
    usePotion(fixture, [4, 9, 8, 3], 41);
    expect(element(fixture).querySelector('.task-line')!.textContent).toContain(en.pickOnce);
    pour(fixture, 4, '×', 9);
    bottle(fixture, 36).click();
    fixture.detectChanges();
    expect(spell(fixture, '×').disabled).toBe(true);
    expect(spell(fixture, '×').title).toBe(en.spellOut);
    expect(spell(fixture, '+').disabled).toBe(false);
    // Undo lights the candle again.
    element(fixture).querySelector<HTMLButtonElement>('.undo')!.click();
    fixture.detectChanges();
    bottle(fixture, 4).click();
    fixture.detectChanges();
    expect(spell(fixture, '×').disabled).toBe(false);
  });

  it('says what to brew and what to tap next, for everyone to see', () => {
    const fixture = setup('potion-1');
    start(fixture);
    usePotion(fixture, [6, 11], 5);
    const line = () => element(fixture).querySelector('.task-line')!.textContent;
    expect(line()).toContain('Brew a 5 potion');
    expect(line()).toContain(en.pickFirst);
    bottles(fixture)[1].click();
    fixture.detectChanges();
    expect(line()).toContain('Now pick a spell for 11.');
    spell(fixture, '−').click();
    fixture.detectChanges();
    expect(line()).toContain('Which bottle goes in? 11 − …');
  });

  it('walks the child through a mix on the mix line', () => {
    const fixture = setup('potion-2');
    start(fixture);
    usePotion(fixture, [8, 5, 3], 10);
    expect(status(fixture)).toContain(en.pickFirst);
    expect(mixLine(fixture)).toBe('_ _ _ 10');
    expect(spell(fixture, '+').closest('fieldset')!.disabled).toBe(true);
    bottle(fixture, 8).click();
    fixture.detectChanges();
    expect(bottle(fixture, 8).getAttribute('aria-pressed')).toBe('true');
    expect(status(fixture)).toContain('Now pick a spell for 8.');
    expect(mixLine(fixture)).toBe('8 _ _ 10');
    spell(fixture, '+').click();
    fixture.detectChanges();
    expect(status(fixture)).toContain('Which bottle goes in? 8 + …');
    expect(mixLine(fixture)).toBe('8 + _ 10');
    bottle(fixture, 5).click();
    fixture.detectChanges();
    expect(status(fixture)).toContain('8 + 5 makes 13.');
    expect(bottles(fixture).map((b) => b.textContent!.trim())).toEqual(['13', '3']);
    expect(mixLine(fixture)).toBe('8 + 5 = 13 10');
    bottle(fixture, 13).click();
    fixture.detectChanges();
    expect(mixLine(fixture)).toBe('13 _ _ 10');
    spell(fixture, '−').click();
    bottle(fixture, 3, true).click();
    fixture.detectChanges();
    expect(status(fixture)).toContain(en.brewedPerfect);
    expect(mixLine(fixture)).toBe('13 − 3 = 10 10');
    expect(element(fixture).querySelector('.target-chip.match')).not.toBeNull();
    expect(element(fixture).querySelector('.points strong')!.textContent).toBe('40');
    const card = element(fixture).querySelector('app-potion-reward')!;
    expect(card.getAttribute('aria-hidden')).toBe('true');
    expect(card.querySelector('.cheer')!.textContent).toBe(en.rewardPerfect);
    expect(card.querySelectorAll('.star.won').length).toBe(3);
    expect(card.querySelector('.gain')!.textContent).toBe('+40 coins');
  });

  it('greys out bottles a spell cannot pour, and says why', () => {
    const fixture = setup('potion-6');
    start(fixture);
    usePotion(fixture, [12, 5, 3], 9);
    bottle(fixture, 12).click();
    fixture.detectChanges();
    spell(fixture, '÷').click();
    fixture.detectChanges();
    expect(bottle(fixture, 5).disabled).toBe(true);
    expect(bottle(fixture, 5).title).toBe('12 can’t be shared into 5 equal parts.');
    expect(bottle(fixture, 3).disabled).toBe(false);
    spell(fixture, '−').click();
    fixture.detectChanges();
    expect(bottle(fixture, 5).disabled).toBe(false);
    // Taking the spell back lets the child pick another bottle to start with.
    spell(fixture, '−').click();
    fixture.detectChanges();
    bottle(fixture, 3).click();
    fixture.detectChanges();
    expect(bottle(fixture, 3).getAttribute('aria-pressed')).toBe('true');
    spell(fixture, '−').click();
    fixture.detectChanges();
    expect(bottle(fixture, 5).title).toBe('Not enough in 3 to take 5 away.');
  });

  it('rings no bottle once a spell greys bottles out, so the halo never points at the answer', () => {
    const fixture = setup('potion-6');
    start(fixture);
    usePotion(fixture, [12, 5, 3], 9);
    bottle(fixture, 12).click();
    fixture.detectChanges();
    spell(fixture, '+').click();
    fixture.detectChanges();
    expect(guide(fixture)).toBe('second');
    spell(fixture, '÷').click();
    fixture.detectChanges();
    // 12 ÷ 5 greys out: a halo on the 3 alone would be the next step of the recipe.
    expect(bottle(fixture, 5).disabled).toBe(true);
    expect(guide(fixture)).toBeNull();
    expect(element(fixture).querySelector('.slot.b')!.classList).toContain('next');
  });

  it('brings a fizzled potion back before the big cauldron, and a clean brew wins a star back', () => {
    const rounds = recordedRounds();
    const fixture = setup('potion-1');
    start(fixture);
    usePotion(fixture, [9, 4], 5);
    pour(fixture, 9, '+', 4);
    vi.advanceTimersByTime(2000);
    fixture.detectChanges();
    pour(fixture, 9, '−', 4);
    expect(status(fixture)).toContain(en.encoreComing);
    const slots = () => [...element(fixture).querySelectorAll('.cauldron-slot')];
    expect(slots().length).toBe(7);
    expect(slots()[5].classList).toContain('encore');
    expect(slots()[6].classList).toContain('big');
    expect(slots()[0].querySelectorAll('.mini-star.won').length).toBe(2);
    const next = () => {
      element(fixture).querySelector<HTMLButtonElement>('.potion-actions .primary')!.click();
      fixture.detectChanges();
    };
    for (let potion = 1; potion < 5; potion++) {
      next();
      brew(fixture);
    }
    next();
    expect(element(fixture).querySelector('.encore-badge')!.textContent).toContain(en.encoreBadge);
    expect(element(fixture).querySelector('.target-chip')!.textContent!.trim()).toBe('13');
    expect(
      bottles(fixture)
        .map((b) => Number(b.textContent!.trim()))
        .sort((a, b) => a - b),
    ).toEqual([4, 9]);
    brew(fixture);
    expect(status(fixture)).toContain(en.starBack);
    expect(slots()[0].querySelectorAll('.mini-star.won').length).toBe(3);
    expect(slots()[0].classList).toContain('mended');
    next();
    expect(element(fixture).querySelector('.big-badge')!.textContent).toContain(en.bigPotion);
    brew(fixture);
    next();
    expect(element(fixture).querySelector('.outcome h2')!.textContent).toContain(en.perfectRound);
    expect(element(fixture).textContent).toContain('18 potion stars');
    // The star came back, but the history keeps the potion that fizzled.
    expect(rounds()).toEqual([{ levelId: 'potion-1', stars: 3, correct: 5, mistakes: 1 }]);
  });

  it('fizzes a wrong potion, pours it back, and whispers the trick after two fizzes', () => {
    const fixture = setup('potion-1');
    start(fixture);
    usePotion(fixture, [9, 4], 5);
    pour(fixture, 9, '+', 4);
    expect(status(fixture)).toContain('Fizz! That potion is 13, but the cauldron needs 5.');
    expect(mixLine(fixture)).toBe('9 + 4 = 13 5');
    expect(element(fixture).querySelector('.mix-line')!.getAttribute('data-outcome')).toBe(
      'fizzle',
    );
    expect(bottle(fixture, 9)).toBeUndefined();
    vi.advanceTimersByTime(2000);
    fixture.detectChanges();
    expect(bottles(fixture).map((b) => b.textContent!.trim())).toEqual(['9', '4']);
    expect(mixLine(fixture)).toBe('_ _ _ 5');
    expect(element(fixture).querySelector('.hint')).toBeNull();
    pour(fixture, 4, '+', 9);
    vi.advanceTimersByTime(2000);
    fixture.detectChanges();
    expect(element(fixture).querySelector('.hint')!.textContent).toContain(en.addTake);
    pour(fixture, 9, '−', 4);
    expect(status(fixture)).toContain(en.brewed);
    // One star for two fizzes: 10 coins and no moon drop.
    expect(element(fixture).querySelector('.points strong')!.textContent).toBe('10');
  });

  it('undoes a mix for free, but the moon drop needs a brew without undo', () => {
    const fixture = setup('potion-2');
    start(fixture);
    usePotion(fixture, [8, 5, 3], 10);
    pour(fixture, 8, '+', 5);
    element(fixture).querySelector<HTMLButtonElement>('.undo')!.click();
    fixture.detectChanges();
    expect(bottles(fixture).map((b) => b.textContent!.trim())).toEqual(['8', '5', '3']);
    expect(mixLine(fixture)).toBe('_ _ _ 10');
    pour(fixture, 8, '+', 5);
    pour(fixture, 13, '−', 3);
    expect(status(fixture)).toContain(en.brewedPerfect);
    expect(status(fixture)).not.toContain(en.moon);
    expect(element(fixture).querySelector('.points strong')!.textContent).toBe('30');
  });

  it.each([
    { level: 2, values: [1, 6, 2], target: 7, a: 1, op: '+' as const, b: 6 },
    { level: 3, values: [7, 3, 20], target: 30, a: 20, op: '−' as const, b: 3 },
    { level: 4, values: [2, 5, 3], target: 13, a: 2, op: '+' as const, b: 5 },
    { level: 6, values: [12, 3, 2], target: 6, a: 12, op: '+' as const, b: 3 },
  ])('pours back a dead-end mix in level $level so the potion stays solvable', (example) => {
    const fixture = setup(`potion-${example.level}`);
    start(fixture);
    usePotion(fixture, example.values, example.target);
    pour(fixture, example.a, example.op, example.b);
    expect(element(fixture).querySelector('.mix-line')!.getAttribute('data-outcome')).toBe(
      'fizzle',
    );
    expect(status(fixture)).toContain(`can’t make ${example.target}`);
    vi.advanceTimersByTime(2000);
    fixture.detectChanges();
    expect(bottles(fixture).map((button) => Number(button.textContent!.trim()))).toEqual(
      example.values,
    );
    brew(fixture);
    expect(status(fixture)).toContain(en.brewed);
  });

  it('restores the last solvable shelf after a later dead end, preserving undo and restart', () => {
    const fixture = setup('potion-2');
    start(fixture);
    usePotion(fixture, [1, 2, 3, 4], 8);
    pour(fixture, 2, '+', 3);
    pour(fixture, 5, '+', 1);
    vi.advanceTimersByTime(2000);
    fixture.detectChanges();
    expect(bottles(fixture).map((button) => button.textContent!.trim())).toEqual(['1', '5', '4']);
    element(fixture).querySelector<HTMLButtonElement>('.undo')!.click();
    fixture.detectChanges();
    expect(bottles(fixture).map((button) => button.textContent!.trim())).toEqual([
      '1',
      '2',
      '3',
      '4',
    ]);
    pour(fixture, 2, '+', 3);
    pour(fixture, 5, '+', 4);
    element(fixture).querySelector<HTMLButtonElement>('.restart')!.click();
    fixture.detectChanges();
    expect(bottles(fixture).map((button) => button.textContent!.trim())).toEqual([
      '1',
      '2',
      '3',
      '4',
    ]);
    brew(fixture);
    expect(status(fixture)).toContain(en.brewed);
  });

  it('lets the sparkle fade when the hourglass runs out, without blocking the potion', () => {
    localStorage.setItem('feenland.potion-pace.v1', 'fast');
    const fixture = setup('potion-1');
    start(fixture);
    const track = () => element(fixture).querySelector<HTMLElement>('ui-time-track');
    expect(track()!.dataset['state']).toBe('running');
    expect(element(fixture).querySelector('.boiled')).toBeNull();
    vi.advanceTimersByTime(60_000);
    fixture.detectChanges();
    expect(status(fixture)).toContain(en.sandOut);
    // The child sees it too: the bubble has the prize, and the cauldron has boiled over.
    expect(track()!.dataset['state']).toBe('over');
    expect(element(fixture).querySelector('.boiled')).not.toBeNull();
    brew(fixture);
    // Brewed late: the pot is calm again and the track is gone.
    expect(track()).toBeNull();
    expect(element(fixture).querySelector('.boiled')).toBeNull();
    expect(element(fixture).querySelector('.potion-actions .primary')).not.toBeNull();
    expect(element(fixture).querySelector('.points strong')!.textContent).toBe('40');
  });

  it('sends the bonus off when a potion brews in time, and has no track without an hourglass', () => {
    localStorage.setItem('feenland.potion-pace.v1', 'fast');
    const fixture = setup('potion-1');
    start(fixture);
    brew(fixture);
    const track = () => element(fixture).querySelector<HTMLElement>('ui-time-track');
    expect(track()!.dataset['state']).toBe('won');
    track()!.querySelector<HTMLButtonElement>('.off')!.click();
    fixture.detectChanges();
    expect(track()).toBeNull();
  });

  it('plays the brew tune, a chord and star pings per potion, and the fanfare at the end', () => {
    const fixture = setup('potion-1');
    const music = fixture.debugElement.injector.get(GameMusic);
    const play = vi.spyOn(music, 'play');
    const intensity = vi.spyOn(music, 'intensity');
    const win = vi.spyOn(music, 'win');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(PotionSounds), 'play');
    start(fixture);
    expect(play).toHaveBeenLastCalledWith(POTIONS_MUSIC, 1);
    brew(fixture);
    expect(sounds).toHaveBeenCalledWith('perfect', { pour: 0, stars: 3 });
    expect(sounds).toHaveBeenCalledWith('moon', { delay: 0.25 });
    for (let potion = 1; potion < 6; potion++) {
      element(fixture).querySelector<HTMLButtonElement>('.potion-actions .primary')!.click();
      fixture.detectChanges();
      brew(fixture);
    }
    // The third perfect potion in a row starts the fever; the last potion keeps the band up.
    expect(sounds).toHaveBeenCalledWith('fever', { pour: 0, stars: 3 });
    expect(intensity).toHaveBeenLastCalledWith(2);
    element(fixture).querySelector<HTMLButtonElement>('.potion-actions .primary')!.click();
    fixture.detectChanges();
    expect(win).toHaveBeenCalledExactlyOnceWith(3);
    expect(sounds).toHaveBeenCalledWith('best', { delay: expect.any(Number) });
  });

  it('fizzes kindly, never with the fanfare', () => {
    const fixture = setup('potion-1');
    const win = vi.spyOn(fixture.debugElement.injector.get(GameMusic), 'win');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(PotionSounds), 'play');
    start(fixture);
    usePotion(fixture, [9, 4], 5);
    pour(fixture, 9, '+', 4);
    expect(sounds).toHaveBeenCalledWith('fizzle', { pour: 0 });
    expect(win).not.toHaveBeenCalled();
  });

  it('hurries the band and ticks as the hourglass runs out', () => {
    localStorage.setItem('feenland.potion-pace.v1', 'fast');
    const fixture = setup('potion-1');
    const music = fixture.debugElement.injector.get(GameMusic);
    const hurry = vi.spyOn(music, 'hurry');
    const tick = vi.spyOn(music, 'tick');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(PotionSounds), 'play');
    start(fixture);
    const seconds = hourglassSeconds('fast', internals(fixture).potion().values.length);
    step(fixture, (seconds - 2) * 1000);
    expect(hurry).toHaveBeenLastCalledWith(true);
    expect(tick).toHaveBeenCalled();
    step(fixture, 60_000);
    expect(hurry).toHaveBeenLastCalledWith(false);
    expect(sounds).toHaveBeenCalledWith('sand');
  });

  it('shows how to brew on the level card with made-up numbers', () => {
    const fixture = setup('potion-4');
    const demo = element(fixture).querySelector('app-potion-demo')!;
    expect(demo.textContent).toContain(en.demoSummary);
    expect([...demo.querySelectorAll('.spell')].map((s) => s.textContent!.trim())).toEqual([
      '+',
      '−',
      '×',
    ]);
    expect(element(fixture).querySelector('.trick-card')!.textContent).toContain(en.times);
  });

  it('bounces the buttons to tap next for the first potions, then only after a wait', () => {
    const fixture = setup('potion-1');
    start(fixture);
    usePotion(fixture, [9, 4], 5);
    expect(guide(fixture)).toBe('bottle');
    bottle(fixture, 9).click();
    fixture.detectChanges();
    expect(guide(fixture)).toBe('spell');
    spell(fixture, '−').click();
    fixture.detectChanges();
    expect(guide(fixture)).toBe('second');
    bottle(fixture, 4, true).click();
    fixture.detectChanges();
    expect(guide(fixture)).toBeNull();
    expect(localStorage.getItem('feenland.potion-guided.v1')).toBe('1');

    TestBed.resetTestingModule();
    localStorage.setItem('feenland.potion-guided.v1', '3');
    const later = setup('potion-1');
    start(later);
    expect(guide(later)).toBeNull();
    vi.advanceTimersByTime(6000);
    later.detectChanges();
    expect(guide(later)).toBe('bottle');
    bottles(later)[0].click();
    later.detectChanges();
    expect(guide(later)).toBeNull();
  });

  it('opens how to brew from the ? button and holds the hourglass meanwhile', () => {
    localStorage.setItem('feenland.potion-pace.v1', 'fast');
    const fixture = setup('potion-1');
    start(fixture);
    const help = element(fixture).querySelector<HTMLButtonElement>('.help')!;
    expect(help.getAttribute('aria-label')).toBe(en.help);
    help.click();
    fixture.detectChanges();
    const coach = element(fixture).querySelector('app-potion-coach')!;
    expect(coach.querySelector('h2')!.textContent).toBe(en.demoTitle);
    expect(guide(fixture)).toBeNull();
    vi.advanceTimersByTime(60_000);
    fixture.detectChanges();
    expect(status(fixture)).not.toContain(en.sandOut);
    // Bottles can't be poured from behind the coach.
    bottles(fixture)[0].click();
    fixture.detectChanges();
    expect(bottles(fixture)[0].getAttribute('aria-pressed')).toBe('false');
    coach.querySelector<HTMLButtonElement>('.button.primary')!.click();
    fixture.detectChanges();
    expect(element(fixture).querySelector('app-potion-coach')).toBeNull();
    vi.advanceTimersByTime(60_000);
    fixture.detectChanges();
    expect(status(fixture)).toContain(en.sandOut);
  });

  it('writes sharing as a colon in German', () => {
    localStorage.setItem('feenland.locale', 'de');
    const fixture = setup('potion-6');
    expect(element(fixture).querySelector('.example')!.textContent).toBe('12 : 3 + 2 → 6');
    start(fixture);
    expect(spell(fixture, '÷').textContent!.trim()).toBe(':');
    expect(spell(fixture, '÷').getAttribute('aria-label')).toBe('geteilt durch');
  });
});
