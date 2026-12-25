import { describe, expect, it, vi, afterEach, beforeEach } from 'vite-plus/test';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { routes } from '../../app.routes';
import { emptyProgress } from '../../core/catalog';
import { ProgressService } from '../../core/progress';
import { GameMusic } from '../../shared/game-music';
import { LocaleService } from '../../core/locale';
import type { Locale } from '../../core/messages';
import { en as app } from '../../core/messages/en';
import { BUBBLE_PACE_KEY } from './bubble-pace';
import { COACH_KEY } from './coach-memory';
import { CrocodileGame } from './crocodile-game';
import { crocodileTranslations } from './crocodile-messages';
import { evaluate } from './comparison.fixture';
import { SnackKind, snackPoints } from './crocodile-score';
import { navigate, openRoute } from '../../testing/route-harness';
import { lessonGameLink, suggestedGame } from '../../core/schoolbook/lesson-games';
import { lessonKnowledge } from '../../core/schoolbook/lesson-plans';
import { LESSON_SNACKS } from '../../core/schoolbook/lesson-rounds';
import { beyond } from '../../core/schoolbook/statement';
import { lessonById, lessons } from '../../core/schoolbook/syllabus';
import type { ComparisonQuestion } from './comparison';
import { recordedRounds } from '../../testing/recorded-rounds';
import { POND_MUSIC } from './pond-music';

