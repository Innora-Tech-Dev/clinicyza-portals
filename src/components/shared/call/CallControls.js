"use client";

import Icon from "@/ui-components/icons/Icon";
import styles from "./call.module.css";

/** Round call controls with labels (Patient p.18). `items` = [{ key, icon, label, on?, danger?, disabled?, onClick }] */
export default function CallControls({ items }) {
  return (
    <div className={styles.controls} role="toolbar" aria-label="Call controls">
      {items.filter(Boolean).map((c) => (
        <button
          key={c.key}
          type="button"
          className={`${styles.control} ${c.danger ? styles.controlEnd : ""} ${c.active ? styles.controlActive : ""} ${c.off ? styles.controlOff : ""} ${c.mobileOnly ? styles.mobileOnly : ""}`}
          onClick={c.onClick}
          disabled={c.disabled}
          aria-pressed={c.active ?? undefined}
          title={c.title}
        >
          <span className={styles.controlIcon}>
            <Icon name={c.icon} size={22} />
          </span>
          <span className={styles.controlLabel}>{c.label}</span>
        </button>
      ))}
    </div>
  );
}
