import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { routes } from '../../app.routes';
import { suggestedGame } from '../../core/schoolbook/lesson-games';
import { lessonKnowledge } from '../../core/schoolbook/lesson-plans';
import { beyond } from '../../core/schoolbook/statement';
import { lessonById, lessons } from '../../core/schoolbook/syllabus';
import { openRoute } from '../../testing/route-harness';
import { of } from 'rxjs';
import { vi } from 'vite-plus/test';
import { FINISH_HOLD_MS, UnicornRace } from './unicorn-race';
import { RaceSounds } from './race-sounds';
import { GameMusic } from '../../shared/game-music';
import { factKey } from '../../core/facts/fact-key';
import { FactMemory } from '../../core/facts/fact-memory';
import { seeded } from '../../core/random';
import { LocaleService } from '../../core/locale';
import { ProgressService } from '../../core/progress';
import { CompletionService } from '../../core/completion';
import { RaceStore } from './race-store';
import { RaceQuestion, raceTracks, stageFor } from './race-questions';
import { NO_FORM, planRace } from './race-form';
import { RaceState } from './race';
import { recordedRounds } from '../../testing/recorded-rounds';
import { RACE_MUSIC } from './race-music';

describe('Unicorn race game', () => {
  const sounds = { play: vi.fn(), toggle: vi.fn(), unlock: vi.fn(), enabled: true };
  const music = {
    play: vi.fn(),
    intensity: vi.fn(),
    win: vi.fn(() => 4000),
    lose: vi.fn(() => 3000),
  };
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
    // The Stable opens by itself on a first visit; most tests start from the race intro.
    localStorage.setItem(
      'feenland.unicorn-race.v1',
      JSON.stringify({ version: 2, records: {}, sparkles: 0, pace: 'normal', stableSeen: true }),
    );
    TestBed.configureTestingModule({
      imports: [UnicornRace],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: 'unicorn-race-1' })) },
        },
      ],
    });
    TestBed.overrideComponent(UnicornRace, {
      set: {
        providers: [
          { provide: RaceSounds, useValue: sounds },
          { provide: GameMusic, useValue: music },
        ],
      },
    });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.clearAllMocks();
  });
  function setup(locale: 'en' | 'de' = 'en', levelId = 'unicorn-race-1') {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: { paramMap: of(convertToParamMap({ id: levelId })) },
    });
    const fixture = TestBed.createComponent(UnicornRace);
    TestBed.inject(LocaleService).select(locale);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const component = fixture.componentInstance as unknown as {
      question: () => RaceQuestion;
      race: () => RaceState;
    };
    const click = (text: string) => {
      const button = [...element.querySelectorAll('button')].find(
        (button) =>
          button.textContent?.trim().startsWith(text) || button.getAttribute('aria-label') === text,
      );
      expect(button, text).toBeTruthy();
      button!.click();
      fixture.detectChanges();
    };
    const wait = (ms: number) => {
      vi.advanceTimersByTime(ms);
      fixture.detectChanges();
    };
    const answers = () => [...element.querySelectorAll<HTMLButtonElement>('.answer')];
    const answerRight = () => {
      const right = answers().find(
        (button) =>
          button.querySelector('.value')?.textContent?.trim() ===
          String(component.question().answer),
      );
      expect(right).toBeTruthy();
      right!.click();
      fixture.detectChanges();
    };
    const answerWrong = () => {
      const wrong = answers().find(
        (button) =>
          button.getAttribute('aria-disabled') !== 'true' &&
          button.querySelector('.value')?.textContent?.trim() !==
            String(component.question().answer),
      );
      expect(wrong).toBeTruthy();
      wrong!.click();
      fixture.detectChanges();
    };
    const status = () => element.querySelector('.status')?.textContent?.trim() ?? '';
    const chooseHeat = (heat: number) => {
      [...element.querySelectorAll<HTMLButtonElement>('.heat')][heat - 1].click();
      fixture.detectChanges();
    };
    const start = (label = 'Start the race') => {
      click(label);
      wait(4 * 800 + 300);
    };
    return {
      fixture,
      element,
      component,
      click,
      wait,
      answers,
      answerRight,
      answerWrong,
      status,
      start,
      chooseHeat,
    };
  }
  it('asks a sum that is tricky from another game, and tells the shared memory how it went', () => {
    vi.spyOn(Math, 'random').mockImplementation(seeded(3));
    const { component, start, answerRight, answerWrong, wait } = setup('en', 'unicorn-race-18');
    const facts = TestBed.inject(FactMemory);
    facts.missed('8 × 7 = □');
    facts.missed('13 − 6');
    start();
    const asked: string[] = [];
    for (let n = 0; n < 5; n++) {
      asked.push(factKey(component.question().text));
      if (n === 3) answerWrong();
      answerRight();
      wait(400);
    }
    expect(asked[2]).toBe('7×8');
    expect(asked).not.toContain('13−6');
    expect(facts.due()).toContain('13−6');
    expect(facts.due()).not.toContain('7×8');
    expect(facts.due()).toContain(asked[3]);
  });
  it('shows the intro with the pace choice and all twenty-two races open in five cups', () => {
    const { element } = setup();
    expect(element.querySelector('h1')?.textContent).toContain('Unicorn Rainbow Race');
    const chips = [...element.querySelectorAll('.pace:not(.wardrobe) .chip')];
    // Auto comes first and is what a child races at unless a grown-up picks a fixed pace.
    expect(chips.map((chip) => chip.textContent?.trim())).toEqual([
      'Auto',
      'Relaxed',
      'Normal',
      'Fast',
    ]);
    expect(chips.map((chip) => chip.getAttribute('aria-pressed'))).toEqual([
      'true',
      'false',
      'false',
      'false',
    ]);
    expect(element.querySelector('.pace-auto')?.textContent).toContain(
      'Auto: your friends run at your speed',
    );
    const cups = [...element.querySelectorAll('.cup-title')].map((cup) => cup.textContent?.trim());
    expect(cups).toEqual([
      '🌸 Meadow Cup',
      '☁️ Sky Cup',
      '🌙 Starlight Cup',
      '🏰 Castle Cup',
      '🌈 Rainbow Cup',
    ]);
    const cards = [...element.querySelectorAll<HTMLAnchorElement>('.level-card')];
    expect(cards).toHaveLength(22);
    // Halves are worded in the child's language on the track card.
    expect(cards[5].textContent).toContain('half of 18 = ?');
    // Daisy dell (bonds to ten) comes first; race 1 is the second card.
    expect(cards[1].getAttribute('aria-current')).toBe('page');
    expect(cards[1].textContent).toContain('Race 2');
    expect(cards[2].textContent).toContain('0 of 6 heats');
    const heats = [...element.querySelectorAll('.heat')];
    expect(heats).toHaveLength(6);
    expect(heats[0].getAttribute('aria-pressed')).toBe('true');
    expect(heats.map((heat) => heat.querySelector('.heat-name')?.textContent?.trim())).toEqual([
      'Warm-up',
      'Key chase',
      'Shadow run',
      'Big race',
      'Night chase',
      'Cup final',
    ]);
    expect(cards[21].getAttribute('href')).toBe('/adventure/unicorn-race-15');
    expect(cards[5].getAttribute('href')).toBe('/adventure/unicorn-race-20');
    expect(element.textContent).toContain('0 of 5 cups complete');
    // The keepsakes moved into the Stable, so the intro no longer lists them.
    expect(element.querySelector('.wardrobe')).toBeNull();
  });
  it('hands out the cup keepsake once three races of a cup are finished and lets Lumi wear it', () => {
    const { element, component, wait, answerRight, start, click, fixture } = setup(
      'en',
      'unicorn-race-3',
    );
    const store = TestBed.inject(RaceStore);
    store.recordRace(1, 1, 'bronze', 10, 50000);
    store.recordRace(2, 4, 'gold', 10, 50000);
    start();
    for (let n = 0; n < 80 && !component.race().done; n++) {
      answerRight();
      wait(400);
    }
    wait(FINISH_HOLD_MS + 100);
    expect(element.querySelector('.summary .new-outfit')?.textContent).toContain('Flower wreath');
    expect(element.querySelector('.summary .keepsake-left')).toBeNull();
    expect(store.save().outfit).toBe('wreath');
    expect(store.completedCups()).toBe(1);
    click('Choose a race');
    expect(element.textContent).toContain('1 of 5 cups complete');
    expect(element.querySelector('.lineup app-racer .wreath')).toBeTruthy();
    // In the Stable's dress-up tab the earned wreath is on, the other four are still locked.
    click('Change Lumi');
    click('👑');
    expect(element.querySelectorAll('.dress.locked')).toHaveLength(4);
    expect(element.querySelector('.dress:has(:checked)')?.textContent).toContain('Flower wreath');
    element.querySelector<HTMLInputElement>('input[name="horse-outfit"]')!.click();
    fixture.detectChanges();
    expect(store.save().outfit).toBeNull();
    click('✓ Done');
    expect(element.querySelector('.lineup app-racer .wreath')).toBeNull();
    expect(
      [...element.querySelectorAll('.level-card')][3].querySelectorAll('.level-stars .earned'),
    ).toHaveLength(3);
  });
  it('lights the streak pips and calls the final stretch', () => {
    const { element, component, wait, answerRight, start } = setup();
    start();
    expect(element.querySelectorAll('.pip.lit')).toHaveLength(0);
    answerRight();
    wait(400);
    answerRight();
    expect(element.querySelectorAll('.pip.lit')).toHaveLength(2);
    for (
      let n = 0;
      n < 80 && component.race().racers[0].position < component.race().length * 0.8;
      n++
    ) {
      answerRight();
      wait(400);
    }
    wait(100);
    expect(element.querySelector('.status')?.textContent).toContain('Final stretch!');
    // The bugle calls the last stretch and the whole band plays.
    expect(sounds.play.mock.calls.some(([kind]) => kind === 'stretch')).toBe(true);
    expect(music.intensity).toHaveBeenCalledWith(2);
  });
  it('counts down, then races: right answers gallop and wrong ones strike the choice out', () => {
    const { fixture, element, component, click, wait, answers, answerRight, answerWrong, status } =
      setup();
    click('Start the race');
    wait(100);
    expect(element.querySelector('.countdown')?.textContent?.trim()).toBe('3');
    // Everyone is level on the start line, so the rail shows no places yet.
    expect(element.querySelectorAll('app-race-overview .marker')).toHaveLength(4);
    expect(element.querySelector('app-race-overview .place')).toBeNull();
    expect(element.querySelector('app-race-overview .pos')).toBeNull();
    wait(4 * 800 + 200);
    expect(element.querySelector('.countdown')).toBeNull();
    expect(answers()).toHaveLength(4);
    expect(answers().every((button) => !button.disabled)).toBe(true);
    const first = component.question().text;
    answerRight();
    expect(status()).toBe('Gallop!');
    expect(component.question().text).not.toBe(first);
    expect(component.race().correct).toBe(1);
    expect(element.querySelector('.sparkles strong')?.textContent).toBe('10');
    // A double tap right after a correct answer is ignored instead of answering blindly.
    answers()[0].click();
    fixture.detectChanges();
    expect(component.race().mistakes + component.race().correct).toBe(1);
    wait(400);
    answerWrong();
    expect(status()).toContain('stumble');
    expect(answers().filter((button) => button.classList.contains('struck'))).toHaveLength(1);
    expect(
      answers().filter((button) => button.getAttribute('aria-disabled') === 'true'),
    ).toHaveLength(1);
    expect(component.race().mistakes).toBe(1);
    // The struck choice stays out; the question itself stays, so the child works it out.
    expect(element.querySelector('.equation')?.textContent).toContain(component.question().text);
  });
  it('brings a missed sum back after two others, and cheers when it is right this time', () => {
    const { element, component, wait, answerRight, answerWrong, status, start } = setup();
    start();
    const missed = component.question().text;
    answerWrong();
    answerWrong();
    answerRight();
    expect(element.querySelector('.question.again')).toBeNull();
    for (let n = 0; n < 2; n++) {
      wait(400);
      expect(component.question().text).not.toBe(missed);
      answerRight();
    }
    // Back with its choices shuffled anew, wearing the loop tag; nothing points at the answer.
    expect(component.question().text).toBe(missed);
    expect(element.querySelector('.question.again .again-tag')).toBeTruthy();
    wait(1000);
    expect(status()).toBe('Here it is again!');
    answerRight();
    expect(status()).toBe('Got it this time!');
    expect(element.querySelector('.question.again')).toBeNull();
  });
  it('words the summary line in the singular for a single stumble', () => {
    const { element, component, wait, answerRight, answerWrong, start } = setup();
    start();
    answerWrong();
    wait(1200);
    for (let n = 0; n < 60 && !component.race().done; n++) {
      answerRight();
      wait(1200);
    }
    wait(FINISH_HOLD_MS + 100);
    const line = () => element.querySelector('.summary-line')?.textContent?.trim() ?? '';
    expect(line()).toContain('1 stumble ·');
    expect(line()).toMatch(/\d+ right · 1 stumble · \d+ seconds/);
    // The missed sum came back and was right first time, so the card counts it as mastered.
    expect(element.querySelector('.summary .mastered')?.textContent?.trim()).toBe(
      '↺ One tricky sum mastered',
    );
  });
  it('lets a child answer with the number keys', () => {
    const { component, start } = setup();
    start();
    const index = component.question().choices.indexOf(component.question().answer);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: String(index + 1), bubbles: true }));
    expect(component.race().correct).toBe(1);
  });
  it('finishes a race, records stars, the cup and the time, and offers the next race', () => {
    const { element, component, wait, answerRight, start } = setup();
    start();
    for (let n = 0; n < 60 && !component.race().done; n++) {
      answerRight();
      wait(1200);
    }
    expect(component.race().done).toBe(true);
    expect(element.querySelector('.countdown')?.textContent).toContain('Finish!');
    expect(element.querySelector('.summary')).toBeNull();
    wait(FINISH_HOLD_MS + 100);
    const summary = element.querySelector('.summary');
    expect(summary).toBeTruthy();
    expect(summary?.querySelector('h2')?.textContent).toContain('Lumi wins the race!');
    expect(summary?.querySelectorAll('.star-row ui-icon.earned')).toHaveLength(3);
    expect(summary?.textContent).toContain('Gold cup');
    expect(summary?.textContent).toContain('Next heat');
    // No sum was missed, so there is nothing to have mastered.
    expect(summary?.querySelector('.mastered')).toBeNull();
    // The meadow's keepsake is two more tracks away, so the card says what to race for.
    expect(summary?.querySelector('.keepsake-left')?.textContent).toContain(
      '2 more races of this cup win Flower wreath!',
    );
    const progress = TestBed.inject(ProgressService).progress();
    expect(progress.completed).toContain('unicorn-race-1');
    expect(progress.mastered).toContain('unicorn-race-1');
    expect(progress.stars?.['unicorn-race-1']).toBe(3);
    expect(TestBed.inject(CompletionService).result()?.levelId).toBe('unicorn-race-1');
    expect(TestBed.inject(RaceStore).record(1, 1)?.cup).toBe('gold');
    expect(TestBed.inject(RaceStore).record(1, 1)?.bestMs).toBeGreaterThan(0);
    expect(TestBed.inject(RaceStore).save().sparkles).toBeGreaterThan(100);
    // Crossing first rings the finish bell and plays the three-star winner's fanfare.
    expect(sounds.play).toHaveBeenCalledWith('win');
    expect(music.win).toHaveBeenCalledWith(3);
    expect(music.lose).not.toHaveBeenCalled();
  });
  it('plays the race tune calmly on the intro, with the band in once the race starts', () => {
    const { start } = setup();
    expect(music.play).toHaveBeenLastCalledWith(RACE_MUSIC, 0);
    start();
    expect(music.play).toHaveBeenLastCalledWith(RACE_MUSIC, 1);
  });
  it('plays the sad trombone when every friend gets home first', async () => {
    const { component, wait, start } = setup();
    start();
    for (let n = 0; n < 1000 && !component.race().done; n++) {
      wait(400);
      // A long idle race: let Angular's change notifications settle between steps.
      await Promise.resolve();
    }
    expect(component.race().done).toBe(true);
    expect(music.intensity).toHaveBeenCalledWith(2);
    expect(music.lose).toHaveBeenCalledTimes(1);
    expect(music.win).not.toHaveBeenCalled();
  });
  it('can be raced again right after a last-moment finish', () => {
    const { component, click, wait, answerRight, start } = setup();
    start();
    for (let n = 0; n < 80 && !component.race().done; n++) {
      answerRight();
      // Answer again while the previous leap is still playing out, so the final leap
      // crosses the line while the input lock is still pending.
      wait(400);
    }
    expect(component.race().done).toBe(true);
    wait(FINISH_HOLD_MS + 100);
    click('Race again');
    wait(4 * 800 + 300);
    answerRight();
    expect(component.race().correct).toBe(1);
  });
  it('does not finish twice when the tab is switched during the finish hold', () => {
    const { component, wait, answerRight, start, fixture } = setup();
    start();
    for (let n = 0; n < 60 && !component.race().done; n++) {
      answerRight();
      wait(1200);
    }
    const sparkles = TestBed.inject(RaceStore).save().sparkles;
    document.dispatchEvent(new Event('visibilitychange'));
    wait(300);
    document.dispatchEvent(new Event('visibilitychange'));
    wait(FINISH_HOLD_MS);
    fixture.detectChanges();
    expect(TestBed.inject(RaceStore).save().sparkles).toBe(sparkles);
    expect(sounds.play.mock.calls.filter(([kind]) => kind === 'win')).toHaveLength(1);
  });
  it('keeps everyone running from the start and shows the standings on the rail', () => {
    const { element, component, click, wait, start } = setup();
    click('Fast');
    expect(TestBed.inject(RaceStore).save().pace).toBe('fast');
    start();
    wait(3000);
    // One badge per racer on the rail, each with its place now that the race is on.
    expect(element.querySelectorAll('app-race-overview .marker')).toHaveLength(4);
    expect(element.querySelectorAll('app-race-overview .marker .place')).toHaveLength(4);
    const cloud = component.race().racers.find((racer) => racer.id === 'cloud')!;
    const player = component.race().racers.find((racer) => racer.id === 'player')!;
    expect(cloud.position).toBeGreaterThan(5);
    expect(player.position).toBeGreaterThan(1);
    expect(component.race().elapsedMs).toBeGreaterThanOrEqual(3000);
    const standings = [...element.querySelectorAll('app-race-overview .entry')];
    expect(standings).toHaveLength(4);
    expect(standings[0].textContent).toContain('1st');
    // Who is keenest is drawn for every race, so the leader is whichever friend is furthest.
    const leader = [...component.race().racers].sort((a, b) => b.position - a.position)[0];
    const names = { cloud: 'Cloud', mint: 'Minty', peach: 'Peach' } as Record<string, string>;
    expect(names[leader.id]).toBeDefined();
    expect(standings[0].textContent).toContain(names[leader.id]);
    expect(standings[3].textContent).toContain('Lumi');
    expect(element.querySelector('app-race-overview ol')?.getAttribute('aria-label')).toBe(
      'Who is ahead',
    );
  });
  it('runs a chase against Storm with the gap on the HUD and the key as the prize', () => {
    const { element, component, wait, answerRight, start, click, chooseHeat } = setup(
      'en',
      'unicorn-race-2',
    );
    chooseHeat(2);
    expect(element.querySelector('.cup-tag')?.textContent).toContain('Key chase');
    expect(element.textContent).toContain('Storm has snatched the castle key');
    expect(element.querySelectorAll('.lineup-racer')).toHaveLength(2);
    start();
    expect(element.querySelector('.hud .rival')?.textContent).toContain('Storm');
    expect(element.querySelector('.hud .rival')?.textContent).toContain('ahead');
    expect(element.querySelectorAll('app-race-overview .entry')).toHaveLength(2);
    for (let n = 0; n < 80 && !component.race().done; n++) {
      answerRight();
      wait(400);
    }
    expect(component.race().done).toBe(true);
    wait(FINISH_HOLD_MS + 100);
    expect(element.querySelector('.summary h2')?.textContent).toContain('got the key back');
    expect(TestBed.inject(RaceStore).record(2, 2)?.cup).toBe('gold');
    expect(TestBed.inject(RaceStore).record(2, 1)).toBeUndefined();
    // The summary moves on to the next heat of the same track.
    expect(element.querySelector('.summary-actions .primary')?.textContent).toContain(
      'Next heat · Shadow run',
    );
    click('Next heat');
    wait(4 * 800 + 300);
    expect(component.race().mode).toBe('shadow');
    expect(component.race().racers.map((racer) => racer.id)).toEqual(['player', 'shadow']);
  });
  it('shows a missing-number question with its own equals sign', () => {
    const { element, component, start } = setup('en', 'unicorn-race-10');
    expect(element.querySelector('.stage-example')?.textContent?.trim()).toBe('7 + ? = 12');
    start();
    const text = component.question().text;
    expect(text).toContain('?');
    expect(element.querySelector('.equation')?.textContent).toContain(text);
    expect(element.querySelector('.equation')?.textContent).not.toContain('= ?');
  });
  it('races the shadow at par and asks to beat it', () => {
    const { element, component, start, chooseHeat, click } = setup('en', 'unicorn-race-5');
    click('Normal');
    chooseHeat(3);
    expect(element.textContent).toContain('Lumi races a shadow that runs your best time');
    start();
    expect(component.race().shadowMs).toBe(81000);
    expect(element.querySelector('.hud .rival')?.textContent).toContain('Shadow 81 s');
  });
  it('gives the Auto shadow her own typical time, made a touch quicker', () => {
    const { element, component, start, chooseHeat } = setup('en', 'unicorn-race-5');
    chooseHeat(3);
    start();
    // No race run yet: she is planned for on par, and the shadow runs 2% under it.
    expect(component.race().pace).toBe('auto');
    expect(component.race().shadowMs).toBe(81000 * 0.98);
    expect(element.querySelector('.hud .rival')?.textContent).toContain('Shadow 79 s');
  });
  it('takes each race into her form and sets the next Auto race from it', () => {
    const { component, wait, answerRight, start, click } = setup();
    const store = TestBed.inject(RaceStore);
    const keenest = () =>
      Math.max(
        ...component
          .race()
          .racers.filter((racer) => racer.id !== 'player')
          .map((racer) => racer.speed),
      );
    start();
    const stage = stageFor(
      raceTracks.find((track) => track.stage === 1)!,
      1,
    );
    // The first race is planned for a child on par.
    expect(keenest()).toBeCloseTo(stage.length / (planRace(NO_FORM, '1', stage).rivalMs / 1000), 5);
    const first = keenest();
    for (let n = 0; n < 60 && !component.race().done; n++) {
      answerRight();
      wait(1200);
    }
    wait(FINISH_HOLD_MS + 100);
    const form = store.save().form;
    expect(form.tracks['1']).toMatchObject({ races: 1 });
    expect(form.overall).toBeCloseTo(component.race().elapsedMs / stage.parMs);
    expect(form.overall).toBeLessThan(0.8);
    // She won, so the staircase takes a little of the rivals' room back.
    expect(form.ease).toBeCloseTo(-0.01);
    click('Race again');
    wait(4 * 800 + 300);
    // She was much quicker than par, so the friends now run much faster than before.
    expect(keenest()).toBeCloseTo(stage.length / (planRace(form, '1', stage).rivalMs / 1000), 5);
    expect(keenest()).toBeGreaterThan(first * 1.3);
  });
  it('leaves the rivals of a fixed pace alone, whatever her form', () => {
    localStorage.setItem(
      'feenland.unicorn-race.v1',
      JSON.stringify({
        version: 2,
        records: {},
        sparkles: 0,
        pace: 'normal',
        stableSeen: true,
        form: { overall: 0.5, ease: 0, tracks: { '1': { form: 0.5, races: 6 } } },
      }),
    );
    const { element, component, start } = setup();
    const chips = [...element.querySelectorAll('.pace .chip')];
    expect(chips[2].getAttribute('aria-pressed')).toBe('true');
    start();
    expect(component.race().pace).toBe('normal');
    const speeds = component
      .race()
      .racers.filter((racer) => racer.id !== 'player')
      .map((racer) => racer.speed)
      .sort((a, b) => b - a);
    expect(speeds[0]).toBeCloseTo(3.3 * 0.85);
    expect(speeds[1]).toBeCloseTo(3.3 * 0.85 * 0.88);
    expect(speeds[2]).toBeCloseTo(3.3 * 0.85 * 0.76);
  });
  it('calls a win by a nose a photo finish: a flash, a click and a sparkle bonus', () => {
    const { element, component, wait, answerRight, start } = setup();
    start();
    for (let n = 0; n < 4; n++) {
      answerRight();
      wait(400);
    }
    // Put her a stride from the line with the friends right behind her.
    const race = component.race();
    (component.race as unknown as { set(value: RaceState): void }).set({
      ...race,
      racers: race.racers.map((racer) => ({
        ...racer,
        position: race.length - (racer.id === 'player' ? 0.3 : 3),
      })),
    });
    wait(300);
    expect(component.race().done).toBe(true);
    expect(element.querySelector('.countdown')?.textContent).toContain('Photo finish!');
    expect(element.querySelector('app-race-scene .flash')).toBeTruthy();
    expect(element.querySelector('app-race-scene')?.classList).toContain('photo');
    expect(sounds.play).toHaveBeenCalledWith('photo');
    expect(element.querySelector('[role="status"][aria-live]')?.textContent).toContain(
      'Photo finish! Lumi wins the race!',
    );
    wait(FINISH_HOLD_MS + 100);
    const badge = element.querySelector('.summary .photo-finish');
    expect(badge?.textContent).toContain('Photo finish! +25 sparkles');
    // Four right answers (10, 10, 20, 20), first place and the photo-finish bonus.
    expect(TestBed.inject(RaceStore).save().sparkles).toBe(60 + 50 + 25);
    expect(element.querySelector('.summary-sparkles')?.textContent).toContain('135 sparkles won');
  });
  it('has no photo finish for a clear win or a lost race', () => {
    const { element, component, wait, answerRight, start } = setup();
    start();
    for (let n = 0; n < 60 && !component.race().done; n++) {
      answerRight();
      wait(1200);
    }
    wait(FINISH_HOLD_MS + 100);
    expect(element.querySelector('.photo-finish')).toBeNull();
    expect(element.querySelector('app-race-scene .flash')).toBeNull();
    expect(sounds.play).not.toHaveBeenCalledWith('photo');
  });
  it('shows a personal-best badge when she beats her best form on the track', () => {
    localStorage.setItem(
      'feenland.unicorn-race.v1',
      JSON.stringify({
        version: 2,
        records: { '1:1': { cup: 'gold', bestMs: 20_000 } },
        sparkles: 0,
        pace: 'relaxed',
        stableSeen: true,
        form: { overall: 0.9, ease: 0, tracks: { '1': { form: 0.9, races: 2, best: 0.9 } } },
      }),
    );
    const { element, component, wait, answerRight, start, chooseHeat } = setup();
    chooseHeat(1);
    start();
    for (let n = 0; n < 60 && !component.race().done; n++) {
      answerRight();
      wait(1200);
    }
    wait(FINISH_HOLD_MS + 100);
    // Slower than her best time for the heat, but her best pace on the track: one badge, not two.
    const badges = [...element.querySelectorAll('.summary .new-best')];
    expect(badges.map((badge) => badge.textContent?.trim())).toEqual([
      'Your fastest gallop on this track!',
    ]);
    expect(sounds.play).toHaveBeenCalledWith('best', 0, expect.any(Number));
    expect(TestBed.inject(RaceStore).save().form.tracks['1']!.best).toBeLessThan(0.9);
    // A fixed pace still says how quick she is, but does not move the staircase.
    expect(TestBed.inject(RaceStore).save().form.ease).toBe(0);
  });
  it('asks stretch sums in Auto once the rivals cannot keep up, and never at a fixed pace', () => {
    const save = (pace: string) =>
      localStorage.setItem(
        'feenland.unicorn-race.v1',
        JSON.stringify({
          version: 2,
          records: {},
          sparkles: 0,
          pace,
          stableSeen: true,
          form: {
            overall: 0.4,
            ease: 0,
            tracks: { '1': { form: 0.4, races: 5, best: 0.38, stretch: true } },
          },
        }),
      );
    // A fixed roll: under the stretch share, so every new sum is a stretch sum where they are on.
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.1);
    save('auto');
    const auto = setup();
    auto.start();
    // The far end of adding to 10: both parts at least 3, where a plain sum would be 1 + 1.
    expect(auto.component.question().text).toBe('3 + 4');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [UnicornRace], providers: [provideRouter([])] });
    TestBed.overrideComponent(UnicornRace, {
      set: {
        providers: [
          { provide: RaceSounds, useValue: sounds },
          { provide: GameMusic, useValue: music },
        ],
      },
    });
    save('fast');
    const fast = setup();
    fast.start();
    expect(fast.component.question().text).toBe('1 + 1');
    random.mockRestore();
  });
  it('opens a track on its first unfinished heat and migrates old saves to heat one', () => {
    localStorage.setItem(
      'feenland.unicorn-race.v1',
      JSON.stringify({
        version: 1,
        records: { 1: { cup: 'gold', bestMs: 61000 } },
        sparkles: 50,
        pace: 'fast',
      }),
    );
    const { element, click } = setup();
    // A player from before the Stable meets it once, then lands on the intro.
    expect(element.querySelector('app-horse-stable')).toBeTruthy();
    click('✓ Done');
    const store = TestBed.inject(RaceStore);
    expect(store.record(1, 1)?.cup).toBe('gold');
    expect(store.heatsDone(1)).toBe(1);
    expect(store.save().sparkles).toBe(50);
    expect(element.querySelector('.heat[aria-pressed="true"] .heat-name')?.textContent).toContain(
      'Key chase',
    );
    expect(element.querySelector('.cup-tag')?.textContent).toContain('Key chase');
    expect([...element.querySelectorAll('.level-card')][1].textContent).toContain('1 of 6 heats');
  });
  it('races with the horse from the Stable: its name in the lineup, messages and standings', () => {
    localStorage.setItem(
      'feenland.unicorn-race.v1',
      JSON.stringify({
        version: 2,
        records: {},
        sparkles: 0,
        pace: 'normal',
        outfit: null,
        horse: { name: 'Sternchen', kind: 'pegasus', coat: 'midnight', mane: 'ocean' },
        stableSeen: true,
      }),
    );
    const { element, start, answerRight, wait } = setup();
    expect(element.querySelector('.lineup .is-lumi .lineup-name')?.textContent?.trim()).toBe(
      'Sternchen',
    );
    expect(element.textContent).toContain('Sternchen and friends gallop');
    expect(element.textContent).toContain('Right answer: Sternchen gallops');
    const art = element.querySelector<HTMLElement>('.lineup .is-lumi app-racer')!;
    expect(art.style.getPropertyValue('--coat')).toBe('#48437a');
    expect(art.style.getPropertyValue('--mane-1')).toBe('#5fb8ff');
    expect(art.querySelector('.wing')).toBeTruthy();
    expect(art.querySelector('.horn')).toBeNull();
    // A rival keeps its own colours.
    expect(
      element
        .querySelector<HTMLElement>('.lineup app-racer.racer-cloud')!
        .style.getPropertyValue('--coat'),
    ).toBe('');
    start();
    answerRight();
    wait(100);
    expect(element.querySelector('.standings')?.textContent).toContain('Sternchen');
  });
  it('keeps Lumi for a save from before the Stable, and a bad horse falls back part by part', () => {
    localStorage.setItem(
      'feenland.unicorn-race.v1',
      JSON.stringify({
        version: 2,
        records: {},
        sparkles: 5,
        pace: 'normal',
        outfit: null,
        horse: { name: 42, kind: 'dragon', coat: 'mint', mane: 'plaid' },
        stableSeen: true,
      }),
    );
    const { element } = setup();
    const store = TestBed.inject(RaceStore);
    expect(store.save().horse).toEqual({
      name: '',
      kind: 'unicorn',
      coat: 'mint',
      mane: 'rainbow',
      marking: 'none',
      horn: 'gold',
      hair: 'flowing',
      eyes: 'dark',
      hooves: 'natural',
      wings: 'soft',
    });
    expect(element.querySelector('.lineup .is-lumi .lineup-name')?.textContent?.trim()).toBe(
      'Lumi',
    );
    store.setHorse({
      name: '  Blitz   der   Wind  ',
      kind: 'pony',
      coat: 'cocoa',
      mane: 'night',
      marking: 'socks',
      horn: 'silver',
      hair: 'short',
      eyes: 'blue',
      hooves: 'silver',
      wings: 'gold',
    });
    const saved = JSON.parse(localStorage.getItem('feenland.unicorn-race.v1')!);
    expect(saved.version).toBe(2);
    expect(saved.sparkles).toBe(5);
    expect(saved.horse).toEqual({
      name: 'Blitz der Wi',
      kind: 'pony',
      coat: 'cocoa',
      mane: 'night',
      marking: 'socks',
      horn: 'silver',
      hair: 'short',
      eyes: 'blue',
      hooves: 'silver',
      wings: 'gold',
    });
  });
  it('speaks German on the intro and during the race', () => {
    const { element, status, start } = setup('de');
    expect(element.querySelector('h1')?.textContent).toContain('Einhorn-Regenbogenrennen');
    expect(element.textContent).toContain('Blumenwiese');
    expect(element.textContent).toContain('die Hälfte von 18 = ?');
    expect(element.querySelector('.pace-auto')?.textContent).toContain(
      'Auto: Deine Freunde laufen so schnell wie du.',
    );
    start('Rennen starten');
    expect(status()).toContain('Du bist auf Platz 1');
  });
  it('races a school-book lesson with its own sums, written the way the class writes them', () => {
    const { element, component, start } = setup('de', 'zr2-31');
    const i = TestBed.inject(LocaleService);
    expect(element.querySelector('h1')?.textContent).toContain(i.t('zr31'));
    expect(element.textContent).toContain('Zahlenreise 2 · Buch S. 31–32');
    // One race, no heats or track list to pick from.
    expect(element.querySelector('.heats')).toBeNull();
    expect(element.querySelector('.level-card')).toBeNull();
    expect(element.textContent).toContain('7 · 2 = □');
    start('Rennen starten');
    const lesson = lessonById('zr2-31')!;
    const known = lessonKnowledge(lesson);
    for (let n = 0; n < 12; n++) {
      const question = component.question();
      expect(beyond(question.text, question.answer, known), question.text).toEqual([]);
      expect(question.text).toContain('□');
      const shown = element.querySelector('.equation [aria-hidden="true"]')?.textContent ?? '';
      expect(shown).not.toContain('×');
      expect(shown).toContain('□');
      document.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: String(question.choices.indexOf(question.answer) + 1),
          bubbles: true,
        }),
      );
      vi.advanceTimersByTime(400);
    }
    expect(component.race().correct).toBe(12);
  });
  it('records a finished lesson race on the lesson, not on a race track', () => {
    const rounds = recordedRounds();
    const { element, component, wait, answerRight, start } = setup('en', 'zr2-120');
    start();
    for (let n = 0; n < 80 && !component.race().done; n++) {
      answerRight();
      wait(1200);
    }
    expect(component.race().done).toBe(true);
    wait(FINISH_HOLD_MS + 100);
    const summary = element.querySelector('.summary');
    expect(summary?.querySelector('h2')?.textContent).toContain('Lumi wins the race!');
    // A lesson is one race: play it again, or go back to the book's lessons.
    expect(summary?.textContent).not.toContain('Next heat');
    expect(summary?.textContent).not.toContain('Next race');
    expect(summary?.querySelector('.summary-actions .button.primary')?.textContent).toContain(
      'Race again',
    );
    expect(summary?.querySelector('a[href="/games#zr2-120"]')).toBeTruthy();
    const progress = TestBed.inject(ProgressService).progress();
    expect(progress.completed).toContain('zr2-120');
    expect(progress.stars?.['zr2-120']).toBe(3);
    expect(TestBed.inject(CompletionService).result()?.levelId).toBe('zr2-120');
    expect(rounds()).toEqual([
      { levelId: 'zr2-120', stars: 3, correct: component.race().correct, mistakes: 0 },
    ]);
    const store = TestBed.inject(RaceStore);
    expect(store.save().records).toEqual({});
    expect(store.save().sparkles).toBeGreaterThan(100);
    // Her form is kept for the lesson itself, so its next race is set from this one.
    expect(store.save().form.tracks['zr2-120']).toMatchObject({ races: 1 });
    expect(store.save().form.overall).toBeLessThan(0.8);
  });
});

