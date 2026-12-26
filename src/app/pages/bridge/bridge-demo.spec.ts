import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { BridgeDemo, demoSet, demoSteps, STAGE } from './bridge-demo';
import { type BridgeDemoKey, bridgeDemoText, bridgeDemoTranslations } from './bridge-demo-text';
import type { DemoKind } from './bridge-levels';

const KINDS: readonly DemoKind[] = [
  'read',
  'marks',
  'zero',
  'sign',
  'fine',
  'rest',
  'eye',
  'body',
  'pick',
  'half',
  'broken',
  'fish',
  'middle',
  'equal',
  'pair',
];
const LOCALES = ['en', 'de', 'es', 'fr'] as const;

/** Words a child reads: every run of characters with a letter or a digit in it. */
const words = (text: string) => text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word));

describe('the pictures of the bridge films', () => {
  it.each(KINDS)('%s: four to six pictures that end with the piece in the gap', (kind) => {
    const steps = demoSteps(kind);
    const set = demoSet(kind);
    expect(steps.length).toBeGreaterThanOrEqual(4);
    expect(steps.length).toBeLessThanOrEqual(6);
    const last = steps[steps.length - 1];
    expect(last.piece).toBe('fit');
    expect(last.cross).toBe(true);
    // The cut that mends the gap is as long as what is open.
    expect(last.cut).toBe(set.length);
    // Nobody walks over an open gap.
    for (const step of steps.slice(0, -1)) expect(step.cross).toBe(false);
    // The finger taps Chomp before the piece flies.
    const tap = set.logs ? 'pick' : 'chomp';
    const tapped = steps.findIndex((step) => step.finger === tap);
    expect(tapped).toBeGreaterThan(0);
    expect(tapped).toBeLessThanOrEqual(steps.findIndex((step) => step.piece !== 'log'));
    for (const step of steps) {
      expect(step.ms).toBeGreaterThanOrEqual(1200);
      // Where there are logs to pick from, nothing is cut before one is picked.
      if (!set.logs) expect(step.cut).toBeGreaterThan(0);
      expect(step.cut).toBeLessThanOrEqual(set.ruler.span);
    }
  });

  it.each(KINDS)('%s: the whole film is over in a quarter of a minute', (kind) => {
    const total = demoSteps(kind).reduce((sum, step) => sum + step.ms, 0);
    expect(total).toBeLessThanOrEqual(16_000);
  });

  it.each(KINDS)('%s: the gap, its ruler and the far bank fit the picture', (kind) => {
    const set = demoSet(kind);
    const whole = set.gapAt + set.placed + set.length + (set.after ?? 0);
    // The far bank keeps at least one step of the log's ruler.
    expect(whole).toBeLessThan(set.ruler.span);
    if (set.tell === 'ruler') {
      // The ruler across the gap reaches past the gap's far end.
      expect(set.last).toBeGreaterThan(set.from + set.length);
      expect(set.last).toBeLessThanOrEqual(set.ruler.span);
      expect(set.from).toBeLessThanOrEqual(set.gapAt);
    }
  });

  it('reads the mark where the gap ends when the ruler starts at 0', () => {
    expect(demoSet('read')).toMatchObject({ from: 0, length: 6 });
    expect(demoSteps('read').map((step) => step.cut)).toEqual([3, 3, 6, 6, 6]);
    expect(demoSteps('read')[1].gapPulse).toBe(6);
  });

  it('counts on from the last number where the marks have none', () => {
    const set = demoSet('marks');
    expect(set.ruler.numberEvery).toBe(5);
    expect(demoSteps('marks')[1].gapHops).toEqual({ from: 5, to: 7 });
    expect(set.length).toBe(7);
  });

  it('shows the slip first when the gap does not start at 0, then counts the steps', () => {
    const set = demoSet('zero');
    const steps = demoSteps('zero');
    const end = set.from + set.length;
    expect([set.from, end]).toEqual([2, 7]);
    const slip = steps.findIndex((step) => step.piece === 'long');
    expect(slip).toBeGreaterThan(0);
    // The piece cut at the far mark is too long.
    expect(steps[slip].cut).toBe(end);
    expect(steps[slip].cut).toBeGreaterThan(set.length);
    expect(steps[slip].cross).toBe(false);
    const counted = steps.findIndex((step) => step.gapHops !== null);
    expect(counted).toBeGreaterThan(slip);
    expect(steps[counted].gapHops).toEqual({ from: set.from, to: end });
    expect(steps[steps.length - 1]).toMatchObject({ cut: 5, piece: 'fit' });
    // No other film cuts a wrong piece.
    for (const kind of KINDS.filter((other) => other !== 'zero')) {
      expect(demoSteps(kind).some((step) => step.piece === 'long')).toBe(false);
    }
  });

  it('lights the decimetre, then counts three more', () => {
    const steps = demoSteps('sign');
    expect(demoSet('sign').sign.replace(/\u00a0/g, ' ')).toBe('1 dm 3 cm');
    expect(demoSet('sign').ruler.band).toEqual({ every: 10, unit: 'dm' });
    expect(steps[1]).toMatchObject({ cut: 10, flags: true });
    expect(steps[2]).toMatchObject({ cut: 13, logHops: { from: 10, to: 13 } });
  });

  it('goes to the whole centimetres on the fine ruler, then four little marks on', () => {
    const steps = demoSteps('fine');
    expect(demoSet('fine').sign.replace(/\u00a0/g, ' ')).toBe('2 cm 4 mm');
    expect(demoSet('fine').ruler.step).toBe(1);
    expect(steps[1].cut).toBe(20);
    expect(steps[2]).toMatchObject({ cut: 24, logHops: { from: 20, to: 24 } });
  });

  it('cuts only the rest when a piece already lies in the gap', () => {
    const set = demoSet('rest');
    expect(set.sign.replace(/\u00a0/g, ' ')).toBe('12 cm');
    expect(set.pieceLabel.replace(/\u00a0/g, ' ')).toBe('7 cm');
    expect(set.placed + set.length).toBe(12);
    expect(demoSteps('rest').some((step) => step.open)).toBe(true);
  });

  it('slides a picture of the gap onto the log where there is no ruler and no sign', () => {
    expect(demoSet('eye').tell).toBe('none');
    const steps = demoSteps('eye');
    expect(steps[1].ghost).toBe(true);
    expect(steps[steps.length - 1].caption).toBe('capClose');
  });
});

