import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { LanternLake } from './lake';
import { type Move, movesOf } from './lake-board';
import { finishes } from './lake-mind';
import type { LakeFrame } from './lake-frame';
import type { Match } from './lake-match';
import { lakeMessages } from './lake-messages';

const en = lakeMessages.en;

interface Internals {
  match: WritableSignal<Match>;
  frame(): LakeFrame;
  complete(): boolean;
  open(): boolean;
  stars(): number;
  nextTap(): string | null;
  secondsLeft(): number;
}

function setup(id: string, { opponent = 'frog', pace = 'off' } = {}) {
  if (opponent !== 'friend') localStorage.setItem('feenland.lake-opponent.v1', opponent);
  const query = convertToParamMap(opponent === 'friend' ? { with: 'friend' } : {});
  localStorage.setItem('feenland.lake-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [LanternLake],
    providers: [
      provideRouter([]),
      {
        provide: ActivatedRoute,
        useValue: { paramMap: of(convertToParamMap({ id })), snapshot: { queryParamMap: query } },
      },
    ],
  });
  const fixture = TestBed.createComponent(LanternLake);
  fixture.detectChanges();
  const page = fixture.nativeElement as HTMLElement;
  const game = fixture.componentInstance as unknown as Internals;
  const all = (selector: string) => [...page.querySelectorAll<HTMLButtonElement>(selector)];
  const wait = (ms: number) => {
    for (let t = 0; t < ms; t += 250) {
      vi.advanceTimersByTime(250);
      fixture.detectChanges();
    }
  };
  const click = (selector: string, index = 0) => {
    const button = all(selector)[index];
    if (!button) throw new Error(`No ${selector} ${index}`);
    button.click();
    vi.advanceTimersByTime(20);
    fixture.detectChanges();
  };
  const flyTo = (stone: number) =>
    click('.stone', game.match().lake.plan.stones[game.match().lake.turn].indexOf(stone));
  /** A move that finishes a row, or else the first one. */
  const move = (): Move => {
    const { lake } = game.match();
    const moves = movesOf(lake);
    return moves.find(({ pad }) => finishes(lake, lake.turn, pad)) ?? moves[0]!;
  };
  const wrongPad = (stone: number) => {
    const { lake } = game.match();
    const fits = new Set(movesOf(lake).flatMap((one) => (one.stone === stone ? [one.pad] : [])));
    return lake.pads.findIndex((_, pad) => lake.owners[pad] === null && !fits.has(pad));
  };
  const turn = (slip = false) => {
    const { stone, pad } = move();
    flyTo(stone);
    if (slip) click('.pad', wrongPad(stone));
    click('.pad', pad);
  };
  const ready = () => {
    for (let n = 0; n < 60 && !game.open() && !game.match().end; n++) wait(250);
  };
  /** Plays the whole match, a slip on every `slips`th turn. */
  const playOut = async (slips = Infinity) => {
    let turns = 0;
    for (let n = 0; n < 200 && !game.complete(); n++) {
      ready();
      if (game.match().end) {
        wait(1500);
        click('.after .primary');
      } else turn(++turns % slips === 0);
      // Angular takes that many changes for an endless loop unless the browser gets a turn.
      await Promise.resolve();
    }
    return turns;
  };
  const text = (selector: string) => page.querySelector(selector)?.textContent?.trim() ?? '';
  return {
    fixture,
    page,
    game,
    all,
    click,
    flyTo,
    move,
    wrongPad,
    turn,
    wait,
    ready,
    playOut,
    text,
  };
}

