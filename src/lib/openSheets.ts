import { useEffect, useSyncExternalStore } from 'react';

/** How many sheets are open, so the nightly ring can wait instead of landing on top of one. */
let count = 0;
const listeners = new Set<() => void>();

function change(by: number): void {
  count += by;
  listeners.forEach((tell) => tell());
}

export function useCountedSheet(open: boolean): void {
  useEffect(() => {
    if (!open) return;
    change(1);
    return () => change(-1);
  }, [open]);
}

function subscribe(tell: () => void): () => void {
  listeners.add(tell);
  return () => listeners.delete(tell);
}

export function useSheetOpen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => count > 0,
    () => false
  );
}
