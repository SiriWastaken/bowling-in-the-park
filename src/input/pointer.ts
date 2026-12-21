import { readPull, type Pull } from './pull';

interface PointerActions {
  /** The pointer is lining up a throw at this many pixels from the left. */
  slide(clientX: number): void;
  /** The pull changed. Null means letting go now would not throw. */
  pull?(pull: Pull | null): void;
  release(pull: Pull): void;
}

/** A first, simple throw for mouse and touch: line up, pull back, let go. */
export function listenToPointer(canvas: HTMLCanvasElement, actions: PointerActions) {
  let start: PointerEvent | null = null;

  const read = (event: PointerEvent) =>
    start && readPull(event.clientX - start.clientX, event.clientY - start.clientY, innerHeight);

  const stop = () => {
    start = null;
    actions.pull?.(null);
  };

  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    start = event;
    actions.slide(event.clientX);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!event.isPrimary) return;
    if (start) actions.pull?.(read(event));
    else actions.slide(event.clientX);
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!event.isPrimary) return;
    const pull = read(event);
    stop();
    if (pull) actions.release(pull);
  });
  canvas.addEventListener('pointercancel', stop);
}