describe('Unicorn race lesson route', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      'feenland.unicorn-race.v1',
      JSON.stringify({ version: 2, records: {}, sparkles: 0, pace: 'normal', stableSeen: true }),
    );
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });
  afterEach(() => TestBed.resetTestingModule());
  // Both pages load lazily, which can take a while on a busy test run.
  it('opens a lesson as a race', { timeout: 20_000 }, async () => {
    const h = await openRoute('/lesson/zr2-31/race');
    expect(TestBed.inject(Router).url).toBe('/lesson/zr2-31/race');
    const page = h.routeNativeElement!;
    expect(page.querySelector('app-unicorn-race')).toBeTruthy();
    expect(page.querySelector('h1')?.textContent).toContain(
      TestBed.inject(LocaleService).t('zr31'),
    );
  });
  it('links the book cards of lessons that suggest the race', { timeout: 20_000 }, async () => {
    const h = await openRoute('/book');
    const racing = lessons.filter((lesson) => suggestedGame(lesson.id) === 'race');
    expect(racing.length).toBeGreaterThan(10);
    // One pass over the page's links: a selector per lesson is slow on a page of 500 cards.
    const links = new Map(
      [...h.routeNativeElement!.querySelectorAll<HTMLAnchorElement>('a[id]')].map((link) => [
        link.id,
        link.getAttribute('href'),
      ]),
    );
    for (const lesson of racing)
      expect(links.get(lesson.id), lesson.id).toBe(`/lesson/${lesson.id}/race`);
  });
});
