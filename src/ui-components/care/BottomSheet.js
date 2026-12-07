"use client";

import { useState } from "react";
import styles from "./care.module.css";

/**
 * Mobile bottom sheet (Patient p.2 "Your booking · Step 3 of 5 · €35 · Continue").
 * Collapsed it shows the summary row; tap the handle to expand `children`.
 */
export default function BottomSheet({ title, meta, summary, price, action, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={`${styles.sheet} ${open ? styles.sheetOpen : ""}`} aria-label={title}>
      <button type="button" className={styles.sheetHandle} onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Collapse" : "Expand"} />
      <p className={styles.sheetTop}>
        <strong>{title}</strong>
        {meta && <span>{meta}</span>}
      </p>
      {summary && <p className={styles.sheetSummary}>{summary}</p>}
      {open && children && <div className={styles.sheetBody}>{children}</div>}
      <div className={styles.sheetFoot}>
        {price && <strong className={`${styles.sheetPrice} tabular`}>{price}</strong>}
        {action}
      </div>
    </section>
  );
}
