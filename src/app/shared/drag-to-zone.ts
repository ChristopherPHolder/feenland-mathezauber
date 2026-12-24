import { DOCUMENT } from '@angular/common';
import { DestroyRef, Directive, ElementRef, inject, input, output, signal } from '@angular/core';
import { MotionPreference } from '../core/motion';

/** Movement in px before a press becomes a drag, so a tap stays a tap. */
const DRAG_THRESHOLD = 6;
// Allow fingertip drift before suppressing the button's native click.
const TOUCH_DRAG_THRESHOLD = 12;

/** Where a drag was let go, in the page's client coordinates, and whether that is in the zone. */
export interface DropPoint {
  readonly x: number;
  readonly y: number;
  readonly inside: boolean;
}

interface Drag {
  readonly pointer: number;
  readonly x: number;
  readonly y: number;
  ghost?: HTMLElement;
}

/**
 * Drags a button to a drop zone with any pointer (mouse, pen or finger), as a second way to
 * do what tapping it does. A copy of the button follows the pointer on the page's top layer,
 * so scrolling panels never clip it, while the zone wears `is-drop-ready` and, under the
 * pointer, `is-drop-over`. Dropping inside the zone (`in`), outside it (`out`) or wherever it is
 * (`any`) emits `dropped` with the place; anywhere else the copy glides home. `hover` tells where
 * the pointer is on its way, for a zone that shows between which two cards the drop will go. The click that follows a drag is swallowed,
 * so the tap action never runs twice. Keyboard use is untouched.
 */
@Directive({
  selector: '[appDragToZone]',
  host: {
    '(pointerdown)': 'down($event)',
    '(pointermove)': 'move($event)',
    '(pointerup)': 'up($event)',
    '(pointercancel)': 'cancel()',
    '(lostpointercapture)': 'cancel()',
    '[class.is-drag-source]': 'dragging()',
  },
})
export class DragToZone {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly motion = inject(MotionPreference);

  /** Where the drag goes; nothing is draggable without it. */
  readonly zone = input.required<HTMLElement | undefined>({ alias: 'appDragToZone' });
  /** `in`: dropping inside the zone counts. `out`: dropping outside it counts. `any`: both do. */
  readonly dragMode = input<'in' | 'out' | 'any'>('in');
  readonly dropped = output<DropPoint>();
  /** The pointer while it drags, and null when the drag is over. */
  readonly hover = output<DropPoint | null>();

  protected readonly dragging = signal(false);
  private drag?: Drag;
  /** Until when the browser's click after a drag is swallowed (it is not a tap). */
  private swallowUntil = 0;
  private readonly swallow = (event: Event) => {
    if (Date.now() > this.swallowUntil || !this.host.contains(event.target as Node)) return;
    this.swallowUntil = 0;
    event.preventDefault();
    event.stopPropagation();
  };

  constructor() {
    // On the document's capture phase, so it runs before any click handler on the button.
    this.document.addEventListener('click', this.swallow, true);
    inject(DestroyRef).onDestroy(() => {
      this.document.removeEventListener('click', this.swallow, true);
      this.finish(false);
    });
  }

  protected down(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary || this.drag || !this.zone()) return;
    if ((this.host as HTMLButtonElement).disabled) return;
    this.swallowUntil = 0;
    this.drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY };
    try {
      this.host.setPointerCapture(event.pointerId);
    } catch {
      /* Without capture the moves still reach the button while the pointer is on it. */
    }
  }

  protected move(event: PointerEvent) {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointer) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!this.dragging()) {
      const threshold = event.pointerType === 'touch' ? TOUCH_DRAG_THRESHOLD : DRAG_THRESHOLD;
      if (Math.hypot(dx, dy) < threshold) return;
      this.dragging.set(true);
      drag.ghost = this.lift();
      this.zone()?.classList.add('is-drop-ready');
    }
    event.preventDefault();
    if (drag.ghost) drag.ghost.style.translate = `${dx}px ${dy}px`;
    const inside = this.inside(event);
    this.zone()?.classList.toggle('is-drop-over', inside);
    this.hover.emit({ x: event.clientX, y: event.clientY, inside });
  }

  protected up(event: PointerEvent) {
    if (!this.drag || event.pointerId !== this.drag.pointer) return;
    if (!this.dragging()) {
      this.drag = undefined;
      return;
    }
    const inside = this.inside(event);
    const mode = this.dragMode();
    const counts = mode === 'any' || inside === (mode === 'in');
    this.swallowUntil = Date.now() + 500;
    this.finish(counts);
    if (counts) this.dropped.emit({ x: event.clientX, y: event.clientY, inside });
  }

  protected cancel() {
    if (this.drag) this.finish(false);
  }

  private inside(event: PointerEvent) {
    const rect = this.zone()?.getBoundingClientRect();
    return (
      !!rect &&
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom
    );
  }

  /** A copy of the button, lifted onto the page so no scrolling panel clips it. */
  private lift() {
    const rect = this.host.getBoundingClientRect();
    const ghost = this.host.cloneNode(true) as HTMLElement;
    ghost.removeAttribute('id');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.setAttribute('tabindex', '-1');
    ghost.classList.add('is-drag-ghost');
    Object.assign(ghost.style, {
      position: 'fixed',
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      margin: '0',
      zIndex: '1000',
      pointerEvents: 'none',
      scale: '1.15',
      filter: 'drop-shadow(0 6px 6px rgb(60 30 0 / 35%))',
    });
    this.document.body.append(ghost);
    return ghost;
  }

  private finish(counts: boolean) {
    const drag = this.drag;
    this.drag = undefined;
    if (this.dragging()) this.hover.emit(null);
    this.dragging.set(false);
    this.zone()?.classList.remove('is-drop-ready', 'is-drop-over');
    try {
      if (drag && this.host.hasPointerCapture?.(drag.pointer))
        this.host.releasePointerCapture(drag.pointer);
    } catch {
      /* Capture already ended. */
    }
    const ghost = drag?.ghost;
    if (!ghost) return;
    if (counts || !this.moving() || typeof ghost.animate !== 'function') return ghost.remove();
    // Not dropped: the coin glides back to where it came from.
    ghost
      .animate([{ translate: ghost.style.translate }, { translate: '0px 0px' }], {
        duration: 180,
        easing: 'ease-out',
      })
      .finished.catch(() => undefined)
      .finally(() => ghost.remove());
  }

  private moving() {
    const reduced = this.document.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');
    return !this.motion.calm() && !reduced?.matches;
  }
}
