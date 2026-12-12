import { seeded } from '../../core/random';
import { heroTable } from '../../core/players/hero-words';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { LocaleService } from '../../core/locale';
import { PlaytestStore } from '../../core/playtest-store';
import { Market } from './market';
import { affordable, changeDue, leftAfter, MarketTurn, purseTotal, Step } from './market-levels';
import { marketTranslations } from './market-messages';
import { Denomination, total } from './market-money';
import { MarketVoice, pickVoice } from './market-voice';
import { voiceTranslations } from './market-voice-messages';

const en = heroTable(marketTranslations.en, { name: 'Mia', gender: null });

/** A stand-in for the browser's speech: it remembers every line it was asked to say. */
function fakeSpeech(voices: { lang: string; name: string }[] = []) {
  const said: { text: string; lang: string }[] = [];
  const synth = {
    speak: vi.fn((utterance: { text: string; lang: string }) => said.push(utterance)),
    cancel: vi.fn(),
    getVoices: () => voices,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  class Utterance {
    lang = '';
    voice: unknown = null;
    rate = 1;
    pitch = 1;
    constructor(readonly text: string) {}
  }
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  Object.defineProperty(window, 'SpeechSynthesisUtterance', {
    value: Utterance,
    configurable: true,
  });
  return { said, synth };
}

function dropSpeech() {
  Reflect.deleteProperty(window, 'speechSynthesis');
  Reflect.deleteProperty(window, 'SpeechSynthesisUtterance');
}

describe('pickVoice', () => {
  const voice = (lang: string, extra: { localService?: boolean; default?: boolean } = {}) => ({
    lang,
    ...extra,
  });

  it('picks a voice in the child’s language, the euro-country accent first', () => {
    const voices = [voice('en-US'), voice('de-AT'), voice('de-DE'), voice('fr-CA')];
    expect(pickVoice(voices, 'de')?.lang).toBe('de-DE');
    expect(pickVoice(voices, 'fr')?.lang).toBe('fr-CA');
    expect(pickVoice(voices, 'en')?.lang).toBe('en-US');
  });

  it('prefers a voice on the device, and reads Android’s underscore tags', () => {
    const voices = [voice('es_ES'), voice('es-MX', { localService: true })];
    expect(pickVoice(voices, 'es')?.lang).toBe('es_ES');
    expect(pickVoice([voice('es-US'), voice('es-MX', { localService: true })], 'es')?.lang).toBe(
      'es-MX',
    );
  });

  it('finds nothing rather than a voice in another language', () => {
    expect(pickVoice([voice('en-GB')], 'fr')).toBeUndefined();
    expect(pickVoice([], 'en')).toBeUndefined();
  });
});

describe('MarketVoice', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    dropSpeech();
    TestBed.resetTestingModule();
  });

  const create = () => {
    TestBed.configureTestingModule({ providers: [MarketVoice] });
    return TestBed.inject(MarketVoice);
  };

  it('stays silent and does not throw where the browser has no speech', () => {
    dropSpeech();
    const voice = create();
    expect(voice.available()).toBe(false);
    expect(voice.enabled()).toBe(false);
    expect(() => voice.say('Hello')).not.toThrow();
  });

  it('speaks in the chosen language with a matching voice', () => {
    const { said } = fakeSpeech([
      { lang: 'en-GB', name: 'Olli' },
      { lang: 'de-DE', name: 'Anna' },
    ]);
    const voice = create();
    TestBed.inject(LocaleService).select('de');
    voice.say('Hallo');
    expect(said).toEqual([expect.objectContaining({ text: 'Hallo', lang: 'de-DE' })]);
  });

  it('is quiet when there is no voice for the language', () => {
    const { said } = fakeSpeech([{ lang: 'en-GB', name: 'Olli' }]);
    const voice = create();
    TestBed.inject(LocaleService).select('fr');
    expect(voice.available()).toBe(false);
    voice.say('Bonjour');
    expect(said).toEqual([]);
  });

  it('follows the effects switch and has its own switch, which is remembered', () => {
    const { said, synth } = fakeSpeech();
    const voice = create();
    TestBed.inject(LocaleService).select('en');
    TestBed.inject(PlaytestStore).toggle('effects');
    voice.say('One');
    TestBed.inject(PlaytestStore).toggle('effects');
    voice.toggle();
    voice.say('Two');
    expect(said).toEqual([]);
    expect(localStorage.getItem('feenland.market-voice.v1')).toBe('false');
    voice.toggle();
    voice.say('Three');
    expect(said.map((line) => line.text)).toEqual(['Three']);
    expect(synth.cancel).toHaveBeenCalled();
  });

  it('has every line in all four languages', () => {
    const keys = Object.keys(voiceTranslations.en).sort();
    for (const messages of Object.values(voiceTranslations)) {
      expect(Object.keys(messages).sort()).toEqual(keys);
      for (const text of Object.values(messages)) expect(text).not.toMatch(/\d/);
    }
  });
});

