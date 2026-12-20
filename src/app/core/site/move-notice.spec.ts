import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { LATER_KEY, MoveNotice, REMIND_AFTER_MS, SITE_HOSTNAME } from './move-notice';

@Component({ template: '' })
class Blank {}

async function onHost(hostname: string) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: '', component: Blank },
        { path: 'games', component: Blank },
        { path: 'start/login', component: Blank },
        { path: 'adventure/:id', component: Blank },
      ]),
      { provide: SITE_HOSTNAME, useValue: hostname },
    ],
  });
  const notice = TestBed.inject(MoveNotice);
  notice.start();
  const router = TestBed.inject(Router);
  return { notice, go: (url: string) => router.navigateByUrl(url) };
}

describe('the "We\'ve moved" notice', () => {
  beforeEach(() => localStorage.clear());

  it('never shows on scoluna.com', async () => {
    const { notice, go } = await onHost('scoluna.com');
    await go('/');
    expect(notice.legacy).toBe(false);
    expect(notice.visible()).toBe(false);
  });

  it('waits on the old address for home, start or the games hub, never a game or a login', async () => {
    const { notice, go } = await onHost('fun-math.chris-holder.workers.dev');
    await go('/adventure/practice-30-1');
    expect(notice.visible()).toBe(false);
    await go('/start/login');
    expect(notice.visible()).toBe(false);
    await go('/games?test');
    expect(notice.visible()).toBe(true);
    expect(notice.newAddress()).toBe('https://scoluna.com/games');
  });

  it('remembers "later" for a day, and the footer link brings it back anywhere', async () => {
    const { notice, go } = await onHost('fun-math.chris-holder.workers.dev');
    await go('/');
    notice.later();
    expect(notice.visible()).toBe(false);
    expect(Number(localStorage.getItem(LATER_KEY))).toBeGreaterThan(Date.now());
    notice.open();
    expect(notice.visible()).toBe(true);

    localStorage.setItem(LATER_KEY, String(Date.now() - REMIND_AFTER_MS));
    const again = await onHost('fun-math.chris-holder.workers.dev');
    await again.go('/');
    expect(again.notice.visible()).toBe(true);
  });
});
