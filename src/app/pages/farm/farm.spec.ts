import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { GrowingFarm } from './farm';
import type { FarmFrame } from './farm-frame';
import { type Match, MINE, type Task, think } from './farm-game';
import { farmTranslations } from './farm-messages';
import { EMPTY, type Farm, fastest, type Pile, plus } from './farm-rules';
import { farmStages } from './farm-stages';

const en = farmTranslations.en;

interface Round {
  readonly n: number;
  readonly count: number;
  readonly task: Task | null;
  readonly match: Match | null;
  readonly farm: Farm;
  readonly waiting: readonly (Pile | null)[];
  readonly phase: 'day' | 'fox' | 'night' | 'full' | 'party';
  readonly nights: number;
  readonly finishes: readonly string[];
  readonly late: boolean;
  readonly quick: number;
  readonly score: number;
  readonly noes: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  farm(): Farm;
  frame(): FarmFrame;
  locked(): boolean;
  nextTap(): string | null;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.farm-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [GrowingFarm],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(GrowingFarm);
  fixture.detectChanges();
  const page = fixture.nativeElement as HTMLElement;
  const game = fixture.componentInstance as unknown as Internals;
  const stage = farmStages.find((one) => `farm-${one.stage}` === id)!;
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
  const buy = (beast: string) =>
    click(`button.card[data-slot="${stage.stall.findIndex((one) => one.ware === beast)}"]`);
  const night = async () => {
    click('button.night');
    await wait(2000);
  };
  /** Waits until the child can do something again. */
  const day = async () => {
    for (let k = 0; k < 80 && game.locked() && game.round().phase !== 'party'; k++) await wait(250);
  };
  /** Fills the truck after as few nights as possible. */
  const fill = async () => {
    const { n } = game.round();
    for (let k = 0; k < 14 && game.round().n === n && game.round().phase === 'day'; k++) {
      const { farm, task } = game.round();
      const left = game.round().waiting.reduce<Pile>((sum, one) => (one ? plus(sum, one) : sum), EMPTY); // prettier-ignore
      const { nights, buys } = fastest(farm, stage.stall, left)!;
      if (!task || !nights) {
        // Two trucks: everything is there, and the child sends them off.
        click('button.truck.ready');
        await wait(2500);
        continue;
      }
      for (const { ware } of buys) buy(ware);
      await night();
    }
    await wait(2500);
  };
  return { page, game, stage, all, text, wait, click, buy, night, day, fill, begin: () => click('.start-dock .button') }; // prettier-ignore
}

