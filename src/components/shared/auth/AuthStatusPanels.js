import Link from "next/link";
import { CONTACT } from "@/constants/constants";
import Button from "@/ui-components/buttons/Button";
import Icon from "@/ui-components/icons/Icon";
import { timeWithZone } from "./formatTime";
import styles from "./authForm.module.css";

/** "Account temporarily locked" (Admin p.6). */
export function LockedPanel({ portal, details, onBack }) {
  return (
    <div className={styles.form}>
      <span className={`${styles.stepIcon} ${styles.stepIconDanger}`}>
        <Icon name="lock" size={24} />
      </span>
      <h1 className={styles.title}>
        Account <span className={styles.accentDanger}>temporarily locked</span>
      </h1>
      <p className={styles.subtitle}>
        Too many failed attempts. For your security, sign-in is paused
        {details?.lockedUntil ? (
          <>
            {" "}until <strong>{timeWithZone(details.lockedUntil)}</strong>.
          </>
        ) : (
          "."
        )}
      </p>
      <dl className={styles.facts}>
        {details?.lastAttemptAt && (
          <div>
            <dt>Last attempt</dt>
            <dd>{timeWithZone(details.lastAttemptAt)}</dd>
          </div>
        )}
        <div>
          <dt>Unlocks automatically</dt>
          <dd>after {portal.lockMinutes ?? 30} minutes</dd>
        </div>
      </dl>
      <Button block variant="secondary" href={portal.forgotPasswordPath}>
        Reset password by email
      </Button>
      <p className={styles.footer}>
        Not you? <a href={`mailto:${CONTACT.supportEmail}?subject=Suspicious%20sign-in%20activity`}>Report suspicious activity</a>
        {" · "}
        <button type="button" className={styles.linkButton} onClick={onBack}>
          Back to sign in
        </button>
      </p>
    </div>
  );
}

/** "Your application is under review" (Doctor p.6 C). */
export function ApplicationPendingPanel({ onBack }) {
  const steps = [
    { label: "Application submitted", state: "done" },
    { label: "Identity and licence checks", state: "progress" },
    { label: "Approval and set-password email", state: "todo" },
    { label: "Portal access with two-step verification", state: "todo" },
  ];
  return (
    <div className={styles.form}>
      <span className={`${styles.stepIcon} ${styles.stepIconWarning}`}>
        <Icon name="clock" size={24} />
      </span>
      <h1 className={styles.title}>
        Your application is <span className={styles.accent}>under review</span>
      </h1>
      <p className={styles.subtitle}>
        Our clinical governance team verifies every doctor before they can see patients. This usually takes 2–3 working days. We&apos;ll email you a link to set your password once you&apos;re approved.
      </p>
      <ol className={styles.progressList}>
        {steps.map((s, i) => (
          <li key={s.label} className={styles[`progress_${s.state}`]}>
            <span className={styles.progressDot}>{s.state === "done" ? <Icon name="check" size={14} strokeWidth={3} /> : s.state === "progress" ? "…" : i + 1}</span>
            {s.label}
          </li>
        ))}
      </ol>
      <p className={styles.footer}>
        Questions? <a href={`mailto:${CONTACT.doctorsEmail}`}>{CONTACT.doctorsEmail}</a> ·{" "}
        <button type="button" className={styles.linkButton} onClick={onBack}>
          Back to sign in
        </button>
      </p>
    </div>
  );
}

/** Small back link used at the top of multi-step auth screens. */
export function BackLink({ onClick, href, children = "Back" }) {
  const content = (
    <>
      <Icon name="left" size={16} />
      {children}
    </>
  );
  return href ? (
    <Link href={href} className={styles.backLink}>{content}</Link>
  ) : (
    <button type="button" className={styles.backLink} onClick={onClick}>{content}</button>
  );
}
