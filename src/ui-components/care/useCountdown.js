"use client";

import { useSyncExternalStore } from "react";

/* One shared 1-second clock for every countdown on the page. */
const listeners = new Set();
let timer = null;
let now = Date.now();

function subscribe(listener) {
  listeners.add(listener);
  if (!timer) {
    now = Date.now();
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach((l) => l());
    }, 1000);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      clearInterval(timer);
      timer = null;
    }
  };
}

/**
 * Seconds left until `target` (Date | ISO string), updating every second.
 * Returns null during server rendering, so server and client HTML always match.
 */
export function useCountdown(target) {
  const current = useSyncExternalStore(subscribe, () => now, () => null);
  if (!target || current == null) return null;
  return Math.max(0, Math.round((new Date(target).getTime() - current) / 1000));
}

/** 23s → "00:23" · 3h 4m → "3 h 04 min" */
export function formatCountdown(seconds) {
  if (seconds == null) return "";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h} h ${String(m).padStart(2, "0")} min`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
