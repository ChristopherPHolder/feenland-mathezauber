import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, ParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { vi } from 'vite-plus/test';
import { NumberWallComponent } from './number-wall.component';
import { GameAudio } from '../../shared/game-audio';
import { LocaleService } from '../../core/locale';
import { ProgressService } from '../../core/progress';
import { NumberWallStore } from './number-wall-store';
import {
  BrickId,
  fewestSwaps,
  levelPosition,
  nextBrick,
  slipFor,
  swapped,
  valueOf,
  Wall,
  WallLevel,
} from './number-wall';
import { recordedRounds } from '../../testing/recorded-rounds';

describe('Number wall game', () => {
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
    TestBed.configureTestingModule({
      imports: [NumberWallComponent],
      providers: [provideRouter([])],
    });
    TestBed.overrideComponent(NumberWallComponent, {
      set: { providers: [{ provide: GameAudio, useValue: sound }] },
    });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.clearAllMocks();
  });
  it('opens the start screen of the level a URL asks for, also a later one on the same page', () => {
    const query = new BehaviorSubject<ParamMap>(convertToParamMap({ level: 4 }));
    TestBed.overrideProvider(ActivatedRoute, { useValue: { queryParamMap: query } });
    const fixture = TestBed.createComponent(NumberWallComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const wall = fixture.componentInstance as unknown as {
      chosen: () => number;
      phase: () => string;
    };
    expect([wall.chosen(), wall.phase()]).toEqual([4, 'intro']);
    expect(element.querySelector('.ui-level[aria-pressed="true"]')?.textContent?.trim()).toBe('8');
    expect(element.querySelector('ui-game-bar')?.textContent).toContain(
      'Level 8 of 20 · Two missing bricks',
    );
    // The school book's "next in the book" from wall level 4 to level 10 changes only the query.
    query.next(convertToParamMap({ level: 10 }));
    fixture.detectChanges();
    expect([wall.chosen(), wall.phase()]).toEqual([10, 'intro']);
  });
  /**
   * Most tests race the troll at the normal pace, as players did before the start screen
   * defaulted to no troll; `newPlayer` keeps the empty save a first visit has.
   */
  function setup(locale: 'en' | 'de' = 'en', { newPlayer = false } = {}) {
    if (!newPlayer && !localStorage.getItem('feenland.number-wall.v1'))
      localStorage.setItem(
        'feenland.number-wall.v1',
        JSON.stringify({ version: 1, ratings: {}, bestStreak: 0, gems: 0, pace: 'steady' }),
      );
    const fixture = TestBed.createComponent(NumberWallComponent);
    TestBed.inject(LocaleService).select(locale);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const click = (text: string) => {
      const button = [...element.querySelectorAll('button')].find(
        (button) =>
          button.textContent?.trim().startsWith(text) || button.getAttribute('aria-label') === text,
      );
      expect(button, text).toBeTruthy();
      button!.click();
      fixture.detectChanges();
    };
    const key = (key: string) => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      fixture.detectChanges();
    };
    const wait = (ms: number) => {
      vi.advanceTimersByTime(ms);
      fixture.detectChanges();
    };
    const status = () =>
      element.querySelector('[role="status"] > span:last-child')?.textContent?.trim() ?? '';
    const openBricks = () => [...element.querySelectorAll<HTMLButtonElement>('.brick.open')];
    const typeNumber = (value: number) => {
      for (const digit of String(value)) {
        const key = [...element.querySelectorAll<HTMLButtonElement>('.pad .key')].find(
          (key) => key.textContent?.trim() === digit,
        );
        key!.click();
        fixture.detectChanges();
      }
      click('Check');
    };
    /** Read the solution from the component's wall so the test never depends on randomness. */
    const answerFor = (button: HTMLButtonElement) => {
      const wall = fixture.componentInstance['wall']()!;
      return wall.rows[Number(button.dataset['row'])]![Number(button.dataset['col'])]!;
    };
    const solveSelected = () => {
      const brick = openBricks().find((brick) => brick.getAttribute('aria-pressed') === 'true')!;
      typeNumber(answerFor(brick));
    };
    const gems = () => element.querySelector('.points strong')?.textContent?.trim();
    /** Picks a level in the start screen's level row by its number, then starts it. */
    const play = (position: number) => {
      const pill = [...element.querySelectorAll<HTMLButtonElement>('.ui-level')].find(
        (pill) => pill.textContent?.trim() === String(position),
      );
      expect(pill, `level ${position}`).toBeTruthy();
      pill!.click();
      fixture.detectChanges();
      click(fixture.componentInstance['i'].t('numberWallPlay'));
    };
    return {
      play,
      fixture,
      element,
      click,
      key,
      wait,
      status,
      openBricks,
      typeNumber,
      answerFor,
      solveSelected,
      gems,
    };
  }

  it('opens every level from the level row, films its step and remembers the troll speed', () => {
    const { fixture, element } = setup('en', { newPlayer: true });
    const pills = element.querySelectorAll<HTMLButtonElement>('.ui-level');
    expect(pills).toHaveLength(20);
    expect(element.querySelector('.ui-level[aria-pressed="true"]')?.textContent?.trim()).toBe('1');
    expect(element.querySelector('h2')?.textContent).toBe('Tiny walls');
    expect(element.querySelector('.film')?.getAttribute('data-kind')).toBe('up');
    pills[2]!.click();
    fixture.detectChanges();
    expect(element.querySelector('h2')?.textContent).toBe('A bottom brick is missing');
    expect(element.querySelector('.film')?.getAttribute('data-kind')).toBe('down');
    expect(element.querySelector('ui-game-bar')?.textContent).toContain('Level 3 of 20');
    pills[7]!.click();
    fixture.detectChanges();
    expect(element.querySelector('.film')?.getAttribute('data-kind')).toBe('start');
    // Every new kind of wall has a film of its own.
    const films = [12, 14, 15, 16, 17, 18, 19, 20].map((level) => {
      pills[levelPosition(level as WallLevel) - 1]!.click();
      fixture.detectChanges();
      return element.querySelector('.film')?.getAttribute('data-kind');
    });
    expect(films).toEqual([
      'twins',
      'hundred',
      'wrong',
      'order',
      'times',
      'timesTall',
      'start',
      'master',
    ]);
    // Four paces in radio cards; a new player starts without the troll.
    const radios = [...element.querySelectorAll<HTMLInputElement>('input[name="wall-pace"]')];
    expect(radios).toHaveLength(4);
    expect(radios.find((radio) => radio.checked)?.value).toBe('relaxed');
    expect(element.querySelector('.ui-pace-card.is-selected')?.textContent).toContain('No troll');
    radios[3]!.click();
    fixture.detectChanges();
    expect(element.querySelector('.ui-pace-card.is-selected')?.textContent).toMatch(
      /Troll in 20\ss/,
    );
    expect(JSON.parse(localStorage.getItem('feenland.number-wall.v1')!).pace).toBe('quick');
    // The troll is drawn, never the emoji.
    expect(element.textContent).not.toContain('🧌');
    expect(element.querySelectorAll('.pace-art app-wall-troll-face')).toHaveLength(4);
  });

  it('leaves Enter to a focused link or button outside the wall, so All games still opens', () => {
    const { element, click, status } = setup();
    click('Build the magic wall');
    const pad = [...element.querySelectorAll<HTMLButtonElement>('.pad .key')];
    pad.find((key) => key.textContent?.trim() === '1')!.click();
    const before = status();
    const back = element.querySelector<HTMLAnchorElement>('ui-game-bar a.ui-pill')!;
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    back.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(false);
    expect(status()).toBe(before);
  });

  it('starts the first level without a star from the big button', () => {
    localStorage.setItem(
      'feenland.number-wall.v1',
      JSON.stringify({
        version: 1,
        ratings: { 5: 3, 1: 3 },
        bestStreak: 0,
        gems: 0,
        pace: 'relaxed',
      }),
    );
    const { element, click } = setup();
    // Levels are listed easiest first: tiny walls (5), then the original levels 1 and 2.
    expect(element.querySelector('.ui-level[aria-pressed="true"]')?.textContent?.trim()).toBe('3');
    expect(element.querySelectorAll('.ui-level.is-starred')).toHaveLength(2);
    expect(element.querySelectorAll('.castle .is-done')).toHaveLength(2);
    click('Build the magic wall');
    expect(element.querySelector('app-game-header')?.textContent).toContain('Level 3');
  });

  it.each(['keypad', 'keyboard'] as const)(
    'waits for submission so a two-digit answer can be corrected with the %s',
    (input) => {
      const { fixture, element, click, key, status, play } = setup();
      play(2);
      fixture.componentInstance['walls'].set([
        { level: 1, rows: [[7, 8], [15]], missing: [{ row: 1, col: 0 }] },
      ]);
      const digit = (value: string) => (input === 'keypad' ? click(value) : key(value));
      digit('1');
      digit('6');
      expect(status()).toBe('Your number: 16');
      expect(sound.effect).not.toHaveBeenCalledWith('wrong');
      if (input === 'keypad') element.querySelector<HTMLButtonElement>('.key.erase')!.click();
      else key('Backspace');
      digit('5');
      expect(status()).toBe('Your number: 15');
      expect(fixture.componentInstance['filled']()).toEqual([]);
      if (input === 'keypad') click('Check');
      else key('Enter');
      expect(status()).toContain('Wall built! +3 gems!');
      expect(fixture.componentInstance['firstTry']()).toBe(1);
    },
  );

  it.each(['keypad', 'keyboard'] as const)(
    'accepts 100 without checking its prefix with the %s',
    (input) => {
      const { fixture, click, key, status, play } = setup();
      play(5);
      fixture.componentInstance['walls'].set([
        { level: 6, rows: [[40, 60], [100]], missing: [{ row: 1, col: 0 }] },
      ]);
      fixture.componentInstance['selected'].set({ row: 1, col: 0 });
      const digit = (value: string) => (input === 'keypad' ? click(value) : key(value));
      digit('1');
      digit('0');
      expect(status()).toBe('Your number: 10');
      digit('0');
      expect(status()).toBe('Your number: 100');
      digit('0');
      expect(status()).toBe('Your number: 100');
      expect(sound.effect).not.toHaveBeenCalledWith('wrong');
      if (input === 'keypad') click('Check');
      else key('Enter');
      expect(status()).toContain('Wall built! +3 gems!');
      expect(fixture.componentInstance['firstTry']()).toBe(1);
    },
  );

  it('builds eight fast walls, collects gems, earns three stars and offers the next level', () => {
    const rounds = recordedRounds();
    const { element, click, status, solveSelected, gems, play } = setup();
    play(2);
    expect(element.querySelector('app-game-header')?.textContent).toContain('The top brick');
    expect(sound.start).toHaveBeenCalled();
    expect(element.querySelector('.troll')).toBeTruthy();
    for (let wall = 0; wall < 8; wall++) {
      solveSelected();
      expect(status()).toContain('Wall built! +3 gems! Super fast!');
      expect(element.querySelector('.brick.filled')).toBeTruthy();
      expect(element.querySelectorAll('app-wall-reward .row.is-earned')).toHaveLength(3);
      expect(gems()).toBe(String((wall + 1) * 3));
      click(wall < 7 ? 'Next wall' : 'You earned a star!');
    }
    expect(element.textContent).toContain('Three stars!');
    expect(element.querySelector('.summary-lead')?.textContent?.trim()).toBe('You built 8 walls.');
    const reward = (name: string) =>
      element.querySelector(`.reward.${name}`)?.textContent?.replace(/\s+/g, ' ').trim();
    expect(reward('gems')).toBe('💎+24 Gems');
    expect(reward('first-try')).toBe('✨8 / 8 Right first time');
    expect(reward('streak')).toBe('⚡8 Best streak');
    expect(reward('troll')).toBe('0 Knocked down');
    expect(element.querySelector('.summary-fairy img')).toBeTruthy();
    expect(element.querySelectorAll('.star-row ui-icon.earned')).toHaveLength(3);
    const store = TestBed.inject(NumberWallStore);
    expect(store.rating(1)).toBe(3);
    expect(store.save()).toMatchObject({ gems: 24, bestStreak: 8 });
    expect(rounds()).toEqual([{ levelId: 'number-wall', stars: 3, correct: 8, mistakes: 0 }]);
    expect(TestBed.inject(ProgressService).progress().completed).toContain('number-wall');
    expect(TestBed.inject(ProgressService).progress().mastered).toEqual([]);
    click('Next level');
    expect(element.querySelector('app-game-header')?.textContent).toContain('Level 3');
  });

  it('lets the troll bonk the wall, break hearts and knock it down after three hits', () => {
    const rounds = recordedRounds();
    const { element, click, wait, status, solveSelected, gems, openBricks, play } = setup();
    const hearts = () => element.querySelectorAll('.heart:not(.lost)').length;
    play(2);
    expect(hearts()).toBe(3);
    solveSelected();
    expect(gems()).toBe('3');
    click('Next wall');
    wait(39_900);
    expect(status()).not.toContain('troll');
    wait(200);
    expect(status()).toContain('Bonk! The troll hit the wall. Hearts left: 2. Build faster!');
    expect(hearts()).toBe(2);
    expect(gems()).toBe('3');
    expect(sound.effect).toHaveBeenLastCalledWith('damage');
    expect(element.querySelector('.troll.bump')).toBeTruthy();
    expect(element.querySelector('.wall.hit')).toBeTruthy();
    expect(element.querySelector('.troll')?.getAttribute('aria-valuenow')).toBe('100');
    expect(element.querySelectorAll('.crack')).toHaveLength(1);
    // The clock waits while he staggers back to the start of the road.
    wait(1_500);
    expect(element.querySelector('.troll.bump')).toBeNull();
    expect(Number(element.querySelector('.troll')?.getAttribute('aria-valuenow'))).toBeLessThan(5);
    wait(40_100);
    expect(status()).toContain('Hearts left: 1');
    expect(element.querySelectorAll('.crack')).toHaveLength(2);
    wait(1_500);
    wait(40_100);
    expect(status()).toContain('Crash! The troll knocked the wall down. Build it again!');
    expect(hearts()).toBe(0);
    expect(element.querySelector('.wall.crumble')).toBeTruthy();
    expect(element.querySelector('.troll.victory')).toBeTruthy();
    expect(element.querySelector('.pad')).toBeNull();
    click('Build it again');
    expect(hearts()).toBe(3);
    expect(element.querySelector('.wall.crumble')).toBeNull();
    expect(element.querySelector('.troll')?.getAttribute('aria-valuenow')).toBe('0');
    expect(openBricks()).toHaveLength(1);
    solveSelected();
    expect(status()).toContain('Wall built! +3 gems! Super fast!');
    expect(gems()).toBe('6');
    for (let wall = 2; wall < 8; wall++) {
      click('Next wall');
      solveSelected();
    }
    click('You earned a star!');
    expect(element.querySelector('.reward.troll strong')?.textContent).toBe('1');
    // The troll is no wrong answer, and the rebuilt wall's brick counts once.
    expect(rounds()).toEqual([
      { levelId: 'number-wall', stars: expect.any(Number), correct: 8, mistakes: 0 },
    ]);
    expect(element.querySelector('.reward.troll app-wall-troll')?.classList).toContain(
      'is-cheering',
    );
  });

  it('hands the 3D castle a frame that counts every wall, brick, miss and bonk once', () => {
    const { fixture, click, wait, typeNumber, openBricks, answerFor, play } = setup();
    const frame = () => fixture.componentInstance['frame']();
    play(1);
    const first = frame();
    expect(first.rows).toEqual(fixture.componentInstance['wall']()!.rows);
    expect(first.selected).toEqual({ row: 1, col: 0 });
    expect(first.pair).toEqual({ row: 0, col: 0 });
    expect(first.troll).toBe(0);
    const brick = openBricks()[0]!;
    const answer = answerFor(brick);
    typeNumber(answer === 1 ? 2 : 1);
    expect(frame().misses).toBe(first.misses + 1);
    typeNumber(answer);
    expect(frame()).toMatchObject({
      placed: first.placed + 1,
      justFilled: { row: 1, col: 0 },
      built: true,
      pair: undefined,
    });
    click('Next wall');
    expect(frame().build).toBe(first.build + 1);
    wait(40_100);
    expect(frame()).toMatchObject({ bonks: first.bonks + 1, trollBump: true, cracks: 1 });
  });

  it('earns fairy dust after three bricks in a row and uses it to freeze the troll', () => {
    const { fixture, element, click, wait, status, solveSelected, play } = setup();
    play(1);
    expect(element.querySelector<HTMLButtonElement>('.dust')?.disabled).toBe(true);
    for (let wall = 0; wall < 3; wall++) {
      solveSelected();
      click('Next wall');
    }
    expect(element.querySelector('.dust strong')?.textContent).toBe('1');
    expect(element.querySelector('.dust')?.classList).toContain('ready');
    const dust = element.querySelector<HTMLButtonElement>('button.dust')!;
    expect(dust.textContent?.replace(/\s+/g, ' ').trim()).toBe('Fairy dust 1 / 3');
    dust.click();
    fixture.detectChanges();
    expect(status()).toMatch(/^Fairy dust! The troll is asleep\. Trick: \d+ \+ \d+ = \?/);
    expect(element.querySelector('.dust')?.classList).not.toContain('ready');
    expect(element.querySelector('app-wall-troll .sleep-clock')).toBeTruthy();
    expect(element.querySelectorAll('.troll .frost span').length).toBeGreaterThan(0);
    expect(element.querySelector('.troll.asleep')).toBeTruthy();
    expect(element.querySelector('app-wall-troll')?.classList).toContain('is-asleep');
    expect(element.querySelector('.dust strong')?.textContent).toBe('0');
    wait(8_000);
    expect(element.querySelector('.troll.asleep')).toBeNull();
    expect(element.querySelector('app-wall-troll')?.classList).not.toContain('is-asleep');
    expect(element.querySelector('.troll')).toBeTruthy();
  });

  it('draws no rule picture when the hint asks for the other brick first', () => {
    const { fixture, element, status, play } = setup();
    play(3);
    fixture.componentInstance['feedback'].set({ kind: 'hint', hint: { kind: 'fillOther' } });
    fixture.detectChanges();
    expect(status()).toBe('Fill the other glowing brick first.');
    // The add-the-two-below picture would contradict the words, so the status shows only the text.
    expect(element.querySelector('.status .hint-wall')).toBeNull();
    expect(element.querySelector('app-wall-scene')?.classList).toContain('is-hinting');
  });

  it('says one gem, not one gems, for a wall worth a single gem', () => {
    const { fixture, status, play } = setup();
    play(3);
    const won = { kind: 'built', perfect: false, fast: false } as const;
    fixture.componentInstance['feedback'].set({ ...won, gems: 1 });
    fixture.detectChanges();
    expect(status()).toBe('Wall built! +1 gem!');
    fixture.componentInstance['feedback'].set({ ...won, gems: 2 });
    fixture.detectChanges();
    expect(status()).toBe('Wall built! +2 gems!');
  });

  it('gives a gentle retry, then the rule as a picture, and never gives the answer away', () => {
    localStorage.setItem(
      'feenland.number-wall.v1',
      JSON.stringify({ version: 1, stars: [1], bestStreak: 0 }),
    );
    const { fixture, element, key, status, openBricks, answerFor, typeNumber, play } = setup();
    expect(TestBed.inject(NumberWallStore).rating(1)).toBe(1);
    play(3);
    const brick = openBricks()[0]!;
    const answer = answerFor(brick);
    // Neither the answer nor a known slip (adding where the wall takes away), which has its own hint.
    const game = fixture.componentInstance;
    const slip = (value: number) =>
      slipFor(game['wall']()!, game['selected']()!, game['filled'](), value);
    const wrong = [10, 11, 12].find((value) => value !== answer && !slip(value))!;
    const miss = () => {
      key(String(Math.floor(wrong / 10)));
      key(String(wrong % 10));
      key('Enter');
    };
    miss();
    expect(status()).toMatch(/^Not quite\. Try again! Trick: \d+ \+ \? = \d+\. Count up from/);
    expect(element.querySelector('.brick.wobble')).toBeTruthy();
    expect(sound.effect).toHaveBeenLastCalledWith('wrong');
    expect(element.querySelector('.hint-wall')).toBeNull();
    miss();
    expect(status()).toMatch(/^Trick: \d+ \+ \? = \d+\. Count up from/);
    expect(element.querySelector('.status .hint-wall .ask')?.textContent).toBe('?');
    expect(element.querySelector('app-wall-scene')?.classList).toContain('is-hinting');
    for (let attempt = 0; attempt < 4; attempt++) miss();
    // However many misses, the help names the rule and the two bricks, never the result, and
    // there is no button that fills the brick in.
    expect(status()).toMatch(/^Trick: \d+ \+ \? = \d+\. Count up from \d+ to \d+\.$/);
    expect(element.querySelector('.show-me')).toBeNull();
    expect(element.querySelector('.number-line')).toBeNull();
    expect(openBricks()).toHaveLength(1);
    typeNumber(answer);
    expect(element.querySelector('app-wall-scene')?.classList).not.toContain('is-hinting');
    expect(status()).toMatch(/^Wall built! \+\d gems?!/);
    // The prize card shows the gem won and the one missed for mistakes, still to win next time.
    const rows = [...element.querySelectorAll('app-wall-reward .row')];
    expect(rows[0]?.textContent).toContain('Wall built');
    expect(rows[0]?.classList).toContain('is-earned');
    expect(rows[1]?.textContent).toContain('No mistakes');
    expect(rows[1]?.textContent).toContain('+0');
    expect(rows[1]?.classList).not.toContain('is-earned');
  });

  it('lets the child find where to start, and costs nothing for a brick that cannot be known yet', () => {
    const { fixture, element, click, key, status, openBricks, gems, play } = setup();
    play(8);
    const game = fixture.componentInstance;
    // The first find-where-to-start level opens with the film; keys rest until it closes.
    expect(element.querySelector('ui-coach-dialog app-wall-start-demo')).toBeTruthy();
    key('3');
    expect(game['entry']()).toBe('');
    click('Let’s build!');
    expect(element.querySelector('ui-coach-dialog')).toBeNull();
    expect(localStorage.getItem('feenland.number-wall.start-demo')).toBe('true');
    // 3 4 5 → 7 9 → 16 with the left bottom brick and the brick above it hidden.
    game['walls'].set([
      {
        level: 4,
        rows: [[3, 4, 5], [7, 9], [16]],
        missing: [
          { row: 0, col: 0 },
          { row: 1, col: 0 },
        ],
      },
    ]);
    game['beginWall']();
    fixture.detectChanges();
    expect(openBricks().every((brick) => brick.getAttribute('aria-pressed') === 'false')).toBe(
      true,
    );
    expect(status()).toBe('Which brick can you work out first? Tap it.');
    // A digit with no brick lit wiggles the line asking for a brick.
    key('3');
    expect(element.querySelector('.status.nudge')).toBeTruthy();
    const bottom = openBricks().find((brick) => brick.dataset['row'] === '0')!;
    bottom.click();
    fixture.detectChanges();
    expect(status()).toMatch(/^Not this one yet: it needs two numbers around it\./);
    expect(element.querySelector('.dust')?.hasAttribute('disabled')).toBe(true);
    // A guess on it is no mistake: no miss, no troll cheer, the streak and the gem stay.
    key('8');
    key('Enter');
    expect(status()).toMatch(/^Not this one yet/);
    expect(game['misses']()).toBe(0);
    expect(game['frame']().misses).toBe(0);
    const above = openBricks().find((brick) => brick.dataset['row'] === '1')!;
    above.click();
    fixture.detectChanges();
    expect(status()).toBe('Tap a glowing brick, then type its number.');
    key('7');
    key('Enter');
    // The next brick lit is one the child can work out now.
    expect(openBricks()[0]?.getAttribute('aria-pressed')).toBe('true');
    key('3');
    key('Enter');
    expect(status()).toMatch(/Every brick on the first try/);
    expect(gems()).toBe('3');
  });

  it('lets the child choose which glowing brick to fill in level 4, in German and without a troll', () => {
    localStorage.setItem(
      'feenland.number-wall.v1',
      JSON.stringify({ version: 1, ratings: { 1: 2, 2: 1, 3: 3 }, bestStreak: 2, pace: 'relaxed' }),
    );
    // The film was seen on an earlier visit, so the wall opens straight away.
    localStorage.setItem('feenland.number-wall.start-demo', 'true');
    const { fixture, element, key, status, openBricks, answerFor, play } = setup('de');
    play(8);
    expect(element.querySelector('.troll')).toBeNull();
    expect(openBricks()).toHaveLength(2);
    const second = openBricks().find((brick) => brick.getAttribute('aria-pressed') === 'false')!;
    second.click();
    fixture.detectChanges();
    expect(second.getAttribute('aria-pressed')).toBe('true');
    const answer = answerFor(second);
    for (const digit of String(answer)) key(digit);
    key('Enter');
    expect(status()).toBe(`Ja! ${answer} passt genau.`);
    expect(openBricks()).toHaveLength(1);
    expect(element.querySelector('[aria-label="Zahlenfeld"]')).toBeTruthy();
    expect(element.querySelector('.key.check')?.hasAttribute('disabled')).toBe(true);
    expect(element.querySelector('ui-coach-dialog')).toBeNull();
  });

  it('opens the where-to-start film from the ? button and holds the troll while it plays', () => {
    localStorage.setItem('feenland.number-wall.start-demo', 'true');
    const { fixture, element, click, wait, play } = setup();
    play(8);
    const game = fixture.componentInstance;
    expect(element.querySelector('ui-coach-dialog')).toBeNull();
    wait(1000);
    const before = game['trollProgress']()!;
    expect(before).toBeGreaterThan(0);
    click('Show me where to start');
    expect(element.querySelector('app-wall-start-demo .film')).toBeTruthy();
    wait(3000);
    expect(game['trollProgress']()).toBe(before);
    click('Let’s build!');
    wait(1000);
    expect(game['trollProgress']()).toBeGreaterThan(before);
    // Every other level shows its own step behind the "?".
    game['start'](1);
    fixture.detectChanges();
    click('Show me the trick');
    expect(element.querySelector('app-wall-start-demo .film')?.getAttribute('data-kind')).toBe(
      'up',
    );
  });

  it('reads adding instead of taking away and points at the rule without the result', () => {
    const { fixture, element, status, typeNumber, play } = setup();
    play(2);
    const game = fixture.componentInstance;
    // 12 + ? = 22 on the bottom right: 34 means the child added 12 and 22.
    game['walls'].set([{ level: 2, rows: [[12, 10], [22]], missing: [{ row: 0, col: 1 }] }]);
    game['beginWall']();
    fixture.detectChanges();
    typeNumber(34);
    expect(status()).toBe('The brick above is bigger. What do you add to 12 to make 22?');
    expect(status()).not.toContain('10');
    expect(element.querySelector('.status .hint-wall .hint-row .ask')?.textContent).toBe('?');
    expect(sound.effect).toHaveBeenLastCalledWith('wrong');
    // Any other wrong number gets the gentle retry.
    typeNumber(11);
    expect(status()).toMatch(/^Trick: 12 \+ \? = 22\./);
    // On an adding brick, taking one from the other is the slip: 9 − 4 instead of 9 + 4.
    game['walls'].set([{ level: 1, rows: [[9, 4], [13]], missing: [{ row: 1, col: 0 }] }]);
    game['beginWall']();
    fixture.detectChanges();
    typeNumber(5);
    expect(status()).toBe('The brick on top is bigger than both: put 9 and 4 together.');
    expect(element.querySelector('.status .hint-wall > .ask')?.textContent).toBe('?');
  });

  it('brings one missed wall back at the end of the run, with new numbers, for bonus gems', () => {
    const rounds = recordedRounds();
    localStorage.setItem(
      'feenland.number-wall.v1',
      JSON.stringify({ version: 1, ratings: {}, bestStreak: 0, gems: 0, pace: 'relaxed' }),
    );
    const {
      fixture,
      element,
      click,
      status,
      solveSelected,
      typeNumber,
      openBricks,
      answerFor,
      play,
    } = setup();
    play(2);
    const game = fixture.componentInstance;
    const first = game['walls']()[0]!;
    // A slip on the first wall, then every wall built.
    const brick = openBricks()[0]!;
    typeNumber(answerFor(brick) + 1);
    solveSelected();
    for (let wall = 1; wall < 8; wall++) {
      click('Next wall');
      solveSelected();
    }
    expect(element.querySelectorAll('.progress-brick')).toHaveLength(8);
    click('One more: a tricky wall again');
    const fixUp = game['wall']()!;
    expect(fixUp.missing).toEqual(first.missing);
    expect(fixUp.rows[0]!.join()).not.toBe(first.rows[0]!.join());
    expect(element.querySelector('.fix-up-tag')?.textContent).toContain('Fix-up wall');
    expect(element.querySelectorAll('.progress-brick')).toHaveLength(9);
    expect(element.querySelector('.progress-brick.is-fix-up.current')).toBeTruthy();
    expect(element.querySelector('.hud [role=progressbar]')?.getAttribute('aria-valuemax')).toBe(
      '9',
    );
    const gemsBefore = game['gems']();
    solveSelected();
    expect(status()).toMatch(/^Fixed! You beat the tricky wall\. \+2 gems!/);
    expect(game['gems']()).toBe(gemsBefore + 2);
    // It comes back once: the next tap ends the level, and the stars still count eight walls.
    click('You earned a star!');
    expect(element.querySelector('.summary-lead')?.textContent?.trim()).toBe('You built 9 walls.');
    expect(rounds()).toEqual([{ levelId: 'number-wall', stars: 3, correct: 7, mistakes: 1 }]);
    expect(element.querySelectorAll('.star-row ui-icon.earned')).toHaveLength(3);
  });

  it('ends the run without a fix-up wall when every wall went right', () => {
    const { fixture, click, solveSelected, play } = setup();
    play(2);
    for (let wall = 0; wall < 8; wall++) {
      solveSelected();
      if (wall < 7) click('Next wall');
    }
    expect(fixture.componentInstance['fixUpNext']()).toBe(false);
    click('You earned a star!');
    expect(fixture.componentInstance['phase']()).toBe('summary');
  });

  describe('the newer kinds of wall', () => {
    /** Opens a level with a wall of its kind that never changes, the film seen before. */
    function open(level: WallLevel, wall: Omit<Wall, 'level'>) {
      localStorage.setItem(
        'feenland.number-wall.films',
        JSON.stringify(['twins', 'hundred', 'wrong', 'order', 'times', 'timesTall']),
      );
      const game = setup();
      game.play(levelPosition(level));
      const component = game.fixture.componentInstance;
      component['walls'].set([{ level, ...wall }]);
      component['beginWall']();
      game.fixture.detectChanges();
      const brick = ({ row, col }: BrickId) =>
        game.element.querySelector<HTMLButtonElement>(
          `.brick[data-row="${row}"][data-col="${col}"]`,
        )!;
      const tap = (row: number, col: number) => {
        brick({ row, col }).click();
        game.fixture.detectChanges();
      };
      return { ...game, component, brick, tap };
    }
    const top = { row: 2, col: 0 };

    it('opens a film once for each new kind of wall, also in the middle of a level', () => {
      const { fixture, element, click, play } = setup();
      play(levelPosition(20));
      const game = fixture.componentInstance;
      const film = () =>
        element.querySelector('ui-coach-dialog .film')?.getAttribute('data-kind') ?? undefined;
      expect(film()).toBe('twins');
      expect(element.querySelector('ui-coach-dialog h2')?.textContent).not.toContain('start');
      click('Let’s build!');
      expect(film()).toBeUndefined();
      const seen: (string | undefined)[] = [];
      for (let wall = 1; wall < 5; wall++) {
        game['wallIndex'].set(wall);
        game['beginWall']();
        fixture.detectChanges();
        seen.push(film());
        if (game['coaching']()) click('Let’s build!');
      }
      expect(seen).toEqual(['wrong', 'order', 'timesTall', 'start']);
      game['start'](20);
      fixture.detectChanges();
      expect(film()).toBeUndefined();
      expect(JSON.parse(localStorage.getItem('feenland.number-wall.films')!)).toEqual([
        'twins',
        'wrong',
        'order',
        'timesTall',
      ]);
    });

    it('fills both twins with one number, and keeps what was typed when the other is tapped', () => {
      const twins = [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
      ] as const;
      const { component, element, key, status, tap, openBricks } = open(12, {
        rows: [[7, 7], [14]],
        missing: twins,
        twins,
      });
      expect(status()).toBe('These two are twins: the same number twice. Which number is it?');
      expect(element.querySelectorAll('.brick.twin .bow')).toHaveLength(2);
      expect(openBricks().map((brick) => brick.getAttribute('aria-pressed'))).toEqual([
        'true',
        'true',
      ]);
      // The number of both together is a slip with help of its own.
      for (const digit of ['1', '4', 'Enter']) key(digit);
      expect(status()).toBe('14 is both twins together. How much does one of them have?');
      expect(element.querySelectorAll('.brick.wobble')).toHaveLength(2);
      key('7');
      tap(0, 1);
      // The other twin is the same answer: what was typed stays, on both.
      expect(openBricks().map((brick) => brick.textContent?.trim())).toEqual(['7', '7']);
      key('Enter');
      expect(status()).toContain('Wall built!');
      expect(element.querySelectorAll('app-wall-scene .brick.filled')).toHaveLength(2);
      expect(component['totalBricks']()).toBe(1);
    });

    it('asks for the wrong brick, helps without naming it, and then takes the right number', () => {
      const { component, element, key, status, tap, brick, typeNumber, wait } = open(15, {
        rows: [[3, 2, 4], [5, 6], [11]],
        missing: [{ row: 1, col: 0 }],
        wrong: 8,
      });
      expect(status()).toMatch(/^The troll has swapped one brick\./);
      expect(element.querySelectorAll('button.brick')).toHaveLength(6);
      expect(brick({ row: 1, col: 0 }).textContent?.trim()).toBe('8');
      expect(element.querySelectorAll('.pad .key:enabled')).toHaveLength(0);
      key('5');
      expect(component['entry']()).toBe('');
      expect(element.querySelector('.status.nudge')).toBeTruthy();
      tap(0, 2);
      expect(status()).toMatch(/That brick is right\. Look for two bricks/);
      expect(brick({ row: 0, col: 2 }).classList).toContain('wobble');
      wait(600);
      tap(0, 1);
      expect(status()).toBe('Something is wrong here: 3 + 2 is not 8. Check these three bricks.');
      expect(element.querySelectorAll('.brick.pair')).toHaveLength(3);
      tap(1, 0);
      expect(status()).toBe('Found it! Which number belongs there?');
      expect(brick({ row: 1, col: 0 }).textContent?.trim()).toBe('?');
      typeNumber(5);
      expect(status()).toContain('Wall built!');
      // Two answers: finding it went wrong once, the number was right.
      expect(component['totalBricks']()).toBe(2);
      expect([...component['brickTries'].values()]).toEqual([false, true]);
    });

    it('swaps loose bricks until the wanted number is at the top, whatever the order', () => {
      const { component, element, status, tap, brick } = open(16, {
        rows: [[2, 5, 4], [7, 9], [16]],
        missing: [],
        start: [5, 2, 4],
      });
      const now = () => element.querySelector('app-wall-wish .now .number')?.textContent?.trim();
      expect(status()).toBe('Swap the loose bricks until 16 is at the top. Tap the first one.');
      expect(element.querySelector('.pad')).toBeNull();
      expect(element.querySelector('app-wall-scene .wish')?.textContent).toBe('16');
      expect([brick(top).textContent?.trim(), now()]).toEqual(['13', '13']);
      // The same brick again puts it down.
      tap(0, 0);
      expect(brick({ row: 0, col: 0 }).getAttribute('aria-pressed')).toBe('true');
      expect(status()).toBe('And now the brick it should change places with.');
      tap(0, 0);
      expect(brick({ row: 0, col: 0 }).getAttribute('aria-pressed')).toBe('false');
      // Outer bricks count once each, so this swap changes nothing at the top.
      const swap = () => {
        tap(0, 0);
        tap(0, 2);
      };
      swap();
      expect(status()).toBe('Now 13 is at the top. You want 16.');
      expect(sound.effect).not.toHaveBeenCalledWith('wrong');
      swap();
      expect(status()).toMatch(/^Trick: the brick in the middle counts twice/);
      // 4 5 2 also makes 16: any order that shows the wanted number is right.
      swap();
      tap(0, 1);
      tap(0, 2);
      expect(component['order']()).toEqual([4, 5, 2]);
      expect(status()).toMatch(/^Yes! 16 is at the top\. \+2 gems!/);
      expect(element.querySelectorAll('app-wall-scene .brick.filled')).toHaveLength(3);
      expect([...component['brickTries'].values()]).toEqual([false]);
    });

    it('works with times on a blue wall and knows adding as a slip', () => {
      const { fixture, element, status, typeNumber, component } = open(17, {
        rows: [[6, 7], [42]],
        missing: [{ row: 1, col: 0 }],
        times: true,
      });
      expect(status()).toBe('Blue wall, so it is times! Which number is missing?');
      expect(element.querySelector('app-wall-scene')?.classList).toContain('is-times');
      expect(element.querySelector('.wall .plus')?.textContent).toBe('×');
      expect(element.querySelector('.dock-rule .rule')?.textContent).toContain('multiplied');
      typeNumber(13);
      expect(status()).toBe('That is 6 + 7. On a blue wall you work out 6 × 7.');
      typeNumber(42);
      expect(status()).toContain('Wall built!');
      component['walls'].set([
        { level: 17, rows: [[6, 7], [42]], missing: [{ row: 0, col: 1 }], times: true },
      ]);
      component['beginWall']();
      fixture.detectChanges();
      typeNumber(8);
      typeNumber(5);
      expect(status()).toBe('Trick: 6 × ? = 42. Or share: 42 ÷ 6.');
    });

    it('gives long walls more troll time and tells the 3D castle what to draw', () => {
      const { component, wait, tap } = open(16, {
        rows: [[2, 5, 4], [7, 9], [16]],
        missing: [],
        start: [5, 2, 4],
      });
      const frame = () => component['frame']();
      // Three loose bricks are worth three gaps: 40 seconds, and 20 more for each after the first.
      wait(79_000);
      expect(frame().bonks).toBe(0);
      wait(1_500);
      expect(frame().bonks).toBe(1);
      expect(frame().marks).toMatchObject({ taps: 'bottom', wish: 16, times: false });
      expect(frame().rows).toEqual([[5, 2, 4], [7, 6], [13]]);
      const { swaps } = frame();
      tap(0, 0);
      expect(frame().marks?.picked).toEqual([{ row: 0, col: 0 }]);
      tap(0, 1);
      expect(frame()).toMatchObject({ swap: [0, 1], swaps: swaps + 1, built: true });
      expect(frame().marks?.taps).toBe('gaps');
    });

    it.each([12, 13, 14, 15, 16, 17, 18, 19, 20] as const)(
      'can be built to the last wall without a mistake: level %i',
      (level) => {
        localStorage.setItem('feenland.number-wall.start-demo', 'true');
        const rounds = recordedRounds();
        const { fixture, click, key, element, play } = setup();
        play(levelPosition(level));
        const game = fixture.componentInstance;
        const last = game['walls']().length - 1;
        for (let index = 0; index <= last; index++) {
          if (game['coaching']()) click('Let’s build!');
          const wall = game['wall']()!;
          if (wall.wrong !== undefined) game['select'](wall.missing[0]!);
          for (let turn = 0; turn < 6 && !game['built'](); turn++) {
            if (wall.start) {
              const wish = wall.rows.at(-1)![0]!;
              const pairs = wall.start.flatMap((_, a) =>
                wall.start!.slice(a + 1).map((_, b) => [a, a + 1 + b] as const),
              );
              const left = (order: readonly number[]) => fewestSwaps(order, wish) ?? 9;
              const now = left(game['order']());
              const [a, b] = pairs.find(([a, b]) => left(swapped(game['order'](), a, b)) < now)!;
              game['select']({ row: 0, col: a });
              game['select']({ row: 0, col: b });
              continue;
            }
            const brick = game['selected']() ?? nextBrick(wall, game['filled']())!;
            game['select'](brick);
            for (const digit of String(valueOf(wall, brick))) key(digit);
            key('Enter');
          }
          fixture.detectChanges();
          expect(game['built'](), JSON.stringify(wall)).toBe(true);
          click(index < last ? 'Next wall' : 'You earned a star!');
        }
        expect(element.querySelectorAll('.star-row ui-icon.earned')).toHaveLength(3);
        const [round] = rounds();
        expect(round).toMatchObject({ stars: 3, mistakes: 0 });
        expect(game['firstTry']()).toBe(game['totalBricks']());
        expect(round!.correct).toBe(game['totalBricks']());
      },
    );
  });
});