describe('the words of the bridge films', () => {
  const captions = (Object.keys(bridgeDemoTranslations.en) as BridgeDemoKey[]).filter((key) =>
    key.startsWith('cap'),
  );

  it.each(LOCALES)('%s: every caption is five words at most', (locale) => {
    for (const key of captions) {
      const text = bridgeDemoText(locale, key);
      expect(text.trim(), key).not.toBe('');
      expect(words(text).length, `${locale} ${key}: ${text}`).toBeLessThanOrEqual(5);
    }
  });

  it.each(LOCALES)('%s: has every text, and its own', (locale) => {
    const keys = Object.keys(bridgeDemoTranslations.en) as BridgeDemoKey[];
    expect(Object.keys(bridgeDemoTranslations[locale]).sort()).toEqual([...keys].sort());
    for (const key of keys) expect(bridgeDemoText(locale, key).trim(), key).not.toBe('');
    if (locale === 'en') return;
    for (const key of keys.filter((name) => name.startsWith('summary'))) {
      expect(bridgeDemoText(locale, key), key).not.toBe(bridgeDemoTranslations.en[key]);
    }
  });

  it('uses every caption in a film, and every film has its summary', () => {
    const used = new Set(KINDS.flatMap((kind) => demoSteps(kind).map((step) => step.caption)));
    expect([...used].sort()).toEqual([...captions].sort());
    expect(new Set(KINDS.map((kind) => demoSet(kind).summary)).size).toBe(KINDS.length);
  });

  it('writes the numbers of its film into the captions', () => {
    const en = bridgeDemoTranslations.en;
    expect(en.capReadEnd).toContain('6');
    expect(en.capCountOn).toContain('5');
    expect(en.capStartsAt).toContain('2');
    expect(en.capTakeAway).toMatch(/12.*7/);
  });
});

