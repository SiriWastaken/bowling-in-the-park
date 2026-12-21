import { readPull, type Pull } from './pull';

interface PointerActions {
  /** The pointer is lining up a throw at this many pixels from the left. */
  slide(clientX: number, pointerType: string): void;
  /** The pull changed. Null means letting go now would not throw. */
  pull(pull: Pull | null): void;
  release(pull: Pull): void;
}

/** A first, simple throw for mouse and touch: line up, pull back, let go. */
export function listenToPointer(canvas: HTMLCanvasElement, actions: PointerActions) {
  /** Where the pointer has been since it went down. Empty while it is up. */
  let path: { x: number; y: number }[] = [];

  const read = (event: PointerEvent) => {
    path.push({ x: event.clientX, y: event.clientY });
    return readPull(path, innerHeight);
  };

  const stop = () => {
    path = [];
    actions.pull(null);
  };

  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    path = [{ x: event.clientX, y: event.clientY }];
    actions.slide(event.clientX, event.pointerType);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!event.isPrimary) return;
    if (path.length > 0) actions.pull(read(event));
    else actions.slide(event.clientX, event.pointerType);
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!event.isPrimary || path.length === 0) return;
    const pull = read(event);
    stop();
    if (pull) actions.release(pull);
  });
  canvas.addEventListener('pointercancel', stop);
}
