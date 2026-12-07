"use client";

import { useEffect, useRef } from "react";

/** <video> bound to a MediaStreamTrack (muted — audio plays through <AudioOut>). */
export function VideoTrack({ track, mirror = false, className = "", label }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = track ? new MediaStream([track]) : null;
    if (track) el.play().catch(() => {});
  }, [track]);
  return <video ref={ref} className={className} autoPlay playsInline muted aria-label={label} style={mirror ? { transform: "scaleX(-1)" } : undefined} />;
}

/** Plays a remote participant's audio. */
export function AudioOut({ track }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = track ? new MediaStream([track]) : null;
    if (track) el.play().catch(() => {});
  }, [track]);
  return <audio ref={ref} autoPlay />;
}
