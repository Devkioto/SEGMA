const listeners = new Set();

export function showToast(toast) {
  listeners.forEach((fn) => fn(toast));
}

export function subscribeToToasts(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