interface Internals {
  random: () => number;
  round: WritableSignal<{ turns: readonly MarketTurn[]; index: number; step: number }>;
}

function setup(id: string) {
  TestBed.configureTestingModule({
    imports: [Market],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  TestBed.inject(LocaleService).select('en');
  const fixture = TestBed.createComponent(Market);
  (fixture.componentInstance as unknown as Internals).random = seeded(5);
  fixture.detectChanges();
  return fixture;
}

const element = (fixture: ComponentFixture<Market>) => fixture.nativeElement as HTMLElement;
const round = (fixture: ComponentFixture<Market>) =>
  (fixture.componentInstance as unknown as Internals).round();
const current = (fixture: ComponentFixture<Market>) => round(fixture).turns[round(fixture).index];
const step = (fixture: ComponentFixture<Market>): Step => {
  const turn = current(fixture);
  return turn.steps[Math.min(round(fixture).step, turn.steps.length - 1)];
};

function click(fixture: ComponentFixture<Market>, selector: string) {
  const button = element(fixture).querySelector<HTMLButtonElement>(selector);
  if (!button) throw new Error(`no ${selector}`);
  button.click();
  fixture.detectChanges();
}

function coinButton(fixture: ComponentFixture<Market>, value: Denomination) {
  const name = en.coinAdd.replace('{value}', `€${value / 100} ${value >= 500 ? 'note' : 'coin'}`);
  const button = [
    ...element(fixture).querySelectorAll<HTMLButtonElement>('.coin-row .coin-button'),
  ].find((b) => b.getAttribute('aria-label') === name);
  if (!button) throw new Error(`no ${name}`);
  return button;
}

function type(fixture: ComponentFixture<Market>, n: number) {
  for (const digit of String(n)) {
    [...element(fixture).querySelectorAll<HTMLButtonElement>('ui-number-pad .key')]
      .find((b) => b.textContent!.trim() === digit)!
      .click();
  }
  fixture.detectChanges();
  click(fixture, 'ui-number-pad .ok');
}

/** One wrong answer, then the right one, for whatever step the turn is on. */
function slipThenSolve(fixture: ComponentFixture<Market>) {
  const turn = current(fixture);
  switch (step(fixture)) {
    case 'pay': {
      for (const coin of turn.purse) {
        coinButton(fixture, coin).click();
        fixture.detectChanges();
      }
      click(fixture, '.pay');
      while (element(fixture).querySelector('.tray .coin-button'))
        click(fixture, '.tray .coin-button');
      let left = turn.price;
      for (const coin of [...turn.purse].sort((a, b) => b - a))
        if (coin <= left) {
          coinButton(fixture, coin).click();
          fixture.detectChanges();
          left -= coin;
        }
      return click(fixture, '.pay');
    }
    case 'enough':
      click(fixture, affordable(turn) ? '.judge .no' : '.judge .yes');
      return click(fixture, affordable(turn) ? '.judge .yes' : '.judge .no');
    case 'total':
      type(fixture, turn.price / 100 + 1);
      return type(fixture, turn.price / 100);
    case 'left':
      type(fixture, leftAfter(turn) / 100 + 1);
      return type(fixture, leftAfter(turn) / 100);
    case 'change':
      type(fixture, changeDue(turn) / 100 + 1);
      return type(fixture, changeDue(turn) / 100);
    default:
      throw new Error(`no plan for ${step(fixture)}`);
  }
}

/** The amounts a child is told: prices, the note handed over, and a purse shown as a tag. */
function givens(turn: MarketTurn) {
  const amounts = new Set<number>(turn.items ? turn.items.map((item) => item.price) : [turn.price]);
  if (turn.paid) amounts.add(total(turn.paid));
  if (turn.look !== 'coins' || turn.refill) amounts.add(purseTotal(turn));
  return amounts;
}

const amountsIn = (text: string) =>
  [...text.matchAll(/€(\d+(?:\.\d+)?)/g)].map((match) => Math.round(Number(match[1]) * 100));

describe('Olli reading the market aloud', () => {
  let said: { text: string }[];
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    said = fakeSpeech().said;
  });
  afterEach(() => {
    vi.useRealTimers();
    dropSpeech();
    TestBed.resetTestingModule();
  });

  for (const id of ['market-1', 'market-3', 'market-4', 'market-7', 'market-8']) {
    it(`never says a total, an answer or the change on ${id}`, () => {
      const fixture = setup(id);
      click(fixture, '.start-dock button');
      expect(said[0]?.text).toContain(element(fixture).querySelector('.ask')!.textContent!.trim());
      for (let turn = 0; turn < 2; turn++) {
        const now = current(fixture);
        const allowed = givens(now);
        const from = said.length;
        while (
          round(fixture).index === turn &&
          element(fixture).querySelector('.controls .pay, .judge, ui-number-pad')
        )
          slipThenSolve(fixture);
        const lines = said.slice(from).map((line) => line.text);
        expect(lines.length).toBeGreaterThan(1);
        for (const line of lines)
          for (const amount of amountsIn(line)) expect([...allowed], line).toContain(amount);
        vi.advanceTimersByTime(2700);
        fixture.detectChanges();
      }
    });
  }

  it('reads the step again from the speaker button, and stops with its own switch', () => {
    const fixture = setup('market-1');
    click(fixture, '.start-dock button');
    const first = said.at(-1)!.text;
    expect(first).toContain(en.askPay);
    click(fixture, '.say-again');
    expect(said.at(-1)!.text).toBe(first);
    click(fixture, '.voice-toggle');
    expect(element(fixture).querySelector('.voice-toggle')!.getAttribute('aria-pressed')).toBe(
      'false',
    );
    expect(element(fixture).querySelector('.say-again')).toBeNull();
  });
});

