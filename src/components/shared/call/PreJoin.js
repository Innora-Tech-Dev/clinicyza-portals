"use client";

import { useEffect, useRef, useState } from "react";
import { Checkbox } from "antd";
import { openMedia, stopStream } from "@/lib/videoEngine";
import Button from "@/ui-components/buttons/Button";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import Icon from "@/ui-components/icons/Icon";
import SelectField from "@/ui-components/inputs/SelectField";
import { VideoTrack } from "./MediaView";
import styles from "./call.module.css";

/**
 * Pre-join (Patient p.19 "Get ready for your call", Doctor p.17 "Pre-join"): camera preview, camera and
 * microphone pickers, a connection test (camera, mic signal, server round trip) and — for patients — the
 * checklist. Hands the live stream to the call so the camera doesn't restart.
 */
export default function PreJoin({ name, title, checklist = false, actionLabel, disabledReason, busy, onJoin, onBack, ping }) {
  const [stream, setStream] = useState(null);
  const [devices, setDevices] = useState({ cameras: [], mics: [] });
  const [choice, setChoice] = useState({ camera: null, mic: null });
  const [error, setError] = useState(null);
  const [level, setLevel] = useState(0);
  const [test, setTest] = useState({ state: "running", rtt: null });
  const [checks, setChecks] = useState({ quiet: false, meds: false });
  const streamRef = useRef(null);
  const handedOver = useRef(false);

  // Open camera + mic with the chosen devices.
  useEffect(() => {
    let cancelled = false;
    openMedia({ videoDeviceId: choice.camera, audioDeviceId: choice.mic })
      .then(async (s) => {
        if (cancelled) return stopStream(s);
        stopStream(streamRef.current);
        streamRef.current = s;
        setStream(s);
        setError(null);
        const all = await navigator.mediaDevices.enumerateDevices();
        setDevices({ cameras: all.filter((d) => d.kind === "videoinput"), mics: all.filter((d) => d.kind === "audioinput") });
      })
      .catch((e) => !cancelled && setError(e.name === "NotAllowedError" ? "Allow camera and microphone access in your browser to join." : "We couldn't start your camera or microphone. Check they're connected and not used by another app."));
    return () => {
      cancelled = true;
    };
  }, [choice.camera, choice.mic]);

  // Stop the preview on unmount unless the call took it over.
  useEffect(
    () => () => {
      if (!handedOver.current) stopStream(streamRef.current);
    },
    [],
  );

  // Microphone level meter.
  useEffect(() => {
    const audio = stream?.getAudioTracks()[0];
    if (!audio) return undefined;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return undefined;
    const ctx = new Ctx();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    ctx.createMediaStreamSource(new MediaStream([audio])).connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    const id = setInterval(() => {
      analyser.getByteFrequencyData(data);
      setLevel(Math.min(1, data.reduce((a, b) => a + b, 0) / data.length / 60));
    }, 150);
    return () => {
      clearInterval(id);
      ctx.close();
    };
  }, [stream]);

  // Connection test: server round trip.
  const runTest = async () => {
    setTest({ state: "running", rtt: null });
    const t0 = performance.now();
    try {
      await ping();
      const rtt = Math.round(performance.now() - t0);
      setTest({ state: rtt < 1500 ? "passed" : "slow", rtt });
    } catch {
      setTest({ state: "failed", rtt: null });
    }
  };
  useEffect(() => {
    const t = setTimeout(runTest, 0);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const video = stream?.getVideoTracks()[0];
  const ready = Boolean(stream) && test.state !== "failed" && (!checklist || (checks.quiet && checks.meds));
  const join = () => {
    handedOver.current = true;
    onJoin(streamRef.current);
  };

  return (
    <section className={styles.prejoin} aria-labelledby="prejoin-title">
      <header className={styles.prejoinHead}>
        {onBack && (
          <button type="button" className={styles.iconBtnLight} onClick={onBack} aria-label="Back">
            <Icon name="left" size={20} />
          </button>
        )}
        <h1 id="prejoin-title">{title}</h1>
      </header>
      <div className={styles.preview}>
        {video ? <VideoTrack track={video} mirror className={styles.previewVideo} label="Your camera" /> : <Avatar name={name} size="xl" />}
        <span className={styles.meter} aria-label={`Microphone level ${Math.round(level * 100)}%`}>
          <Icon name="mic" size={14} />
          {[0.15, 0.35, 0.6].map((t) => (
            <i key={t} className={level > t ? styles.meterOn : ""} />
          ))}
        </span>
      </div>
      {error && (
        <p className={styles.errorBox} role="alert">
          <Icon name="alert" size={18} /> {error}
        </p>
      )}
      <div className={styles.pair}>
        <SelectField id="pj-camera" label="Camera" value={choice.camera ?? video?.getSettings().deviceId ?? null} onChange={(v) => setChoice((c) => ({ ...c, camera: v }))} options={devices.cameras.map((d, i) => ({ value: d.deviceId, label: d.label || `Camera ${i + 1}` }))} placeholder="Camera" />
        <SelectField id="pj-mic" label="Microphone" value={choice.mic ?? stream?.getAudioTracks()[0]?.getSettings().deviceId ?? null} onChange={(v) => setChoice((c) => ({ ...c, mic: v }))} options={devices.mics.map((d, i) => ({ value: d.deviceId, label: d.label || `Microphone ${i + 1}` }))} placeholder="Microphone" />
      </div>
      <div className={`${styles.test} ${test.state === "passed" ? styles.testOk : test.state === "running" ? "" : styles.testWarn}`} role="status">
        <Icon name={test.state === "passed" ? "check" : test.state === "running" ? "refresh" : "alert"} size={18} />
        <span>
          <strong>{{ running: "Testing your connection…", passed: "Connection test passed", slow: "Your connection is slow", failed: "Connection test failed" }[test.state]}</strong>
          <small>{{ running: "This takes a second.", passed: "Video and sound should be clear.", slow: "The call may switch to audio. Move closer to your Wi-Fi if you can.", failed: "We can't reach Clinicyza. Check your internet connection." }[test.state]}</small>
        </span>
        {test.state !== "running" && (
          <button type="button" className={styles.link} onClick={runTest}>
            Test again
          </button>
        )}
      </div>
      {checklist && (
        <div className={styles.checklist}>
          <Checkbox checked={checks.quiet} onChange={(e) => setChecks((c) => ({ ...c, quiet: e.target.checked }))}>
            I&apos;m somewhere quiet and private
          </Checkbox>
          <Checkbox checked={checks.meds} onChange={(e) => setChecks((c) => ({ ...c, meds: e.target.checked }))}>
            My medications are nearby
          </Checkbox>
        </div>
      )}
      <Button block size="lg" disabled={!ready || Boolean(disabledReason)} loading={busy} onClick={join}>
        {disabledReason ?? actionLabel}
      </Button>
      <p className={styles.fine}>
        <Icon name="lock" size={14} /> Your call is encrypted and never recorded.
      </p>
    </section>
  );
}
