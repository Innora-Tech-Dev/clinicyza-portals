import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import Icon from "@/ui-components/icons/Icon";
import styles from "./care.module.css";

/** Doctor choice card (Patient p.2, p.10) — "Seen before" first, languages, rating. */
export default function DoctorMiniCard({ doctor, selected, onSelect }) {
  return (
    <button type="button" className={`${styles.doctorCard} ${selected ? styles.doctorSelected : ""}`} aria-pressed={selected} onClick={onSelect}>
      <span className={styles.doctorTop}>
        <Avatar name={doctor.name} size="lg" />
        {doctor.seenBefore && <span className={styles.seenChip}>Seen before</span>}
      </span>
      <strong>{doctor.name}</strong>
      <small>
        {doctor.specialty} · {doctor.languages.join(", ")}
      </small>
      <span className={styles.rating}>
        <Icon name="star" size={16} className={styles.star} />
        <strong className="tabular">{doctor.rating}</strong>
        <small>({doctor.reviews})</small>
      </span>
    </button>
  );
}