describe('Dragging coins to the tray', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  const pointer = (type: string, x: number, y: number, pointerType = 'mouse') =>
    new PointerEvent(type, {
      bubbles: true,
      clientX: x,
      clientY: y,
      pointerId: 1,
      pointerType,
      isPrimary: true,
      button: 0,
    });

  function trayAt(fixture: ComponentFixture<Market>) {
    const tray = element(fixture).querySelector<HTMLElement>('.tray')!;
    tray.getBoundingClientRect = () => new DOMRect(0, 300, 400, 80);
    return tray;
  }

  function drag(
    fixture: ComponentFixture<Market>,
    button: HTMLElement,
    x: number,
    y: number,
    pointerType: string,
  ) {
    button.dispatchEvent(pointer('pointerdown', 10, 10, pointerType));
    button.dispatchEvent(pointer('pointermove', (10 + x) / 2, (10 + y) / 2, pointerType));
    fixture.detectChanges();
    button.dispatchEvent(pointer('pointermove', x, y, pointerType));
    button.dispatchEvent(pointer('pointerup', x, y, pointerType));
    // The browser's click after a pointer drag must not count as a tap.
    if (button.isConnected) button.click();
    fixture.detectChanges();
  }

  it.each(['mouse', 'touch'])('moves coins onto and off the tray with a %s drag', (pointerType) => {
    const fixture = setup('market-1');
    click(fixture, '.start-dock button');
    const tray = trayAt(fixture);
    const coin = current(fixture).purse[0];
    const purse = element(fixture).querySelectorAll('.coin-row .coin-button').length;

    drag(fixture, coinButton(fixture, coin), 200, 50, pointerType);
    expect(tray.querySelectorAll('.coin-button')).toHaveLength(0);
    expect(element(fixture).querySelectorAll('.coin-row .coin-button')).toHaveLength(purse);
    expect(document.querySelector('.is-drag-ghost')).toBeNull();

    drag(fixture, coinButton(fixture, coin), 200, 340, pointerType);
    expect(tray.querySelectorAll('.coin-button')).toHaveLength(1);
    expect(element(fixture).querySelectorAll('.coin-row .coin-button')).toHaveLength(purse - 1);
    expect(tray.classList).not.toContain('is-drop-ready');

    drag(fixture, tray.querySelector<HTMLElement>('.coin-button')!, 200, 340, pointerType);
    expect(tray.querySelectorAll('.coin-button')).toHaveLength(1);
    drag(fixture, tray.querySelector<HTMLElement>('.coin-button')!, 200, 50, pointerType);
    expect(tray.querySelectorAll('.coin-button')).toHaveLength(0);
    expect(element(fixture).querySelectorAll('.coin-row .coin-button')).toHaveLength(purse);
  });

  it('counts a finger tap once when it drifts slightly on a coin', () => {
    const fixture = setup('market-1');
    click(fixture, '.start-dock button');
    const tray = trayAt(fixture);
    const button = coinButton(fixture, current(fixture).purse[0]);
    button.dispatchEvent(pointer('pointerdown', 20, 20, 'touch'));
    button.dispatchEvent(pointer('pointermove', 27, 20, 'touch'));
    button.dispatchEvent(pointer('pointerup', 27, 20, 'touch'));
    button.click();
    fixture.detectChanges();
    expect(tray.querySelectorAll('.coin-button')).toHaveLength(1);
  });

  it('lights the tray while a coin is dragged, and a tap still works', () => {
    const fixture = setup('market-1');
    click(fixture, '.start-dock button');
    const tray = trayAt(fixture);
    const button = coinButton(fixture, current(fixture).purse[0]);
    button.dispatchEvent(pointer('pointerdown', 10, 10));
    button.dispatchEvent(pointer('pointermove', 60, 340));
    expect(tray.classList).toContain('is-drop-ready');
    expect(tray.classList).toContain('is-drop-over');
    expect(document.querySelector('.is-drag-ghost')).toBeTruthy();
    button.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1 }));
    expect(tray.classList).not.toContain('is-drop-ready');

    button.dispatchEvent(pointer('pointerdown', 10, 10));
    button.dispatchEvent(pointer('pointerup', 11, 10));
    button.click();
    fixture.detectChanges();
    expect(tray.querySelectorAll('.coin-button')).toHaveLength(1);
  });
});
