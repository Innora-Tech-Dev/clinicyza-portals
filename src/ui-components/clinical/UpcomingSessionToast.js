import Icon from "@/ui-components/icons/Icon";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import styles from "./clinical.module.css";

/** "Starts in 04:52" card shown to the doctor 5 minutes before a consultation (Doctor p.4). */
export default function UpcomingSessionToast({ patient, detail, startsIn, allergies = [], onOpen, onJoin }) {
  return (
    <div className={styles.sessionToast} role="status">
      <div className={styles.sessionTop}>
        <Avatar name={patient} />
        <span className={styles.apptWho}>
          <strong>{patient}</strong>
          <small>{detail}</small>
        </span>
        <span className={styles.startsIn}>
          <small>Starts in</small>
          <strong className="tabular">{startsIn}</strong>
        </span>
      </div>
      {allergies.length > 0 && (
        <p className={styles.sessionAllergy}>
          <Icon name="alert" size={16} strokeWidth={2} />
          Allergies: {allergies.join(", ")}
        </p>
      )}
      <div className={styles.sessionActions}>
        <button type="button" className={styles.sessionSoft} onClick={onOpen}>Open consultation</button>
        <button type="button" className={styles.sessionPrimary} onClick={onJoin}>Join call</button>
      </div>
    </div>
  );
}
