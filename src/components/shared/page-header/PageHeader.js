import styles from "./pageHeader.module.css";

/** Page title + one-line description + actions on the right (Admin p.24 "Active sessions"). */
export default function PageHeader({ title, description, actions }) {
  return (
    <header className={styles.head}>
      <div>
        <h2 className={styles.title}>{title}</h2>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}
