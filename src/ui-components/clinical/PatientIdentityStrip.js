import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import Icon from "@/ui-components/icons/Icon";
import styles from "./clinical.module.css";

/**
 * Patient identity strip (Doctor p.1) — always visible on clinical screens.
 * patient: { name, age, sex, dob, city, country, nationalId, patientId, allergies: string[] }
 * compact: one-line pill for headers ("LC Laura Conti 34 F [Penicillin]").
 */
export default function PatientIdentityStrip({ patient, compact = false }) {
  const allergies = patient.allergies ?? [];
  if (compact) {
    return (
      <span className={styles.identityCompact}>
        <Avatar name={patient.name} size="sm" />
        <strong>{patient.name}</strong>
        <span className={styles.muted}>
          {patient.age} {patient.sex}
        </span>
        {allergies.length > 0 && (
          <span className={styles.allergyChipSm}>
            <span className="sr-only">Allergy: </span>
            {allergies.join(", ")}
          </span>
        )}
      </span>
    );
  }
  return (
    <div className={styles.identity}>
      <Avatar name={patient.name} size="lg" />
      <div className={styles.identityText}>
        <p className={styles.identityName}>{patient.name}</p>
        <p className={styles.muted}>
          {[`${patient.age} ${patient.sex}`, `DOB ${patient.dob}`, `${patient.city}, ${patient.country}`, patient.nationalId && `ID ${patient.nationalId}`]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      {allergies.length > 0 ? (
        <span className={styles.allergyChip}>
          <Icon name="alert" size={16} strokeWidth={2} />
          Allergies: {allergies.join(", ")}
        </span>
      ) : (
        <span className={styles.noAllergyChip}>
          <Icon name="check" size={16} strokeWidth={2} />
          No known allergies
        </span>
      )}
      {patient.patientId && <span className={styles.idChip}>Patient ID {patient.patientId}</span>}
    </div>
  );
}
