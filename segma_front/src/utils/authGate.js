const listeners = new Set();

export function showAuthGate(reason = "") {
  listeners.forEach((fn) => fn(reason));
}

export function subscribeToAuthGate(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
