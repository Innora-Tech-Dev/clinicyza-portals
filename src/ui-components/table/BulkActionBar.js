import styles from "./table.module.css";

/** Navy bar shown while rows are selected (Admin p.1 "2 selected · Reschedule · Send reminder · Export · Cancel"). */
export default function BulkActionBar({ count, actions, selectedKeys, onClear }) {
  return (
    <div className={styles.bulkBar} role="region" aria-label="Bulk actions">
      <span className={styles.bulkCount}>{count} selected</span>
      <span className={styles.bulkDivider} aria-hidden="true">·</span>
      {actions.map((a) => (
        <button
          key={a.label}
          type="button"
          className={`${styles.bulkAction} ${a.danger ? styles.bulkDanger : ""}`}
          onClick={() => a.onClick(selectedKeys)}
        >
          {a.label}
        </button>
      ))}
      {onClear && (
        <button type="button" className={styles.bulkClear} onClick={onClear}>
          Clear selection
        </button>
      )}
    </div>
  );
}
