import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { TurtleLandGame } from './turtle';
import { readLand } from './turtle-album';
import type { TurtleFrame } from './turtle-frame';
import type { Ask, LandGame } from './turtle-game';
import { animalsOn, isField, type Place, regionsOf } from './turtle-land';
import { turtleTranslations } from './turtle-messages';
import { think } from './turtle-mind';
import { turtleStages } from './turtle-stages';

const en = turtleTranslations.en;

interface Round {
  readonly game: LandGame;
  readonly phase: 'build' | 'rival' | 'count' | 'walk';
  readonly picked: number | null;
  readonly place: Place | null;
  readonly asks: readonly Ask[];
  readonly ask: number;
  readonly results: readonly boolean[];
  readonly gone: boolean;
  readonly quick: number;
  readonly score: number;
  readonly busy: boolean;
  readonly laid: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): TurtleFrame;
  ask(): Ask | null;
  locked(): boolean;
  nextTap(): string | null;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.turtle-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [TurtleLandGame],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(TurtleLandGame);
  fixture.detectChanges();
  const page = fixture.nativeElement as HTMLElement;
  const game = fixture.componentInstance as unknown as Internals;
  const stage = turtleStages.find((one) => `turtle-${one.stage}` === id)!;
  const all = (selector: string) => [...page.querySelectorAll<HTMLButtonElement>(selector)];
  const text = (selector: string) => page.querySelector(selector)?.textContent?.trim() ?? '';
  const wait = async (ms: number) => {
    for (let t = 0; t < ms; t += 250) {
      vi.advanceTimersByTime(250);
      fixture.detectChanges();
      // Angular takes that many changes for an endless loop unless the browser gets a turn.
      await Promise.resolve();
    }
  };
  const click = (selector: string, index = 0) => {
    const button = all(selector)[index];
    if (!button) throw new Error(`No ${selector} ${index}`);
    button.click();
    fixture.detectChanges();
  };
  const press = (key: string) => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    fixture.detectChanges();
  };
  const type = (n: number) => [...`${n}`, 'Enter'].forEach(press);
  /** Lays the tile that brings most, by tapping it and the shell. */
  const layBest = () => {
    const { shell, offer } = game.round().game;
    const { tile, place } = think(shell, offer, stage.wishes, { look: 1, ahead: 0 }, () => 0.5)!;
    click('.tile', tile);
    click('.spot', place.at);
    for (let n = 0; n < 4 && game.round().place!.turn !== place.turn; n++) click('.turn');
    click('.lay');
  };
  const build = async () => {
    for (let n = 0; n < 200 && game.round().phase !== 'count'; n++) {
      if (game.locked()) await wait(250);
      else layBest();
    }
  };
  /** Answers every sum, the ones named with a slip first. */
  const count = async (slips: readonly number[] = []) => {
    for (let n = 0; n < 100 && game.round().phase === 'count'; n++) {
      const ask = game.ask();
      if (!ask || game.locked()) await wait(250);
      else if (slips.includes(game.round().ask) && !text('.hint')) type(ask.answer + 1);
      else type(ask.answer);
    }
  };
  return {
    page,
    game,
    stage,
    all,
    text,
    wait,
    click,
    press,
    type,
    layBest,
    build,
    count,
    begin: () => click('.start-dock .button'),
    refresh: () => fixture.detectChanges(),
  };
}