const labels = {
  '>': 'Greater than. The crocodile eats the left side.',
  '=': 'Equal. The crocodile is full.',
  '<': 'Less than. The crocodile eats the right side.',
};
function current(element: HTMLElement) {
  const [left, right] = [...element.querySelectorAll('.side-text')].map((side) =>
    evaluate({ text: side.textContent!.trim(), value: 0 }),
  );
  return { left, right, answer: left < right ? '<' : left > right ? '>' : '=' } as const;
}
function pick(element: HTMLElement, sign: keyof typeof labels) {
  element.querySelector<HTMLButtonElement>(`button[aria-label="${labels[sign]}"]`)!.click();
}
/** Level 1 (numbers up to 20) is a quick-look level with a longer round. */
const SNACKS = 15;
describe('the hungry crocodile game', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
    // Most tests play as a child who has already seen how to feed Kiki.
    localStorage.setItem(COACH_KEY, '1');
    TestBed.configureTestingModule({
      imports: [CrocodileGame],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: 'crocodile-1' })) },
        },
      ],
    });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  it('teaches the trick, feeds ten snacks and records three stars for a flawless round', () => {
    const rounds = recordedRounds();
    const play = vi.spyOn(GameMusic.prototype, 'play');
    const intensity = vi.spyOn(GameMusic.prototype, 'intensity');
    const win = vi.spyOn(GameMusic.prototype, 'win');
    const fixture = TestBed.createComponent(CrocodileGame);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain(crocodileTranslations.en.trick);
    expect(element.textContent).toContain('Level 2 of 17');
    expect(play).toHaveBeenLastCalledWith(POND_MUSIC, 0);
    element.querySelector<HTMLButtonElement>('.intro .primary')!.click();
    fixture.detectChanges();
    expect(play).toHaveBeenLastCalledWith(POND_MUSIC, 1);
    expect(TestBed.inject(ProgressService).progress().explored).toContain('numbers');
    expect(element.querySelectorAll('.choice').length).toBe(3);
    const seen = new Set<string>();
    let expectedScore = 0;
    for (let n = 0; n < SNACKS; n++) {
      expect(element.textContent).toContain(`${n} of ${SNACKS} snacks`);
      const board = element.querySelector<HTMLElement>('.board')!;
      const kind = board.dataset['snackKind'] as SnackKind;
      expect(kind).toBe(n === SNACKS - 1 ? 'boss' : kind);
      expectedScore += snackPoints(kind, n + 1);
      if (n === SNACKS - 1)
        expect(element.querySelector('.banner')?.textContent).toContain('big fish');
      const question = current(element);
      seen.add(question.answer);
      if (n === 0) {
        const key = { '<': 'ArrowRight', '>': 'ArrowLeft', '=': 'ArrowDown' }[question.answer];
        document.dispatchEvent(new KeyboardEvent('keydown', { key }));
      } else pick(element, question.answer);
      fixture.detectChanges();
      expect(element.querySelector('.slot-sign')?.textContent?.trim()).toBe(question.answer);
      expect(element.querySelector('.instruction')!.textContent).toContain(
        question.answer === '=' ? 'full' : 'bigger than',
      );
      expect(element.querySelector('.points-float')?.textContent).toBe(
        `+${snackPoints(kind, n + 1)}`,
      );
      if (n === 2)
        expect(element.querySelector('.banner')?.textContent).toContain('Three in a row');
      if (n === 5) expect(element.querySelector('.banner')?.textContent).toContain('frenzy');
      pick(element, question.answer === '=' ? '<' : '=');
      fixture.detectChanges();
      expect(element.querySelector('.slot-sign')?.textContent?.trim()).toBe(question.answer);
      vi.advanceTimersByTime(1400);
      fixture.detectChanges();
    }
    expect(seen).toEqual(new Set(['<', '=', '>']));
    // The frenzy brought the whole band in, and the flawless round gets the three-star fanfare.
    expect(intensity).toHaveBeenCalledWith(2);
    expect(win).toHaveBeenCalledExactlyOnceWith(3);
    expect(element.textContent).toContain(`Perfect pond! ${expectedScore} points.`);
    expect(element.querySelector('.score-line')?.textContent).toContain('New best score!');
    const unlocked = element.querySelector('.hat-unlocked')!;
    expect(unlocked.textContent).toContain('New hat for Kiki!');
    expect(unlocked.querySelector('strong')?.textContent).toBe('Party hat');
    // Kiki shows off the new hat in the reveal, and three filled stars land one after another.
    expect(unlocked.querySelector('app-crocodile svg.front')).not.toBeNull();
    expect(element.querySelectorAll('.stars .star.earned').length).toBe(3);
    expect(element.querySelectorAll('.hat-slot.owned').length).toBe(1);
    expect(element.querySelectorAll('.confetti span').length).toBe(SNACKS);
    expect(JSON.parse(localStorage.getItem('feenland.crocodile-scores.v1')!).best).toEqual({
      'crocodile-1': expectedScore,
    });
    // The hat just won goes straight on.
    expect(JSON.parse(localStorage.getItem('feenland.crocodile-scores.v1')!).worn).toBe('party');
    expect(element.querySelectorAll('.stars .earned').length).toBe(3);
    expect(element.querySelector('a.button.primary')!.getAttribute('href')).toBe(
      '/adventure/crocodile-2',
    );
    const progress = TestBed.inject(ProgressService).progress();
    expect(progress.mastered).toContain('crocodile-1');
    expect(progress.stars?.['crocodile-1']).toBe(3);
    expect(rounds()).toEqual([{ levelId: 'crocodile-1', stars: 3, correct: SNACKS, mistakes: 0 }]);
    // The winnings open over the card by themselves: three stars and the mastery award.
    const winnings = element.querySelector('.outcome ui-winnings-dialog')!;
    expect(winnings.querySelectorAll('.win-star.earned')).toHaveLength(3);
    expect(winnings.textContent).toContain(app.masteryEarned);
  });
  it('lets the child pick which won hat Kiki wears, and keeps the pick and the best scores', () => {
    localStorage.setItem(
      'feenland.progress',
      JSON.stringify({
        ...emptyProgress,
        completed: ['crocodile-1', 'crocodile-17'],
        stars: { 'crocodile-1': 2, 'crocodile-17': 3 },
      }),
    );
    localStorage.setItem(
      'feenland.crocodile-scores.v1',
      JSON.stringify({ version: 1, best: { 'crocodile-1': 120 } }),
    );
    let fixture = TestBed.createComponent(CrocodileGame);
    fixture.detectChanges();
    let element = fixture.nativeElement as HTMLElement;
    const picks = () => [...element.querySelectorAll<HTMLButtonElement>('.hat-pick')];
    expect(picks().map((button) => button.getAttribute('aria-label'))).toEqual([
      'Party hat, from level 2',
      'Unicorn horn, from level 17',
    ]);
    // Without a pick Kiki wears the hat of the hardest level won.
    expect(picks().map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    // Fifteen hats are still to win, each saying which level wins it.
    const locked = [...element.querySelectorAll('.hat-slot:not(.owned) .sr-only')];
    expect(locked).toHaveLength(15);
    expect(locked[0]?.textContent).toBe('Still to win: Lily pad hat. Earn two stars in level 1.');
    picks()[0]!.click();
    fixture.detectChanges();
    expect(picks().map((button) => button.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
    expect(JSON.parse(localStorage.getItem('feenland.crocodile-scores.v1')!)).toEqual({
      version: 1,
      best: { 'crocodile-1': 120 },
      worn: 'party',
    });
    // After a reload the pick still holds.
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [CrocodileGame],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: 'crocodile-1' })) },
        },
      ],
    });
    fixture = TestBed.createComponent(CrocodileGame);
    fixture.detectChanges();
    element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.hat-slot.worn .hat-pick')?.getAttribute('aria-label')).toBe(
      'Party hat, from level 2',
    );
  });
  it('shows help after a wrong pick, counts one mistake per snack and still offers the next level', () => {
    const rounds = recordedRounds();
    const fixture = TestBed.createComponent(CrocodileGame);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.intro .primary')!.click();
    fixture.detectChanges();
    const missed: ReturnType<typeof current>[] = [];
    // The three missed snacks swim back, so the round grows by three.
    for (let n = 0; n < SNACKS + 3; n++) {
      const question = current(element);
      expect(element.querySelector('.snack-count')!.textContent).toContain(
        `${n} of ${SNACKS + Math.min(n, 3)} snacks`,
      );
      if (n >= 3 && n < 6) {
        // Each comes back two snacks later with its sides swapped, marked in the snack bar.
        const before = missed[n - 3]!;
        expect([question.left, question.right]).toEqual([before.right, before.left]);
        expect(element.querySelector('.banner')?.textContent).toContain('swims back');
        expect(element.querySelector('.snacks li.current')!.classList).toContain('back');
        pick(element, question.answer);
        fixture.detectChanges();
        // A first try earns praise, unless the third in a row calls out the combo instead.
        expect(element.querySelector('.banner')?.textContent).toContain(
          n < 5 ? 'got it this time' : 'Three in a row',
        );
      }
      if (n < 3) {
        missed.push(question);
        const wrong = (['<', '=', '>'] as const).filter((sign) => sign !== question.answer);
        pick(element, wrong[0]);
        fixture.detectChanges();
        const instruction = () => element.querySelector('.instruction')!.textContent!;
        // A real space after "Try again!", so the inline phone-landscape card and screen readers
        // never run it into the rule.
        expect(instruction()).toMatch(/Try again! \S/);
        // Level 1 starts with Kiki's rule, whatever the right answer is.
        expect(instruction()).toContain(crocodileTranslations.en.ruleBigger);
        expect(element.querySelector('app-rule-hint .picture')).not.toBeNull();
        expect(element.querySelector('.slot-sign')).toBeNull();
        vi.advanceTimersByTime(900);
        fixture.detectChanges();
        // The rule stays up for the retry and never gives the worked-out values away.
        expect(element.querySelector('.bars')).toBeNull();
        expect(element.querySelector('.side-value')).toBeNull();
        expect(instruction()).toContain(crocodileTranslations.en.ruleBigger);
        expect(instruction()).not.toMatch(/\d/);
        pick(element, wrong[1]);
        fixture.detectChanges();
        // A second wrong pick offers a different way to compare, still without numbers.
        expect(instruction()).toContain(crocodileTranslations.en.ruleCountUp);
        expect(instruction()).not.toMatch(/\d{2}|[02-9]/);
        // Tapping the last choice straight away is ignored while Kiki shakes her head.
        pick(element, question.answer);
        fixture.detectChanges();
        expect(element.querySelector('.slot-sign')).toBeNull();
        vi.advanceTimersByTime(900);
        fixture.detectChanges();
      }
      pick(element, question.answer);
      fixture.detectChanges();
      vi.advanceTimersByTime(1400);
      fixture.detectChanges();
    }
    expect(element.textContent).toContain('Mistakes: 3');
    expect(element.textContent).toContain(crocodileTranslations.en.done);
    expect(element.textContent).toContain(`You fed the crocodile ${SNACKS + 3} snacks.`);
    expect(element.querySelector('.hat-unlocked')).toBeNull();
    expect(element.querySelectorAll('.hat-slot.owned').length).toBe(0);
    expect(element.querySelector('.confetti')).toBeNull();
    expect(element.querySelectorAll('.stars .earned').length).toBe(1);
    expect(element.textContent).toContain(crocodileTranslations.en.oneStar);
    expect(element.querySelector('a[href="/adventure/crocodile-2"]')).not.toBeNull();
    const progress = TestBed.inject(ProgressService).progress();
    expect(progress.completed).toContain('crocodile-1');
    expect(progress.mastered).not.toContain('crocodile-1');
    expect(progress.stars?.['crocodile-1']).toBe(1);
    // Three snacks took two or three picks each and swam back: three mistakes, counted once.
    expect(rounds()).toEqual([
      { levelId: 'crocodile-1', stars: 1, correct: SNACKS - 3, mistakes: 3 },
    ]);
  });
  it('keeps the 2D pond inside the 3D stage wherever WebGL is missing', () => {
    const fixture = TestBed.createComponent(CrocodileGame);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.intro .primary')!.click();
    fixture.detectChanges();
    const pond = element.querySelector('.board.pond')!;
    expect(pond.classList).not.toContain('in-3d');
    expect(pond.querySelector('app-three-stage canvas')?.getAttribute('aria-hidden')).toBe('true');
    expect(pond.querySelector('app-three-stage app-pond-scene')).not.toBeNull();
    expect(pond.querySelectorAll('button[data-side]').length).toBe(3);
  });
  it('holds the heron while the board waits for the 3D pond, with its numbers hidden', async () => {
    vi.stubGlobal('WebGL2RenderingContext', class {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as RenderingContext);
    try {
      localStorage.setItem(BUBBLE_PACE_KEY, 'normal');
      const fixture = TestBed.createComponent(CrocodileGame);
      // A world still downloading on a slow connection.
      Object.assign(fixture.componentInstance, { loadPond: () => new Promise(() => undefined) });
      fixture.detectChanges();
      const element = fixture.nativeElement as HTMLElement;
      element.querySelector<HTMLButtonElement>('.intro .primary')!.click();
      fixture.detectChanges();
      await vi.advanceTimersByTimeAsync(0);
      fixture.detectChanges();
      expect(element.querySelector('.board.pond')!.classList).toContain('in-3d');
      expect(element.querySelector('app-heron')).toBeNull();
      // The hold runs out: the 2D pond shows its numbers and only now does the heron set off.
      await vi.advanceTimersByTimeAsync(3000);
      fixture.detectChanges();
      expect(element.querySelector('.board.pond')!.classList).not.toContain('in-3d');
      expect(element.querySelector('app-heron.flying')).not.toBeNull();
      expect(element.querySelector('.banner')?.textContent).toContain('heron');
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it('puts a coin on each golden pad that shows what a first try is worth', () => {
    const fixture = TestBed.createComponent(CrocodileGame);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.intro .primary')!.click();
    fixture.detectChanges();
    const coins = () =>
      [...element.querySelectorAll('.side .coin')].map((c) => c.getAttribute('data-points'));
    let golden = 0;
    for (let n = 0; n < SNACKS; n++) {
      const kind = element.querySelector<HTMLElement>('.board')!.dataset['snackKind'];
      const question = current(element);
      if (kind === 'golden') {
        golden++;
        // Every earlier snack was a first try, so the coin carries the combo with it.
        const promised = `+${snackPoints('golden', n + 1)}`;
        expect(coins()).toEqual([promised, promised]);
        expect(element.querySelector('.board')!.classList.contains('frenzy')).toBe(n >= 6);
        // The coins are decoration: the pads keep their plain spoken names.
        expect(element.querySelector('.side')!.getAttribute('aria-label')).not.toContain('+');
      } else expect(coins()).toEqual([]);
      pick(element, question.answer);
      fixture.detectChanges();
      vi.advanceTimersByTime(1400);
      fixture.detectChanges();
    }
    expect(golden).toBe(2);
  });
  it('drops the golden coin back to base points after a wrong pick', () => {
    const fixture = TestBed.createComponent(CrocodileGame);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.intro .primary')!.click();
    fixture.detectChanges();
    for (let n = 0; n < SNACKS; n++) {
      const question = current(element);
      if (element.querySelector<HTMLElement>('.board')!.dataset['snackKind'] === 'golden') {
        pick(element, question.answer === '=' ? '<' : '=');
        fixture.detectChanges();
        const coin = element.querySelector('.side .coin')!;
        expect(coin.getAttribute('data-points')).toBe(`+${snackPoints('golden', 0)}`);
        return;
      }
      pick(element, question.answer);
      fixture.detectChanges();
      vi.advanceTimersByTime(1400);
      fixture.detectChanges();
    }
    throw new Error('no golden snack in the round');
  });
  it('starts neutral, previews each direction and returns to neutral after a snack', () => {
    const fixture = TestBed.createComponent(CrocodileGame);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.intro .primary')!.click();
    fixture.detectChanges();
    vi.advanceTimersByTime(20);
    fixture.detectChanges();
    expect(document.activeElement).not.toBe(element.querySelector('.choice'));
    expect(element.querySelector('.slot .waiting')).not.toBeNull();
    const left = element.querySelector<HTMLButtonElement>('.choice')!;
    left.dispatchEvent(new Event('focus'));
    fixture.detectChanges();
    expect(element.querySelector('.slot .profile.flip.open')).not.toBeNull();
    left.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(element.querySelector('.slot .waiting')).not.toBeNull();
    const right = element.querySelectorAll('.choice')[2];
    right.dispatchEvent(new Event('pointerenter'));
    fixture.detectChanges();
    expect(element.querySelector('.slot .profile.open:not(.flip)')).not.toBeNull();
    pick(element, current(element).answer);
    fixture.detectChanges();
    vi.advanceTimersByTime(1400);
    fixture.detectChanges();
    expect(element.querySelector('.slot .waiting')).not.toBeNull();
  });
  it('races the heron at the chosen pace: a slow snack is snatched, a quick one earns a bonus', () => {
    const fixture = TestBed.createComponent(CrocodileGame);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector<HTMLInputElement>('input[value=normal]')!.checked).toBe(false);
    element.querySelector<HTMLInputElement>('input[value=normal]')!.click();
    fixture.detectChanges();
    expect(localStorage.getItem(BUBBLE_PACE_KEY)).toBe('normal');
    element.querySelector<HTMLButtonElement>('.intro .primary')!.click();
    fixture.detectChanges();
    expect(element.querySelector('.banner')?.textContent).toContain('heron');
    const heron = element.querySelector<HTMLElement>('app-heron.flying')!;
    expect(heron).not.toBeNull();
    expect(heron.style.getPropertyValue('--flight')).toBe('15000ms');
    // While it races, nothing about the heron points at the right side.
    expect(heron.matches('.to-left, .to-right, .to-center')).toBe(false);
    // The band hurries for the heron's last seconds, and calms down once it has struck.
    const hurry = vi.spyOn(GameMusic.prototype, 'hurry');
    vi.advanceTimersByTime(13000);
    expect(hurry).toHaveBeenLastCalledWith(true);
    vi.advanceTimersByTime(2000);
    expect(hurry).toHaveBeenLastCalledWith(false);
    fixture.detectChanges();
    expect(element.querySelector('.instruction')!.textContent).toContain('snatched');
    expect(element.querySelector('app-heron.stole')).not.toBeNull();
    if (current(element).answer !== '=')
      expect(element.querySelector('.side.snatched')).not.toBeNull();
    vi.advanceTimersByTime(1400);
    fixture.detectChanges();
    // The snatched snack swims back later, so the round is one snack longer.
    expect(element.querySelector('.snack-count')!.textContent).toContain(`1 of ${SNACKS + 1}`);
    // The child never tapped that snack, so the coach shows the trick again while the heron waits.
    expect(element.querySelector('app-crocodile-coach')?.textContent).toContain(
      'Psst! Here is how to feed Kiki.',
    );
    expect(element.querySelector('app-heron')).toBeNull();
    element.querySelector<HTMLButtonElement>('app-crocodile-coach button')!.click();
    fixture.detectChanges();
    expect(element.querySelector('app-crocodile-coach')).toBeNull();
    // Feeding Kiki right away beats the heron: full quick bonus on top of the base points.
    const kind = element.querySelector<HTMLElement>('.board')!.dataset['snackKind'] as SnackKind;
    pick(element, current(element).answer);
    fixture.detectChanges();
    expect(element.querySelector('.points-float')?.textContent).toBe(
      `+${snackPoints(kind, 1) + 20}`,
    );
    expect(element.querySelector('.instruction')!.textContent).toMatch(/points! Shoo, heron!/);
    expect(element.querySelector('app-heron.shooed')).not.toBeNull();
    vi.advanceTimersByTime(1400);
    fixture.detectChanges();
    for (let n = 2; n < SNACKS + 1; n++) {
      pick(element, current(element).answer);
      fixture.detectChanges();
      vi.advanceTimersByTime(1400);
      fixture.detectChanges();
    }
    expect(element.textContent).toContain('The heron snatched 1 snacks.');
    expect(element.textContent).toContain('Mistakes: 1');
    expect(
      JSON.parse(localStorage.getItem('feenland.crocodile-scores.v1')!).best['crocodile-1/race'],
    ).toBeGreaterThan(0);
    expect(TestBed.inject(ProgressService).progress().stars?.['crocodile-1']).toBe(2);
  });
  it('remembers the pace, pauses the heron in a hidden tab and can send it away mid-round', () => {
    localStorage.setItem(BUBBLE_PACE_KEY, 'relaxed');
    const fixture = TestBed.createComponent(CrocodileGame);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector<HTMLInputElement>('input[value=relaxed]')!.checked).toBe(true);
    element.querySelector<HTMLButtonElement>('.intro .primary')!.click();
    fixture.detectChanges();
    expect(
      element.querySelector<HTMLElement>('app-heron.in-pond')!.style.getPropertyValue('--flight'),
    ).toBe('30000ms');
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    fixture.detectChanges();
    expect(element.querySelector('app-heron.paused')).not.toBeNull();
    vi.advanceTimersByTime(60000);
    fixture.detectChanges();
    expect(element.querySelector('app-heron.stole')).toBeNull();
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    fixture.detectChanges();
    expect(element.querySelector('app-heron.paused')).toBeNull();
    vi.advanceTimersByTime(30000);
    fixture.detectChanges();
    expect(element.querySelector('app-heron.stole')).not.toBeNull();
    hidden.mockRestore();
    vi.advanceTimersByTime(1400);
    fixture.detectChanges();
    element.querySelector<HTMLButtonElement>('ui-time-track .off')!.click();
    fixture.detectChanges();
    expect(localStorage.getItem(BUBBLE_PACE_KEY)).toBe('off');
    expect(element.querySelector('app-heron')).toBeNull();
    vi.advanceTimersByTime(60000);
    fixture.detectChanges();
    expect(element.querySelector('.snack-count')!.textContent).toContain(`1 of ${SNACKS + 1}`);
    fixture.destroy();
    expect(() => vi.advanceTimersByTime(60000)).not.toThrow();
    // Sums get the longer maths time of the same pace.
    localStorage.setItem(BUBBLE_PACE_KEY, 'fast');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [CrocodileGame],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: 'crocodile-3' })) },
        },
      ],
    });
    const maths = TestBed.createComponent(CrocodileGame);
    maths.detectChanges();
    const mathsGame = maths.nativeElement as HTMLElement;
    mathsGame.querySelector<HTMLButtonElement>('.intro .primary')!.click();
    maths.detectChanges();
    expect(
      mathsGame.querySelector<HTMLElement>('app-heron.in-pond')!.style.getPropertyValue('--flight'),
    ).toBe('15000ms');
  });
  it('recovers from an invalid saved pace and remains usable when storage is blocked', () => {
    localStorage.setItem(BUBBLE_PACE_KEY, 'turbo');
    const fixture = TestBed.createComponent(CrocodileGame);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector<HTMLInputElement>('input[value=off]')!.checked).toBe(true);
    const save = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    try {
      element.querySelector<HTMLInputElement>('input[value=fast]')!.click();
      element.querySelector<HTMLButtonElement>('.intro .primary')!.click();
      fixture.detectChanges();
      expect(
        element.querySelector<HTMLElement>('app-heron.in-pond')!.style.getPropertyValue('--flight'),
      ).toBe('8000ms');
    } finally {
      save.mockRestore();
    }
  });
  it('shows how to feed Kiki before the first round ever, with the heron waiting', () => {
    localStorage.removeItem(COACH_KEY);
    localStorage.setItem(BUBBLE_PACE_KEY, 'normal');
    const fixture = TestBed.createComponent(CrocodileGame);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.intro .primary')!.click();
    fixture.detectChanges();
    const coach = element.querySelector<HTMLElement>('app-crocodile-coach')!;
    expect(coach.textContent).toContain('How to feed Kiki');
    expect(coach.textContent).toContain('Tap the bigger number.');
    expect(coach.textContent).toContain('Both the same? Tap Kiki in the middle.');
    expect(coach.querySelector('dialog')!.getAttribute('aria-labelledby')).toBe('coach-title');
    // The heron waits and the snack cannot be eaten behind the card.
    vi.advanceTimersByTime(60000);
    fixture.detectChanges();
    expect(element.querySelector('app-heron')).toBeNull();
    pick(element, current(element).answer);
    fixture.detectChanges();
    expect(element.querySelector('.slot-sign')).toBeNull();
    expect(element.querySelector('.snack-count')!.textContent).toContain(`0 of ${SNACKS}`);
    // "Got it!" lets the round begin, and the coach is remembered.
    coach.querySelector<HTMLButtonElement>('button')!.click();
    fixture.detectChanges();
    expect(element.querySelector('app-crocodile-coach')).toBeNull();
    expect(element.querySelector('app-heron.flying')).not.toBeNull();
    expect(element.querySelector('.banner')?.textContent).toContain('heron');
    expect(localStorage.getItem(COACH_KEY)).toBe('1');
    const again = TestBed.createComponent(CrocodileGame);
    again.detectChanges();
    const next = again.nativeElement as HTMLElement;
    next.querySelector<HTMLButtonElement>('.intro .primary')!.click();
    again.detectChanges();
    expect(next.querySelector('app-crocodile-coach')).toBeNull();
    expect(next.querySelector('app-heron.flying')).not.toBeNull();
  });
  it('brings the coach back in the calm pond after a long untouched snack, but not every time', () => {
    const fixture = TestBed.createComponent(CrocodileGame);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.intro .primary')!.click();
    fixture.detectChanges();
    const feed = () => {
      pick(element, current(element).answer);
      fixture.detectChanges();
      vi.advanceTimersByTime(1400);
      fixture.detectChanges();
    };
    // A child who is busy picking never sees it, even after a slow wrong pick.
    vi.advanceTimersByTime(8000);
    pick(element, current(element).answer === '<' ? '>' : '<');
    fixture.detectChanges();
    vi.advanceTimersByTime(20000);
    fixture.detectChanges();
    expect(element.querySelector('app-crocodile-coach')).toBeNull();
    feed();
    // An untouched snack brings it back; Escape closes it like "Got it!".
    vi.advanceTimersByTime(12000);
    fixture.detectChanges();
    const coach = element.querySelector('app-crocodile-coach dialog')!;
    expect(coach.textContent).toContain('Psst!');
    coach.dispatchEvent(new Event('cancel', { cancelable: true }));
    fixture.detectChanges();
    expect(element.querySelector('app-crocodile-coach')).toBeNull();
    // Not again for the next two snacks.
    for (let n = 0; n < 2; n++) {
      feed();
      vi.advanceTimersByTime(12000);
      fixture.detectChanges();
      expect(element.querySelector('app-crocodile-coach')).toBeNull();
    }
    // Later it may come back once more, and that is the last time this round.
    feed();
    vi.advanceTimersByTime(12000);
    fixture.detectChanges();
    expect(element.querySelector('app-crocodile-coach')).not.toBeNull();
    element.querySelector<HTMLButtonElement>('app-crocodile-coach button')!.click();
    fixture.detectChanges();
    for (let n = 0; n < 4; n++) {
      feed();
      vi.advanceTimersByTime(12000);
      fixture.detectChanges();
      expect(element.querySelector('app-crocodile-coach')).toBeNull();
    }
  });
  it('feeds Kiki by tapping a lily pad or Kiki herself in the calm pond', () => {
    const fixture = TestBed.createComponent(CrocodileGame);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.intro .primary')!.click();
    fixture.detectChanges();
    expect(element.querySelector('app-heron')).toBeNull();
    const question = current(element);
    const target = question.answer === '>' ? 'left' : question.answer === '<' ? 'right' : 'center';
    element.querySelector<HTMLButtonElement>(`[data-side="${target}"]`)!.click();
    fixture.detectChanges();
    expect(element.querySelector('.slot-sign')?.textContent?.trim()).toBe(question.answer);
    expect(element.querySelector('.points-float')?.textContent).toBe('+10');
  });
  it('shows a halving snack in the child’s language, with the word between the tiles', () => {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: { paramMap: of(convertToParamMap({ id: 'crocodile-15' })) },
    });
    TestBed.inject(LocaleService).select('de');
    const fixture = TestBed.createComponent(CrocodileGame);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.intro .primary')!.click();
    fixture.detectChanges();
    const left = element.querySelector('[data-side="left"]')!;
    expect(left.querySelector('.side-text')?.textContent?.trim()).toMatch(/^½ von \d+$/);
    expect(
      [...left.querySelectorAll('.expression > span')].map((token) => token.className),
    ).toEqual(['tile', 'word', 'tile']);
    expect(left.querySelector('.word')?.textContent).toBe('von');
  });
  describe('a school-book lesson', () => {
    function lessonGame(id: string, locale: Locale = 'en') {
      TestBed.overrideProvider(ActivatedRoute, {
        useValue: { paramMap: of(convertToParamMap({ id })) },
      });
      TestBed.inject(LocaleService).select(locale);
      const fixture = TestBed.createComponent(CrocodileGame);
      fixture.detectChanges();
      const element = fixture.nativeElement as HTMLElement;
      element.querySelector<HTMLButtonElement>('.intro .primary')!.click();
      fixture.detectChanges();
      const game = fixture.componentInstance;
      return {
        fixture,
        element,
        /** The snacks as drawn, in the book's English form. */
        snacks: () => game['round']().questions as readonly ComparisonQuestion[],
        answer: () => game['question']().answer,
      };
    }

    it('feeds the lesson’s own sums, under its title, and gives the lesson its stars', () => {
      const lesson = lessonById('zr2-120')!;
      const { fixture, element, snacks, answer } = lessonGame(lesson.id);
      expect(element.querySelector('app-game-header')?.textContent).toContain('The 3 times table');
      expect(element.querySelector('app-game-header')?.textContent).toContain(
        `Zahlenreise 2 · Book p. ${lesson.pages}`,
      );
      expect(snacks()).toHaveLength(LESSON_SNACKS);
      // Every snack is the three times table's own work, nothing the class has not met yet.
      const known = lessonKnowledge(lesson);
      for (const { left, right, answer: sign } of snacks())
        expect(beyond(`${left.text} ${sign} ${right.text}`, 0, known)).toEqual([]);
      expect(snacks().some(({ left, right }) => `${left.text} ${right.text}`.includes('× 3'))).toBe(
        true,
      );
      for (let n = 0; n < LESSON_SNACKS; n++) {
        pick(element, answer());
        fixture.detectChanges();
        vi.advanceTimersByTime(1400);
        fixture.detectChanges();
      }
      expect(element.querySelectorAll('.stars .star.earned').length).toBe(3);
      const progress = TestBed.inject(ProgressService).progress();
      expect(progress.mastered).toContain(lesson.id);
      expect(progress.stars?.[lesson.id]).toBe(3);
      expect(progress.stars?.['crocodile-1']).toBeUndefined();
      // The best score is kept for the lesson, and survives a reload of the saved scores.
      const best = JSON.parse(localStorage.getItem('feenland.crocodile-scores.v1')!).best;
      expect(Object.keys(best)).toEqual([lesson.id]);
      // Next is the book's next lesson, in the game its card suggests.
      const next = lessons[lessons.indexOf(lesson) + 1]!;
      expect(element.querySelector('a.button.primary')!.getAttribute('href')).toBe(
        lessonGameLink(next.id, suggestedGame(next.id)).join('/'),
      );
    });

    it('writes the times sign the way the child’s school does, as a round sign', () => {
      const { element, snacks } = lessonGame('zr2-120', 'de');
      const texts = [...element.querySelectorAll('.side-text')].map((side) => side.textContent!);
      const raw = snacks()[0]!;
      expect(texts.join(' ')).not.toContain('×');
      if (`${raw.left.text} ${raw.right.text}`.includes('×'))
        expect(texts.join(' ')).toContain('·');
      // The times sign is a round counter between the tiles, not a number tile.
      for (const token of element.querySelectorAll('.expression > span'))
        expect(token.classList.contains('tile') && /^[·:×÷+−]$/.test(token.textContent!)).toBe(
          false,
        );
    });

    it('writes halves the pond’s way, each unit on its number’s tile', () => {
      const halves = lessonGame('zr2-154', 'de');
      const sides = halves
        .snacks()
        .flatMap(({ left, right }) => [left.text, right.text])
        .filter((text) => text.startsWith('Half of'));
      expect(sides.length).toBeGreaterThan(0);
      // Each snack in turn: a halving side reads "½ von 82 l", its unit on the number's tile.
      for (let n = 0; n < LESSON_SNACKS; n++) {
        const shown = [...halves.element.querySelectorAll('.side-text')].map((side) =>
          side.textContent!.trim(),
        );
        for (const text of shown) {
          expect(text).not.toContain('Hälfte');
          expect(text).not.toMatch(/\d [a-z€]/);
        }
        const half = shown.find((text) => text.startsWith('½'));
        if (half) {
          expect(half).toMatch(/^½ von \d+(\u00a0\S+)?$/);
          const pad = halves.element.querySelector(
            `[data-side="${shown[0] === half ? 'left' : 'right'}"]`,
          )!;
          expect(
            [...pad.querySelectorAll('.expression > span')].map((token) => token.className),
          ).toEqual(['tile', 'word', 'tile']);
        }
        const sign = halves.answer();
        const side = sign === '>' ? 'left' : sign === '<' ? 'right' : 'center';
        halves.element.querySelector<HTMLButtonElement>(`[data-side="${side}"]`)!.click();
        halves.fixture.detectChanges();
        vi.advanceTimersByTime(1400);
        halves.fixture.detectChanges();
      }
    });
  });
  it('has identical crocodile message keys for every language', () => {
    for (const locale of Object.keys(crocodileTranslations) as Locale[])
      expect(Object.keys(crocodileTranslations[locale]).sort()).toEqual(
        Object.keys(crocodileTranslations.en).sort(),
      );
  });
});
describe('crocodile navigation', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    // Most tests play as a child who has already seen how to feed Kiki.
    localStorage.setItem(COACH_KEY, '1');
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });
  afterEach(() => TestBed.resetTestingModule());
  it('lists seventeen open levels and sends unknown deep links home', async () => {
    const h = await openRoute('/games#compare-crocodile');
    expect(
      h.routeNativeElement?.querySelectorAll('#compare-crocodile a[href^="/adventure/crocodile-"]')
        .length,
    ).toBe(17);
    expect(h.routeNativeElement?.querySelector('#compare-crocodile')?.textContent).toContain(
      TestBed.inject(LocaleService).t('crocodileChapter'),
    );
    await navigate(h, '/adventure/crocodile-18');
    expect(TestBed.inject(Router).url).toBe('/');
    await navigate(h, '/adventure/crocodile-1');
    expect(TestBed.inject(Router).url).toBe('/adventure/crocodile-1');
    expect(h.routeNativeElement?.textContent).toContain(crocodileTranslations.en.start);
  });
  it('plays a lesson at /lesson/<id>/crocodile, linked from its card in the book', async () => {
    const id = lessons.find((lesson) => suggestedGame(lesson.id) === 'crocodile')!.id;
    const h = await openRoute('/book');
    const card = h.routeNativeElement?.querySelector(`a#${id}`);
    expect(card?.getAttribute('href')).toBe(`/lesson/${id}/crocodile`);
    expect(card?.textContent).toContain(TestBed.inject(LocaleService).t('crocodileChapter'));
    await navigate(h, `/lesson/${id}/crocodile`);
    expect(TestBed.inject(Router).url).toBe(`/lesson/${id}/crocodile`);
    expect(h.routeNativeElement?.textContent).toContain(crocodileTranslations.en.start);
    expect(h.routeNativeElement?.querySelector('ui-level-row')).toBeNull();
    // A lesson without sums to work out is not a crocodile lesson.
    await navigate(h, '/lesson/zr2-18/crocodile');
    expect(TestBed.inject(Router).url).toBe('/');
  });
  it('recommends the next crocodile level after a mastered round', async () => {
    localStorage.setItem(
      'feenland.progress',
      JSON.stringify({
        ...emptyProgress,
        mastered: ['crocodile-1'],
        completed: ['crocodile-1'],
        stars: { 'crocodile-1': 2 },
      }),
    );
    sessionStorage.setItem(
      'feenland.result',
      JSON.stringify({
        levelId: 'crocodile-1',
        completed: true,
        mastered: true,
        stars: 2,
      }),
    );
    const h = await openRoute('/complete/crocodile-1');
    expect(h.routeNativeElement?.querySelector('a.button.primary')?.getAttribute('href')).toBe(
      '/adventure/crocodile-2',
    );
    await navigate(h, '/adventure/crocodile-2');
    expect(TestBed.inject(Router).url).toBe('/adventure/crocodile-2');
  });
});
