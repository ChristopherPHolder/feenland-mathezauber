import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { VoltHouse } from './volt';
import { cablesFor, lampsFor, switchesFor, thingsFor } from './volt-answers';
import type { Foot } from './volt-circuit';
import type { VoltFrame } from './volt-frame';
import { planOf, type VoltPlay } from './volt-game';
import { toScreen, type VoltLayout } from './volt-layout';
import { voltTranslations } from './volt-messages';
import { type Dot, footAt, houseOf } from './volt-plans';
import { voltStages, type VoltTask } from './volt-stages';

const en = voltTranslations.en;

interface Round {
  readonly tasks: readonly VoltTask[];
  readonly at: number;
  readonly play: VoltPlay;
  readonly phase: 'play' | 'runs' | 'done' | 'turn' | 'party';
  readonly clean: readonly boolean[];
  readonly bright: number;
  readonly late: boolean;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): VoltFrame;
  layout(): VoltLayout;
  pull(): string | null;
  nextTap(): boolean;
  shows(): unknown;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.volt-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [VoltHouse],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(VoltHouse);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const game = fixture.componentInstance as unknown as Internals;
  const all = (selector: string) => [...root.querySelectorAll<HTMLButtonElement>(selector)];
  const text = (selector: string) => root.querySelector(selector)?.textContent?.trim() ?? '';
  const wait = async (ms: number) => {
    for (let t = 0; t < ms; t += 250) {
      vi.advanceTimersByTime(250);
      fixture.detectChanges();
      // Angular takes that many changes for an endless loop unless the browser gets a turn.
      await Promise.resolve();
    }
  };
  const click = (selector: string) => {
    const [button] = all(selector);
    if (!button) throw new Error(`No ${selector}`);
    button.click();
    fixture.detectChanges();
  };
  const key = (name: string) => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
    fixture.detectChanges();
  };
  const play = () => game.round().play;
  const phase = () => game.round().phase;
  /** A finger on the picture, at a place of the house. */
  const point = (type: string, place: Dot) => {
    const [clientX, clientY] = toScreen(game.layout(), place);
    const event = new MouseEvent(type, { clientX, clientY, bubbles: true, button: 0 });
    Object.assign(event, { pointerId: 1, pointerType: 'touch' });
    root.querySelector('.glass')!.dispatchEvent(event);
    fixture.detectChanges();
  };
  const foot = (name: Foot): Dot => {
    const { rooms, spots, ways } = planOf(play().task);
    return footAt(houseOf(rooms), spots, name, ways);
  };
  const until = async (...phases: Round['phase'][]) => {
    for (let n = 0; n < 80 && !phases.includes(phase()); n++) await wait(250);
    expect(phases).toContain(phase());
  };
  const spot = (key: string) => click(`.spot[data-spot="${key}"]`);
  /** One house, from the first tap to the last. */
  const solve = async () => {
    const { task } = play();
    if (task.kind === 'wire')
      for (const { a, b } of cablesFor(task)) {
        spot(a);
        spot(b);
      }
    if (task.kind === 'guess') for (const n of lampsFor(task)) spot(`l${n}`);
    if (task.kind === 'press') for (const n of switchesFor(task)) spot(`s${n}`);
    if (task.kind === 'fault')
      spot(`${{ cable: 'c', lamp: 'l', switch: 's' }[task.fault.on]}${task.fault.n}`);
    if (task.kind === 'where' || task.kind === 'spare') spot(`c${task.at}`);
    if (task.kind === 'hidden') click(`.thing[data-plan="${task.plan}"]`);
    if (task.kind === 'gap')
      while (phase() === 'play') click(`.thing[data-id="${thingsFor(play())[0]}"]`);
    if (phase() === 'play') click('.power');
    await until('done');
    await until('play', 'party');
  };
  return { game, all, text, wait, click, key, point, foot, play, phase, solve, spot, until, root, begin: () => click('.start-dock .button') }; // prettier-ignore
}

