"use client";

import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import Icon from "@/ui-components/icons/Icon";
import { AudioOut, VideoTrack } from "./MediaView";
import styles from "./call.module.css";

/**
 * Large remote tile + self picture-in-picture (Patient p.18, Doctor p.17). Observers appear as a small
 * "Clinicyza observer" chip for transparency. `placeholder` replaces the remote tile (e.g. "Waiting for patient").
 */
const initials = (name = "") =>
  name
    .replace(/^(Dr\.?|Clinicyza observer ·)\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

/** Large initials circle for people without video (Patient p.18 "MB"). */
export const BigInitials = ({ name, small = false }) => (
  <span className={`${styles.bigInitials} ${small ? styles.bigInitialsSm : ""}`} aria-hidden="true">
    {initials(name)}
  </span>
);

export default function CallStage({ state, me, other, placeholder, observing = false, frozen = false }) {
  const remotes = state.remotes ?? [];
  const main = remotes.find((r) => !r.observer && r.screen) ?? remotes.find((r) => !r.observer);
  const observers = remotes.filter((r) => r.observer);
  const local = state.local ?? {};

  return (
    <div className={`${styles.stage} ${frozen ? styles.stageFrozen : ""}`}>
      {remotes.map((r) => (
        <AudioOut key={`a-${r.id}`} track={r.audio} />
      ))}
      {placeholder ? (
        <div className={styles.placeholder}>{placeholder}</div>
      ) : main?.screen || main?.video ? (
        <VideoTrack track={main.screen ?? main.video} className={styles.remoteVideo} label={`${main.name}'s video`} />
      ) : (
        <div className={styles.remoteAvatar}>
          <span className={styles.bigInitials} aria-hidden="true">
            {initials(main?.name ?? other.name)}
          </span>
          {!main && <p className={styles.stageNote}>{other.statusLine}</p>}
        </div>
      )}
      {!placeholder && <span className={styles.nameChip}>{main?.name ?? other.name}{main && !main.audioOn ? " · muted" : ""}</span>}
      {observers.length > 0 && (
        <span className={styles.observerChip}>
          <Icon name="eye" size={14} /> Clinicyza observer is watching
        </span>
      )}
      {!observing && (
        <div className={styles.pip}>
          {local.screenOn && local.screen ? (
            <VideoTrack track={local.screen} className={styles.pipVideo} label="Your screen" />
          ) : local.video && local.videoOn ? (
            <VideoTrack track={local.video} mirror className={styles.pipVideo} label="Your camera" />
          ) : (
            <Avatar name={me.name} size="lg" />
          )}
          <span className={styles.pipLabel}>
            {local.screenOn ? "Sharing screen" : "You"}
            {!local.audioOn && <Icon name="micOff" size={12} />}
          </span>
        </div>
      )}
    </div>
  );
}
