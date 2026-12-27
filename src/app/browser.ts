import { useSyncExternalStore } from 'react';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const CLOCK_CHECK_MS = 5000;

const STACKED_LAYOUT = '(max-width: 900px)';

export const isStacked = () => matchMedia(STACKED_LAYOUT).matches;

const neverChanges = () => () => {};

export function useHydrated() {
  return useSyncExternalStore(
    neverChanges,
    () => true,
    () => false,
  );
}

const pause = new EventTarget();
let isPaused = false;

export function setMotionPaused(next: boolean) {
  isPaused = next;
  pause.dispatchEvent(new Event('change'));
}

function subscribeToPause(onChange: () => void) {
  pause.addEventListener('change', onChange);
  return () => pause.removeEventListener('change', onChange);
}

export function useMotionPaused() {
  return useSyncExternalStore(
    subscribeToPause,
    () => isPaused,
    () => false,
  );
}

function subscribeToPreference(onChange: () => void) {
  const query = matchMedia(REDUCED_MOTION);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

export function useMotionAllowed() {
  const isPausedByVisitor = useMotionPaused();
  const isPreferred = useSyncExternalStore(
    subscribeToPreference,
    () => !matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
  return isPreferred && !isPausedByVisitor;
}

function subscribeToMinutes(onChange: () => void) {
  const timer = setInterval(onChange, CLOCK_CHECK_MS);
  return () => clearInterval(timer);
}

export function useCurrentMinute() {
  const minute = useSyncExternalStore(
    subscribeToMinutes,
    () => Math.floor(Date.now() / 60_000),
    () => null,
  );
  return minute === null ? null : new Date(minute * 60_000);
}
