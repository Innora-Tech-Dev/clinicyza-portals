import { shortAge } from "@/lib/format";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import { APPLICATION_STATUS } from "./status";
import styles from "./applications.module.css";

/** Left column: the review queue (Admin p.23). */
export default function ReviewQueue({ items, pending, selected, onSelect }) {
  return (
    <aside className={styles.queue} aria-label="Review queue">
      <header className={styles.queueHead}>
        <h3>Review queue</h3>
        {pending != null && <StatusBadge tone="warning" icon={null} size="sm">{pending} pending</StatusBadge>}
      </header>
      {!items ? (
        <div className={styles.pad}>
          <SkeletonLines lines={5} />
        </div>
      ) : (
        <ul className={styles.queueList}>
          {items.map((a) => {
            const s = APPLICATION_STATUS[a.status];
            return (
              <li key={a.id}>
                <button
                  type="button"
                  className={`${styles.queueItem} ${a.id === selected ? styles.queueActive : ""}`}
                  aria-current={a.id === selected}
                  onClick={() => onSelect(a.id)}
                >
                  <Avatar name={a.name} size="md" />
                  <span className={styles.queueText}>
                    <strong>{a.name}</strong>
                    <small>
                      {a.specialty} · {a.city}
                    </small>
                    <StatusBadge tone={s.tone} icon={null} size="sm">{s.label}</StatusBadge>
                  </span>
                  <span className={styles.queueAge}>{shortAge(a.submittedAt)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
