import * as React from 'react';

let currentTimestamp = 0;
const subscribers = new Set<() => void>();
let intervalTimer: ReturnType<typeof setInterval> | null = null;

function notify() {
  currentTimestamp = Date.now();
  subscribers.forEach((callback) => callback());
}

function subscribe(callback: () => void) {
  subscribers.add(callback);
  if (subscribers.size === 1 && typeof window !== 'undefined') {
    currentTimestamp = Date.now();
    intervalTimer = setInterval(notify, 10000);
  }
  return () => {
    subscribers.delete(callback);
    if (subscribers.size === 0 && intervalTimer !== null) {
      clearInterval(intervalTimer);
      intervalTimer = null;
    }
  };
}

function getSnapshot(): number {
  if (currentTimestamp === 0 && typeof window !== 'undefined') {
    currentTimestamp = Date.now();
  }
  return currentTimestamp;
}

function getServerSnapshot(): number {
  return 0;
}

export function useCurrentTime(): number {
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
