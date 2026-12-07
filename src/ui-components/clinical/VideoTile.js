import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import Icon from "@/ui-components/icons/Icon";
import styles from "./clinical.module.css";

/**
 * Video call tile (Doctor p.1, p.17): remote tile, self picture-in-picture, live timer, connection bars,
 * and the call controls. The real Daily.co video stream arrives with the video milestone.
 */
export default function VideoTile({ remoteName, elapsed = "00:00", quality = 3, controls = true, onEnd }) {
  return (
    <div className={styles.video}>
      <div className={styles.videoStage}>
        <span className={styles.videoLive}>
          <span className={styles.liveDot} aria-hidden="true" />
          Live <span className="tabular">{elapsed}</span>
        </span>
        <span className={styles.videoSignal} aria-label={`Connection ${["poor", "fair", "good"][Math.min(quality, 3) - 1]}`}>
          {[1, 2, 3].map((b) => (
            <i key={b} className={b <= quality ? styles.barOn : ""} style={{ height: 4 + b * 4 }} />
          ))}
        </span>
        <Avatar name={remoteName} size="lg" className={styles.videoAvatar} />
        <span className={styles.videoName}>{remoteName}</span>
        <span className={styles.videoSelf}>You</span>
      </div>
      {controls && (
        <div className={styles.videoControls}>
          <button type="button" className={styles.videoBtn} aria-label="Mute microphone">
            <Icon name="mic" size={20} />
          </button>
          <button type="button" className={styles.videoBtn} aria-label="Turn camera off">
            <Icon name="video" size={20} />
          </button>
          <button type="button" className={styles.videoBtn} aria-label="Share screen">
            <Icon name="screenShare" size={20} />
          </button>
          <button type="button" className={`${styles.videoBtn} ${styles.videoEnd}`} aria-label="End call" onClick={onEnd}>
            <Icon name="phoneOff" size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
