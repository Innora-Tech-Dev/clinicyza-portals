"use client";

import { Select } from "antd";
import StatusBadge, { STATUS_PRESETS } from "@/ui-components/data-display/StatusBadge";
import styles from "./table.module.css";

/**
 * Status you can change in place, inside a table row (spec M1 "inline status dropdown").
 * statuses: preset keys, e.g. ["upcoming", "in_session", "completed", "no_show"]
 */
export default function InlineStatusSelect({ value, statuses, onChange, disabled, ariaLabel = "Status" }) {
  return (
    <Select
      className={styles.inlineStatus}
      variant="borderless"
      value={value}
      onChange={onChange}
      disabled={disabled}
      aria-label={ariaLabel}
      popupMatchSelectWidth={false}
      options={statuses.map((s) => ({ value: s, label: <StatusBadge status={s} size="sm" />, title: STATUS_PRESETS[s]?.label }))}
    />
  );
}
