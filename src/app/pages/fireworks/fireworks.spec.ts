import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { CompletionService } from '../../core/completion';
import { locales } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { GameMusic } from '../../shared/game-music';
import { BLOOM, FADE_OUT, FIZZLE, FireworkFrame, RISE, SHOW } from './firework-frame';
import { FINALE, Pattern, ROUND_LENGTH, signature } from './firework-levels';
import { fireworkTranslations } from './firework-messages';
import { FireworkScores } from './firework-scores';
import { FireworkSounds } from './firework-sounds';
import { Fireworks } from './fireworks';
import { behindLoader } from '../../testing/loading-scene';
import { recordedRounds } from '../../testing/recorded-rounds';
import { FIREWORKS_MUSIC } from './fireworks-music';

const en = fireworkTranslations.en;

interface Internals {
  pattern(): Pattern;
  frame(): FireworkFrame;
  round: WritableSignal<{
    index: number;
    score: number;
    phase: string;
    firstLooks: number;
    patterns: readonly Pattern[];
    encores: number;
    look: { seconds: number };
  }>;
}

function setup(id: string) {
  TestBed.configureTestingModule({
    imports: [Fireworks],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(Fireworks);
  fixture.detectChanges();
  return fixture;
}

const element = (fixture: ComponentFixture<Fireworks>) => fixture.nativeElement as HTMLElement;
const internals = (fixture: ComponentFixture<Fireworks>) =>
  fixture.componentInstance as unknown as Internals;

function tick(fixture: ComponentFixture<Fireworks>, seconds: number) {
  vi.advanceTimersByTime(Math.round(seconds * 1000));
  fixture.detectChanges();
}

function start(fixture: ComponentFixture<Fireworks>) {
  element(fixture).querySelector<HTMLButtonElement>('.start-dock button')!.click();
  fixture.detectChanges();
}

/** Lets the rocket rise and the burst glow, fade and go, so the pad waits. */
function watch(fixture: ComponentFixture<Fireworks>) {
  tick(fixture, RISE + 0.01);
  tick(fixture, internals(fixture).frame().look + 0.01);
  tick(fixture, FADE_OUT + 0.01);
}

function key(fixture: ComponentFixture<Fireworks>, n: number) {
  return [...element(fixture).querySelectorAll<HTMLButtonElement>('.pad .key')].find(
    (button) => button.textContent!.trim() === String(n),
  )!;
}

function tap(fixture: ComponentFixture<Fireworks>, n: number) {
  key(fixture, n).click();
  fixture.detectChanges();
}

function status(fixture: ComponentFixture<Fireworks>) {
  return element(fixture).querySelector('.status')!.textContent!.replace(/\s+/g, ' ').trim();
}

function skip(fixture: ComponentFixture<Fireworks>) {
  element(fixture).querySelector<HTMLButtonElement>('.ways .next')!.click();
  fixture.detectChanges();
}

describe('the firework show', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
    document.documentElement.classList.remove('calm-motion');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    document.documentElement.classList.remove('calm-motion');
  });

  it('teaches the trick, offers three look paces and the firework book', () => {
    const fixture = setup('fireworks-3');
    const text = element(fixture).textContent!;
    expect(text).toContain(en.trick3);
    expect(text).toContain('Level 4 of 20');
    expect(element(fixture).querySelectorAll('.ui-level')).toHaveLength(20);
    expect(element(fixture).querySelectorAll('.ui-pace-card')).toHaveLength(3);
    expect(element(fixture).querySelectorAll('.book li')).toHaveLength(20);
    expect(text).toContain(en.paceHelp);
  });

  it('launches, holds the look, then waits for an answer as long as it takes', () => {
    const fixture = setup('fireworks-1');
    start(fixture);
    expect(TestBed.inject(ProgressService).progress().explored).toContain('numbers');
    expect(internals(fixture).frame().phase).toBe('launch');
    expect(key(fixture, 1).closest('fieldset')!.disabled).toBe(true);
    tick(fixture, RISE + 0.01);
    expect(internals(fixture).frame().phase).toBe('look');
    // The pad is open, so the question is there already.
    expect(status(fixture)).toBe(en.ask);
    expect(key(fixture, 1).closest('fieldset')!.disabled).toBe(false);
    tick(fixture, internals(fixture).frame().look + FADE_OUT + 0.1);
    expect(internals(fixture).frame().phase).toBe('gone');
    expect(status(fixture)).toContain(en.ask);
    // A whole minute later the pad still waits.
    tick(fixture, 60);
    expect(key(fixture, 1).closest('fieldset')!.disabled).toBe(false);
    const warm = vi.spyOn(TestBed.inject(HatcheryStore), 'warm');
    tap(fixture, internals(fixture).pattern().answer);
    expect(internals(fixture).frame().phase).toBe('bloom');
    expect(internals(fixture).frame().outlines).toBe(true);
    expect(warm).not.toHaveBeenCalled();
    expect(status(fixture)).toContain('Yes!');
    expect(element(fixture).querySelector('.ways legend')!.textContent).toContain(en.howTitle);
  });

  it('fizzles gently on a miss, re-bursts the same pattern, and helps by structure', () => {
    const fixture = setup('fireworks-4');
    start(fixture);
    watch(fixture);
    const before = signature(internals(fixture).pattern());
    const answer = internals(fixture).pattern().answer;
    const wrong = answer === 10 ? 3 : answer + 2 > 10 ? answer - 3 : answer + 2;
    tap(fixture, wrong);
    expect(internals(fixture).frame().phase).toBe('fizzle');
    expect(status(fixture)).toContain(en.lookAgain);
    expect(internals(fixture).frame().outlines).toBe(false);
    tick(fixture, FIZZLE + 0.01);
    expect(internals(fixture).frame().phase).toBe('look');
    expect(signature(internals(fixture).pattern())).toBe(before);
    tick(fixture, internals(fixture).frame().look + FADE_OUT + 0.1);
    tap(fixture, wrong);
    expect(status(fixture)).toContain(en.hintFive);
    tick(fixture, FIZZLE + 0.01);
    // The second re-burst shows the group outlines.
    expect(internals(fixture).frame().outlines).toBe(true);
    expect(element(fixture).querySelectorAll('app-firework-sky rect.group').length).toBeGreaterThan(
      0,
    );
    tick(fixture, internals(fixture).frame().look + FADE_OUT + 0.1);
    tap(fixture, answer);
    // Not a first look, so no first-look bonus.
    expect(internals(fixture).round().score).toBe(10);
  });

  it('never puts a number in Flick’s help, in any language', () => {
    const hints = [
      'lookAgain',
      'hintDice',
      'hintSmall',
      'hintFive',
      'hintEmpty',
      'hintTwo',
      'hintTen',
      'hintMirror',
      'hintDouble',
      'hintTens',
      'hintStars',
      'hintCloud',
      'hintTurns',
      'hintOut',
      'hintIn',
      'hintRows',
      'hintThree',
      'hintEqual',
      'hintRowsOfTen',
      'nearMore',
      'nearLess',
    ] as const;
    for (const locale of locales)
      for (const hint of hints) expect(fireworkTranslations[locale][hint]).not.toMatch(/\d/);
  });

  it('peeks once per firework, which costs only the first-look bonus', () => {
    localStorage.setItem('feenland.firework-show.v1', JSON.stringify({ version: 1, pace: 'glow' }));
    const fixture = setup('fireworks-1');
    start(fixture);
    tick(fixture, RISE + 0.01);
    const peek = () => element(fixture).querySelector<HTMLButtonElement>('.peek')!;
    expect(peek().disabled).toBe(true);
    tick(fixture, internals(fixture).frame().look + FADE_OUT + 0.1);
    expect(peek().disabled).toBe(false);
    const bursts = internals(fixture).frame().bursts;
    peek().click();
    fixture.detectChanges();
    expect(internals(fixture).frame().bursts).toBe(bursts + 1);
    expect(internals(fixture).frame().phase).toBe('look');
    tick(fixture, internals(fixture).frame().look + FADE_OUT + 0.1);
    expect(peek().disabled).toBe(true);
    tap(fixture, internals(fixture).pattern().answer);
    expect(internals(fixture).round().score).toBe(10);
  });

  it('keeps the first-look bonus after a peek on the gentle glow', () => {
    const fixture = setup('fireworks-1');
    start(fixture);
    watch(fixture);
    element(fixture).querySelector<HTMLButtonElement>('.peek')!.click();
    fixture.detectChanges();
    tap(fixture, internals(fixture).pattern().answer);
    expect(internals(fixture).round().score).toBe(20);
  });

  it('pays spotter points for any honest answer to "how did you see it?"', () => {
    const fixture = setup('fireworks-3');
    start(fixture);
    watch(fixture);
    tap(fixture, internals(fixture).pattern().answer);
    const ways = [...element(fixture).querySelectorAll<HTMLButtonElement>('.ways .way')];
    expect(ways.at(-1)!.textContent!.trim()).toBe(en.wayCounted);
    const look = internals(fixture).round().look.seconds;
    ways.at(-1)!.click();
    fixture.detectChanges();
    expect(internals(fixture).round().score).toBe(25);
    expect(internals(fixture).round().index).toBe(1);
    // Saying "I counted" is honest, but it does not buy a longer look.
    expect(internals(fixture).round().look.seconds).toBe(look);
  });

  it('sends a paper lantern out and lights more windows with every firework', () => {
    const fixture = setup('fireworks-1');
    start(fixture);
    const sky = () => element(fixture).querySelector('.board app-firework-sky')!;
    const windows = () => sky().querySelectorAll('.windows .lit').length;
    expect(sky().querySelectorAll('.paper')).toHaveLength(0);
    const before = windows();
    for (let i = 1; i <= 3; i++) {
      tick(fixture, RISE + 0.01);
      tap(fixture, internals(fixture).pattern().answer);
      expect(sky().querySelectorAll('.paper')).toHaveLength(i);
      skip(fixture);
    }
    expect(windows()).toBeGreaterThan(before);
  });

  it('keeps the harbour for the sparks: the deck clears off for the show, banners stay low', () => {
    const fixture = setup('fireworks-1');
    start(fixture);
    expect(element(fixture).classList).toContain('showing');
    // The bubble only hides while Flick has nothing to say.
    expect(element(fixture).querySelector('.status')!.classList).not.toContain('is-quiet');
    for (let i = 0; i <= ROUND_LENGTH; i++) {
      tick(fixture, RISE + 0.01);
      if (internals(fixture).frame().phase === 'idle') tick(fixture, 1.9 + RISE);
      expect(element(fixture).querySelector('.controls')!.classList).not.toContain('is-show');
      tap(fixture, internals(fixture).pattern().answer);
      if (i < ROUND_LENGTH) skip(fixture);
    }
    tick(fixture, BLOOM + 0.01);
    expect(internals(fixture).frame().phase).toBe('show');
    expect(element(fixture).querySelector('.controls')!.classList).toContain('is-show');
    tick(fixture, SHOW + 0.01);
    expect(element(fixture).classList).not.toContain('showing');
  });

  it('burns a fuse across the sky while the sparks glow', () => {
    const fixture = setup('fireworks-12');
    start(fixture);
    expect(element(fixture).querySelector('.board app-firework-fuse')).toBeNull();
    tick(fixture, RISE + 0.01);
    const fuse = element(fixture).querySelector<HTMLElement>('.board app-firework-fuse')!;
    expect(fuse.getAttribute('aria-hidden')).toBe('true');
    expect(fuse.querySelector<HTMLElement>('.burn')!.style.animationDuration).toBe(
      `${internals(fixture).frame().look}s`,
    );
    tick(fixture, internals(fixture).frame().look + 0.01);
    expect(element(fixture).querySelector('.board app-firework-fuse')).toBeNull();
  });

  it('brings a number that needed a second try back later in the round', () => {
    const fixture = setup('fireworks-4');
    start(fixture);
    watch(fixture);
    const missed = internals(fixture).pattern();
    tap(fixture, missed.answer === 1 ? 2 : 1);
    tick(fixture, FIZZLE + 0.01);
    tick(fixture, internals(fixture).frame().look + FADE_OUT + 0.1);
    tap(fixture, missed.answer);
    const round = internals(fixture).round();
    expect(round.encores).toBe(1);
    const encore = round.patterns.find((pattern) => pattern.encore)!;
    expect(encore.answer).toBe(missed.answer);
    expect(round.patterns.indexOf(encore)).toBeGreaterThan(1);
  });

  it('keeps the gold halo on the whole pad after wrong picks, never on the right key', () => {
    const fixture = setup('fireworks-1');
    start(fixture);
    watch(fixture);
    const answer = internals(fixture).pattern().answer;
    for (const wrong of [answer === 1 ? 2 : 1, answer === 10 ? 9 : 10]) {
      tap(fixture, wrong);
      tick(fixture, FIZZLE + 0.01);
      tick(fixture, internals(fixture).frame().look + FADE_OUT + 0.1);
      tick(fixture, 6.1);
      expect(element(fixture).querySelector('.pad')!.classList).toContain('is-guided');
      expect(
        element(fixture).querySelectorAll('.pad .is-guided, .pad .key[class*="guide"]'),
      ).toHaveLength(0);
      // Every key stays a choice; none is singled out or taken away.
      expect(element(fixture).querySelectorAll('.pad .key:not([disabled])')).toHaveLength(10);
    }
  });

  it('answers from the keyboard and peeks with P', () => {
    const fixture = setup('fireworks-1');
    start(fixture);
    watch(fixture);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'p' }));
    fixture.detectChanges();
    expect(internals(fixture).frame().peeks).toBe(1);
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: String(internals(fixture).pattern().answer) }),
    );
    fixture.detectChanges();
    expect(internals(fixture).frame().phase).toBe('bloom');
  });

  it('takes two digits on a 1–20 pad', () => {
    const fixture = setup('fireworks-7');
    start(fixture);
    watch(fixture);
    const answer = internals(fixture).pattern().answer;
    expect(answer).toBeGreaterThan(10);
    for (const digit of String(answer))
      document.dispatchEvent(new KeyboardEvent('keydown', { key: digit }));
    fixture.detectChanges();
    expect(internals(fixture).frame().phase).toBe('bloom');
  });

  it('sends two rockets one after the other, and asks only when the second one glows', () => {
    const fixture = setup('fireworks-15');
    start(fixture);
    const frame = () => internals(fixture).frame();
    const sign = () => element(fixture).querySelectorAll('.board app-firework-sign .turn');
    tick(fixture, RISE + 0.01);
    expect([frame().phase, frame().step]).toEqual(['look', 0]);
    expect(status(fixture)).toBe(en.watchTurns);
    expect(key(fixture, 1).closest('fieldset')!.disabled).toBe(true);
    expect([...sign()].map((s) => s.classList.contains('on'))).toEqual([true, false]);
    // The first burst goes, and the second rocket rises by itself.
    for (let i = 0; i < 60 && !(frame().phase === 'look' && frame().step === 1); i++)
      tick(fixture, 0.1);
    expect([frame().phase, frame().step]).toEqual(['look', 1]);
    expect([...sign()].map((s) => s.classList.contains('on'))).toEqual([false, true]);
    expect(key(fixture, 1).closest('fieldset')!.disabled).toBe(false);
    tap(fixture, internals(fixture).pattern().answer);
    expect(frame().phase).toBe('bloom');
  });

  it('covers the sparks with a cloud, lets some fall out or fly in, and then asks', () => {
    const fixture = setup('fireworks-16');
    start(fixture);
    const frame = () => internals(fixture).frame();
    tick(fixture, RISE + 0.01);
    expect(status(fixture)).toBe(en.watchCloud);
    expect(key(fixture, 1).closest('fieldset')!.disabled).toBe(true);
    for (let i = 0; i < 60 && frame().phase !== 'change'; i++) tick(fixture, 0.1);
    expect(frame().phase).toBe('change');
    for (let i = 0; i < 60 && frame().phase !== 'gone'; i++) tick(fixture, 0.1);
    expect(frame().phase).toBe('gone');
    const { kind, answer } = internals(fixture).pattern();
    expect(status(fixture)).toBe(kind === 'out' ? en.askOut : en.askIn);
    expect(key(fixture, 1).closest('fieldset')!.disabled).toBe(false);
    // A miss plays the whole story again.
    tap(fixture, answer === 1 ? 2 : answer - 1);
    expect(frame().phase).toBe('fizzle');
    for (let i = 0; i < 60 && frame().phase !== 'look'; i++) tick(fixture, 0.1);
    expect([frame().phase, frame().step]).toEqual(['look', 0]);
  });

  it('says how many there are in all when some hide behind the cloud', () => {
    const fixture = setup('fireworks-14');
    start(fixture);
    watch(fixture);
    const total = String(internals(fixture).pattern().total);
    expect(element(fixture).querySelector('.board app-firework-sign')!.textContent).toContain(
      total,
    );
    expect(status(fixture)).toContain(total);
  });

  it('takes the tens and the ones past twenty, in either order', () => {
    const fixture = setup('fireworks-20');
    start(fixture);
    watch(fixture);
    const answer = internals(fixture).pattern().answer;
    const [tens, ones] = [Math.floor(answer / 10) * 10, answer % 10];
    const part = (group: string, n: number) =>
      [...element(fixture).querySelectorAll<HTMLButtonElement>(`${group} .key`)].find(
        (button) => button.textContent!.trim() === String(n),
      )!;
    expect(element(fixture).querySelectorAll('.pad .key')).toHaveLength(15);
    part('.part.ones', ones).click();
    fixture.detectChanges();
    expect(internals(fixture).frame().phase).toBe('gone');
    expect(part('.part.ones', ones).getAttribute('aria-pressed')).toBe('true');
    // A half can be changed as long as the other one is missing.
    part('.part.ones', (ones + 1) % 10).click();
    part('.part.ones', ones).click();
    part('.part:not(.ones)', tens).click();
    fixture.detectChanges();
    expect(internals(fixture).frame().phase).toBe('bloom');
  });

  it('takes a number past twenty from the keyboard', () => {
    const fixture = setup('fireworks-20');
    start(fixture);
    watch(fixture);
    for (const digit of String(internals(fixture).pattern().answer))
      document.dispatchEvent(new KeyboardEvent('keydown', { key: digit }));
    fixture.detectChanges();
    expect(internals(fixture).frame().phase).toBe('bloom');
  });

  it('skips the rocket rise under calm motion', () => {
    document.documentElement.classList.add('calm-motion');
    const fixture = setup('fireworks-2');
    start(fixture);
    expect(internals(fixture).frame().phase).toBe('look');
    expect(internals(fixture).frame().launches).toBe(0);
  });

  it('shows how to play with a film instead of paragraphs', () => {
    const fixture = setup('fireworks-1');
    const film = element(fixture).querySelector('app-firework-demo');
    expect(film).not.toBeNull();
    // A dice picture, as on this level, and its number on the little pad.
    const sparks = film!.querySelectorAll('.spark').length;
    expect(film!.querySelector('.key .finger')!.parentElement!.textContent!.trim()).toBe(
      String(sparks),
    );
    expect(element(fixture).querySelector('.intro .sr-only')).not.toBeNull();
  });

  it('opens the film from ? and glows the burst again afterwards, at no cost', () => {
    const fixture = setup('fireworks-1');
    start(fixture);
    tick(fixture, RISE + 0.5);
    const bursts = internals(fixture).frame().bursts;
    element(fixture).querySelector<HTMLButtonElement>('.hud .help')!.click();
    fixture.detectChanges();
    expect(element(fixture).querySelector('app-firework-coach')).not.toBeNull();
    // The show waits while the film is open.
    tick(fixture, 20);
    expect(internals(fixture).frame().phase).toBe('look');
    element(fixture)
      .querySelector<HTMLButtonElement>('app-firework-coach .button.primary')!
      .click();
    fixture.detectChanges();
    expect(element(fixture).querySelector('app-firework-coach')).toBeNull();
    expect(internals(fixture).frame().bursts).toBe(bursts + 1);
    tap(fixture, internals(fixture).pattern().answer);
    expect(internals(fixture).round().score).toBe(20);
  });

  it('keeps the first firework back while the film is open over a loading scene', () => {
    const { made: fixture, show } = behindLoader(() => setup('fireworks-1'));
    start(fixture);
    element(fixture).querySelector<HTMLButtonElement>('.hud .help')!.click();
    fixture.detectChanges();
    show();
    tick(fixture, 20);
    expect(internals(fixture).round().phase).toBe('idle');
    element(fixture)
      .querySelector<HTMLButtonElement>('app-firework-coach .button.primary')!
      .click();
    fixture.detectChanges();
    TestBed.tick();
    expect(internals(fixture).round().phase).toBe('launch');
  });

  it('launches only once the scene shows, also when the film closes before that', () => {
    const { made: fixture, show } = behindLoader(() => setup('fireworks-1'));
    start(fixture);
    element(fixture).querySelector<HTMLButtonElement>('.hud .help')!.click();
    fixture.detectChanges();
    element(fixture)
      .querySelector<HTMLButtonElement>('app-firework-coach .button.primary')!
      .click();
    tick(fixture, 5);
    expect(internals(fixture).round().phase).toBe('idle');
    show();
    expect(internals(fixture).round().phase).toBe('launch');
  });

  it('shows what to tap next on the first fireworks, never one key', () => {
    const fixture = setup('fireworks-1');
    start(fixture);
    watch(fixture);
    const pad = element(fixture).querySelector('.pad')!;
    expect(pad.classList).toContain('is-guided');
    expect(element(fixture).querySelectorAll('.key.is-guided')).toHaveLength(0);
    tap(fixture, internals(fixture).pattern().answer);
    expect(element(fixture).querySelector('.next')!.classList).toContain('is-guided');
  });

  it('stops guiding after three fireworks, until the child waits', () => {
    localStorage.setItem('feenland.firework-guided.v1', '3');
    const fixture = setup('fireworks-1');
    start(fixture);
    watch(fixture);
    expect(element(fixture).querySelector('.pad')!.classList).not.toContain('is-guided');
    tick(fixture, 6.1);
    expect(element(fixture).querySelector('.pad')!.classList).toContain('is-guided');
  });

  it('plays the festival tune, the Big show and the winner’s fanfare over the show', () => {
    const fixture = setup('fireworks-6');
    const music = fixture.debugElement.injector.get(GameMusic);
    const play = vi.spyOn(music, 'play');
    const intensity = vi.spyOn(music, 'intensity');
    const win = vi.spyOn(music, 'win');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(FireworkSounds), 'play');
    start(fixture);
    expect(play).toHaveBeenLastCalledWith(FIREWORKS_MUSIC, 1);
    expect(sounds).toHaveBeenCalledWith('whoosh');
    for (let index = 0; index < ROUND_LENGTH; index++) {
      watch(fixture);
      tap(fixture, internals(fixture).pattern().answer);
      expect(sounds).toHaveBeenLastCalledWith(
        ...(index === 4 ? ['bigShow', { delay: 0.4 }] : ['aah', { streak: index + 1 }]),
      );
      skip(fixture);
    }
    expect(intensity).toHaveBeenLastCalledWith(2);
    tick(fixture, 2);
    watch(fixture);
    tap(fixture, internals(fixture).pattern().answer);
    tick(fixture, BLOOM + 0.01);
    expect(sounds).toHaveBeenLastCalledWith('show');
    expect(win).toHaveBeenCalledExactlyOnceWith(3);
    tick(fixture, SHOW + 0.01);
    expect(sounds).toHaveBeenCalledWith('best', { delay: 0.3 });
    expect(sounds).toHaveBeenCalledWith('shape', { delay: 1.2 });
  });

  it('fizzles gently on a miss and calms the band, never with a sad trombone', () => {
    const fixture = setup('fireworks-4');
    const music = fixture.debugElement.injector.get(GameMusic);
    const intensity = vi.spyOn(music, 'intensity');
    const lose = vi.spyOn(music, 'lose');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(FireworkSounds), 'play');
    start(fixture);
    watch(fixture);
    const answer = internals(fixture).pattern().answer;
    tap(fixture, answer === 10 ? 3 : answer + 2 > 10 ? answer - 3 : answer + 2);
    expect(sounds).toHaveBeenLastCalledWith('fizzle');
    expect(intensity).toHaveBeenLastCalledWith(1);
    expect(lose).not.toHaveBeenCalled();
  });

  it('plays twelve fireworks and a grand finale, then the show, and records three stars', () => {
    const rounds = recordedRounds();
    const fixture = setup('fireworks-6');
    start(fixture);
    for (let index = 0; index < ROUND_LENGTH; index++) {
      watch(fixture);
      tap(fixture, internals(fixture).pattern().answer);
      skip(fixture);
    }
    expect(internals(fixture).round().index).toBe(FINALE);
    expect(element(fixture).querySelector('.banner')!.textContent).toContain(en.finaleBanner);
    tick(fixture, 2);
    watch(fixture);
    tap(fixture, internals(fixture).pattern().answer);
    tick(fixture, BLOOM + 0.01);
    expect(internals(fixture).frame().phase).toBe('show');
    tick(fixture, SHOW + 0.01);
    const outcome = element(fixture).querySelector('.outcome')!;
    expect(outcome.textContent).toContain(en.perfect);
    expect(outcome.querySelectorAll('.star.won')).toHaveLength(3);
    expect(TestBed.inject(CompletionService).result()).toMatchObject({
      levelId: 'fireworks-6',
      completed: true,
      mastered: true,
      stars: 3,
    });
    expect(rounds()).toEqual([
      { levelId: 'fireworks-6', stars: 3, correct: ROUND_LENGTH, mistakes: 0 },
    ]);
    expect(TestBed.inject(FireworkScores).book()).toContain('clover');
    // The new shape bursts open across the finish card.
    expect(outcome.querySelectorAll('app-firework-reward .bloom .spark').length).toBeGreaterThan(
      20,
    );
    expect(TestBed.inject(FireworkScores).best()['fireworks-6']).toBeGreaterThan(0);
    expect(outcome.querySelectorAll('ui-winnings-dialog .win-star.earned')).toHaveLength(3);
  });
});
