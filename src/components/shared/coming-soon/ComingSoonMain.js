import Link from "next/link";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { MILESTONE_NAMES } from "@/constants/navigation";
import Icon from "@/ui-components/icons/Icon";
import styles from "./comingSoon.module.css";

/**
 * Placeholder for a page that's in the navigation but not built yet.
 * Replaced by the real screen when its milestone lands.
 */
export default function ComingSoonMain({ page, dashboardPath }) {
  return (
    <PermissionGate permission={page.permission}>
    <section className={styles.card} aria-labelledby="coming-soon-title">
      <span className={styles.icon}>
        <Icon name={page.icon ?? "layers"} size={28} />
      </span>
      <p className={styles.eyebrow}>Coming in milestone {page.milestone}</p>
      <h2 id="coming-soon-title" className={styles.title}>
        {page.label} <span className={styles.accent}>is on its way</span>
      </h2>
      <p className={styles.text}>
        This screen is part of <strong>{MILESTONE_NAMES[page.milestone]}</strong>. The navigation and layout are
        ready; the content arrives with that milestone.
      </p>
      <Link href={dashboardPath} className={styles.back}>
        <Icon name="back" size={18} />
        Back to dashboard
      </Link>
    </section>
    </PermissionGate>
  );
}
