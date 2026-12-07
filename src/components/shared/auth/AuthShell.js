"use client";

import { usePathname } from "next/navigation";
import { EMERGENCY, ROUTES, SITE } from "@/constants/constants";
import { PORTALS } from "@/constants/portals";
import Icon from "@/ui-components/icons/Icon";
import Logo from "@/ui-components/logo/Logo";
import styles from "./authShell.module.css";

/**
 * Split screen used by every auth page (Admin p.5, Doctor p.5, Patient p.3):
 * navy brand panel for the portal in the URL + the form area.
 */
export default function AuthShell({ children }) {
  const pathname = usePathname();
  const portal = PORTALS[pathname.split("/")[1]] ?? PORTALS.patient;
  const brand = portal.auth.brand;

  return (
    <div className={styles.page} data-auth={portal.key} data-portal={portal.key}>
      <aside className={styles.brand}>
        <div className={styles.brandTop}>
          <Logo variant="white" href={ROUTES.website} />
        </div>
        <div className={styles.brandText}>
          <span className={styles.brandBadge}>
            <Icon name={portal.key === "admin" ? "shieldPlain" : portal.key === "doctor" ? "stetho" : "heart"} size={14} />
            {brand.badge}
          </span>
          <h2 className={styles.brandTitle}>
            {brand.title}
            <br />
            <span className={styles.brandAccent}>{brand.accent}</span>
          </h2>
          <p className={styles.tagline}>{brand.text}</p>
          {brand.features && (
            <ul className={styles.features}>
              {brand.features.map((f) => (
                <li key={f}>
                  <Icon name="check" size={14} strokeWidth={2.4} />
                  {f}
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className={styles.brandFoot}>
          {SITE.name} · {portal.key === "patient" ? EMERGENCY.line : "EU-hosted · GDPR · every action audited"}
        </p>
      </aside>
      <main className={styles.content}>
        <div className={styles.topRow}>
          <a href={ROUTES.website} className={styles.backToSite}>
            <Icon name="left" size={16} />
            Back to website
          </a>
        </div>
        <div className={styles.mobileLogo}>
          <Logo href={ROUTES.website} />
        </div>
        <div className={styles.card}>{children}</div>
      </main>
    </div>
  );
}
