import styles from "./dataDisplay.module.css";

/** Loading placeholder: lines or a block (Admin p.1 "KPI card · loading", Patient p.9). */
export default function Skeleton({ width = "100%", height = 14, radius = 8, className = "" }) {
  return <span className={`${styles.skeleton} ${className}`} style={{ width, height, borderRadius: radius }} aria-hidden="true" />;
}

export function SkeletonLines({ lines = 3 }) {
  return (
    <span className={styles.skeletonLines} role="status" aria-label="Loading">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? "60%" : "100%"} />
      ))}
    </span>
  );
}
