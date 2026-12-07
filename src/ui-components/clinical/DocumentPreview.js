import { SITE } from "@/constants/constants";
import Icon from "@/ui-components/icons/Icon";
import styles from "./clinical.module.css";

/**
 * A4 document preview frame (Doctor p.11-13): letterhead, doctor & patient blocks, body, signature,
 * verification QR. The generated PDF uses the same layout (clinical workspace milestone).
 */
export default function DocumentPreview({ type = "Prescription", number, doctor, patient, date, children, signature, verifyCode }) {
  return (
    <article className={styles.a4} aria-label={`${type} preview`}>
      <header className={styles.a4Head}>
        <span className={styles.a4Brand}>
          <span className={styles.a4Mark}>
            <Icon name="logo" size={16} strokeWidth={2} />
          </span>
          {SITE.name}
        </span>
        <span className={styles.a4Type}>
          {type}
          {number && <small>{number}</small>}
        </span>
      </header>
      <div className={styles.a4Parties}>
        {doctor && (
          <div>
            <p className={styles.a4Label}>Doctor</p>
            <p className={styles.a4Strong}>{doctor.name}</p>
            <p>{doctor.registration}</p>
          </div>
        )}
        {patient && (
          <div>
            <p className={styles.a4Label}>Patient</p>
            <p className={styles.a4Strong}>{patient.name}</p>
            <p>DOB {patient.dob}</p>
          </div>
        )}
        {date && (
          <div>
            <p className={styles.a4Label}>Date</p>
            <p className={styles.a4Strong}>{date}</p>
          </div>
        )}
      </div>
      <div className={styles.a4Body}>{children}</div>
      <footer className={styles.a4Foot}>
        <div className={styles.a4Signature}>
          {/* eslint-disable-next-line @next/next/no-img-element -- signature is a local data URL */}
          {signature ? <img src={signature} alt="Doctor signature" /> : <span className={styles.a4SignLine} />}
          <p>{doctor?.name}</p>
        </div>
        {verifyCode && (
          <div className={styles.a4Qr}>
            <span className={styles.a4QrBox} aria-hidden="true">
              <Icon name="scan" size={28} />
            </span>
            <p>Verify at clinicyza.com/verify/{verifyCode}</p>
          </div>
        )}
      </footer>
    </article>
  );
}
