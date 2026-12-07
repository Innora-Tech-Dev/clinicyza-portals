import Icon from "@/ui-components/icons/Icon";
import styles from "./care.module.css";

/** The five document types (Patient p.2) — icon + tint per type. */
export const DOCUMENT_TYPES = {
  prescription: { label: "Prescription", icon: "pill", tone: "lavender" },
  certificate: { label: "Medical certificate", icon: "doc", tone: "info" },
  sick_note: { label: "Sick note", icon: "calendar", tone: "warning" },
  referral: { label: "Referral letter", icon: "arrow", tone: "success" },
  lab: { label: "Lab result", icon: "flask", tone: "danger" },
};

/** Document card with View / Download (Patient p.2, p.29). doc: { type, title?, meta } */
export default function DocumentCard({ doc, onView, onDownload }) {
  const t = DOCUMENT_TYPES[doc.type] ?? DOCUMENT_TYPES.certificate;
  const title = doc.title ?? t.label;
  return (
    <article className={styles.docCard}>
      <span className={`${styles.docIcon} ${styles[`tint_${t.tone}`]}`}>
        <Icon name={t.icon} size={20} />
      </span>
      <span className={styles.docText}>
        <strong>{title}</strong>
        <small>{doc.meta}</small>
      </span>
      <button type="button" className={styles.roundBtn} onClick={onView} aria-label={`View ${title}`}>
        <Icon name="eye" size={18} />
      </button>
      <button type="button" className={styles.roundBtn} onClick={onDownload} aria-label={`Download ${title}`}>
        <Icon name="download" size={18} />
      </button>
    </article>
  );
}
