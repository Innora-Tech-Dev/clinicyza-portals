"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createEngine } from "@/lib/videoEngine";

const EMPTY = { status: "idle", local: {}, remotes: [], quality: "good", reconnecting: false };
const none = () => () => {};

/** Start an engine when `credentials` arrive; leaves on unmount. */
export function useEngine(credentials, { stream, observer = false } = {}) {
  const [engine, setEngine] = useState(null);
  useEffect(() => {
    if (!credentials) return undefined;
    const e = createEngine({ ...credentials, stream, observer });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the engine is an external system created here
    setEngine(e);
    e.join();
    return () => {
      e.leave();
    };
  }, [credentials]); // eslint-disable-line react-hooks/exhaustive-deps
  const state = useSyncExternalStore(engine?.subscribe ?? none, engine?.getState ?? (() => EMPTY), () => EMPTY);
  return { engine, state };
}

/** Re-render every `ms` and return Date.now() (timers, "opens in"). */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** Poll `fn` every `ms` while `active`. */
export function usePoll(fn, ms, active = true) {
  useEffect(() => {
    if (!active) return undefined;
    const id = setInterval(fn, ms);
    return () => clearInterval(id);
  }, [fn, ms, active]);
}

export const clock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h ? `${h}:` : ""}${String(m).padStart(h ? 2 : 1, "0")}:${String(s % 60).padStart(2, "0")}`;
};
