import Icon from "@/ui-components/icons/Icon";
import Button from "@/ui-components/buttons/Button";
import styles from "./feedback.module.css";

/** Error with retry (Admin p.1 "Couldn't load payments · Error ref ERR-7731 · Retry", Patient p.9). */
export default function ErrorState({ title = "Something went wrong", description, errorRef, onRetry, retryLabel = "Retry" }) {
  return (
    <div className={styles.errorState} role="alert">
      <span className={styles.errorIcon}>
        <Icon name="circleAlert" size={22} />
      </span>
      <p className={styles.emptyTitle}>{title}</p>
      {(description || errorRef) && (
        <p className={styles.emptyDescription}>
          {description}
          {errorRef && ` Error ref ${errorRef}.`}
        </p>
      )}
      {onRetry && (
        <Button size="sm" iconLeft="retry" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
