"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/ui-components/buttons/Button";
import styles from "./clinical.module.css";

/**
 * Signature pad (Doctor p.1): draw with mouse, pen or finger; Clear; Save to profile.
 * onSave(dataUrl) receives a PNG. `savedAt` shows "Saved to profile · 02 Sep".
 */
export default function SignaturePad({ onSave, savedAt, height = 180 }) {
  const canvas = useRef(null);
  const drawing = useRef(false);
  const [empty, setEmpty] = useState(true);

  useEffect(() => {
    const c = canvas.current;
    const ratio = window.devicePixelRatio || 1;
    c.width = c.offsetWidth * ratio;
    c.height = height * ratio;
    const ctx = c.getContext("2d");
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0f1e4a";
  }, [height]);

  const point = (e) => {
    const r = canvas.current.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  const start = (e) => {
    drawing.current = true;
    canvas.current.setPointerCapture(e.pointerId);
    const ctx = canvas.current.getContext("2d");
    ctx.beginPath();
    ctx.moveTo(...point(e));
  };
  const move = (e) => {
    if (!drawing.current) return;
    const ctx = canvas.current.getContext("2d");
    ctx.lineTo(...point(e));
    ctx.stroke();
    if (empty) setEmpty(false);
  };
  const end = () => {
    drawing.current = false;
  };
  const clear = () => {
    const c = canvas.current;
    c.getContext("2d").clearRect(0, 0, c.width, c.height);
    setEmpty(true);
  };

  return (
    <div className={styles.signature}>
      <div className={styles.signatureArea}>
        <canvas
          ref={canvas}
          style={{ height }}
          className={styles.signatureCanvas}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerLeave={end}
          role="img"
          aria-label="Signature drawing area"
        />
        {empty && <span className={styles.signaturePlaceholder}>Sign here</span>}
        {savedAt && <span className={styles.signatureSaved}>Saved to profile · {savedAt}</span>}
      </div>
      <div className={styles.signatureActions}>
        <Button size="sm" variant="secondary" onClick={clear}>
          Draw new
        </Button>
        <Button size="sm" variant="secondary" onClick={clear} disabled={empty}>
          Clear
        </Button>
        <Button size="sm" className={styles.pushRight} disabled={empty} onClick={() => onSave?.(canvas.current.toDataURL("image/png"))}>
          Save to profile
        </Button>
      </div>
    </div>
  );
}
