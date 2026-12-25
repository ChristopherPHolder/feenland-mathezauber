import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject } from '@angular/core';

/** So far a finger may slip before a tap becomes a pull. */
const SLIP = { mouse: 5, touch: 9 } as const;

/** Where the pointer is, and whether it is a finger that covers what it pulls. */
export interface PullPoint {
  readonly x: number;
  readonly y: number;
  readonly touch: boolean;
}
export interface PartPull {
  /** The part under the pointer, on the bench or in the belly. */
  readonly partOf: (target: Element) => number | null;
  readonly start: (piece: number) => boolean;
  readonly move: (at: PullPoint) => void;
  readonly drop: (at: PullPoint) => void;
  readonly cancel: () => void;
}

/**
 * Pulling a part with the finger, from the bench or out of the belly. It listens on the document,
 * because the button the finger went down on changes while the part is on its way. A tap stays a tap,
 * and the click after a pull is swallowed.
 */
export function partPull({ partOf, start, move, drop, cancel }: PartPull) {
  const document = inject(DOCUMENT);
  let press: { id: number; x: number; y: number; piece: number; touch: boolean } | null = null;
  let pulling = false;
  let swallowUntil = 0;

  const pointOf = (event: PointerEvent): PullPoint => ({
    x: event.clientX,
    y: event.clientY,
    touch: event.pointerType === 'touch',
  });
  const onMove = (event: PointerEvent) => {
    if (event.pointerId !== press?.id) return;
    if (!pulling) {
      const far = Math.hypot(event.clientX - press.x, event.clientY - press.y);
      if (far < SLIP[press.touch ? 'touch' : 'mouse']) return;
      if (!start(press.piece)) return end();
      pulling = true;
    }
    event.preventDefault();
    move(pointOf(event));
  };
  const onUp = (event: PointerEvent) => {
    if (event.pointerId !== press?.id) return;
    const pulled = pulling;
    end();
    if (!pulled) return;
    swallowUntil = Date.now() + 350;
    drop(pointOf(event));
  };
  const onCancel = (event: PointerEvent) => {
    if (event.pointerId !== press?.id) return;
    const pulled = pulling;
    end();
    if (pulled) cancel();
  };
  const onClick = (event: Event) => {
    if (Date.now() > swallowUntil) return;
    swallowUntil = 0;
    event.preventDefault();
    event.stopPropagation();
  };
  function end() {
    press = null;
    pulling = false;
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointercancel', onCancel);
  }
  document.addEventListener('click', onClick, true);
  inject(DestroyRef).onDestroy(() => {
    end();
    document.removeEventListener('click', onClick, true);
  });

  return (event: PointerEvent) => {
    if (event.button !== 0 || !event.isPrimary || press) return;
    swallowUntil = 0;
    const piece = event.target instanceof Element ? partOf(event.target) : null;
    if (piece === null) return;
    press = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      piece,
      touch: event.pointerType === 'touch',
    };
    document.addEventListener('pointermove', onMove, { passive: false });
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onCancel);
  };
}
