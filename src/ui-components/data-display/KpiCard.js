import Sparkline from "@/ui-components/charts/Sparkline";
import DeltaChip from "./DeltaChip";
import Skeleton from "./Skeleton";
import styles from "./dataDisplay.module.css";

/**
 * KPI card (Admin p.1 "REVENUE TODAY €18,420 ↗12.4% vs €16,388 yesterday" + sparkline).
 * @param {object}   delta        { value, unit, upIsGood }
 * @param {number[]} trend        sparkline points
 * @param {"warning"} highlight   amber card (e.g. "Walk-ins today", Admin p.4)
 */
export default function KpiCard({ label, value, delta, comparison, trend, loading = false, highlight, className = "" }) {
  return (
    <div className={`${styles.kpi} ${highlight ? styles[`kpi_${highlight}`] : ""} ${className}`} aria-busy={loading || undefined}>
      <div className={styles.kpiHead}>
        <span className={styles.kpiLabel}>{label}</span>
        {!loading && delta && <DeltaChip {...delta} />}
      </div>
      {loading ? (
        <div className={styles.kpiLoading}>
          <Skeleton width="45%" height={34} radius={10} />
          <Skeleton width="100%" height={20} radius={10} />
        </div>
      ) : (
        <>
          <div className={styles.kpiBody}>
            <span className={`${styles.kpiValue} tabular`}>{value}</span>
            {trend && <Sparkline data={trend} className={styles.kpiSpark} />}
          </div>
          {comparison && <span className={styles.kpiComparison}>{comparison}</span>}
        </>
      )}
    </div>
  );
}
