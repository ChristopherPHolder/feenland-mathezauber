import type { WritableSignal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { Together } from './together';
import type { Seat, Tug } from './tug';
import { tugText } from './tug-messages';

type Page = ComponentFixture<Together>;

const el = (page: Page) => page.nativeElement as HTMLElement;
const tug = (page: Page) => (page.componentInstance as unknown as { tug: WritableSignal<Tug> }).tug;
const buttons = (page: Page, selector: string) => [
  ...el(page).querySelectorAll<HTMLButtonElement>(selector),
];
const panel = (page: Page, seat: Seat) => el(page).querySelectorAll('app-tug-panel')[seat];

function open(): Page {
  TestBed.configureTestingModule({ imports: [Together], providers: [provideRouter([])] });
  const page = TestBed.createComponent(Together);
  page.detectChanges();
  return page;
}
async function wait(page: Page, ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
  page.detectChanges();
}
/** From the setup to the moment both may pull. */
async function start(page: Page) {
  buttons(page, '.start')[0].click();
  page.detectChanges();
  await wait(page, 2200);
}
/** A finger lands on an answer. */
function touch(page: Page, seat: Seat, right = true) {
  const { answer } = tug(page)().sides[seat].sum;
  const target = [...panel(page, seat).querySelectorAll('button')].find(
    (button) => (parseInt(button.textContent!.trim(), 10) === answer) === right,
  )!;
  target.dispatchEvent(new MouseEvent('pointerdown', { button: 0, bubbles: true }));
  page.detectChanges();
  return target;
}
function press(page: Page, key: string) {
  document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  page.detectChanges();
}
/** One side answers right until the round is over. */
async function winRound(page: Page, seat: Seat) {
  for (let pull = 0; pull < 60 && tug(page)().winner === null; pull++) {
    touch(page, seat);
    await wait(page, 600);
  }
  expect(tug(page)().winner).not.toBeNull();
}

describe('Play together', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('leads to the other game for two, with a friend already chosen', () => {
    const links = [...el(open()).querySelectorAll('.for-two a')] as HTMLAnchorElement[];
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/together',
      '/adventure/lake-1?with=friend',
    ]);
    expect(links.map((link) => link.getAttribute('aria-current'))).toEqual(['page', null]);
  });

  it('lets each child pick a dragon and sums, and both pick the game', () => {
    const page = open();
    expect(el(page).querySelector('h1')!.textContent).toContain('Play together');
    const names = () =>
      [...el(page).querySelectorAll('.name-pick strong')].map((n) => n.textContent);
    const [left, right] = names();
    buttons(page, '.name-pick button')[1].click();
    page.detectChanges();
    expect(names()[0]).not.toBe(left);
    expect(names()[1]).toBe(right);

    const [easier, harder] = buttons(page, '.side button');
    expect(easier.disabled).toBe(true);
    const before = el(page).querySelector('.sums strong')!.textContent;
    harder.click();
    page.detectChanges();
    expect(easier.disabled).toBe(false);
    expect(el(page).querySelector('.sums strong')!.textContent).not.toBe(before);

    const [rivals, team] = buttons(page, '.modes button');
    expect(rivals.getAttribute('aria-pressed')).toBe('true');
    team.click();
    page.detectChanges();
    expect(team.getAttribute('aria-pressed')).toBe('true');
  });

  it('waits for the count, then takes answers from both sides at once', async () => {
    const page = open();
    buttons(page, '.start')[0].click();
    page.detectChanges();
    touch(page, 0);
    expect(tug(page)().sides[0].right).toBe(0);
    await wait(page, 2200);

    touch(page, 0);
    touch(page, 1);
    expect(tug(page)().sides.map(({ right }) => right)).toEqual([1, 1]);
    // The solved sum stays with its answer for a moment.
    expect(panel(page, 0).querySelector('.is-right')).toBeTruthy();
    await wait(page, 600);
    expect(panel(page, 0).querySelector('.is-right')).toBeNull();
  });

  it('takes no answer while a solved sum still shows, however far the clock has jumped', async () => {
    const page = open();
    await start(page);
    touch(page, 0);
    // The clock of the game ticks on its own: its wait may be over a little before the picture's.
    tug(page).update((now) => ({ ...now, time: now.sides[0].waitUntil + 0.01 }));
    page.detectChanges();
    expect(panel(page, 0).querySelector('.is-right')).toBeTruthy();
    for (const key of ['1', '2', '3']) press(page, key);
    expect(tug(page)().sides[0]).toMatchObject({ right: 1, slips: 0 });
    await wait(page, 600);
    touch(page, 0);
    expect(tug(page)().sides[0].right).toBe(2);
  });

  it('counts a finger once: the click after it changes nothing, a click by a key does', async () => {
    const page = open();
    await start(page);
    const target = touch(page, 0);
    target.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }));
    await wait(page, 600);
    expect(tug(page)().sides[0].right).toBe(1);
    const { answer } = tug(page)().sides[0].sum;
    [...panel(page, 0).querySelectorAll('button')]
      .find((button) => parseInt(button.textContent!.trim(), 10) === answer)!
      .dispatchEvent(new MouseEvent('click', { detail: 0, bubbles: true }));
    expect(tug(page)().sides[0].right).toBe(2);
  });

  it('strikes a wrong answer out and makes that side wait, the other pulls on', async () => {
    const page = open();
    await start(page);
    touch(page, 0, false);
    expect(panel(page, 0).querySelectorAll('.is-struck')).toHaveLength(1);
    expect(panel(page, 0).classList).toContain('is-waiting');
    touch(page, 0);
    expect(tug(page)().sides[0].right).toBe(0);
    touch(page, 1);
    expect(tug(page)().sides[1].right).toBe(1);
    // The right answer is never pointed at.
    expect(panel(page, 0).querySelector('.is-right')).toBeNull();
    await wait(page, 1500);
    touch(page, 0);
    expect(tug(page)().sides[0].right).toBe(1);
  });

  it('has keys for both sides of one keyboard', async () => {
    const page = open();
    await start(page);
    const keyFor = (seat: Seat) => {
      const { choices, answer } = tug(page)().sides[seat].sum;
      return [
        ['1', '2', '3', '4'],
        ['7', '8', '9', '0'],
      ][seat][choices.indexOf(answer)];
    };
    press(page, keyFor(0));
    press(page, keyFor(1));
    expect(tug(page)().sides.map(({ right }) => right)).toEqual([1, 1]);
  });

  it('stands still while it is paused and counts in again', async () => {
    const page = open();
    await start(page);
    press(page, 'Escape');
    const { time } = tug(page)();
    await wait(page, 5000);
    expect(tug(page)().time).toBe(time);
    expect(el(page).querySelector('.card')).toBeTruthy();
    press(page, 'Escape');
    expect(el(page).querySelector('.count')).toBeTruthy();
    await wait(page, 2600);
    expect(tug(page)().time).toBeGreaterThan(time);
  });

  it('plays a match to its end, records nothing, and starts the next one', async () => {
    const rounds = recordedRounds();
    const page = open();
    await start(page);
    await winRound(page, 1);
    await wait(page, 100);
    expect(el(page).querySelector('.banner h2')!.textContent).toBeTruthy();
    await wait(page, 6000);
    expect(tug(page)().wins).toEqual([0, 1]);
    await winRound(page, 1);
    await wait(page, 1500);
    const name = el(page).querySelectorAll('.tally strong')[1].textContent!;
    expect(el(page).querySelector('.banner h2')!.textContent).toBe(
      tugText('en', 'matchTo', { name }),
    );
    expect(rounds()).toEqual([]);
    expect(localStorage.getItem('feenland.progress')).toBeNull();
    el(page).querySelector<HTMLButtonElement>('.card .primary')!.click();
    page.detectChanges();
    expect(tug(page)().wins).toEqual([0, 0]);
  });

  it('loses to Grumble when nobody pulls, and says so kindly', async () => {
    const page = open();
    buttons(page, '.modes button')[1].click();
    page.detectChanges();
    await start(page);
    let seconds = 0;
    for (; tug(page)().wins[1] < 2 && seconds < 400; seconds++) await wait(page, 1000);
    // Slow enough to notice and join in, not a walk-over of an instant.
    expect(seconds).toBeGreaterThan(40);
    expect(seconds).toBeLessThan(200);
    await wait(page, 1500);
    expect(el(page).querySelector('.banner p')!.textContent).toBe(
      tugText('en', 'matchGrumbleHelp'),
    );
  });

  it('names the sum for a screen reader without its answer', async () => {
    const page = open();
    await start(page);
    const label = () => panel(page, 0).querySelector('[role=group]')!.getAttribute('aria-label')!;
    const { text } = tug(page)().sides[0].sum;
    expect(label()).toContain(text);
    // A hidden number is read as a pause.
    tug(page).update((now) => ({
      ...now,
      sides: [
        { ...now.sides[0], sum: { ...now.sides[0].sum, text: '7 + ? = 12', answer: 5 } },
        now.sides[1],
      ],
    }));
    page.detectChanges();
    expect(label()).toContain('7 + … = 12');
  });
});
