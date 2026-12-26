import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { XrayClinic } from './xray';
import type { Dot } from './xray-draw';
import type { XrayFrame } from './xray-frame';
import { cardsOf, goals, isAnswer, type Target, targetAt, type XrayPlay } from './xray-game';
import { toScreen, type XrayLayout } from './xray-layout';
import { xrayTranslations } from './xray-messages';
import { type XrayTask, xrayStages } from './xray-stages';
import { PART_WORDS } from './xray-words';

const en = xrayTranslations.en;

interface Round {
  readonly tasks: readonly XrayTask[];
  readonly at: number;
  readonly play: XrayPlay;
  readonly phase: 'play' | 'done' | 'turn' | 'party';
  readonly light: Dot;
  readonly clean: readonly boolean[];
  readonly bright: number;
  readonly late: boolean;
  readonly score: number;
  readonly complete: boolean;
}
interface Internals {
  round: WritableSignal<Round>;
  frame(): XrayFrame;
  layout(): XrayLayout;
  nextTap(): boolean;
  shows(): unknown;
  tap(target: Target): void;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.xray-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [XrayClinic],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(XrayClinic);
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
  /** A finger or a mouse on the picture, at a place of the patient's sheet. */
  const point = (type: string, place: Dot, pointerType = 'touch') => {
    const [clientX, clientY] = toScreen(game.layout(), place);
    const event = new MouseEvent(type, { clientX, clientY, bubbles: true, button: 0 });
    Object.assign(event, { pointerId: 1, pointerType });
    root.querySelector('.glass')!.dispatchEvent(event);
    fixture.detectChanges();
  };
  const play = () => game.round().play;
  const phase = () => game.round().phase;
  const until = async (...phases: Round['phase'][]) => {
    for (let n = 0; n < 60 && !phases.includes(phase()); n++) await wait(250);
    expect(phases).toContain(phase());
  };
  const goal = (): Dot => {
    const all = goals(play());
    return all[Math.floor(all.length / 2)]!;
  };
  const move = () => {
    const { task } = play();
    const right = cardsOf(task).find((card) => isAnswer(task, card));
    if (right) return click(`.card-who[data-id="${right}"]`);
    // First the light, and then a tap in it.
    const at = goal();
    point('pointermove', at, 'mouse');
    point('pointerdown', at, 'mouse');
    point('pointerup', at, 'mouse');
  };
  /** One patient, from the first tap to the last. */
  const solve = async () => {
    for (let n = 0; n < 12 && phase() === 'play'; n++) move();
    await until('play', 'party');
  };
  const wrong = () => {
    const { task } = play();
    const card = cardsOf(task).find((one) => !isAnswer(task, one));
    if (card) return click(`.card-who[data-id="${card}"]`);
    const right = targetAt(play(), goal());
    const other = all('.spot').find(
      (spot) =>
        right?.on !== 'part' || (spot.dataset['spot'] !== right.part && spot.dataset['spot']),
    )!;
    other.click();
    fixture.detectChanges();
  };
  return {
    game,
    all,
    text,
    wait,
    click,
    key,
    point,
    play,
    phase,
    goal,
    move,
    solve,
    wrong,
    root,
    begin: () => click('.start-dock .button'),
  };
}

