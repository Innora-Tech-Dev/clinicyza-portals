"use client";

import styles from "./navigation.module.css";

/**
 * Underline tabs with optional counts (Admin p.1: "Overview · Appointments 14 · Payments").
 * items: [{ key, label, count? }]
 */
export default function Tabs({ items, value, onChange, ariaLabel = "Sections", className = "" }) {
  return (
    <div className={`${styles.tabs} ${className}`} role="tablist" aria-label={ariaLabel}>
      {items.map((tab) => {
        const active = tab.key === value;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            className={`${styles.tab} ${active ? styles.tabActive : ""}`}
            onClick={() => onChange?.(tab.key)}
            onKeyDown={(e) => {
              const i = items.findIndex((t) => t.key === value);
              if (e.key === "ArrowRight") onChange?.(items[(i + 1) % items.length].key);
              if (e.key === "ArrowLeft") onChange?.(items[(i - 1 + items.length) % items.length].key);
            }}
          >
            {tab.label}
            {tab.count != null && <span className={styles.tabCount}>{tab.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