describe('the Lantern Lake', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('starts on the child’s turn, with the numbers to fly to', () => {
    const lake = setup('lake-2');
    expect(lake.text('h2')).toBe('Up to ten');
    lake.click('.start-dock .button');
    expect(lake.all('.stone')).toHaveLength(5);
    expect(lake.all('.pad')).toHaveLength(16);
    expect(lake.text('.status')).toBe(en.pick);
    expect(lake.game.nextTap()).toBe('desk');
    lake.flyTo(3);
    expect(lake.text('.status')).toBe(en.place);
    expect(lake.game.nextTap()).toBe('lake');
  });

  it('asks for a flight first when a pad is tapped too early', () => {
    const lake = setup('lake-1');
    lake.click('.start-dock .button');
    lake.click('.pad', 0);
    expect(lake.text('.hint')).toBe(en.flyFirst);
    expect(lake.game.match().struck).toEqual([]);
  });

  it('helps with a rule after a pad that does not fit, and never says the sum', () => {
    const lake = setup('lake-4');
    lake.click('.start-dock .button');
    const { stone, pad } = lake.move();
    lake.flyTo(stone);
    lake.click('.pad', lake.wrongPad(stone));
    expect(lake.text('.hint')).not.toBe('');
    expect(lake.text('.made')).toBe('?');
    expect(lake.game.match().lake.turn).toBe(0);
    lake.click('.pad', pad);
    expect(lake.text('.made')).toBe(String(lake.game.match().lake.pads[pad]));
    expect(lake.game.match().results).toEqual([false]);
  });

  it('lets the other side play by itself, and nobody taps in between', () => {
    const lake = setup('lake-1', { opponent: 'owl' });
    lake.click('.start-dock .button');
    lake.turn();
    expect(lake.game.open()).toBe(false);
    lake.click('.pad', lake.game.match().lake.owners.indexOf(null));
    expect(lake.game.match().placed).toBe(1);
    lake.wait(1500);
    expect(lake.text('.status')).toContain('The owl');
    lake.ready();
    expect(lake.game.match().placed).toBe(2);
    expect(lake.game.match().results).toHaveLength(1);
  });

  it('plays a match to its end and records it once', async () => {
    const rounds = recordedRounds();
    const lake = setup('lake-1');
    lake.click('.start-dock .button');
    const turns = await lake.playOut();
    expect(lake.game.complete()).toBe(true);
    const { results, wins, score } = lake.game.match();
    expect(results).toHaveLength(turns);
    expect(results.every(Boolean)).toBe(true);
    expect(score).toBeGreaterThan(0);
    expect(lake.game.stars()).toBe(wins[0] > wins[1] ? 3 : 2);
    expect(rounds().length).toBe(1);
    expect(lake.page.querySelector('app-level-winnings')).not.toBeNull();
  });

  it('counts nothing when two children play', async () => {
    const rounds = recordedRounds();
    const lake = setup('lake-1', { opponent: 'friend', pace: 'fast' });
    lake.click('.start-dock .button');
    expect(lake.text('.status')).toBe(en.pickSun);
    expect(lake.page.querySelector('ui-time-track')).toBeNull();
    lake.turn();
    lake.ready();
    expect(lake.text('.status')).toBe(en.pickMoon);
    await lake.playOut(3);
    expect(lake.game.match()).toMatchObject({ results: [], score: 0 });
    expect(rounds().length).toBe(0);
    expect(lake.page.querySelector('.outcome .stars')).toBeNull();
    expect(lake.page.querySelector('app-level-winnings')).toBeNull();
  });

  it('plays with a friend only for this visit, and keeps the rival for the next one', () => {
    localStorage.setItem('feenland.lake-opponent.v1', 'owl');
    const lake = setup('lake-1', { opponent: 'friend' });
    const chosen = () => lake.page.querySelector<HTMLInputElement>('.who input:checked')!.value;
    expect(chosen()).toBe('friend');
    expect(localStorage.getItem('feenland.lake-opponent.v1')).toBe('owl');
    lake.page.querySelector<HTMLInputElement>('.who input[value="otter"]')!.click();
    lake.wait(250);
    expect(chosen()).toBe('otter');
    expect(localStorage.getItem('feenland.lake-opponent.v1')).toBe('otter');
  });

  it('gives a spark while the candle burns; without it the turn just goes on', () => {
    const lake = setup('lake-1', { pace: 'fast' });
    lake.click('.start-dock .button');
    lake.wait(17_000);
    expect(lake.game.secondsLeft()).toBe(0);
    lake.turn();
    expect(lake.game.match()).toMatchObject({ sparks: 0, results: [true] });
    lake.ready();
    lake.turn();
    expect(lake.game.match().sparks).toBe(1);
  });

  it('shows the time on a big track over the lake, and lets the candle in the scene follow', () => {
    const lake = setup('lake-1', { pace: 'fast' });
    lake.click('.start-dock .button');
    const track = () => lake.page.querySelector('.board ui-time-track');
    expect(track()).not.toBeNull();
    expect(track()!.getAttribute('data-state')).toBe('running');
    lake.wait(6000);
    expect(lake.game.frame().candle).toBeLessThan(0.8);
    lake.wait(11_000);
    // The candle is out and stays out until a lantern shines.
    expect(track()!.getAttribute('data-state')).toBe('over');
    expect(lake.game.frame()).toMatchObject({ timed: true, candle: 0 });
    lake.turn();
    expect(lake.game.frame().candle).toBeNull();
  });

  it('shows no track and lights no candle without a timer', () => {
    const lake = setup('lake-1', { pace: 'off' });
    lake.click('.start-dock .button');
    expect(lake.page.querySelector('ui-time-track')).toBeNull();
    expect(lake.game.frame()).toMatchObject({ timed: false, candle: null });
  });

  it('holds everything while the film is open', () => {
    const lake = setup('lake-1');
    lake.click('.start-dock .button');
    lake.turn();
    lake.click('ui-play-bar .help');
    lake.wait(8000);
    expect(lake.game.match().placed).toBe(1);
    lake.click('ui-coach-dialog button', lake.all('ui-coach-dialog button').length - 1);
    lake.ready();
    expect(lake.game.match().placed).toBe(2);
  });

  it('walks over the pads with the arrow keys', () => {
    const lake = setup('lake-1');
    lake.click('.start-dock .button');
    document.body.append(lake.page);
    const pads = lake.all('.pad');
    pads[0]!.focus();
    pads[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    pads[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(pads[5]);
    lake.page.remove();
  });

  it('leaves the rocks out, and the arrow keys jump over them', () => {
    const lake = setup('lake-13');
    lake.click('.start-dock .button');
    expect(lake.all('.pad')).toHaveLength(18);
    expect(lake.game.frame().rocks).toEqual([6, 13]);
    document.body.append(lake.page);
    const pad = (index: number) => lake.page.querySelector<HTMLElement>(`[data-pad="${index}"]`)!;
    pad(5).focus();
    pad(5).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(pad(7));
    lake.page.remove();
  });

  it('says what wins on this lake, and what has won', async () => {
    const lake = setup('lake-12');
    lake.click('.start-dock .button');
    expect(lake.text('.banner')).toBe(en.goalCorner);
    for (let n = 0; n < 30 && !lake.game.match().end; n++) {
      lake.ready();
      if (!lake.game.match().end) lake.turn();
      await Promise.resolve();
    }
    expect(lake.text('.status')).toMatch(/^A corner of (suns|moons)!/);
  });

  it('counts its levels in the order they are played, whatever their address says', () => {
    const lake = setup('lake-12');
    expect(lake.text('[aria-current="page"]')).toBe('3');
    expect(lake.all('.ui-level').map((link) => link.textContent!.trim())).toEqual(
      Array.from({ length: 20 }, (_, n) => String(n + 1)),
    );
  });

  it('puts the bigger number first before the flight too, when it is the other one', () => {
    const lake = setup('lake-15');
    lake.click('.start-dock .button');
    const waits = String(lake.game.match().lake.at[1]);
    expect(lake.all('.part').map((part) => part.textContent!.trim())).toEqual([waits, '']);
    lake.flyTo(20);
    expect(lake.all('.part').map((part) => part.textContent!.trim())).toEqual([waits, '20']);
  });
});
