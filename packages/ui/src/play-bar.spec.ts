import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import { PlayBar, type PlayBarScoreKind } from './play-bar';

@Component({
  imports: [PlayBar],
  template: `<ui-play-bar
    [score]="score()"
    scoreLabel="Points"
    [scoreKind]="kind()"
    [bump]="bump()"
    [boosted]="boosted()"
    helpLabel="How to play"
    (help)="helps = helps + 1"
  >
    <ol uiPlayBarProgress class="pills">
      <li></li>
    </ol>
    <p class="chip">Golden</p>
    <span uiPlayBarScoreBadge class="badge">×2</span>
    <button uiPlayBarAction type="button" class="voice">Read aloud</button>
  </ui-play-bar>`,
})
class Host {
  readonly score = signal('0');
  readonly kind = signal<PlayBarScoreKind>('points');
  readonly bump = signal(false);
  readonly boosted = signal(false);
  helps = 0;
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const element = fixture.nativeElement as HTMLElement;
  const bar = element.querySelector('ui-play-bar')!;
  return { fixture, element, bar };
}

describe('PlayBar', () => {
  it('lays out progress, chips, score, actions and help in that order', () => {
    const { bar } = setup();
    const order = [...bar.children].map((child) => child.className.split(' ')[0]);
    expect(order).toEqual(['progress', 'chip', 'points', 'voice', 'help']);
    expect(bar.querySelector('.progress > .pills')).not.toBeNull();
    expect(bar.querySelector('.points > .badge')).not.toBeNull();
  });

  it('shows the score as an icon and a number, and reads the word out', () => {
    const { fixture, bar } = setup();
    const points = bar.querySelector('.points')!;
    expect(points.querySelector('strong')!.textContent).toBe('0');
    expect(points.querySelector('.sr-only')!.textContent).toBe('Points');
    expect(points.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    expect(points.querySelector('.sparkle')).not.toBeNull();

    fixture.componentInstance.score.set('1.250');
    fixture.componentInstance.kind.set('coins');
    fixture.detectChanges();
    expect(points.querySelector('strong')!.textContent).toBe('1.250');
    expect(points.querySelector('.coin')).not.toBeNull();
    expect(points.querySelector('.sparkle')).toBeNull();

    fixture.componentInstance.kind.set('gems');
    fixture.detectChanges();
    expect(points.querySelector('.gem')).not.toBeNull();
    expect(points.querySelector('.coin')).toBeNull();
  });

  it('pops the number and rings the chip on request', () => {
    const { fixture, bar } = setup();
    const points = bar.querySelector('.points')!;
    expect(points.classList).not.toContain('bump');
    expect(points.classList).not.toContain('is-boosted');
    fixture.componentInstance.bump.set(true);
    fixture.componentInstance.boosted.set(true);
    fixture.detectChanges();
    expect(points.classList).toContain('bump');
    expect(points.classList).toContain('is-boosted');
  });

  it('labels the help button and reports a press', () => {
    const { fixture, bar } = setup();
    const help = bar.querySelector<HTMLButtonElement>('button.help')!;
    expect(help.type).toBe('button');
    expect(help.getAttribute('aria-label')).toBe('How to play');
    expect(help.title).toBe('How to play');
    help.click();
    expect(fixture.componentInstance.helps).toBe(1);
  });
});