describe('The Growing Farm', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(farmStages.filter(({ kind }) => kind === 'order').map(({ stage }) => stage))(
    'level %i: every truck can be filled in the fewest nights',
    async (stage) => {
      const rounds = recordedRounds();
      const farm = setup(`farm-${stage}`);
      expect(farm.all('.album-strip .mine')).toHaveLength(0);
      farm.begin();
      const { count } = farm.game.round();
      for (let n = 0; n < count; n++) {
        expect(farm.game.round().n).toBe(n);
        await farm.fill();
      }
      expect(farm.game.round().phase).toBe('party');
      expect(farm.game.round().finishes).toEqual(Array(count).fill('Best'));
      await farm.wait(5000);
      expect(farm.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.farm.v1')!).best).toEqual({
        [`farm-${stage}`]: count * (stage === 16 ? 115 : 75),
      });
      expect(rounds()).toEqual([
        { levelId: `farm-${stage}`, stars: 3, correct: count, mistakes: 0 },
      ]);
    },
  );

  it.each(farmStages.filter(({ kind }) => kind === 'match').map(({ stage }) => stage))(
    'level %i: a match against the fox comes to an end',
    async (stage) => {
      const rounds = recordedRounds();
      const farm = setup(`farm-${stage}`);
      farm.begin();
      const { need } = farm.stage as { need: number };
      for (let day = 0; day < 60 && farm.game.round().phase !== 'party'; day++) {
        for (const deed of think(farm.game.round().match!, MINE, { plans: 1 })) {
          if (farm.game.round().phase === 'party') break;
          if (deed.what === 'load') farm.click(`button.truck[data-truck="${deed.truck}"]`);
          else farm.click(`button.card[data-slot="${deed.slot}"]`);
          await farm.day();
        }
        if (farm.game.round().phase === 'party') break;
        farm.click('button.night');
        await farm.day();
      }
      const { won } = farm.game.round().match!;
      expect(Math.max(...won)).toBe(need);
      await farm.wait(5000);
      expect(farm.game.round().complete).toBe(true);
      const stars = won[0] === need ? 3 : won[1] - won[0] === 1 ? 2 : 1;
      expect(rounds()).toEqual([
        { levelId: `farm-${stage}`, stars, correct: won[0], mistakes: need - won[0] },
      ]);
    },
  );

  it('sells nothing that cannot be paid, and says what it costs', () => {
    const farm = setup('farm-4');
    farm.begin();
    const before = farm.game.farm();
    for (let n = 0; n < 9 && farm.game.farm().goods[0] >= 3; n++) farm.buy('hen');
    const poor = farm.game.farm();
    expect(poor.herd.length).toBeGreaterThan(before.herd.length);
    farm.buy('goose');
    expect(farm.game.farm()).toEqual(poor);
    expect(farm.game.round().noes).toBe(1);
    expect(farm.text('.status')).toBe(en.tooDear.replace('{price}', '5 eggs'));
  });

  it('lets the child start a truck again', async () => {
    const farm = setup('farm-2');
    farm.begin();
    const start = farm.game.farm();
    expect(farm.all('.restart')[0]!.disabled).toBe(true);
    await farm.night();
    expect(farm.game.round().nights).toBe(1);
    expect(farm.game.farm().goods[0]).toBe(start.goods[0] + 1);
    farm.click('.restart');
    expect(farm.game.farm()).toEqual(start);
    expect(farm.game.round().nights).toBe(0);
    // Whoever has started again has seen something: that is "within the goal" now.
    await farm.fill();
    expect(farm.game.round().finishes).toEqual(['Clean']);
  });

  it('a truck filled too late still drives off, without the points for the goal', async () => {
    const farm = setup('farm-3');
    farm.begin();
    for (let n = 0; n < 12 && farm.game.round().n === 0; n++) {
      await farm.night();
      await farm.day();
    }
    expect(farm.game.round().finishes).toEqual(['Free']);
    expect(farm.game.round().score).toBe(40);
  });

  it('the lamp shows the next mornings, and says nothing about what is better', () => {
    const farm = setup('farm-6');
    farm.begin();
    const { goods, herd } = farm.game.farm();
    farm.click('.lamp');
    const cells = (row: number) =>
      [...farm.page.querySelectorAll(`.hint tbody tr:nth-child(${row}) td`)].map((cell) =>
        Number(cell.textContent),
      );
    expect(cells(1)).toEqual([1, 2, 3, 4, 5].map((n) => goods[0] + n * herd.length));
    expect(cells(2)).toEqual([1, 2, 3, 4, 5].map((n) => goods[0] - 3 + n * (herd.length + 1)));
    // Page after page, and then it is out again. It costs nothing.
    for (let n = 0; n < 6 && farm.page.querySelector('.hint'); n++) farm.click('.lamp');
    expect(farm.page.querySelector('.hint')).toBe(null);
    expect(farm.game.farm().goods).toEqual(goods);
  });

  it('says when a farm can never fill the truck', () => {
    const farm = setup('farm-10');
    farm.begin();
    const round = farm.game.round();
    farm.game.round.set({ ...round, farm: { goods: [9, 0, 0], herd: Array(5).fill('hen'), places: 5 } }); // prettier-ignore
    TestBed.tick();
    expect(farm.text('.status')).toBe(en.isStuck);
    expect(farm.game.nextTap()).toBe('restart');
  });

  it('lets the sun go down, and only its bonus with it', async () => {
    const farm = setup('farm-1', 'fast');
    farm.begin();
    expect(farm.page.querySelector('ui-time-track')).toBeTruthy();
    const before = farm.game.farm();
    await farm.wait(60_000);
    expect(farm.game.round().late).toBe(true);
    expect(farm.game.frame().late).toBe(true);
    expect(farm.game.farm()).toEqual(before);
    await farm.fill();
    expect(farm.game.round()).toMatchObject({ quick: 0, score: 75, finishes: ['Best'], late: false }); // prettier-ignore
    await farm.fill();
    expect(farm.game.round().quick).toBe(1);
    expect(farm.game.round().score).toBeGreaterThan(150);
  });

  it('against the fox the day ends with the sun', async () => {
    const farm = setup('farm-12', 'fast');
    farm.begin();
    await farm.wait(25_000);
    expect(farm.game.round().match!.day).toBeGreaterThan(1);
  });

  it('calls a beginner to the stall and to bed, never to one animal', async () => {
    const farm = setup('farm-1');
    farm.begin();
    expect(farm.game.nextTap()).toBe('stall');
    expect(farm.all('.card.calls')).toHaveLength(farm.all('.card.can').length);
    farm.buy('hen');
    expect(farm.game.nextTap()).toBe('night');
    await farm.wait(40_000);
    expect(farm.game.nextTap()).toBe('lamp');
    for (let n = 0; n < 2; n++) await farm.fill();
    expect(farm.game.nextTap()).toBe(null);
  });

  it('waits with the end while the film is open', async () => {
    const farm = setup('farm-5');
    farm.begin();
    for (let n = farm.game.round().count; n > 0; n--) await farm.fill();
    farm.click('ui-play-bar .help');
    await farm.wait(10_000);
    expect(farm.game.round().complete).toBe(false);
    farm.click('ui-coach-dialog .primary');
    await farm.wait(500);
    expect(farm.game.round().complete).toBe(true);
  });

  it('says what every animal costs and gives', () => {
    const farm = setup('farm-7');
    farm.begin();
    const labels = farm.all('button.card').map((one) => one.querySelector('.sr-only')!.textContent);
    expect(labels[0]).toContain('4 eggs');
    expect(labels[0]).toContain('one bottle of milk');
    expect(labels[1]).toContain('2 bottles of milk');
    expect(labels[1]).toContain(en.notYet);
  });
});
