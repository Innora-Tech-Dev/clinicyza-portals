import Link from "next/link";
import Icon from "@/ui-components/icons/Icon";
import styles from "./permission.module.css";

/** "You don't have access" screen (spec M2 "A permission-denied screen is required"). */
export default function PermissionDenied({ roleName, dashboardPath = "/admin/dashboard" }) {
  return (
    <section className={styles.card} role="alert" aria-labelledby="denied-title">
      <span className={styles.icon}>
        <Icon name="lock" size={28} />
      </span>
      <p className={styles.eyebrow}>403 · Permission needed</p>
      <h2 id="denied-title" className={styles.title}>
        This area is <span className={styles.accent}>off limits</span> for your role
      </h2>
      <p className={styles.text}>
        {roleName ? <>Your role, <strong>{roleName}</strong>, doesn&apos;t include this module.</> : "Your role doesn't include this module."}{" "}
        If you need it for your work, ask a Super admin to update your permissions in Admin users &amp; roles.
      </p>
      <Link href={dashboardPath} className={styles.back}>
        <Icon name="back" size={18} />
        Back to dashboard
      </Link>
    </section>
  );
}
