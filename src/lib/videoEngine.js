"use client";

/**
 * Video engine for the call screens (M7). One interface, two implementations:
 *   - "daily":   Daily.co call object (custom UI, not the Daily prebuilt frame)
 *   - "preview": no video service configured yet (DECISIONS #60) — your own camera and mic only, so every
 *                screen and control can be tried; the other person can't see or hear you.
 *
 *   const engine = createEngine({ provider, url, token, stream, observer })
 *   engine.subscribe(fn) → unsubscribe · engine.getState() · await engine.join()
 *   engine.setAudio(bool) · setVideo(bool) · cycleCamera() · toggleScreen() · leave()
 *
 * State: { status: idle|joining|joined|left|error, error, quality: good|warning|bad, reconnecting,
 *          local: { video, audio, screen, audioOn, videoOn, screenOn }, remotes: [{ id, name, video, audio, screen, observer, audioOn, videoOn }] }
 * Tracks are MediaStreamTrack objects (or null).
 */

const initial = () => ({
  status: "idle",
  error: null,
  quality: "good",
  reconnecting: false,
  local: { video: null, audio: null, screen: null, audioOn: true, videoOn: true, screenOn: false },
  remotes: [],
});

function store() {
  let state = initial();
  const listeners = new Set();
  return {
    get: () => state,
    set: (patch) => {
      state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) };
      listeners.forEach((fn) => fn());
    },
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

/** Camera + mic stream with chosen devices (pre-join preview and preview engine). */
export async function openMedia({ videoDeviceId, audioDeviceId, video = true, audio = true, facingMode } = {}) {
  return navigator.mediaDevices.getUserMedia({
    video: video ? { ...(videoDeviceId ? { deviceId: { exact: videoDeviceId } } : facingMode ? { facingMode } : {}), width: { ideal: 1280 }, height: { ideal: 720 } } : false,
    audio: audio ? { ...(audioDeviceId ? { deviceId: { exact: audioDeviceId } } : {}), echoCancellation: true, noiseSuppression: true } : false,
  });
}

export const stopStream = (stream) => stream?.getTracks().forEach((t) => t.stop());

function previewEngine({ stream, observer }) {
  const s = store();
  let media = stream ?? null;
  let facing = "user";
  const sync = () => s.set((st) => ({ local: { ...st.local, video: media?.getVideoTracks()[0] ?? null, audio: media?.getAudioTracks()[0] ?? null } }));
  return {
    provider: "preview",
    subscribe: s.subscribe,
    getState: s.get,
    async join() {
      s.set({ status: "joining" });
      try {
        if (!observer && !media) media = await openMedia();
        if (observer) s.set((st) => ({ local: { ...st.local, audioOn: false, videoOn: false } }));
        sync();
        s.set({ status: "joined" });
      } catch (error) {
        s.set({ status: "error", error: error.message });
      }
    },
    setAudio(on) {
      media?.getAudioTracks().forEach((t) => (t.enabled = on));
      s.set((st) => ({ local: { ...st.local, audioOn: on } }));
    },
    setVideo(on) {
      media?.getVideoTracks().forEach((t) => (t.enabled = on));
      s.set((st) => ({ local: { ...st.local, videoOn: on } }));
    },
    async cycleCamera() {
      facing = facing === "user" ? "environment" : "user";
      const next = await openMedia({ audio: false, facingMode: facing }).catch(() => null);
      if (!next) return;
      media?.getVideoTracks().forEach((t) => {
        t.stop();
        media.removeTrack(t);
      });
      media?.addTrack(next.getVideoTracks()[0]);
      sync();
    },
    async toggleScreen() {
      return false; // needs the video service
    },
    async setDevices({ videoDeviceId, audioDeviceId }) {
      const next = await openMedia({ videoDeviceId, audioDeviceId });
      stopStream(media);
      media = next;
      const { audioOn, videoOn } = s.get().local;
      this.setAudio(audioOn);
      this.setVideo(videoOn);
      sync();
    },
    async leave() {
      stopStream(media);
      media = null;
      s.set({ status: "left", local: initial().local });
    },
  };
}

