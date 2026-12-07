"use client";

import { Checkbox, Popover } from "antd";
import Icon from "@/ui-components/icons/Icon";
import styles from "./table.module.css";

/** "Columns" button — show / hide table columns (Admin p.1). The first column can't be hidden. */
export default function ColumnChooser({ columns, hidden, onChange }) {
  const content = (
    <div className={styles.chooser}>
      <p className={styles.chooserTitle}>Show columns</p>
      {columns.map((c, i) => {
        const key = c.key ?? c.dataIndex;
        const locked = i === 0 || c.hideable === false;
        return (
          <Checkbox
            key={key}
            checked={!hidden.includes(key)}
            disabled={locked}
            onChange={(e) => onChange(e.target.checked ? hidden.filter((h) => h !== key) : [...hidden, key])}
          >
            {typeof c.title === "string" ? c.title : key}
          </Checkbox>
        );
      })}
    </div>
  );
  return (
    <Popover trigger="click" placement="bottomRight" content={content} arrow={false}>
      <button type="button" className={styles.toolButton}>
        <Icon name="columns" size={16} />
        Columns
      </button>
    </Popover>
  );
}
