"use client";

import { useRef } from "react";
import styles from "./inputs.module.css";

/**
 * 6-digit code boxes (Admin p.6, Doctor p.6, Patient p.4). Paste fills every box;
 * Backspace / arrows move between boxes; the browser can autofill one-time codes.
 *   <CodeInput value={code} onChange={setCode} onComplete={submit} status="error" />
 */
export default function CodeInput({ value = "", onChange, onComplete, length = 6, status, disabled, label = "Verification code", autoFocus = true }) {
  const refs = useRef([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const setAt = (index, chars) => {
    const next = digits.slice();
    [...chars].forEach((c, k) => {
      if (index + k < length) next[index + k] = c;
    });
    const joined = next.join("").slice(0, length);
    onChange?.(joined);
    const focusIndex = Math.min(index + chars.length, length - 1);
    refs.current[focusIndex]?.focus();
    if (next.slice(0, length).every(Boolean)) onComplete?.(joined);
  };

  return (
    <div className={`${styles.code} ${status === "error" ? styles.codeError : ""}`} role="group" aria-label={label}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          className={styles.codeBox}
          value={d}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={length}
          aria-label={`Digit ${i + 1} of ${length}`}
          autoFocus={autoFocus && i === 0}
          disabled={disabled}
          onChange={(e) => {
            const chars = e.target.value.replace(/\D/g, "");
            if (!chars) return;
            setAt(chars.length > 1 ? 0 : i, chars.length > 1 ? chars.slice(0, length) : chars.slice(-1));
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              e.preventDefault();
              const next = digits.slice();
              if (next[i]) next[i] = "";
              else if (i > 0) {
                next[i - 1] = "";
                refs.current[i - 1]?.focus();
              }
              onChange?.(next.join(""));
            } else if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
            else if (e.key === "ArrowRight" && i < length - 1) refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            const chars = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
            if (chars) {
              e.preventDefault();
              setAt(0, chars);
            }
          }}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  );
}
