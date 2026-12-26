import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vite-plus/test';
import { FairyDefenseComponent } from './fairy-defense.component';
import { GameAudio } from '../../shared/game-audio';
import { PlaytestStore } from '../../core/playtest-store';
import { LocaleService } from '../../core/locale';
import { ProgressService } from '../../core/progress';
import { gameMessages } from './game-messages';
import { Locale } from '../../core/messages';
import { recordedRounds } from '../../testing/recorded-rounds';

describe('Wave 1 playable integration', () => {
  const sound = {
    start: vi.fn(),
    pause: vi.fn(),
    sync: vi.fn(),
    effect: vi.fn(),
    finish: vi.fn(),
    hurry: vi.fn(),
    intensity: vi.fn(),
    tick: vi.fn(),
    speak: vi.fn(),
    updateVoice: vi.fn(),
    canSpeak: () => false,
  };
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.campaign-math.v2', '10');
    TestBed.configureTestingModule({
      imports: [FairyDefenseComponent],
      providers: [provideRouter([])],
    });
    TestBed.overrideComponent(FairyDefenseComponent, {
      set: { providers: [{ provide: GameAudio, useValue: sound }] },
    });
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.clearAllMocks();
  });
  function setup() {
    const fixture = TestBed.createComponent(FairyDefenseComponent);
    TestBed.inject(LocaleService).select('en');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const click = (text: string) => {
      const button = [...element.querySelectorAll('button')].find(
        (button) =>
          button.textContent?.trim() === text || button.getAttribute('aria-label') === text,
      );
      expect(button, text).toBeTruthy();
      button!.click();
      fixture.detectChanges();
    };
    return { fixture, element, click };
  }
  it('completes both encounters without writing learning achievements', () => {
    const rounds = recordedRounds();
    const { fixture, element, click } = setup();
    const progress = TestBed.inject(ProgressService).progress();
    click('Play');
    click('Cast spell 1');
    click('Cast spell 5'); // Disabled during cast: must not count.
    vi.advanceTimersByTime(2650);
    fixture.detectChanges();
    expect(element.querySelector('.number-badge')?.textContent?.trim()).toBe('8');
    click('Cast spell 2');
    vi.advanceTimersByTime(2650);
    fixture.detectChanges();
    expect(element.textContent).toContain('Wave 1 complete!');
    expect(TestBed.inject(ProgressService).progress()).toEqual(progress);
    expect(localStorage.getItem('feenland.progress')).toBeNull();
    expect(localStorage.getItem('feenland.result')).toBeNull();
    expect(localStorage.getItem('feenland.castle-campaign.v1')).toContain('results');
    expect(element.textContent).toContain('Next wave');
    // Two first tries: all three stars and four gems, saved as the wave's best.
    expect(element.querySelector('app-wave-reward [role=img]')?.getAttribute('aria-label')).toBe(
      '3 of 3 stars',
    );
    expect(element.textContent).toContain('4 gems in the pouch');
    expect(localStorage.getItem('feenland.castle-campaign.v1')).toContain('"stars":3');
    expect(element.querySelector('app-wave-path button')?.getAttribute('aria-label')).toContain(
      '3 of 3 stars',
    );
    // A wave is no level of its own, but it is practice: the history gets both spells.
    expect(rounds()).toEqual([
      { levelId: 'defend-fairy-castle', stars: 3, correct: 2, mistakes: 0 },
    ]);
  });
  it('runs the monster along the time track, steps the monster closer when it runs out and refills it', () => {
    localStorage.setItem(
      'feenland.practice-options',
      JSON.stringify({ difficulty: 'medium', pace: 'quick' }),
    );
    const { fixture, element, click } = setup();
    click('Play');
    const seconds = () => element.querySelector('ui-time-track [role=timer]')?.textContent?.trim();
    expect(seconds()).toBe('20');
    vi.advanceTimersByTime(5000);
    fixture.detectChanges();
    expect(seconds()).toBe('15');
    click('Pause');
    vi.advanceTimersByTime(60000);
    fixture.detectChanges();
    expect(seconds()).toBe('15');
    click('Keep playing');
    vi.advanceTimersByTime(15000);
    fixture.detectChanges();
    expect(element.querySelectorAll('.steps .passed').length).toBe(1);
    expect(element.querySelector('.instruction')?.textContent).toContain('Time is up');
    expect(element.querySelector('ui-time-track')?.getAttribute('data-state')).toBe('over');
    vi.advanceTimersByTime(1500);
    fixture.detectChanges();
    expect(seconds()).toBe('20');
    expect(element.querySelector('.hearts')?.getAttribute('aria-label')).toContain('3');
  });
  it('pops a bubble over the battlefield for a fizzled spell and a lost heart, without the answer', () => {
    const { fixture, element, click } = setup();
    click('Play');
    const bubble = () => element.querySelector('app-slip-callout')?.textContent?.trim();
    click('Cast spell 5');
    expect(bubble()).toBeUndefined();
    vi.advanceTimersByTime(600);
    fixture.detectChanges();
    expect(bubble()).toBe('Fizzle! Try another spell.');
    const fizzled = element.querySelector('app-spell-bar .spell.fizzled');
    expect(fizzled?.getAttribute('aria-label')).toBe('Cast spell 5');
    expect(element.querySelector('app-slip-callout')?.getAttribute('aria-hidden')).toBe('true');
    vi.advanceTimersByTime(2000);
    fixture.detectChanges();
    expect(bubble()).toBeUndefined();
    click('Cast spell 5');
    vi.advanceTimersByTime(1300);
    fixture.detectChanges();
    click('Cast spell 5');
    vi.advanceTimersByTime(600);
    fixture.detectChanges();
    expect(bubble()).toBe('Ouch! The castle lost a heart.');
    expect(bubble()).not.toMatch(/\d/);
    vi.advanceTimersByTime(800);
    fixture.detectChanges();
    expect(bubble()).toBe('Ouch! The castle lost a heart.');
    click('Cast spell 1');
    expect(bubble()).toBeUndefined();
  });
  it('cheers a right spell with a bubble over the battlefield', () => {
    const { fixture, element, click } = setup();
    click('Play');
    // Past the lightning line, so this is an ordinary cheer.
    vi.advanceTimersByTime(16_000);
    click('Cast spell 1');
    vi.advanceTimersByTime(600);
    fixture.detectChanges();
    expect(element.querySelector('app-slip-callout')?.classList).toContain('is-cheer');
    expect(element.querySelector('app-slip-callout')?.textContent?.trim()).toMatch(
      /^(Yes! A new friend!|Sparkly magic!|Brilliant spell!)$/,
    );
  });
  it('keeps a short wave label for narrow phones next to the full one for screen readers', () => {
    const { element, click } = setup();
    click('Play');
    expect(element.querySelector('.wave-label')?.textContent?.trim()).toBe('Wave 1 of 20');
    const short = element.querySelector('.wave-short');
    expect(short?.textContent?.trim()).toBe('1 / 20');
    expect(short?.getAttribute('aria-hidden')).toBe('true');
  });
  it('announces the wave in a bubble as it starts, and gets out of the way', () => {
    const { fixture, element, click } = setup();
    click('Play');
    const bubble = () => element.querySelector('app-slip-callout');
    expect(bubble()?.textContent?.trim()).toBe('Wave 1! Here they come!');
    expect(bubble()?.classList).toContain('is-go');
    vi.advanceTimersByTime(2000);
    fixture.detectChanges();
    expect(bubble()).toBeNull();
  });
  it('counts the butterfly friends made when a wave is lost', () => {
    const { fixture, element, click } = setup();
    click('Play');
    click('Cast spell 1');
    vi.advanceTimersByTime(2650);
    fixture.detectChanges();
    for (let wrong = 0; wrong < 9; wrong++) {
      click('Cast spell 5');
      vi.advanceTimersByTime(1300);
      fixture.detectChanges();
    }
    const progress = element.querySelector('app-lost-progress');
    expect(progress?.textContent?.trim()).toBe('You made a new butterfly friend!');
    expect(progress?.querySelectorAll('img')).toHaveLength(1);
  });
  it('shows the stakes on the intro card: three hearts and the next wave', () => {
    const { element } = setup();
    const stakes = element.querySelector('.start-curtain .stakes');
    expect(stakes?.querySelectorAll('svg')).toHaveLength(3);
    expect(stakes?.textContent).toContain('3 hearts remaining out of three');
    expect(stakes?.textContent).toContain('Wave 1 of 20');
  });
  it('puts the cast spell into the gap of the sum, and takes a wrong one out again', () => {
    const { fixture, element, click } = setup();
    click('Play');
    const gap = () => element.querySelector('.math-prompt .gap');
    expect(gap()?.getAttribute('data-state')).toBe('open');
    click('Cast spell 5');
    fixture.detectChanges();
    expect(gap()?.textContent).toBe('5');
    vi.advanceTimersByTime(600);
    fixture.detectChanges();
    expect(gap()?.getAttribute('data-state')).toBe('missed');
    vi.advanceTimersByTime(1500);
    fixture.detectChanges();
    expect(gap()?.getAttribute('data-state')).toBe('open');
    click('Cast spell 1');
    vi.advanceTimersByTime(600);
    fixture.detectChanges();
    expect(gap()?.getAttribute('data-state')).toBe('right');
  });
  it('shows no time track at the relaxed pace, however long the child thinks', () => {
    const { fixture, element, click } = setup();
    click('Play');
    vi.advanceTimersByTime(120000);
    fixture.detectChanges();
    expect(element.querySelector('ui-time-track')).toBeNull();
    expect(element.querySelectorAll('.steps .passed').length).toBe(0);
  });
  it('pauses a pending cast and resumes its remaining transition only once', () => {
    const { fixture, element, click } = setup();
    click('Play');
    click('Cast spell 1');
    vi.advanceTimersByTime(200);
    click('Pause');
    vi.advanceTimersByTime(10000);
    fixture.detectChanges();
    expect(element.querySelector('.number-badge')?.textContent?.trim()).toBe('9');
    click('Keep playing');
    vi.advanceTimersByTime(350);
    fixture.detectChanges();
    expect(element.textContent).toContain('9 + 1 = 10');
    vi.advanceTimersByTime(2100);
    fixture.detectChanges();
    expect(element.querySelector('.number-badge')?.textContent?.trim()).toBe('8');
  });
  it('loses after nine wrong spells and lets the child choose a full-wave retry', () => {
    const rounds = recordedRounds();
    const { fixture, element, click } = setup();
    click('Play');
    for (let wrong = 0; wrong < 9; wrong++) {
      click('Cast spell 5');
      vi.advanceTimersByTime(1300);
      fixture.detectChanges();
    }
    expect(element.textContent).toContain('Try this wave again');
    expect(element.querySelector('[aria-label="0 hearts remaining out of three"]')).toBeTruthy();
    expect(element.querySelector('app-lost-progress')?.textContent?.trim()).toBe(
      'Every try makes your magic stronger.',
    );
    // Nine wrong spells at one monster are one missed task, and a lost wave has no stars.
    const lost = { levelId: 'defend-fairy-castle', stars: 0, correct: 0, mistakes: 1 };
    expect(rounds()).toEqual([lost]);
    vi.advanceTimersByTime(60000);
    fixture.detectChanges();
    expect(rounds()).toEqual([lost]);
    expect(element.textContent).toContain('Try this wave again');
    click('Try this wave again');
    expect(element.querySelector('.number-badge')?.textContent?.trim()).toBe('9');
    expect(element.querySelector('[aria-label="3 hearts remaining out of three"]')).toBeTruthy();
    expect(element.querySelectorAll('.ten-frame .filled')).toHaveLength(9);
    click('Cast spell 5');
    vi.advanceTimersByTime(1300);
    fixture.detectChanges();
    click('Pause');
    click('Hear the full explanation');
    expect(element.querySelector('.instruction')?.textContent).toContain(
      'This monster has 9 magic points.',
    );
    expect(sound.speak).toHaveBeenLastCalledWith(
      element.querySelector('.instruction')?.textContent?.trim(),
      true,
    );
  });
  it('cancels a pending turn on exit and remembers tutorial and audio preferences', () => {
    const { fixture, click } = setup();
    click('Play');
    click('Cast spell 1');
    const store = TestBed.inject(PlaytestStore);
    store.toggle('music');
    store.toggle('speech');
    fixture.destroy();
    vi.advanceTimersByTime(10000);
    expect(store.read('tutorial-seen')).toBe('true');
    expect(store.read('audio')).toContain('"music":false');
    const next = TestBed.createComponent(FairyDefenseComponent);
    next.detectChanges();
    const play = [...(next.nativeElement as HTMLElement).querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'Play',
    )!;
    play.click();
    next.detectChanges();
    expect(next.nativeElement.textContent).toContain('Count the empty spaces to make ten.');
    expect(
      next.nativeElement.querySelector('[aria-label="3 hearts remaining out of three"]'),
    ).toBeTruthy();
  });
  it('lets the child start any wave straight from the always-open wave grid', () => {
    const { fixture, element, click } = setup();
    const waveButtons = element.querySelectorAll<HTMLButtonElement>('.wave-path button');
    expect(waveButtons).toHaveLength(20);
    expect([...waveButtons].every((button) => !button.disabled)).toBe(true);
    expect(element.querySelector('details[open]')).toBeNull();
    expect(element.textContent).toContain('What do you want to play?');
    click('Wave 7');
    expect(element.textContent).toContain('Wave 7 of 20');
    expect(element.querySelector('.wave-path')).toBeNull();
    click('Pause');
    click('Choose a wave');
    fixture.detectChanges();
    expect(element.querySelectorAll('.wave-path button')).toHaveLength(20);
  });
  it('starts the initially selected castle card and starts it again after returning to the menu', () => {
    const { fixture, element, click } = setup();
    const openCastle = () => {
      element.querySelector<HTMLLabelElement>('.level-card')!.click();
      fixture.detectChanges();
      expect(element.querySelector('.start-curtain')).toBeNull();
      expect(element.querySelector('.spell-bar')).toBeTruthy();
      expect(element.querySelector('.level-picker')).toBeNull();
    };
    openCastle();
    click('Pause');
    click('Choose a wave');
    openCastle();
    click('Cast spell 1');
    vi.advanceTimersByTime(2650);
    fixture.detectChanges();
    expect(element.querySelector('.number-badge')?.textContent?.trim()).toBe('8');
  });
  it('starts a practice stage with one tap on its card', () => {
    const { fixture, element, click } = setup();
    const cards = element.querySelectorAll<HTMLInputElement>('.level-card input');
    expect(cards).toHaveLength(41);
    expect(cards[0].checked).toBe(true);
    expect(element.textContent).toContain('4 + □ = 9');
    cards[5].click();
    fixture.detectChanges();
    expect(element.querySelector('.level-picker')).toBeNull();
    expect(element.querySelector('.wave-path')).toBeNull();
    expect(element.querySelector('.spell-bar')).toBeTruthy();
    expect(element.textContent).toContain('Stage 5 / 40');
    const line = element.querySelector('.training-position')?.textContent?.trim() ?? '';
    expect(line.length).toBeGreaterThan(0);
    expect(line).not.toMatch(/Stage|up to|·/);
    click('Pause');
    click('Choose a wave');
    fixture.detectChanges();
    expect(element.querySelector('.level-card.selected')?.textContent).toContain('4 + □ = 9');
    expect(element.querySelector('[data-range]')).toBeNull();
    element.querySelectorAll<HTMLInputElement>('.level-card input')[0].click();
    fixture.detectChanges();
    expect(element.textContent).toContain('Wave 1 of 20');
    expect(element.querySelector('.level-picker')).toBeNull();
    click('Pause');
    click('Choose a wave');
    fixture.detectChanges();
    expect(element.querySelectorAll('.wave-path button')).toHaveLength(20);
  });
  it('picks numbers, difficulty and monster speed with picture cards and remembers them', () => {
    const { fixture, element } = setup();
    const pressed = (kind: string) =>
      kind === 'pace'
        ? element.querySelector<HTMLInputElement>('input[name="castle-pace"]:checked')?.value
        : element
            .querySelector(`[data-${kind}][aria-pressed="true"]`)
            ?.getAttribute(`data-${kind}`);
    const paceHelp = () => element.querySelector('app-castle-settings .ui-pace-help')?.textContent;
    expect(element.querySelector('app-castle-settings h2')?.textContent).toBe('Game settings');
    expect([pressed('range'), pressed('difficulty'), pressed('pace')]).toEqual([
      '10',
      'medium',
      'relaxed',
    ]);
    expect(paceHelp()).toContain('No timer');
    for (const [kind, value] of [
      ['range', '100'],
      ['difficulty', 'easy'],
      ['pace', 'quick'],
    ]) {
      const card =
        kind === 'pace'
          ? `input[name="castle-pace"][value="${value}"]`
          : `[data-${kind}="${value}"]`;
      element.querySelector<HTMLElement>(card)!.click();
      fixture.detectChanges();
      expect(pressed(kind)).toBe(value);
    }
    expect(paceHelp()).toContain('along the bar');
    expect(localStorage.getItem('feenland.campaign-math.v2')).toBe('100');
    expect(JSON.parse(localStorage.getItem('feenland.practice-options')!)).toEqual({
      difficulty: 'easy',
      pace: 'quick',
    });
  });
  it('has a complete translated game vocabulary', () => {
    for (const locale of Object.keys(gameMessages) as Locale[]) {
      expect(Object.keys(gameMessages[locale]).sort()).toEqual(Object.keys(gameMessages.en).sort());
      expect(Object.values(gameMessages[locale]).every((value) => value.trim().length > 0)).toBe(
        true,
      );
    }
  });

  it('switches music and effects together from the header, like every game', () => {
    const fixture = TestBed.createComponent(FairyDefenseComponent);
    TestBed.inject(LocaleService).select('en');
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'app-game-header ui-sound-toggle button',
    );
    expect(button).toBeTruthy();
    button!.click();
    fixture.detectChanges();
    expect(TestBed.inject(PlaytestStore).audio()).toMatchObject({ music: false, effects: false });
  });
});