describe('the bridge film on the page', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // The language and the motion switch are remembered between tests.
    TestBed.inject(LocaleService).select('en');
    TestBed.inject(MotionPreference).set(false);
  });
  afterEach(() => vi.useRealTimers());

  function show(kind: DemoKind) {
    const fixture = TestBed.createComponent(BridgeDemo);
    fixture.componentRef.setInput('kind', kind);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const film = () => root.querySelector<HTMLElement>('.film')!;
    const caption = () => root.querySelector('p.caption')?.textContent?.trim();
    const button = () => root.querySelector<HTMLButtonElement>('ui-film-controls button')!;
    const wait = (ms: number) => {
      vi.advanceTimersByTime(ms);
      fixture.detectChanges();
    };
    const tap = () => {
      button().click();
      fixture.detectChanges();
    };
    return { fixture, root, film, caption, button, wait, tap };
  }

  it.each(KINDS)('%s: plays by itself to its last picture and rests there', (kind) => {
    const film = show(kind);
    const steps = demoSteps(kind);
    expect(film.film().getAttribute('aria-hidden')).toBe('true');
    expect(film.film().dataset['step']).toBe('0');
    expect(film.caption()).toBe(bridgeDemoTranslations.en[steps[0].caption]);
    expect(film.root.querySelector('.hogs.cross')).toBeNull();
    expect(film.root.querySelector('.sr-only')?.textContent?.trim()).toBe(
      bridgeDemoTranslations.en[demoSet(kind).summary],
    );

    film.wait(30_000);
    expect(film.film().dataset['step']).toBe(String(steps.length - 1));
    expect(film.film().dataset['piece']).toBe('fit');
    expect(film.caption()).toBe(bridgeDemoTranslations.en[steps[steps.length - 1].caption]);
    expect(film.root.querySelector('.hogs.cross')).not.toBeNull();
    expect(film.root.querySelector('.log.piece')).not.toBeNull();
    expect(film.root.querySelector('.log.whole')).toBeNull();
    expect(film.button().getAttribute('aria-label')).toBe(bridgeDemoTranslations.en.demoReplay);

    // Resting, not looping: later it is still the last picture.
    film.wait(30_000);
    expect(film.film().dataset['step']).toBe(String(steps.length - 1));
  });

  it('keeps the log whole while Benno gnaws, also where the piece flies in the same picture', () => {
    const zero = show('zero');
    const steps = demoSteps('zero');
    const slip = steps.findIndex((step) => step.piece === 'long');
    expect(steps[slip].gnaw).toBe(true);
    zero.wait(steps.slice(0, slip).reduce((ms, step) => ms + step.ms, 0) + 50);
    expect(zero.film().dataset['piece']).toBe('long');
    // The cut pieces are there for the toss, with the whole log laid over them for the gnaw.
    const cover = zero.root.querySelector<HTMLElement>('.log.cover')!;
    const offcut = zero.root.querySelector<HTMLElement>('.log.offcut')!;
    const piece = zero.root.querySelector<HTMLElement>('.log.piece')!;
    expect(parseFloat(cover.style.left)).toBe(parseFloat(piece.style.left));
    expect(parseFloat(cover.style.width)).toBeCloseTo(
      parseFloat(piece.style.width) + parseFloat(offcut.style.width),
    );
    expect(piece.compareDocumentPosition(cover) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // A picture without gnawing shows the cut log as it is.
    const read = show('read');
    read.wait(30_000);
    expect(read.film().dataset['piece']).toBe('fit');
    expect(read.root.querySelector('.log.cover')).toBeNull();
  });

  it('shows the gap with its ruler, or with its sign, or with neither', () => {
    const read = show('read');
    expect(read.root.querySelectorAll('app-bridge-ruler')).toHaveLength(2);
    expect(read.root.querySelector('.sign')).toBeNull();
    const sign = show('sign');
    expect(sign.root.querySelectorAll('app-bridge-ruler')).toHaveLength(1);
    expect(sign.root.querySelector('.sign')?.textContent?.replace(/\u00a0/g, ' ')).toBe(
      '1 dm 3 cm',
    );
    const rest = show('rest');
    expect(rest.root.querySelector('.lying span')?.textContent?.replace(/\u00a0/g, ' ')).toBe(
      '7 cm',
    );
    const eye = show('eye');
    expect(eye.root.querySelectorAll('app-bridge-ruler')).toHaveLength(1);
    expect(eye.root.querySelector('.sign')).toBeNull();
    expect(eye.root.querySelector('.ghost')).not.toBeNull();
  });

  it('keeps every piece of the picture inside its frame', () => {
    for (const kind of KINDS) {
      const film = show(kind);
      film.wait(30_000);
      const lefts = [...film.root.querySelectorAll<HTMLElement>('.deck.right, .log, .cheer')].map(
        (node) => parseFloat(node.style.left),
      );
      for (const left of lefts) {
        expect(left).toBeGreaterThan(0);
        expect(left).toBeLessThan(STAGE.width);
      }
    }
  });

  it('pauses and plays on with the round button', () => {
    const film = show('read');
    expect(film.button().getAttribute('aria-label')).toBe(bridgeDemoTranslations.en.demoPause);
    film.tap();
    expect(film.button().getAttribute('aria-label')).toBe(bridgeDemoTranslations.en.demoReplay);
    film.wait(30_000);
    expect(film.film().dataset['step']).toBe('0');
    film.tap();
    film.wait(30_000);
    expect(film.film().dataset['step']).toBe('4');
    // On the last picture the button plays the film again from the start.
    film.tap();
    expect(film.film().dataset['step']).toBe('0');
    expect(film.root.querySelector('.log.whole')).not.toBeNull();
  });

  it('starts over when another kind of level is shown', () => {
    const film = show('read');
    film.wait(30_000);
    film.fixture.componentRef.setInput('kind', 'zero');
    film.fixture.detectChanges();
    expect(film.film().dataset['kind']).toBe('zero');
    expect(film.film().dataset['step']).toBe('0');
    expect(film.caption()).toBe(bridgeDemoTranslations.en.capStartsAt);
    film.wait(30_000);
    expect(film.film().dataset['step']).toBe('5');
  });

  it('is a row of still pictures under calm motion: the button shows the next one', () => {
    TestBed.inject(MotionPreference).set(true);
    const film = show('zero');
    film.wait(30_000);
    expect(film.film().dataset['step']).toBe('0');
    expect(film.button().getAttribute('aria-label')).toBe(bridgeDemoTranslations.en.demoNext);
    const seen = [film.caption()];
    for (let taps = 0; taps < 5; taps++) {
      film.tap();
      seen.push(film.caption());
    }
    expect(seen).toEqual(demoSteps('zero').map((step) => bridgeDemoTranslations.en[step.caption]));
    expect(film.film().dataset['piece']).toBe('fit');
    // After the last picture comes the first again.
    film.tap();
    expect(film.film().dataset['step']).toBe('0');
    TestBed.inject(MotionPreference).set(false);
  });

  it('speaks German, with the labels of the game', () => {
    TestBed.inject(LocaleService).select('de');
    const film = show('rest');
    expect(film.root.querySelector('.chomp')?.textContent?.trim()).toBe('Nagen!');
    expect(film.button().getAttribute('aria-label')).toBe(bridgeDemoTranslations.de.demoPause);
    film.wait(30_000);
    expect(film.caption()).toBe(bridgeDemoTranslations.de.capFits);
    expect(film.button().getAttribute('aria-label')).toBe(bridgeDemoTranslations.de.demoReplay);
    expect(film.root.querySelector('.sr-only')?.textContent?.trim()).toBe(
      bridgeDemoTranslations.de.summaryRest,
    );
  });
});
