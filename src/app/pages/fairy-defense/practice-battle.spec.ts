import { describe, expect, it, vi, afterEach, beforeEach } from 'vite-plus/test';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { practiceConfig, practiceLevels, STAGE_QUESTIONS } from '../../core/practice';
import { factKey } from '../../core/facts/fact-key';
import { FactMemory } from '../../core/facts/fact-memory';
import { ProgressService } from '../../core/progress';
import { CampaignStore } from './campaign';
import { parseCampaignRange, TOTAL_WAVES, waveRange } from './waves';
import { FairyDefenseComponent } from './fairy-defense.component';
import { GameAudio } from '../../shared/game-audio';
import { practiceBattle, trickyQuestions, withCampaignMath } from './practice-battle';
import { advance, cast, resolveSpell, freshBattle } from './battle';

describe('tower defense math progression', () => {
  it('resolves all stage equations and rejects wrong spells at each difficulty', () => {
    for (const level of practiceLevels)
      for (const difficulty of ['easy', 'medium', 'hard'] as const) {
        let state = practiceBattle(level.practice!, difficulty);
        for (let index = 0; index < STAGE_QUESTIONS; index++) {
          const { question, choices } = state.wave.encounters[state.encounter];
          const spells = choices!;
          expect(new Set(spells).size).toBe(5);
          expect(spells).toContain(question!.answer);
          const top = Math.max(question!.answer, level.practice!.max);
          expect(spells.every((spell) => spell >= 0 && spell <= top)).toBe(true);
          const wrong = spells.find((spell) => spell !== question!.answer)!;
          expect(resolveSpell(cast(state, wrong)).phase).toBe('wrong');
          state = advance(resolveSpell(cast(state, question!.answer)));
        }
        expect(state.phase).toBe('complete');
      }
  });
  it('keeps all twenty campaign waves playable with harder maths and larger answers', () => {
    for (const max of [20, 30, 100] as const)
      for (const difficulty of ['easy', 'medium', 'hard'] as const)
        for (let wave = 1; wave <= 20; wave++) {
          const original = freshBattle(wave);
          let state = withCampaignMath(original, max, difficulty);
          expect(state.wave.boss).toBe(original.wave.boss);
          expect(state.wave.encounters.length).toBe(original.wave.encounters.length);
          expect(state.wave.encounters[0].question!.text).toContain('+');
          expect(state.wave.encounters[1].question!.text).toContain('−');
          const crossing = state.wave.encounters[0].question!;
          const operands = crossing.text
            .replace('□', String(crossing.answer))
            .match(/\d+/g)!
            .map(Number);
          expect((operands[0] % 10) + (operands[1] % 10)).toBeGreaterThanOrEqual(10);
          for (const encounter of state.wave.encounters) {
            const question = encounter.question!;
            expect(question.answer).toBeLessThanOrEqual(max);
            expect(encounter.choices).toContain(question.answer);
            expect(encounter.choices!.every((spell) => spell >= 0 && spell <= max)).toBe(true);
            state = advance(resolveSpell(cast(state, question.answer)));
          }
          expect(state.phase).toBe('complete');
        }
  });
  it('starts with friends of ten and grows with every boss that is beaten', () => {
    const tops = Array.from({ length: TOTAL_WAVES }, (_, n) => waveRange('grow', n + 1));
    expect(tops[0]).toBe(10);
    expect(tops.at(-1)).toBe(100);
    for (let n = 1; n < tops.length; n++) {
      expect(tops[n]).toBeGreaterThanOrEqual(tops[n - 1]!);
      if (tops[n] !== tops[n - 1]) expect(freshBattle(n).wave.boss).toBe(true);
    }
    expect(waveRange('100', 1)).toBe(100);
  });
  it('keeps the numbers somebody chose, and lets the waves grow for everybody else', () => {
    expect(parseCampaignRange(null, null)).toBe('grow');
    // This was saved without anybody choosing it.
    expect(parseCampaignRange(null, '30')).toBe('grow');
    expect(parseCampaignRange(null, '100')).toBe('100');
    expect(parseCampaignRange('30', '100')).toBe('30');
    expect(parseCampaignRange('?', '10')).toBe('10');
  });
  it('brings back the facts missed last time on the same stage', () => {
    const config = practiceConfig('practice-30-38')!;
    const due = ['7×8', '8×9', '5+8', '6×8', '56÷8', '3×8', '4×8'];
    const tricky = trickyQuestions(config, 'medium', due);
    for (let seed = 1; seed <= 20; seed++) {
      let n = seed;
      const random = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
      const texts = practiceBattle(config, 'medium', tricky, random).wave.encounters.map(
        (encounter) => encounter.question!.text,
      );
      expect(texts).toHaveLength(STAGE_QUESTIONS);
      expect(new Set(texts).size).toBe(STAGE_QUESTIONS);
      // At most four come back, the longest waiting first, and only facts this stage asks.
      const keys = texts.map(factKey);
      for (const fact of ['7×8', '8×9', '6×8', '3×8']) expect(keys).toContain(fact);
      expect(keys).not.toContain('5+8');
    }
    // A fact outside this difficulty's facts stays away: easy keeps to 1 × to 6 ×.
    expect(trickyQuestions(config, 'easy', ['8×9'])).toEqual([]);
  });
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    vi.useFakeTimers();
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [FairyDefenseComponent],
      providers: [provideRouter([])],
    });
    TestBed.overrideComponent(FairyDefenseComponent, {
      set: {
        providers: [
          {
            provide: GameAudio,
            useValue: {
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
            },
          },
        ],
      },
    });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });
  it('remembers campaign complexity and accepts keyboard answers for mixed sums', () => {
    const fixture = TestBed.createComponent(FairyDefenseComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const pressed = () =>
      element.querySelector('[data-range][aria-pressed="true"]')?.getAttribute('data-range');
    expect(pressed()).toBe('grow');
    element.querySelector<HTMLButtonElement>('[data-range="100"]')!.click();
    fixture.detectChanges();
    expect(pressed()).toBe('100');
    expect(localStorage.getItem('feenland.campaign-math.v2')).toBe('100');
    element.querySelector<HTMLButtonElement>('.start-curtain button')!.click();
    fixture.detectChanges();
    expect(element.querySelector('.ten-frame')).toBeNull();
    const equation = element.querySelector('.math-prompt')!.textContent!;
    expect(equation).toContain('□');
    const values = equation.match(/\d+/g)!.map(Number);
    const answer =
      equation.includes('−') && equation.trim().startsWith('□')
        ? values[0] + values[1]
        : Math.abs(values[0] - values[1]);
    const spells = [...element.querySelectorAll<HTMLButtonElement>('.spell')];
    const position = spells.findIndex(
      (button) => button.getAttribute('aria-label') === `Cast spell ${answer}`,
    );
    expect(position).toBeGreaterThanOrEqual(0);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: String(position + 1) }));
    fixture.detectChanges();
    vi.advanceTimersByTime(550);
    fixture.detectChanges();
    expect(element.querySelector('.monster-position.transforming')).not.toBeNull();
    fixture.destroy();
    const restored = TestBed.createComponent(FairyDefenseComponent);
    restored.detectChanges();
    expect(
      (restored.nativeElement as HTMLElement)
        .querySelector('[data-range][aria-pressed="true"]')
        ?.getAttribute('data-range'),
    ).toBe('100');
  });
  it('records a completed subtraction stage without changing the making-ten campaign', () => {
    localStorage.setItem(
      'feenland.practice-options',
      JSON.stringify({ difficulty: 'hard', pace: 'quick' }),
    );
    const fixture = TestBed.createComponent(FairyDefenseComponent);
    fixture.componentRef.setInput('practiceConfig', practiceConfig('practice-30-8'));
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain(`Stage 15 / ${practiceLevels.length}`);
    expect(element.querySelector('[data-difficulty="hard"]')?.getAttribute('aria-pressed')).toBe(
      'true',
    );
    element.querySelector<HTMLButtonElement>('.start-curtain button')!.click();
    fixture.detectChanges();
    for (let n = 0; n < STAGE_QUESTIONS; n++) {
      const equation = element.querySelector('.math-prompt')!.textContent!;
      const values = equation.match(/\d+/g)!.map(Number);
      const answer = values[0] + values[1];
      element
        .querySelector<HTMLButtonElement>(`button[aria-label="Cast spell ${answer}"]`)!
        .click();
      fixture.detectChanges();
      vi.advanceTimersByTime(2650);
      fixture.detectChanges();
    }
    // Every spell came at once, so each one was a lightning spell; the stars are unchanged.
    expect(element.querySelector('app-wave-reward .lightning')?.textContent).toContain(
      `${STAGE_QUESTIONS} lightning spells`,
    );
    const progress = TestBed.inject(ProgressService).progress();
    expect(progress.mastered).toContain('practice-30-8');
    expect(progress.stars?.['practice-30-8']).toBe(3);
    expect(TestBed.inject(CampaignStore).state().results).toEqual([]);
  });
  it('shows the facts coming back, strikes lightning only when quick, and plasters an encore', () => {
    localStorage.setItem(
      'feenland.castle-tricky.v1',
      JSON.stringify({ 'practice-30-38': ['8 × 7 = □', '6 × 8 = □'] }),
    );
    const fixture = TestBed.createComponent(FairyDefenseComponent);
    fixture.componentRef.setInput('practiceConfig', practiceConfig('practice-30-38'));
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    // The start card lists the facts, never their answers.
    const facts = [...element.querySelectorAll('.tricky-facts li')].map((li) => li.textContent);
    expect(facts).toEqual(['8 × 7 = □', '8 × 6 = □']);
    expect(element.querySelector('.tricky-coming')!.textContent).not.toMatch(/56|48/);
    // A times stage has the short recall ring, and its speed cards say so.
    const pace = (value: string) =>
      element
        .querySelector(`input[name="castle-pace"][value="${value}"]`)
        ?.closest('.ui-pace-card')
        ?.querySelector('.ui-pace-detail')
        ?.textContent?.trim();
    expect(pace('steady')).toBe('20 seconds');
    expect(pace('quick')).toBe('12 seconds');
    element.querySelector<HTMLButtonElement>('.start-curtain button')!.click();
    fixture.detectChanges();
    const answerNow = () => {
      const [a, b] = element.querySelector('.math-prompt')!.textContent!.match(/\d+/g)!.map(Number);
      return a * b;
    };
    const castNow = (spell: number) => {
      element.querySelector<HTMLButtonElement>(`button[aria-label="Cast spell ${spell}"]`)!.click();
      fixture.detectChanges();
      vi.advanceTimersByTime(550);
      fixture.detectChanges();
    };
    const next = (ms = 2100) => {
      vi.advanceTimersByTime(ms);
      fixture.detectChanges();
    };
    const bubble = () => element.querySelector('app-slip-callout')?.className ?? '';
    const zap = () => element.querySelector('app-gem-pouch .zap')?.textContent?.trim();
    // Right away: a lightning spell.
    castNow(answerNow());
    expect(bubble()).toContain('is-lightning');
    expect(zap()).toBe('1');
    next();
    // Eight seconds of thinking is past a third of the 20 s ring: an ordinary cheer.
    vi.advanceTimersByTime(8000);
    castNow(answerNow());
    expect(bubble()).toContain('is-cheer');
    expect(zap()).toBe('1');
    next();
    // A slip, then the fact: it comes back three creatures on, wearing a plaster.
    const missed = answerNow();
    const wrong = [...element.querySelectorAll<HTMLButtonElement>('.spell')].find(
      (button) => button.getAttribute('aria-label') !== `Cast spell ${missed}`,
    )!;
    wrong.click();
    fixture.detectChanges();
    next(550 + 750);
    castNow(missed);
    next();
    for (let step = 0; step < 2; step++) {
      expect(element.querySelector('.plaster')).toBeNull();
      castNow(answerNow());
      next();
    }
    expect(answerNow()).toBe(missed);
    expect(element.querySelector('.plaster')).not.toBeNull();
  });
  it('saves the stars of a shaky stage without mastering it, and remembers the missed facts', () => {
    const fixture = TestBed.createComponent(FairyDefenseComponent);
    fixture.componentRef.setInput('practiceConfig', practiceConfig('practice-30-38'));
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.start-curtain button')!.click();
    fixture.detectChanges();
    const missed: string[] = [];
    for (let turn = 0; turn < 40 && !element.querySelector('.outcome'); turn++) {
      const equation = element.querySelector('.math-prompt')!.textContent!;
      const [a, b] = equation.match(/\d+/g)!.map(Number);
      const answer = a * b;
      const spells = [...element.querySelectorAll<HTMLButtonElement>('.spell')];
      // Every other creature first gets a wrong spell, once.
      const slip = turn % 2 === 0 && !missed.includes(equation);
      if (slip) missed.push(equation);
      const pick = slip
        ? spells.find((button) => button.getAttribute('aria-label') !== `Cast spell ${answer}`)!
        : element.querySelector<HTMLButtonElement>(`button[aria-label="Cast spell ${answer}"]`)!;
      pick.click();
      fixture.detectChanges();
      vi.advanceTimersByTime(slip ? 1400 : 2700);
      fixture.detectChanges();
      if (slip) {
        element
          .querySelector<HTMLButtonElement>(`button[aria-label="Cast spell ${answer}"]`)!
          .click();
        fixture.detectChanges();
        vi.advanceTimersByTime(2700);
        fixture.detectChanges();
      }
    }
    expect(element.querySelector('.outcome')).not.toBeNull();
    const progress = TestBed.inject(ProgressService).progress();
    expect(progress.completed).toContain('practice-30-38');
    expect(progress.mastered).not.toContain('practice-30-38');
    expect(progress.stars?.['practice-30-38']).toBe(1);
    // An encore answered right is still the same round: the missed facts all stay tricky.
    const memory = TestBed.inject(FactMemory);
    const keys = missed.map((text) => factKey(text.match(/\d+/g)!.slice(0, 2).join(' × ')));
    expect(keys.every((key) => memory.facts()[key].tricky)).toBe(true);
    expect(memory.due().length).toBeGreaterThanOrEqual(3);
  });
});
