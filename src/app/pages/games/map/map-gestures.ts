import { Directive, ElementRef, inject, input, output } from '@angular/core';
import { DRAG_START, type MapView } from './map-view';

/** One notch of a mouse wheel zooms by about this much. */
const WHEEL = 0.0016;
/** Finger moves older than this say nothing about how fast a flick was (ms). */
const RECENT = 90;

interface Finger {
  x: number;
  y: number;
}

/**
 * Drags, flicks, pinches and wheel-zooms a `MapView`. Buttons inside keep working: a press only
 * becomes a drag after a few pixels, and the click that ends a drag is swallowed.
 */
@Directive({
  selector: '[appMapGestures]',
  host: {
    '(pointerdown)': 'down($event)',
    '(pointermove)': 'move($event)',
    '(pointerup)': 'up($event)',
    '(pointercancel)': 'up($event)',
    '(wheel)': 'wheel($event)',
    '(click)': 'click($event)',
  },
})
export class MapGestures {
  readonly view = input.required<MapView>({ alias: 'appMapGestures' });
  /** A tap that hit no button, in pixels from the map's corner. */
  readonly ground = output<{ readonly x: number; readonly y: number }>();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly fingers = new Map<number, Finger>();
  private anchor: { x: number; z: number } | null = null;
  private pressed: Finger = { x: 0, y: 0 };
  private pinch = 0;
  private pinchZoom = 1;
  private dragging = false;
  private swallow = false;
  private trail: { x: number; z: number; time: number }[] = [];

  protected down(event: PointerEvent) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    this.fingers.set(event.pointerId, this.at(event));
    this.view().hold();
    if (this.fingers.size === 1) {
      this.pressed = this.at(event);
      this.dragging = false;
      this.swallow = false;
    }
    this.grip();
  }

  protected move(event: PointerEvent) {
    const finger = this.fingers.get(event.pointerId);
    if (!finger) return;
    Object.assign(finger, this.at(event));
    const view = this.view();
    if (!this.dragging) {
      const far = Math.hypot(finger.x - this.pressed.x, finger.y - this.pressed.y);
      if (far < DRAG_START && this.fingers.size < 2) return;
      this.dragging = this.swallow = true;
      this.host.classList.add('is-dragging');
      // From here on the map gets every move, even over a button or off the screen.
      this.host.setPointerCapture(event.pointerId);
      this.grip();
    }
    const middle = this.middle();
    if (this.fingers.size === 2 && this.pinch > 0)
      view.zoomTo((this.pinchZoom * this.spread()) / this.pinch, middle.x, middle.y);
    if (this.anchor) view.drag(this.anchor, middle.x, middle.y);
    this.trail.push({ x: view.at.x, z: view.at.z, time: event.timeStamp });
    if (this.trail.length > 8) this.trail.shift();
  }

  protected up(event: PointerEvent) {
    if (!this.fingers.delete(event.pointerId)) return;
    if (this.fingers.size) return this.grip();
    this.host.classList.remove('is-dragging');
    if (!this.dragging) return;
    this.dragging = false;
    const recent = this.trail.filter((spot) => event.timeStamp - spot.time < RECENT);
    const first = recent[0];
    const last = recent.at(-1);
    const seconds = first && last ? (last.time - first.time) / 1000 : 0;
    if (first && last && seconds > 0.01)
      this.view().release((last.x - first.x) / seconds, (last.z - first.z) / seconds);
  }

  protected click(event: MouseEvent) {
    // A keyboard press on a button has no pointer behind it and is never a drag's end.
    if (this.swallow && event.detail > 0) {
      event.preventDefault();
      event.stopPropagation();
      this.swallow = false;
      return;
    }
    if (!(event.target as Element).closest('button, a')) this.ground.emit(this.at(event));
  }

  protected wheel(event: WheelEvent) {
    event.preventDefault();
    const { x, y } = this.at(event);
    const view = this.view();
    // A pinch on a trackpad arrives as a wheel with ctrl held, in much smaller steps.
    const step = event.deltaY * (event.deltaMode ? 16 : 1) * (event.ctrlKey ? 5 : 1);
    view.zoomTo(view.at.zoom * Math.exp(-step * WHEEL), x, y);
  }

  /** Takes hold of the ground under the fingers as they are now. */
  private grip() {
    const middle = this.middle();
    this.anchor = this.view().ground(middle.x, middle.y);
    this.pinch = this.fingers.size === 2 ? this.spread() : 0;
    this.pinchZoom = this.view().at.zoom;
    this.trail = [];
  }

  private middle(): Finger {
    let x = 0;
    let y = 0;
    for (const finger of this.fingers.values()) {
      x += finger.x / this.fingers.size;
      y += finger.y / this.fingers.size;
    }
    return { x, y };
  }

  private spread(): number {
    const [a, b] = [...this.fingers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }

  private at(event: MouseEvent): Finger {
    const box = this.host.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }
}
