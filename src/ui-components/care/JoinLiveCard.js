import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import Icon from "@/ui-components/icons/Icon";
import styles from "./care.module.css";

/** Navy "Live now · Dr. Bellini is ready for you · Join call" card (Patient p.2). */
export default function JoinLiveCard({ doctor, detail, startedAgo, onJoin }) {
  return (
    <article className={styles.liveCard}>
      <p className={styles.liveTop}>
        <span className={styles.livePill}>
          <span className={styles.liveDot} aria-hidden="true" />
          Live now
        </span>
        {startedAgo && <span>Started {startedAgo}</span>}
      </p>
      <div className={styles.liveWho}>
        <Avatar name={doctor} size="lg" />
        <span>
          <strong>{doctor.replace(/^Dr\.?\s+\S+\s+/, "Dr. ")} is ready for you</strong>
          <small>{detail}</small>
        </span>
      </div>
      <button type="button" className={styles.liveJoin} onClick={onJoin}>
        <Icon name="video" size={20} />
        Join call
      </button>
    </article>
  );
}