describe('The Dark Doll’s House', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(voltStages.map(({ stage }) => stage))(
    'level %i: who lights every house at once gets every star, and a lamp',
    async (stage) => {
      const rounds = recordedRounds();
      const house = setup(`volt-${stage}`);
      expect(house.all('.album button')).toHaveLength(0);
      house.begin();
      for (let n = 0; n < 10 && house.phase() !== 'party'; n++) await house.solve();
      const { clean, score, tasks } = house.game.round();
      expect(clean).toEqual(tasks.map(() => true));
      await house.wait(6000);
      expect(house.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.volt.v1')!).best).toEqual({
        [`volt-${stage}`]: score,
      });
      expect(house.all('.won-picture')).toHaveLength(1);
      expect(house.text('.won-tells')).toBe(en[`tells${stage}` as 'tells1']);
      expect(rounds()).toEqual([
        { levelId: `volt-${stage}`, stars: 3, correct: tasks.length, mistakes: 0 },
      ]);
    },
  );

  it('lays a cable with two taps, or by pulling it from dot to dot', () => {
    const house = setup('volt-1');
    house.begin();
    expect(house.game.shows()).toBeTruthy();
    const given = house.play().cables.length;
    house.point('pointerdown', house.foot('b+'));
    house.point('pointerup', house.foot('b+'));
    expect(house.play().picked).toBe('b+');
    expect(house.text('.status')).toContain(en.howOther);
    house.point('pointerdown', house.foot('l1b'));
    house.point('pointerup', house.foot('l1b'));
    expect(house.play().cables).toHaveLength(given + 1);
    expect(house.game.shows()).toBeNull();
    house.click('.undo');
    expect(house.play().cables).toHaveLength(given);
    house.point('pointerdown', house.foot('l1b'));
    house.point('pointermove', [40, 30]);
    expect(house.game.pull()).toBeTruthy();
    house.point('pointermove', house.foot('b+'));
    house.point('pointerup', house.foot('b+'));
    expect(house.game.pull()).toBeNull();
    expect(house.play().cables).toHaveLength(given + 1);
  });

  it('shows what is wrong, and leaves the cables as they are', async () => {
    const house = setup('volt-1');
    house.begin();
    house.spot('b+');
    house.spot('b-');
    house.click('.power');
    expect(house.text('.status')).toContain(en.missShort);
    expect(house.game.frame().hot).toBe(true);
    await house.until('play');
    expect(house.play()).toMatchObject({ misses: 1, solved: false });
    expect(house.play().cables).toHaveLength(2);
    house.click('.undo');
    await house.solve();
    expect(house.game.round().clean).toEqual([false]);
  });

  it('does not speak of light in a house that stays dark', async () => {
    const house = setup('volt-4');
    house.begin();
    // Nothing will shine in the first one, and it is right to mark nothing.
    house.click('.power');
    await house.until('done');
    await house.wait(250);
    expect(house.text('.banner')).toBe(en.capSee);
    expect(house.game.round().clean).toEqual([true]);
  });

  it('crosses out a thing that did not fit', () => {
    const house = setup('volt-2');
    house.begin();
    const good = thingsFor(house.play());
    const { task } = house.play();
    if (task.kind !== 'gap') throw new Error('a gap');
    const wrong = task.things.find((thing) => !good.includes(thing))!;
    house.click(`.thing[data-id="${wrong}"]`);
    expect(house.all('.thing.gone')).toHaveLength(1);
    expect(house.text('.status')).toContain('nothing gets through');
    expect(house.phase()).toBe('play');
  });

  it('can be played with the keys', () => {
    const house = setup('volt-3');
    house.begin();
    const names = house.all('.spot').map((one) => one.getAttribute('aria-label'));
    expect(new Set(names).size).toBe(names.length);
    expect(names).toContain(en.footPlus);
    house.spot('b+');
    house.key('Escape');
    expect(house.play().picked).toBeNull();
  });

  it('shows what comes of a cable that is taken away, and brings it back', async () => {
    const house = setup('volt-15');
    house.begin();
    expect(house.game.frame().hot).toBe(true);
    const { task } = house.play();
    if (task.kind !== 'spare') throw new Error('spare');
    house.spot(`c${(task.at + 1) % 3}`);
    expect(house.phase()).toBe('runs');
    expect(house.game.frame().wires).toHaveLength(2);
    await house.until('play');
    expect(house.game.frame().wires).toHaveLength(3);
    await house.solve();
    expect(house.game.round().clean).toEqual([false]);
  });

  it('tries out what is inside the wall before a plan is chosen', async () => {
    const house = setup('volt-20');
    house.begin();
    expect(house.game.frame().wires).toEqual([]);
    expect(house.all('.thing[data-plan]')).toHaveLength(2);
    expect(house.all('.spot')[0]!.getAttribute('aria-label')).toBe(`Lamp 1: ${en.stateIn}`);
    house.spot('l1');
    expect(house.game.frame().lamps[0]!.state).toBe('gone');
    expect(house.all('.spot')[0]!.getAttribute('aria-label')).toBe(`Lamp 1: ${en.stateOut}`);
    const { task } = house.play();
    if (task.kind !== 'hidden') throw new Error('hidden');
    house.click(`.thing[data-plan="${task.cards.find((one) => one !== task.plan)}"]`);
    expect(house.all('.thing.gone')).toHaveLength(1);
    expect(house.text('.status')).toContain('something else');
    await house.solve();
    expect(house.game.round().clean).toEqual([false]);
  });

  it('stands in the row where it belongs, and goes on from there', () => {
    const house = setup('volt-15');
    expect(house.text('.ui-level[aria-current]')).toBe('6');
    expect(house.all('.ui-level')).toHaveLength(20);
    expect(house.text('#intro-title')).toBe('Too hot!');
  });

  it('blows the candle out when the time is up: only the bonus is gone', async () => {
    const house = setup('volt-1', 'fast');
    house.begin();
    expect(house.root.querySelector('ui-time-track')).toBeTruthy();
    for (let n = 0; n < 200 && !house.game.round().late; n++) await house.wait(250);
    expect(house.game.round()).toMatchObject({ late: true, phase: 'play', bright: 0 });
    await house.solve();
    expect(house.game.round()).toMatchObject({ late: false, bright: 0, clean: [true] });
    await house.solve();
    expect(house.game.round().bright).toBe(1);
  });

  it('offers the hint after a while', async () => {
    const house = setup('volt-5');
    house.begin();
    await house.wait(40_000);
    expect(house.game.nextTap()).toBe(true);
    house.click('.ask');
    expect(house.text('.status')).toContain(en.helpFault);
  });

  it('waits with the end while the film is open', async () => {
    const house = setup('volt-1');
    house.begin();
    while (house.phase() !== 'party') await house.solve();
    house.click('ui-play-bar .help');
    await house.wait(12_000);
    expect(house.game.round().complete).toBe(false);
    house.click('ui-coach-dialog .primary');
    await house.wait(8000);
    expect(house.game.round().complete).toBe(true);
  });

  it('says before every round that a socket is no toy', () => {
    const house = setup('volt-9');
    expect(house.text('.safe')).toBe(en.safe);
  });

  it('a lamp of the collection tells something', () => {
    localStorage.setItem(
      'feenland.volt.v1',
      JSON.stringify({ version: 1, best: { 'volt-3': 100 } }),
    );
    const house = setup('volt-3');
    house.click('.album button');
    expect(house.text('.tells')).toContain(en.tells3);
  });
});