const track = (t) => (t && ["playable", "sendable", "loading"].includes(t.state) ? t.persistentTrack ?? t.track ?? null : null);

function dailyEngine({ url, token, stream, observer }) {
  const s = store();
  let call = null;
  const update = () => {
    if (!call) return;
    const ps = call.participants();
    const me = ps.local;
    s.set({
      local: {
        video: track(me?.tracks?.video),
        audio: track(me?.tracks?.audio),
        screen: track(me?.tracks?.screenVideo),
        audioOn: me?.tracks?.audio?.state !== "off" && me?.tracks?.audio?.state !== "blocked",
        videoOn: me?.tracks?.video?.state !== "off" && me?.tracks?.video?.state !== "blocked",
        screenOn: Boolean(me?.tracks?.screenVideo && me.tracks.screenVideo.state !== "off"),
      },
      remotes: Object.values(ps)
        .filter((p) => !p.local)
        .map((p) => ({
          id: p.session_id,
          name: p.user_name || "Guest",
          observer: /^Clinicyza observer/.test(p.user_name ?? ""),
          video: track(p.tracks?.video),
          audio: track(p.tracks?.audio),
          screen: track(p.tracks?.screenVideo),
          videoOn: p.tracks?.video?.state === "playable",
          audioOn: p.tracks?.audio?.state === "playable",
        })),
    });
  };
  return {
    provider: "daily",
    subscribe: s.subscribe,
    getState: s.get,
    async join() {
      s.set({ status: "joining" });
      try {
        const Daily = (await import("@daily-co/daily-js")).default;
        call = Daily.createCallObject({
          subscribeToTracksAutomatically: true,
          ...(stream && !observer && { videoSource: stream.getVideoTracks()[0] ?? true, audioSource: stream.getAudioTracks()[0] ?? true }),
          ...(observer && { videoSource: false, audioSource: false }),
        });
        for (const ev of ["participant-joined", "participant-updated", "participant-left", "track-started", "track-stopped", "joined-meeting"]) call.on(ev, update);
        call.on("network-quality-change", (e) => s.set({ quality: e.networkState === "bad" || e.threshold === "very-low" ? "bad" : e.networkState === "warning" || e.threshold === "low" ? "warning" : "good" }));
        call.on("network-connection", (e) => s.set({ reconnecting: e.event === "interrupted" }));
        call.on("left-meeting", () => s.set({ status: "left" }));
        call.on("error", (e) => s.set({ status: "error", error: e?.errorMsg ?? "The call was interrupted" }));
        call.on("camera-error", (e) => s.set({ error: e?.errorMsg?.errorMsg ?? "Your camera or microphone couldn't start" }));
        await call.join({ url, token, ...(observer && { startVideoOff: true, startAudioOff: true }) });
        update();
        s.set({ status: "joined" });
      } catch (error) {
        s.set({ status: "error", error: error?.message ?? "Couldn't join the call" });
      }
    },
    setAudio: (on) => call?.setLocalAudio(on),
    setVideo: (on) => call?.setLocalVideo(on),
    cycleCamera: () => call?.cycleCamera({ preferDifferentFacingMode: true }),
    async toggleScreen() {
      if (!call) return false;
      if (s.get().local.screenOn) call.stopScreenShare();
      else call.startScreenShare();
      return true;
    },
    async setDevices({ videoDeviceId, audioDeviceId }) {
      await call?.setInputDevicesAsync({ ...(videoDeviceId && { videoDeviceId }), ...(audioDeviceId && { audioDeviceId }) });
    },
    async leave() {
      try {
        await call?.leave();
        await call?.destroy();
      } catch {
        /* already gone */
      }
      stopStream(stream);
      call = null;
      s.set({ status: "left" });
    },
  };
}

export function createEngine({ provider, url, token, stream, observer = false }) {
  return provider === "daily" ? dailyEngine({ url, token, stream, observer }) : previewEngine({ stream, observer });
}