describe('Turtle Land', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(turtleStages.map(({ stage }) => stage))(
    'level %i: a land is built, counted, and kept in the album',
    async (stage) => {
      const rounds = recordedRounds();
      const land = setup(`turtle-${stage}`);
      expect(land.all('.album .mine')).toHaveLength(0);
      land.begin();
      await land.build();
      const { shell } = land.game.round().game;
      expect(land.game.round().laid).toBeGreaterThan(2);
      await land.count();
      expect(land.game.round().phase).toBe('walk');
      expect(land.game.round().results.every(Boolean)).toBe(true);
      await land.wait(5000);
      expect(land.game.round().complete).toBe(true);
      const kept = JSON.parse(localStorage.getItem('feenland.turtle.v1')!);
      expect(readLand(kept.lands[`turtle-${stage}`])).toEqual({
        cols: shell.cols,
        rows: shell.rows,
        spots: shell.spots,
      });
      expect(rounds()).toHaveLength(1);
      expect(rounds()[0]).toMatchObject({
        levelId: `turtle-${stage}`,
        correct: land.game.round().results.length,
        mistakes: 0,
      });
    },
  );

  it('counts the levels as they stand in the strip, whatever number their id has', () => {
    const land = setup('turtle-15');
    const links = land.all('a.ui-level');
    expect(links).toHaveLength(20);
    const here = links.find((link) => link.getAttribute('aria-current') === 'page');
    expect(here?.textContent?.trim()).toBe('4');
    expect(here?.getAttribute('aria-label')).toContain('Level 4 of 20');
  });

  it('lets a guest build its house, first over the shell and then on it', () => {
    const land = setup('turtle-16');
    land.begin();
    const { game } = land.game.round();
    const { shell } = game;
    const [at, wanted] = Object.entries(shell.guests!)[0]!;
    const spot = Number(at);
    expect(land.all('.spot')[spot]!.getAttribute('aria-label')).toContain(en[wanted]);
    const index = 0;
    const tile = {
      id: 99,
      halves: [
        { land: wanted, houses: 0 },
        { land: wanted, houses: 0 },
      ],
    } as const;
    land.game.round.update((round) => ({ ...round, game: { ...game, offer: [tile, tile, tile] } }));
    land.refresh();
    land.click('.tile', index);
    land.click('.spot', spot);
    expect(land.game.frame().held!.tile.halves[0].houses).toBe(1);
    land.click('.lay');
    expect(land.game.round().game.shell.spots[spot]).toEqual({ land: wanted, houses: 1 });
  });

  it('shows the animals of all its landscapes on the rainbow, and none twice', async () => {
    const land = setup('turtle-17');
    land.begin();
    await land.build();
    await land.count();
    const { shell, animals, visitors } = land.game.frame();
    const at = shell.spots.indexOf('rainbow');
    const lands = regionsOf(shell).filter(({ fields }) => fields.includes(at));
    expect(visitors[at] ?? []).toHaveLength(animals[at]!);
    expect(animals[at]).toBe(lands.reduce((sum, { houses }) => sum + houses, 0));
    expect(animals.reduce((a, b) => a + b, 0)).toBe(animalsOn(shell));
  });

  it('asks for a tile first, lets it hover, turns it and lays it', async () => {
    const land = setup('turtle-1');
    land.begin();
    expect(land.text('.status')).toBe(en.askPick);
    expect(land.all('.lay')[0]!.disabled).toBe(true);
    // Tapping the shell with an empty hand lays nothing, it points at the tiles.
    land.click('.spot', 0);
    expect(land.game.frame().held).toBe(null);
    expect(land.game.nextTap()).toBe('tiles');
    land.click('.tile', 1);
    expect(land.game.frame().held).not.toBe(null);
    expect(land.text('.status')).toBe(en.askLay);
    land.click('.spot', 1);
    const { at, turn } = land.game.round().place!;
    expect(at).toBe(1);
    land.click('.turn');
    const turned = land.game.round().place!;
    expect(turned.at).toBe(1);
    expect(turned.turn).not.toBe(turn);
    // A second tap on the same spot turns it too.
    land.click('.spot', 1);
    expect(land.game.round().place!.turn).not.toBe(turned.turn);
    // Another tile stays at the same place.
    const { place } = land.game.round();
    land.click('.tile', 0);
    expect(land.game.round().place).toEqual(place);
    const tile = land.game.round().game.offer[0]!;
    land.click('.lay');
    expect(land.game.round().game.shell.spots[1]).toEqual(tile.halves[0]);
    expect(land.game.round().picked).toBe(null);
    await land.wait(1000);
    expect(land.game.locked()).toBe(false);
  });

  it('is played with the keys alone', () => {
    const land = setup('turtle-1');
    land.begin();
    land.press('2');
    expect(land.game.round().picked).toBe(1);
    const at = land.game.round().place!.at;
    land.press('ArrowUp');
    land.press('ArrowLeft');
    expect(land.game.round().place!.at).not.toBe(at);
    const { turn } = land.game.round().place!;
    land.press('r');
    expect(land.game.round().place!.turn).not.toBe(turn);
    land.press('Enter');
    expect(land.game.round().laid).toBe(1);
  });

  it('follows a finger over the shell', () => {
    const land = setup('turtle-1');
    land.begin();
    land.click('.tile', 0);
    const spots = land.page.querySelector<HTMLElement>('.spots')!;
    const point = (type: string, spot: number) => {
      const { left, top, width, height } = land.all('.spot')[spot]!.style;
      spots.dispatchEvent(
        new MouseEvent(type, {
          clientX: parseFloat(left) + parseFloat(width) / 2,
          clientY: parseFloat(top) + parseFloat(height) / 2,
          bubbles: true,
        }),
      );
      land.refresh();
    };
    point('pointerdown', 0);
    expect(land.game.round().place!.at).toBe(0);
    point('pointermove', 9);
    expect(land.game.round().place!.at).toBe(9);
    point('pointerup', 9);
    point('pointermove', 0);
    expect(land.game.round().place!.at).toBe(9);
    // A tap on the hovering tile turns it.
    const { turn } = land.game.round().place!;
    point('pointerdown', 9);
    point('pointerup', 9);
    expect(land.game.round().place).not.toEqual({ at: 9, turn });
  });

  it('gives a hint after a wrong number, never the number', async () => {
    const land = setup('turtle-6');
    land.begin();
    await land.build();
    await land.wait(2500);
    const ask = land.game.ask()!;
    expect(ask.kind).toBe('region');
    land.type(ask.answer + 1);
    expect(land.text('.hint')).toContain(en.hintLead);
    expect(land.text('.hint')).not.toMatch(new RegExp(`\\b${ask.answer}\\b`));
    expect(land.game.locked()).toBe(true);
    await land.wait(1000);
    land.type(ask.answer);
    expect(land.game.round().results).toEqual([false]);
  });

  it('lets the gull take a loose tile when time is up, and only its bonus with it', async () => {
    const land = setup('turtle-2', 'fast');
    land.begin();
    expect(land.page.querySelector('ui-time-track')).toBeTruthy();
    land.click('.tile', 1);
    const { offer } = land.game.round().game;
    await land.wait(15_000);
    const round = land.game.round();
    expect(round.gone).toBe(true);
    expect(round.picked).toBe(1);
    expect(round.game.offer[1]).toBe(offer[1]);
    expect(round.game.offer.filter((tile) => !offer.includes(tile))).toHaveLength(1);
    // Nothing more is taken until the next turn.
    await land.wait(30_000);
    expect(land.game.round().game.offer).toEqual(round.game.offer);
    land.click('.lay');
    expect(land.game.round().quick).toBe(0);
    await land.wait(1000);
    land.layBest();
    expect(land.game.round().quick).toBe(1);
  });

  it('shares the tiles with the neighbour, who waits for the child', async () => {
    const duel = turtleStages.find(({ rival }) => rival)!;
    const land = setup(`turtle-${duel.stage}`);
    land.begin();
    const fields = () => land.game.round().game.rival!.spots.filter(isField).length;
    const before = fields();
    await land.wait(10_000);
    expect(fields()).toBe(before);
    land.layBest();
    await land.wait(1000);
    expect(land.text('.status')).toBe(en.askRival);
    await land.wait(2500);
    expect(fields()).toBe(before + 2);
    expect(land.game.locked()).toBe(false);
  });

  it('shows a child where to tap, and stops once it knows', async () => {
    const land = setup('turtle-2');
    land.begin();
    for (let n = 0; n < 4; n++) {
      expect(land.game.nextTap()).toBe('tiles');
      land.layBest();
      await land.wait(1000);
    }
    expect(land.game.nextTap()).toBe(null);
    await land.wait(8500);
    expect(land.game.nextTap()).toBe('tiles');
  });

  it('waits with the end while the film is open', async () => {
    const land = setup('turtle-1');
    land.begin();
    await land.build();
    await land.count();
    land.click('ui-play-bar .help');
    await land.wait(10_000);
    expect(land.game.round().complete).toBe(false);
    land.click('ui-coach-dialog .primary');
    await land.wait(500);
    expect(land.game.round().complete).toBe(true);
  });
});
