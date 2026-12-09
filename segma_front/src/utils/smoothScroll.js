// Pause / resume the Lenis smooth scrolling from anywhere (e.g. a full-screen
// overlay that must scroll on its own). Same pub-sub pattern as toast.js.
// Pauses are counted, so two overlays open at once both have to close before
// Lenis starts again. Pages without Lenis simply have no listener.

const listeners = new Set();
let pauses = 0;

const notify = () => listeners.forEach((fn) => fn(pauses > 0));

export const isSmoothScrollPaused = () => pauses > 0;

/** Stop Lenis. Returns a function that releases this pause (safe to call twice). */
export const pauseSmoothScroll = () => {
  pauses += 1;
  notify();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    pauses = Math.max(0, pauses - 1);
    notify();
  };
};

/** Listen for pause changes: fn(paused: boolean). Returns an unsubscribe function. */
export const subscribeToSmoothScroll = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
