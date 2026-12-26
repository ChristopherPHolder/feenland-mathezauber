import { seeded } from '../../core/random';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { CompletionService } from '../../core/completion';
import { GameMusic } from '../../shared/game-music';
import { Meadow } from './meadow';
import type { CountState } from './meadow-count';
import { Question, Sheet } from './meadow-stages';
import { meadowTranslations } from './meadow-messages';
import { MeadowScores } from './meadow-scores';
import { MeadowSounds } from './meadow-sounds';
import { behindLoader } from '../../testing/loading-scene';
import { recordedRounds } from '../../testing/recorded-rounds';
import { MEADOW_MUSIC } from './meadow-music';

const en = meadowTranslations.en;

interface Internals {
  random: () => number;
  endCount(count: CountState): void;
  round: WritableSignal<{
    sheets: readonly Sheet[];
    index: number;
    phase: string;
    count: CountState | null;
    values: readonly number[];
    drawn: readonly number[];
    questions: readonly Question[];
    question: number;
    tries: number;
    score: number;
    complete: boolean;
  }>;
}

function setup(id: string) {
  TestBed.configureTestingModule({
    imports: [Meadow],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(Meadow);
  (fixture.componentInstance as unknown as Internals).random = seeded(5);
  fixture.detectChanges();
  return fixture;
}

const element = (fixture: ComponentFixture<Meadow>) => fixture.nativeElement as HTMLElement;
const internals = (fixture: ComponentFixture<Meadow>) =>
  fixture.componentInstance as unknown as Internals;
const status = (fixture: ComponentFixture<Meadow>) =>
  element(fixture).querySelector('.status')?.textContent?.trim() ?? '';
const points = (fixture: ComponentFixture<Meadow>) =>
  Number(element(fixture).querySelector('.points strong')!.textContent!.trim());

function start(fixture: ComponentFixture<Meadow>) {
  element(fixture).querySelector<HTMLButtonElement>('.start-dock button')!.click();
  fixture.detectChanges();
}

function advance(fixture: ComponentFixture<Meadow>, ms: number) {
  vi.advanceTimersByTime(ms);
  fixture.detectChanges();
}

function tallyButtons(fixture: ComponentFixture<Meadow>) {
  return [...element(fixture).querySelectorAll<HTMLButtonElement>('.tally-button')];
}

/** Counts every creature on the path that matches, the way a child taps. */
function countAll(fixture: ComponentFixture<Meadow>) {
  for (let i = 0; i < 400 && internals(fixture).round().phase === 'count'; i++) {
    const walker = internals(fixture)
      .round()
      .count?.walkers.find((w) => !w.counted && !w.missed && w.category >= 0);
    if (walker) {
      tallyButtons(fixture)[walker.category].click();
      fixture.detectChanges();
    }
    advance(fixture, 300);
  }
}

/** Ends the count at once with a known tally. */
function finishCount(fixture: ComponentFixture<Meadow>, tally: readonly number[]) {
  const count = internals(fixture).round().count!;
  internals(fixture).endCount({ ...count, tally, walkers: [], done: true, missed: 0 });
  fixture.detectChanges();
}

function type(fixture: ComponentFixture<Meadow>, n: number) {
  const keys = [...element(fixture).querySelectorAll<HTMLButtonElement>('ui-number-pad .key')];
  for (const digit of String(n)) keys.find((key) => key.textContent!.trim() === digit)!.click();
  fixture.detectChanges();
  keys.find((key) => key.classList.contains('ok'))!.click();
  fixture.detectChanges();
}

/** Answers the current question right (or with `wrong`). */
function answer(fixture: ComponentFixture<Meadow>, wrong = false) {
  const round = internals(fixture).round();
  const question = round.questions[round.question];
  if (question.kind === 'most' || question.kind === 'least' || question.kind === 'who') {
    const choices = [...element(fixture).querySelectorAll<HTMLButtonElement>('.choice')];
    const pick = wrong ? (question.answer + 1) % choices.length : question.answer;
    choices[pick].click();
    fixture.detectChanges();
  } else type(fixture, wrong ? question.answer + 1 : question.answer);
}

function drawChart(fixture: ComponentFixture<Meadow>, values: readonly number[]) {
  const sliders = [
    ...element(fixture).querySelectorAll<HTMLElement>('.draw-chart [role="slider"]'),
  ];
  sliders.forEach((slider, index) => {
    for (let i = 0; i < values[index]; i++) {
      slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
      fixture.detectChanges();
    }
  });
}

describe('The Meadow Count', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('fills the screen while a round is on, and tells the scene what the page covers', () => {
    const fixture = setup('meadow-1');
    const host = element(fixture);
    expect(host.classList).not.toContain('showing');
    start(fixture);
    expect(host.classList).toContain('showing');
    const { room, frame } = fixture.componentInstance as unknown as {
      room: WritableSignal<object>;
      frame: () => { room?: object };
    };
    const covered = { top: 120, right: 0, bottom: 200, left: 0 };
    room.set(covered);
    expect(frame().room).toEqual(covered);
  });

  it('opens on a level card with every level, the pace choice and the field guide', () => {
    const fixture = setup('meadow-3');
    const pills = element(fixture).querySelectorAll('.ui-level');
    expect(pills).toHaveLength(20);
    expect(pills[3].getAttribute('aria-current')).toBe('page');
    expect(element(fixture).querySelectorAll('.ui-pace-card input')).toHaveLength(4);
    expect(element(fixture).querySelectorAll('.sticker')).toHaveLength(7);
    expect(element(fixture).textContent).toContain(en.tip3);
  });

  it('counts each creature with a tap on its button, bundling the fifth mark', () => {
    const fixture = setup('meadow-1');
    const sounds = vi.spyOn(fixture.debugElement.injector.get(MeadowSounds), 'play');
    start(fixture);
    expect(status(fixture)).toBe(en.statusCountWait);
    advance(fixture, 1000);
    const walker = internals(fixture).round().count!.walkers[0];
    const other = (walker.category + 1) % 3;
    tallyButtons(fixture)[other].click();
    fixture.detectChanges();
    expect(status(fixture)).toBe(en.wrongTap);
    tallyButtons(fixture)[walker.category].click();
    fixture.detectChanges();
    expect(internals(fixture).round().count!.tally[walker.category]).toBe(1);
    expect(tallyButtons(fixture)[walker.category].getAttribute('aria-label')).toContain('1');
    expect(points(fixture)).toBe(2);
    // A soft "uh-oh" for the wrong button, a pencil stroke for the first mark.
    expect(sounds).toHaveBeenCalledWith('oops');
    expect(sounds).toHaveBeenLastCalledWith('tick', 1);
    expect(TestBed.inject(MeadowScores).stickers()).toContain(walker.kind);
    countAll(fixture);
    expect(internals(fixture).round().phase).toBe('ask');
    expect(status(fixture)).toBe(en.allCounted);
  });

  it('lets creatures slip past at a timed pace and uses the child’s own tally', () => {
    localStorage.setItem('feenland.meadow-pace.v1', 'fast');
    const fixture = setup('meadow-1');
    start(fixture);
    advance(fixture, 60000);
    const round = internals(fixture).round();
    expect(round.phase).toBe('ask');
    expect(round.values).toEqual([0, 0, 0]);
    expect(status(fixture)).toContain('slipped past');
    // Fern's question uses the tally: nothing was counted, so every answer is 0.
    const question = round.questions[0];
    if (question.kind === 'howMany') expect(question.answer).toBe(0);
  });

  it('checks the drawn chart against the tally without drawing it for the child', () => {
    const fixture = setup('meadow-5');
    start(fixture);
    finishCount(fixture, [3, 5, 2]);
    expect(internals(fixture).round().phase).toBe('chart');
    drawChart(fixture, [3, 4, 2]);
    // On an axis in ones the bar still shows its number while it grows.
    expect(element(fixture).querySelector('.draw-chart .bubble')).not.toBeNull();
    element(fixture).querySelector<HTMLButtonElement>('.check')!.click();
    fixture.detectChanges();
    const kind = internals(fixture).round().sheets[0].kinds[1];
    expect(status(fixture)).toBe(en.chartWrong.replace('{pa}', en[`${kind}s` as keyof typeof en]));
    expect(element(fixture).querySelector('.tally-card .row.lit')).not.toBeNull();
    expect(internals(fixture).round().drawn).toEqual([3, 4, 2]);
    drawChart(fixture, [0, 1, 0]);
    element(fixture).querySelector<HTMLButtonElement>('.check')!.click();
    fixture.detectChanges();
    expect(status(fixture)).toBe(en.chartRight);
    advance(fixture, 1600);
    expect(internals(fixture).round().phase).toBe('ask');
  });

  it('gives help without the answer, then the points for a right one', () => {
    const fixture = setup('meadow-8');
    start(fixture);
    finishCount(fixture, [7, 3, 5]);
    drawChart(fixture, [7, 3, 5]);
    element(fixture).querySelector<HTMLButtonElement>('.check')!.click();
    advance(fixture, 1600);
    const round = internals(fixture).round();
    const question = round.questions[0];
    expect(question.kind).toBe('more');
    answer(fixture, true);
    const help = element(fixture).querySelector('.ask .status')!.textContent!;
    expect(help).not.toContain(String(question.answer));
    expect(element(fixture).querySelectorAll('.read-chart .column.lit')).toHaveLength(2);
    expect(element(fixture).querySelector('.read-chart .gap')).not.toBeNull();
    const before = points(fixture);
    answer(fixture);
    expect(points(fixture)).toBe(before + 4);
  });

  it('has the child find and fix the one row Fern got wrong, without naming it', () => {
    const fixture = setup('meadow-11');
    start(fixture);
    finishCount(fixture, [3, 6, 5]);
    const round = internals(fixture).round();
    expect(round.phase).toBe('chart');
    expect(status(fixture)).toBe(en.fixIntro);
    expect(element(fixture).querySelector('.sheet-title')!.textContent!.trim()).toBe(en.fixTitle);
    const [wrong] = round.drawn.flatMap((value, i) => (value === round.values[i] ? [] : [i]));
    expect(round.drawn.filter((value, i) => value !== round.values[i])).toHaveLength(1);
    element(fixture).querySelector<HTMLButtonElement>('.check')!.click();
    fixture.detectChanges();
    expect(status(fixture)).toBe(en.fixWrong);
    // No row lights up or shakes: finding it is the job.
    expect(element(fixture).querySelector('.tally-card .row.lit, .draw-chart .wrong')).toBeNull();
    element(fixture).querySelector<HTMLButtonElement>('.check')!.click();
    fixture.detectChanges();
    expect(status(fixture)).toBe(en.fixWrongAgain);
    const tools = element(fixture).querySelectorAll('.draw-chart .row')[wrong];
    const button = round.drawn[wrong] > round.values[wrong] ? 0 : 1;
    tools.querySelectorAll<HTMLButtonElement>('.tool')[button].click();
    fixture.detectChanges();
    element(fixture).querySelector<HTMLButtonElement>('.check')!.click();
    fixture.detectChanges();
    expect(status(fixture)).toBe(en.fixRight);
    advance(fixture, 1600);
    expect(internals(fixture).round().phase).toBe('ask');
    // Fern's own sheets come with their mix-up too.
    internals(fixture).round.update((r) => ({ ...r, phase: 'page' }));
    (fixture.componentInstance as unknown as { nextPage(): void }).nextPage();
    fixture.detectChanges();
    const next = internals(fixture).round();
    expect(next.phase).toBe('chart');
    expect(next.drawn).not.toEqual(next.values);
  });

  it('asks two-step questions and names the missing step without the answer', () => {
    const fixture = setup('meadow-12');
    start(fixture);
    finishCount(fixture, [8, 4, 6]);
    drawChart(fixture, [8, 4, 6]);
    element(fixture).querySelector<HTMLButtonElement>('.check')!.click();
    advance(fixture, 1600);
    internals(fixture).round.update((r) => ({ ...r, question: 1 }));
    fixture.detectChanges();
    const question = internals(fixture).round().questions[1];
    expect(question.kind).toBe('together');
    const kinds = internals(fixture).round().sheets[0].kinds;
    const plural = (i: number) => en[`${kinds[i]}s` as keyof typeof en];
    expect(element(fixture).querySelector('.question')!.textContent).toContain(
      en.qTogether
        .replace('{pa}', plural(question.a))
        .replace('{pb}', plural(question.b))
        .replace('{pc}', plural(question.c!)),
    );
    const values = [8, 4, 6];
    type(fixture, values[question.a] + values[question.b]);
    const help = element(fixture).querySelector('.ask .status')!.textContent!;
    expect(help).toContain(plural(question.c!));
    expect(help).not.toMatch(/\d/);
    expect(element(fixture).querySelectorAll('.read-chart .column.lit')).toHaveLength(3);
    answer(fixture);
    expect(internals(fixture).round().questions[1].answer).toBe(question.answer);
    expect(status(fixture)).toBe(en.rightAgain);
  });

  /** Goes straight to one of Fern's finished sheets, at the question with this kind. */
  function readSheet(fixture: ComponentFixture<Meadow>, index: number, kind: Question['kind']) {
    start(fixture);
    finishCount(fixture, [8, 4, 6]);
    (fixture.componentInstance as unknown as { startSheet(i: number): void }).startSheet(index);
    const question = internals(fixture)
      .round()
      .questions.findIndex((q) => q.kind === kind);
    expect(question).toBeGreaterThanOrEqual(0);
    internals(fixture).round.update((r) => ({ ...r, question }));
    fixture.detectChanges();
    return internals(fixture).round();
  }
  const choices = (fixture: ComponentFixture<Meadow>) => [
    ...element(fixture).querySelectorAll<HTMLButtonElement>('.choice'),
  ];

  it('puts the creatures in order, keeping the right ones after a slip', () => {
    const fixture = setup('meadow-13');
    const { values } = readSheet(fixture, 1, 'order');
    const order = values.map((_, i) => i).sort((x, y) => values[x] - values[y]);
    choices(fixture)[order[0]].click();
    fixture.detectChanges();
    expect(choices(fixture)[order[0]].querySelector('.place')!.textContent).toBe('1');
    expect(choices(fixture)[order[0]].disabled).toBe(true);
    expect(status(fixture)).toBe(en.orderNext);
    choices(fixture)[order.at(-1)!].click();
    fixture.detectChanges();
    expect(status(fixture)).toBe(en.helpOrder);
    expect(element(fixture).querySelectorAll('.place')).toHaveLength(1);
    for (const index of order.slice(1)) {
      choices(fixture)[index].click();
      fixture.detectChanges();
    }
    expect(status(fixture)).toBe(en.rightAgain);
    advance(fixture, 1600);
    expect(element(fixture).querySelector('.place')).toBeNull();
  });

  it('asks whether what Fern says is true, with two buttons', () => {
    const fixture = setup('meadow-15');
    const round = readSheet(fixture, 1, 'claim');
    const claim = round.questions[round.question];
    expect(choices(fixture).map((choice) => choice.textContent!.trim().slice(1))).toEqual([
      en.claimTrue,
      en.claimFalse,
    ]);
    choices(fixture)[claim.answer].click();
    fixture.detectChanges();
    expect(element(fixture).querySelectorAll('.read-chart .lit').length).toBeGreaterThan(0);
    element(fixture).ownerDocument.dispatchEvent(
      new KeyboardEvent('keydown', { key: claim.answer ? '1' : '2' }),
    );
    fixture.detectChanges();
    expect(status(fixture)).toBe(en.rightAgain);
  });

  it('keeps the bar behind the leaf a secret until the answer is right', () => {
    const fixture = setup('meadow-17');
    const round = readSheet(fixture, 1, 'hidden');
    const { a, answer: hidden, n } = round.questions[0];
    const cell = () => element(fixture).querySelectorAll('.read-chart td')[a].textContent!.trim();
    const frame = () =>
      (
        fixture.componentInstance as unknown as {
          frame(): { covered: number; values: readonly number[] };
        }
      ).frame();
    expect(element(fixture).querySelector('.question')!.textContent).toContain(String(n));
    expect(element(fixture).querySelectorAll('.leaf')).toHaveLength(1);
    expect(cell()).toBe(en.underLeaf);
    expect(frame()).toMatchObject({ covered: a });
    expect(frame().values[a]).toBe(0);
    type(fixture, n! - hidden);
    expect(cell()).toBe(en.underLeaf);
    expect(status(fixture)).toBe(en.helpHiddenAll.replace('{n}', String(n)));
    type(fixture, hidden);
    expect(element(fixture).querySelector('.leaf')).toBeNull();
    expect(cell()).toBe(String(hidden));
    expect(frame()).toMatchObject({ covered: -1 });
  });

  it('asks one more question like a missed one at the end of the page', () => {
    const fixture = setup('meadow-5');
    start(fixture);
    finishCount(fixture, [2, 4, 6]);
    drawChart(fixture, [2, 4, 6]);
    element(fixture).querySelector<HTMLButtonElement>('.check')!.click();
    advance(fixture, 1600);
    const asked = internals(fixture).round().questions.length;
    const missed = internals(fixture).round().questions[0];
    answer(fixture, true);
    answer(fixture);
    advance(fixture, 1600);
    while (internals(fixture).round().question < asked - 1) {
      answer(fixture);
      advance(fixture, 1600);
    }
    // A wrong answer on the extra question doesn't bring another one.
    answer(fixture);
    advance(fixture, 1600);
    const round = internals(fixture).round();
    expect(round.phase).toBe('ask');
    expect(round.questions).toHaveLength(asked + 1);
    const extra = round.questions[asked];
    expect(extra.kind === missed.kind || missed.kind === 'most' || missed.kind === 'least').toBe(
      true,
    );
    expect(extra).not.toEqual(missed);
    expect(status(fixture)).toBe(en.encore);
    answer(fixture, true);
    answer(fixture);
    advance(fixture, 1600);
    expect(internals(fixture).round().phase).toBe('page');
  });

  it('lets the child read a scaled axis instead of showing the bar’s number', () => {
    const fixture = setup('meadow-7');
    start(fixture);
    finishCount(fixture, [3, 7, 5]);
    drawChart(fixture, [1, 0, 0]);
    expect(element(fixture).querySelector('.draw-chart .bubble')).toBeNull();
  });

  it('reads Fern’s finished chart with a data table for screen readers', () => {
    const fixture = setup('meadow-5');
    start(fixture);
    finishCount(fixture, [2, 4, 6]);
    drawChart(fixture, [2, 4, 6]);
    element(fixture).querySelector<HTMLButtonElement>('.check')!.click();
    advance(fixture, 1600);
    const table = element(fixture).querySelector('.read-chart table')!;
    expect(table.querySelectorAll('tbody tr')).toHaveLength(3);
    expect([...table.querySelectorAll('td')].map((cell) => cell.textContent!.trim())).toEqual([
      '2',
      '4',
      '6',
    ]);
    expect(element(fixture).querySelector('.read-chart figcaption')!.textContent).toContain(
      en.chartBar,
    );
    expect(element(fixture).querySelector('.read-chart .plot')!.getAttribute('aria-hidden')).toBe(
      'true',
    );
  });

  it('plays a whole round to the notebook page with stars and fireflies', () => {
    const rounds = recordedRounds();
    const play = vi.spyOn(GameMusic.prototype, 'play');
    const intensity = vi.spyOn(GameMusic.prototype, 'intensity');
    const win = vi.spyOn(GameMusic.prototype, 'win');
    const fixture = setup('meadow-3');
    expect(play).toHaveBeenLastCalledWith(MEADOW_MUSIC, 0);
    const sounds = vi.spyOn(fixture.debugElement.injector.get(MeadowSounds), 'play');
    start(fixture);
    expect(play).toHaveBeenLastCalledWith(MEADOW_MUSIC, 1);
    let fireflies = false;
    for (let sheet = 0; sheet < 3; sheet++) {
      const round = internals(fixture).round();
      if (round.phase === 'count') {
        const values = round.sheets[round.index].values;
        finishCount(fixture, values);
        const tools = () => [
          ...element(fixture).querySelectorAll<HTMLButtonElement>('.draw-chart .tool'),
        ];
        values.forEach((value, row) => {
          for (let i = 0; i < value; i++) {
            tools()[row * 2 + 1].click();
            fixture.detectChanges();
          }
        });
        element(fixture).querySelector<HTMLButtonElement>('.check')!.click();
        advance(fixture, 1600);
      }
      while (internals(fixture).round().phase === 'ask') {
        answer(fixture);
        fireflies ||= !!element(fixture).querySelector('.firefly-chip');
        advance(fixture, 1600);
      }
      expect(internals(fixture).round().phase).toBe('page');
      element(fixture).querySelector<HTMLButtonElement>('.next-page')!.click();
      fixture.detectChanges();
    }
    expect(fireflies).toBe(true);
    expect(internals(fixture).round().complete).toBe(true);
    expect(element(fixture).querySelector('.notebook-stars')!.getAttribute('aria-label')).toBe(
      '3 of 3 stars',
    );
    expect(TestBed.inject(CompletionService).result()).toMatchObject({
      levelId: 'meadow-3',
      stars: 3,
      mastered: true,
    });
    const { tries } = internals(fixture).round();
    expect(tries).toBeGreaterThan(3);
    expect(rounds()).toEqual([{ levelId: 'meadow-3', stars: 3, correct: tries, mistakes: 0 }]);
    expect(TestBed.inject(MeadowScores).best()['meadow-3']).toBe(internals(fixture).round().score);
    // The fireflies and the last page turn the band up; the end is the three-star fanfare.
    expect(intensity).toHaveBeenCalledWith(2);
    expect(sounds).toHaveBeenCalledWith('fireflies');
    expect(sounds).toHaveBeenCalledWith('last');
    expect(win).toHaveBeenCalledOnce();
    expect(win).toHaveBeenCalledWith(3);
    expect(sounds).toHaveBeenCalledWith('best', 0, expect.any(Number));
  });

  it('remembers the pace and spots the moon moth for the field guide', () => {
    const fixture = setup('meadow-1');
    const relaxed = element(fixture).querySelectorAll<HTMLInputElement>('.ui-pace-card input')[1];
    relaxed.click();
    fixture.detectChanges();
    expect(localStorage.getItem('feenland.meadow-pace.v1')).toBe('relaxed');
    start(fixture);
    internals(fixture).round.update((round) => ({
      ...round,
      sheets: round.sheets.map((sheet, i) => (i === 0 ? { ...sheet, moth: 0 } : sheet)),
      count: round.count && { ...round.count, moth: 'away' },
    }));
    advance(fixture, 1500);
    const moth = element(fixture).querySelector<HTMLButtonElement>('.moth-button');
    expect(moth).not.toBeNull();
    moth!.click();
    fixture.detectChanges();
    expect(status(fixture)).toBe(en.mothSpotted);
    expect(TestBed.inject(MeadowScores).stickers()).toContain('moth');
  });

  it('pauses the creatures while the ? film is open', () => {
    const pause = vi.spyOn(GameMusic.prototype, 'pause');
    const resume = vi.spyOn(GameMusic.prototype, 'resume');
    const fixture = setup('meadow-1');
    localStorage.setItem('feenland.meadow-pace.v1', 'fast');
    start(fixture);
    element(fixture).querySelector<HTMLButtonElement>('.help')!.click();
    fixture.detectChanges();
    expect(element(fixture).querySelector('ui-coach-dialog')).not.toBeNull();
    expect(pause).toHaveBeenCalledOnce();
    advance(fixture, 20000);
    expect(internals(fixture).round().count!.sent).toBe(0);
    element(fixture).querySelector<HTMLButtonElement>('ui-coach-dialog .button')!.click();
    fixture.detectChanges();
    expect(element(fixture).querySelector('ui-coach-dialog')).toBeNull();
    expect(resume).toHaveBeenCalledOnce();
  });

  it('sends no creature while the ? film is open over a loading meadow, or before it shows', () => {
    localStorage.setItem('feenland.meadow-pace.v1', 'fast');
    const { made: fixture, show } = behindLoader(() => setup('meadow-1'));
    start(fixture);
    const coach = (selector: string) => {
      element(fixture).querySelector<HTMLButtonElement>(selector)!.click();
      fixture.detectChanges();
    };
    coach('.help');
    coach('ui-coach-dialog .button');
    advance(fixture, 20_000);
    expect(internals(fixture).round().count!.sent).toBe(0);
    coach('.help');
    show();
    advance(fixture, 20_000);
    expect(internals(fixture).round().count!.sent).toBe(0);
    coach('ui-coach-dialog .button');
    TestBed.tick();
    advance(fixture, 20_000);
    expect(internals(fixture).round().count!.sent).toBeGreaterThan(0);
  });
});