describe('The X-ray Clinic', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(xrayStages.map(({ stage }) => stage))(
    'level %i: who finds everything at once gets every star, and a photo',
    async (stage) => {
      const rounds = recordedRounds();
      const clinic = setup(`xray-${stage}`);
      expect(clinic.all('.album button')).toHaveLength(0);
      clinic.begin();
      for (let n = 0; n < 10 && clinic.phase() !== 'party'; n++) await clinic.solve();
      const { clean, score, tasks } = clinic.game.round();
      expect(clean).toEqual(tasks.map(() => true));
      await clinic.wait(6000);
      expect(clinic.game.round().complete).toBe(true);
      expect(JSON.parse(localStorage.getItem('feenland.xray.v1')!).best).toEqual({
        [`xray-${stage}`]: score,
      });
      expect(clinic.all('.won-picture')).toHaveLength(1);
      expect(clinic.text('.won-tells')).toBe(en[`tells${stage}` as 'tells1']);
      expect(rounds()).toEqual([
        { levelId: `xray-${stage}`, stars: 3, correct: tasks.length, mistakes: 0 },
      ]);
    },
  );

  it('goes on to the next level in the row, not to the next number', async () => {
    const clinic = setup('xray-2');
    expect(clinic.all('ui-level-row a').slice(1, 4).map((one) => one.getAttribute('href'))).toEqual(['/adventure/xray-2', '/adventure/xray-15', '/adventure/xray-3']); // prettier-ignore
    clinic.begin();
    while (clinic.phase() !== 'party') await clinic.solve();
    await clinic.wait(6000);
    expect(clinic.root.querySelector('.outcome-actions a')!.getAttribute('href')).toBe('/adventure/xray-15'); // prettier-ignore
  });

  it('level 20: the light stays where the doctor rests, and only shows what was wrong', async () => {
    const clinic = setup('xray-20');
    clinic.begin();
    const { light } = clinic.game.frame();
    clinic.point('pointermove', [60, 60], 'mouse');
    clinic.key('ArrowRight');
    expect(clinic.game.frame().light).toEqual(light);
    expect(clinic.game.shows()).toBeNull();
    clinic.point('pointerdown', [54, 79]);
    clinic.point('pointerup', [54, 79]);
    if (clinic.phase() === 'play') {
      expect(clinic.game.frame().light.at[0]).toBeCloseTo(54);
      await clinic.wait(2000);
      expect(clinic.game.frame().light).toEqual(light);
    }
    await clinic.solve();
    expect(clinic.game.round().clean).toHaveLength(1);
  });

  it('level 18: says that it was the other side, and tells no name', () => {
    const clinic = setup('xray-18');
    clinic.begin();
    const { task } = clinic.play();
    if (task.kind !== 'side') throw new Error('a side');
    const [x, y] = clinic.goal();
    clinic.point('pointermove', [120 - x, y], 'mouse');
    clinic.point('pointerdown', [120 - x, y], 'mouse');
    clinic.point('pointerup', [120 - x, y], 'mouse');
    expect(clinic.text('.status')).toBe(en.missSide);
    expect(clinic.all('.spot')).toHaveLength(10);
  });

  it('level 19: shows the bones of the child on the desk', () => {
    const clinic = setup('xray-19');
    clinic.begin();
    expect(clinic.all('.mine app-xray-picture')).toHaveLength(1);
  });

  it('says the name of what was tapped by mistake, and keeps it on the desk', async () => {
    const clinic = setup('xray-6');
    clinic.begin();
    clinic.wrong();
    const [part] = clinic.play().tried;
    expect(clinic.text('.status')).toContain(PART_WORDS.en[part!].the);
    expect(clinic.text('.notes')).toContain(PART_WORDS.en[part!].name);
    expect(clinic.game.frame().wrong).toBe(part);
    await clinic.solve();
    expect(clinic.game.round().clean).toEqual([false]);
  });

  it('moves the light with a finger, and only taps when the finger stays', () => {
    const clinic = setup('xray-1');
    clinic.begin();
    expect(clinic.game.shows()).toBeTruthy();
    const { light } = clinic.game.round();
    const [x, y] = clinic.goal();
    clinic.point('pointerdown', light);
    clinic.point('pointermove', [(light[0] + x) / 2, (light[1] + y) / 2]);
    clinic.point('pointermove', [x, y]);
    clinic.point('pointerup', [x, y]);
    // It was a slide: the light has come along, a little above the finger, and nothing was tapped.
    const [lx, ly] = clinic.game.round().light;
    expect(Math.hypot(lx - x, ly - y)).toBeLessThan(12);
    expect(clinic.play().out.size).toBe(0);
    expect(clinic.game.shows()).toBeNull();
    clinic.point('pointerdown', [x, y]);
    clinic.point('pointerup', [x, y]);
    expect(clinic.play().out.size).toBe(1);
  });

  it('calls the light with a tap beside it, before anything is tapped', () => {
    const clinic = setup('xray-1');
    clinic.begin();
    const at = clinic.goal();
    clinic.point('pointerdown', at);
    clinic.point('pointerup', at);
    const { light } = clinic.game.round();
    expect(Math.hypot(light[0] - at[0], light[1] - at[1])).toBeLessThan(0.01);
    expect(clinic.play().out.size).toBe(0);
  });

  it('can be played with the keys', () => {
    const clinic = setup('xray-3');
    clinic.begin();
    const { light } = clinic.game.round();
    clinic.key('ArrowRight');
    clinic.key('ArrowDown');
    const [x, y] = clinic.game.round().light;
    expect(x).toBeGreaterThan(light[0]);
    expect(y).toBeGreaterThan(light[1]);
    // Every bone is a button of its own, and the light goes along.
    const { task } = clinic.play();
    if (task.kind !== 'part') throw new Error('a part');
    const spot = clinic.all(`.spot[data-spot="${task.part}"]`)[0]!;
    spot.dispatchEvent(new FocusEvent('focus'));
    expect(clinic.game.round().light).not.toEqual([x, y]);
    spot.click();
    expect(clinic.phase()).toBe('done');
  });

  it('warms the light when somebody asks for help, and says where a part is', () => {
    const clinic = setup('xray-4');
    clinic.begin();
    expect(clinic.game.frame().warm).toBeNull();
    clinic.click('.ask');
    expect(clinic.text('.status')).toBe(en.helpWarm);
    const far = clinic.game.frame().warm!;
    clinic.point('pointermove', clinic.goal(), 'mouse');
    expect(clinic.game.frame().warm!).toBeGreaterThan(far);
    TestBed.resetTestingModule();
    const other = setup('xray-7');
    other.begin();
    other.click('.ask');
    const { task } = other.play();
    if (task.kind !== 'part') throw new Error('a part');
    expect(other.text('.status')).toBe(PART_WORDS.en[task.part].where);
  });

  it('takes a wrong card away', () => {
    const clinic = setup('xray-5');
    clinic.begin();
    clinic.wrong();
    expect(clinic.all('.card-who.gone')).toHaveLength(1);
    expect(clinic.game.frame().screen).toBe('shut');
    clinic.move();
    expect(clinic.game.frame().screen).toBe('open');
  });

  it('sends the doctor to sleep when the time is up: only the bonus is gone', async () => {
    const clinic = setup('xray-3', 'fast');
    clinic.begin();
    expect(clinic.root.querySelector('ui-time-track')).toBeTruthy();
    const { r } = clinic.game.frame().light;
    await clinic.wait(8000);
    expect(clinic.game.frame().light.r).toBeLessThan(r);
    for (let n = 0; n < 200 && !clinic.game.round().late; n++) await clinic.wait(250);
    expect(clinic.game.round()).toMatchObject({ late: true, phase: 'play', bright: 0 });
    expect(clinic.game.frame().tired).toBe(true);
    await clinic.solve();
    expect(clinic.game.round()).toMatchObject({ late: false, bright: 0, clean: [true] });
    await clinic.solve();
    expect(clinic.game.round().bright).toBe(1);
  });

  it('offers the lamp after a while', async () => {
    const clinic = setup('xray-9');
    clinic.begin();
    await clinic.wait(40_000);
    expect(clinic.game.nextTap()).toBe(true);
  });

  it('waits with the end while the film is open', async () => {
    const clinic = setup('xray-1');
    clinic.begin();
    while (clinic.phase() !== 'party') await clinic.solve();
    clinic.click('ui-play-bar .help');
    await clinic.wait(12_000);
    expect(clinic.game.round().complete).toBe(false);
    clinic.click('ui-coach-dialog .primary');
    await clinic.wait(8000);
    expect(clinic.game.round().complete).toBe(true);
  });

  it('a photo of the collection tells something', () => {
    localStorage.setItem(
      'feenland.xray.v1',
      JSON.stringify({ version: 1, best: { 'xray-3': 100 } }),
    );
    const clinic = setup('xray-3');
    clinic.click('.album button');
    expect(clinic.text('.tells')).toContain(en.tells3);
  });
});
