import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { Signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ProgressService } from '../../core/progress';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { GameMusic } from '../../shared/game-music';
import { drumTranslations } from './drum-messages';
import { verseQuestions } from './drum-patterns';
import { DrumPlay } from './drum-round';
import { DrumScores } from './drum-scores';
import { DrumSounds } from './drum-sounds';
import { Drums } from './drums';
import { behindLoader } from '../../testing/loading-scene';
import { recordedRounds } from '../../testing/recorded-rounds';

const en = drumTranslations.en;

interface Internals {
  play: Signal<DrumPlay | null>;
  ask: Signal<number | null>;
}

function setup(id: string) {
  TestBed.configureTestingModule({
    imports: [Drums],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(Drums);
  fixture.detectChanges();
  return fixture;
}

const element = (fixture: ComponentFixture<Drums>) => fixture.nativeElement as HTMLElement;
const internals = (fixture: ComponentFixture<Drums>) =>
  fixture.componentInstance as unknown as Internals;

function start(fixture: ComponentFixture<Drums>) {
  element(fixture).querySelector<HTMLButtonElement>('.start-dock button')!.click();
  fixture.detectChanges();
}

/** Lets the clock run, so hops land and the next question comes. */
function wait(fixture: ComponentFixture<Drums>, ms: number) {
  vi.advanceTimersByTime(ms);
  fixture.detectChanges();
}

function untilAsked(fixture: ComponentFixture<Drums>) {
  for (let step = 0; step < 200 && internals(fixture).ask() === null; step++) wait(fixture, 50);
  const index = internals(fixture).ask();
  if (index === null) throw new Error('no question came');
  return internals(fixture).play()!.mushrooms[index].value;
}

function buttons(fixture: ComponentFixture<Drums>) {
  return [...element(fixture).querySelectorAll<HTMLButtonElement>('button.answer')];
}

function press(fixture: ComponentFixture<Drums>, value: number) {
  const button = buttons(fixture).find(
    (b) => b.textContent!.replace(/^\d/, '').trim() === value.toLocaleString('en'),
  );
  if (!button) throw new Error(`no button ${value}`);
  button.click();
  fixture.detectChanges();
}

const status = (fixture: ComponentFixture<Drums>) =>
  element(fixture).querySelector('.status')!.textContent!;

describe('the mushroom drums', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('offers twenty levels and free play first, then plays a whole song to three stars', () => {
    const rounds = recordedRounds();
    const fixture = setup('drums-4');
    expect(element(fixture).textContent).toContain('Level 6 of 20');
    expect(element(fixture).querySelectorAll('.ui-level').length).toBe(20);
    expect(element(fixture).querySelector('app-drum-demo')!.textContent).toContain('How to play');
    const free = element(fixture).querySelector<HTMLInputElement>('input[value="free"]')!;
    expect(free.checked).toBe(true);
    // Nobody has joined the forest band yet; the first finished level brings the cricket.
    const band = element(fixture).querySelector('.band-collection')!;
    expect(band.textContent).toContain(en.bandTitle);
    expect(band.textContent).toContain(en.bandNextOne);
    const warm = vi.spyOn(TestBed.inject(HatcheryStore), 'warm');
    const win = vi.spyOn(GameMusic.prototype, 'win');
    start(fixture);
    expect(TestBed.inject(ProgressService).progress().explored).toContain('numbers');
    expect(element(fixture).querySelector('.banner h2')!.textContent).toContain('Verse 1');
    while (internals(fixture).play()!.phase !== 'done') {
      const value = untilAsked(fixture);
      press(fixture, value);
      wait(fixture, 600);
      if (internals(fixture).play()!.phase === 'done') break;
      // Run on through the next title or the band's hops.
      if (internals(fixture).ask() === null) {
        for (let step = 0; step < 100; step++) {
          if (internals(fixture).ask() !== null || internals(fixture).play()!.phase === 'done')
            break;
          wait(fixture, 50);
        }
      }
    }
    // The last beat brings the winner's fanfare for the stars the song earned.
    expect(win).toHaveBeenCalledExactlyOnceWith(3);
    wait(fixture, 3600);
    const outcome = element(fixture).querySelector('app-drum-outcome')!;
    expect(outcome.querySelector('h2')!.textContent).toContain(en.perfect);
    expect(outcome.querySelectorAll('.star.earned').length).toBe(3);
    expect(outcome.querySelector('.joined-title')!.textContent).toContain(en.joinedTitle);
    expect(outcome.querySelector('.joined')!.textContent).toContain(en.extraCricket);
    expect(warm).toHaveBeenCalledExactlyOnceWith(15);
    const progress = TestBed.inject(ProgressService).progress();
    expect(progress.stars?.['drums-4']).toBe(3);
    expect(progress.mastered).toContain('drums-4');
    const asked = verseQuestions(internals(fixture).play()!.mushrooms);
    expect(rounds()).toEqual([{ levelId: 'drums-4', stars: 3, correct: asked, mistakes: 0 }]);
    expect(TestBed.inject(DrumScores).best()['drums-4']).toBeGreaterThan(0);
    expect(TestBed.inject(DrumScores).gallery()['drums-4'].step).toBe(10);
  });

  it('skips the title and demo, shows the run so far, and answers with number keys', () => {
    const fixture = setup('drums-1');
    start(fixture);
    element(fixture).querySelector<HTMLButtonElement>('.skip')!.click();
    fixture.detectChanges();
    expect(internals(fixture).ask()).toBe(3);
    const sequence = [...element(fixture).querySelectorAll('.sequence span')].map((span) =>
      span.textContent!.trim(),
    );
    expect(sequence).toEqual(['0', '10', '20', '?']);
    expect(element(fixture).querySelector('.step-name')!.textContent).toContain(en.on10);
    expect(status(fixture)).toContain('20. What comes next?');
    // A newcomer's buttons hop together, so no single one is pointed at.
    expect(element(fixture).querySelector('.answers.is-guide')).not.toBeNull();
    const index = buttons(fixture).findIndex((b) => b.textContent!.includes('30'));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: String(index + 1) }));
    fixture.detectChanges();
    expect(status(fixture)).toContain('Yes, 30!');
  });

  it('helps after a miss without giving the answer away, and never blocks the song', () => {
    const fixture = setup('drums-4');
    start(fixture);
    element(fixture).querySelector<HTMLButtonElement>('.skip')!.click();
    fixture.detectChanges();
    const right = untilAsked(fixture);
    const wrong = buttons(fixture)
      .map((b) => Number(b.textContent!.replace(/^\d/, '').trim()))
      .filter((value) => value !== right);
    const guiding = () => element(fixture).querySelector('.answers.is-guide') !== null;
    expect(guiding()).toBe(true);
    press(fixture, wrong[0]);
    expect(status(fixture)).toContain(`Not ${wrong[0]}.`);
    // The hop stops after a slip, so it never narrows down to the answer.
    expect(guiding()).toBe(false);
    expect(element(fixture).querySelector('.step-hint')!.textContent).toContain('+10');
    expect(element(fixture).querySelector('.rule-card')).toBeNull();
    press(fixture, wrong[1]);
    const card = element(fixture).querySelector('.rule-card')!.textContent!;
    expect(card).toContain('tens');
    expect(card).not.toContain(String(right));
    // Tapped wrong buttons grey out; from the third miss one more greys out each time.
    press(fixture, wrong[2]);
    const out = buttons(fixture).filter((b) => b.classList.contains('out'));
    expect(out.length).toBe(3);
    expect(buttons(fixture).length - out.length).toBeGreaterThanOrEqual(1);
    wait(fixture, 6000);
    expect(guiding()).toBe(false);
    press(fixture, right);
    expect(status(fixture)).toContain(`Yes, ${right}!`);
  });

  it('lets Pom wait for a late answer on a beat, and pauses with Space', () => {
    localStorage.setItem('feenland.drums-tempo.v1', 'quick');
    const fixture = setup('drums-2');
    start(fixture);
    expect(element(fixture).querySelector('.beat-dots')!.classList.contains('off')).toBe(false);
    untilAsked(fixture);
    wait(fixture, 2600);
    expect(internals(fixture).play()!.waiting).toBe(true);
    expect(status(fixture)).toContain(en.late);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
    fixture.detectChanges();
    const dialog = element(fixture).querySelector<HTMLDialogElement>('.pause-dialog')!;
    expect(dialog.open).toBe(true);
    wait(fixture, 10_000);
    dialog.querySelector<HTMLButtonElement>('.primary')!.click();
    fixture.detectChanges();
    expect(dialog.open).toBe(false);
    const right = internals(fixture).play()!.mushrooms[internals(fixture).ask()!].value;
    press(fixture, right);
    expect(status(fixture)).toContain(`Yes, ${right}!`);
    expect(status(fixture)).not.toContain('On the beat');
  });

  it('keeps the song back while paused over a loading forest, then starts it', () => {
    const sound = vi.spyOn(DrumSounds.prototype, 'play');
    const { made: fixture, show } = behindLoader(() => setup('drums-2'));
    start(fixture);
    const space = () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'p' }));
      fixture.detectChanges();
    };
    const dialog = element(fixture).querySelector<HTMLDialogElement>('.pause-dialog')!;
    space();
    expect(dialog.open).toBe(true);
    show();
    wait(fixture, 20_000);
    expect(sound).not.toHaveBeenCalledWith('start');
    expect(dialog.open).toBe(true);
    space();
    TestBed.tick();
    expect(sound).toHaveBeenCalledWith('start');
    expect(dialog.open).toBe(false);
    untilAsked(fixture);
  });

  /** Plays the round to its end; `see` looks at every question first. */
  function playAll(fixture: ComponentFixture<Drums>, see: (index: number) => void = () => {}) {
    const done = () => internals(fixture).play()!.phase === 'done';
    for (let guard = 0; guard < 60 && !done(); guard++) {
      for (let step = 0; step < 200 && internals(fixture).ask() === null && !done(); step++)
        wait(fixture, 50);
      const index = internals(fixture).ask();
      if (index === null) break;
      see(index);
      press(fixture, internals(fixture).play()!.mushrooms[index].value);
      wait(fixture, 500);
    }
    expect(done()).toBe(true);
  }
  const sequence = (fixture: ComponentFixture<Drums>) =>
    [...element(fixture).querySelectorAll('.sequence span')].map((span) =>
      span.textContent!.trim(),
    );

  it('plays the levels with a twist to the end, and saves their picture', () => {
    for (const id of ['drums-13', 'drums-14', 'drums-16', 'drums-18', 'drums-19', 'drums-20']) {
      const fixture = setup(id);
      start(fixture);
      const rows: string[] = [];
      playAll(fixture, () => {
        const row = sequence(fixture);
        expect(row.filter((text) => text === '?')).toHaveLength(1);
        rows.push(row.join(' '));
      });
      if (id === 'drums-13') expect(rows).toContain('30 40 50 ?');
      // Two gaps in a row: the drum after the next shows its number already.
      if (id === 'drums-14') expect(rows[0]).toBe('0 5 10 ? 20');
      if (id === 'drums-20') expect(rows[0]).toBe('10 1 20 2 ?');
      wait(fixture, 3600);
      const card = element(fixture).querySelector('app-drum-outcome')!;
      expect(card.querySelectorAll('.star.earned').length).toBe(3);
      expect(card.querySelectorAll('.cell.lit').length).toBeGreaterThan(5);
      TestBed.resetTestingModule();
    }
  });

  it('shows the arrow sign where the numbers turn, and says so', () => {
    const fixture = setup('drums-13');
    start(fixture);
    let turns = 0;
    playAll(fixture, (index) => {
      const { turn } = internals(fixture).play()!.mushrooms[index - 1];
      if (!turn) return;
      turns++;
      expect(element(fixture).querySelector('.turn-sign + .unknown')).not.toBeNull();
      expect(status(fixture)).toContain('Turn round!');
      expect(element(fixture).querySelectorAll('app-drum-path .sign').length).toBeGreaterThan(0);
    });
    expect(turns).toBeGreaterThan(2);
  });

  it('writes German traps into the buttons', () => {
    localStorage.setItem('feenland.locale', 'de');
    const fixture = setup('drums-4');
    expect(element(fixture).querySelector('h1')!.textContent).toContain('Die Pilztrommeln');
    start(fixture);
    element(fixture).querySelector<HTMLButtonElement>('.skip')!.click();
    fixture.detectChanges();
    const play = internals(fixture).play()!;
    const right = play.mushrooms[internals(fixture).ask()!].value;
    const values = buttons(fixture).map((b) => Number(b.textContent!.replace(/^\d/, '').trim()));
    const swapped = (right % 10) * 10 + Math.floor(right / 10);
    if (right % 10 !== 0 && swapped !== right) expect(values).toContain(swapped);
  });
});
