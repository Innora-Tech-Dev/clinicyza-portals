"use client";

import { Checkbox, Dropdown, Popover } from "antd";
import Icon from "@/ui-components/icons/Icon";
import styles from "./table.module.css";

/**
 * Filter bar (Admin p.1): search · filter buttons · date range · Clear all · Saved view · Columns.
 *   <FilterBar search={{ value, onChange, placeholder }} onClearAll={…} right={<SavedViews … />}>
 *     <FilterButton label="Status" options={…} value={…} onChange={…} />
 *   </FilterBar>
 */
export default function FilterBar({ search, children, onClearAll, right, className = "" }) {
  return (
    <div className={`${styles.filterBar} ${className}`}>
      {search && (
        <label className={styles.filterSearch}>
          <Icon name="search" size={18} />
          <span className="sr-only">Search</span>
          <input
            type="search"
            value={search.value}
            onChange={(e) => search.onChange(e.target.value)}
            placeholder={search.placeholder ?? "Search…"}
          />
        </label>
      )}
      {children}
      {onClearAll && (
        <button type="button" className={styles.clearAll} onClick={onClearAll}>
          Clear all
        </button>
      )}
      {right && <div className={styles.filterRight}>{right}</div>}
    </div>
  );
}

/** Filter chip-button with a checkbox list ("Status: Upcoming, Live (2)"). */
export function FilterButton({ label, options, value = [], onChange }) {
  const chosen = options.filter((o) => value.includes(o.value)).map((o) => o.label);
  const content = (
    <div className={styles.chooser}>
      {options.map((o) => (
        <Checkbox
          key={o.value}
          checked={value.includes(o.value)}
          onChange={(e) => onChange(e.target.checked ? [...value, o.value] : value.filter((v) => v !== o.value))}
        >
          {o.label}
        </Checkbox>
      ))}
    </div>
  );
  return (
    <Popover trigger="click" placement="bottomLeft" content={content} arrow={false}>
      <button type="button" className={`${styles.filterButton} ${chosen.length ? styles.filterButtonOn : ""}`}>
        <span className={styles.filterButtonText}>{chosen.length ? `${label}: ${chosen.join(", ")}` : label}</span>
        {chosen.length > 0 && <span className={styles.filterCount}>{chosen.length}</span>}
        <Icon name="down" size={14} />
      </button>
    </Popover>
  );
}

/** "Saved view: My clinic ▾" (Admin p.1). views: [{ key, name }] */
export function SavedViews({ views, current, onSelect, onSave }) {
  const menu = {
    items: [
      ...views.map((v) => ({ key: v.key, label: v.name })),
      ...(onSave ? [{ type: "divider" }, { key: "__save", label: "Save current view…" }] : []),
    ],
    selectable: true,
    selectedKeys: current ? [current] : [],
    onClick: ({ key }) => (key === "__save" ? onSave() : onSelect(key)),
  };
  const name = views.find((v) => v.key === current)?.name ?? "None";
  return (
    <Dropdown menu={menu} trigger={["click"]} placement="bottomRight">
      <button type="button" className={styles.toolButton}>
        <Icon name="filter" size={16} />
        Saved view: {name}
        <Icon name="down" size={14} />
      </button>
    </Dropdown>
  );
}
