"use client";

import { useState } from "react";
import { App } from "antd";
import { appointmentFile } from "@/services/appointments";
import { saveBlob } from "@/lib/api";
import { DURATION_LABEL, euro, OUTCOME_LABEL, STATUS_BADGE, timelineItems, viewerZone, whenWithZone } from "@/lib/appointments";
import { fileSize } from "@/lib/format";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import Timeline from "@/ui-components/data-display/Timeline";
import Icon from "@/ui-components/icons/Icon";
import styles from "./appointments.module.css";

const METHOD = { none: "Not charged — online payment isn't switched on yet", no_charge: "No charge (created by Clinicyza)", revolut: "Card" };
const REFUND_STATUS = { not_charged: "nothing charged", succeeded: "refunded", pending: "pending", failed: "failed" };

/**
 * One appointment, as each portal sees it (Patient p.16-17, Doctor p.15 row detail, Admin p.12 drawer).
 * role: patient | doctor | admin. Actions are rendered by the caller (drawer footer).
 */
export default function AppointmentDetail({ role, appt, children }) {
  const { message } = App.useApp();
  const [opening, setOpening] = useState(null);
  const tz = role === "patient" ? appt.timezone : viewerZone();
  const badge = STATUS_BADGE[appt.status] ?? {};
  const intake = appt.intake;
  const other = role === "patient" ? appt.doctor : appt.patient;

  const openFile = async (f) => {
    setOpening(f.id);
    try {
      const blob = await appointmentFile(role, appt.id, f.id);
      if (f.contentType.startsWith("image/") || f.contentType === "application/pdf") window.open(URL.createObjectURL(blob), "_blank", "noopener");
      else saveBlob(blob, f.name);
    } catch (e) {
      message.error(e.message);
    } finally {
      setOpening(null);
    }
  };

  return (
    <div className={styles.detail}>
      <div className={styles.hero}>
        <Avatar name={other?.name ?? "?"} size="lg" />
        <div className={styles.heroText}>
          <strong>{other?.name ?? "Deleted account"}</strong>
          <small>
            {appt.service.name} · {whenWithZone(appt.startsAt, tz)} · {appt.durationMinutes} min
          </small>
          {role !== "patient" && appt.patient && (
            <small>
              {[appt.patient.age != null && `${appt.patient.age} y`, appt.patient.gender && appt.patient.gender[0].toUpperCase(), appt.patient.email].filter(Boolean).join(" · ")}
            </small>
          )}
          {role === "admin" && appt.doctor && <small>with {appt.doctor.name}</small>}
        </div>
        <StatusBadge status={badge.status}>{badge.label}</StatusBadge>
      </div>

      <div className={styles.chips}>
        {appt.status === "IN_SESSION" && appt.call?.admittedAt && !appt.call?.endedAt && (
          <StatusBadge tone="violet" size="sm" icon="video">
            In call since {new Date(appt.call.admittedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz })}
          </StatusBadge>
        )}
        {appt.call?.waiting && appt.status === "CONFIRMED" && (
          <StatusBadge tone="warning" size="sm" icon="clock">
            Patient in the waiting room
          </StatusBadge>
        )}
        <StatusBadge tone="lavender" size="sm" icon="video">Video</StatusBadge>
        {appt.language && <StatusBadge tone="outline" size="sm" icon={null}>{appt.language}</StatusBadge>}
        {appt.urgency !== "routine" && <StatusBadge tone="warning" size="sm" icon="clock">{appt.urgency === "urgent" ? "Urgent" : "Soon"}</StatusBadge>}
        {appt.source === "admin" && <StatusBadge tone="info" size="sm" icon={null}>Admin-created</StatusBadge>}
        {appt.outcome && <StatusBadge tone="success" size="sm" icon="check">{OUTCOME_LABEL[appt.outcome]}</StatusBadge>}
        <span className={styles.ref}>{appt.number}</span>
      </div>

      {children}

      {appt.cancellation && (
        <div className={`${styles.policy} ${styles.policyWarn}`}>
          <Icon name="alert" size={18} />
          <span>
            {appt.statusLabel}
            {appt.cancellation.reason ? ` — “${appt.cancellation.reason}”` : ""}
          </span>
        </div>
      )}

      <section>
        <h3 className={styles.sectionTitle}>Timeline</h3>
        <Timeline items={timelineItems(appt, { viewer: role, timeZone: tz })} />
      </section>

      {intake && (
        <section>
          <h3 className={styles.sectionTitle}>{role === "patient" ? "Reason you gave" : "Intake answers"}</h3>
          {intake.reason ? <p className={styles.quote}>“{intake.reason}”</p> : <p className={styles.muted}>No reason given.</p>}
          <dl className={styles.facts}>
            {intake.duration && (
              <div>
                <dt>How long</dt>
                <dd>{DURATION_LABEL[intake.duration] ?? intake.duration}</dd>
              </div>
            )}
            <div>
              <dt>Allergies</dt>
              <dd>{intake.allergies.length ? intake.allergies.map((a) => <StatusBadge key={a} tone="danger" size="sm" icon="alert">{a}</StatusBadge>) : "None reported"}</dd>
            </div>
            <div>
              <dt>Medications</dt>
              <dd>{intake.medications.length ? intake.medications.join(" · ") : "None reported"}</dd>
            </div>
            {intake.pharmacy && (
              <div>
                <dt>Pharmacy</dt>
                <dd>
                  {intake.pharmacy.name}
                  {intake.pharmacy.address && <small className={styles.block}>{intake.pharmacy.address}</small>}
                </dd>
              </div>
            )}
          </dl>
          {intake.files.length > 0 && (
            <ul className={styles.files}>
              {intake.files.map((f) => (
                <li key={f.id}>
                  <button type="button" onClick={() => openFile(f)} disabled={opening === f.id}>
                    <Icon name={f.contentType === "application/pdf" ? "doc" : "image"} size={18} />
                    <span>{f.name}</span>
                    <small>{fileSize(f.size)}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {role !== "doctor" && appt.paymentDetail && (
        <section>
          <h3 className={styles.sectionTitle}>Payment</h3>
          <dl className={styles.money}>
            <div>
              <dt>{appt.service.name}</dt>
              <dd className="tabular">{euro(appt.price.list)}</dd>
            </div>
            {appt.price.discount > 0 && (
              <div>
                <dt>{appt.noCharge ? "No-charge booking" : `Coupon ${appt.price.coupon ?? ""}`}</dt>
                <dd className="tabular">−{euro(appt.price.discount)}</dd>
              </div>
            )}
            <div className={styles.moneyTotal}>
              <dt>Total</dt>
              <dd className="tabular">{euro(appt.price.total)}</dd>
            </div>
          </dl>
          <p className={styles.muted}>
            {METHOD[appt.paymentDetail.method]}
            {role === "admin" && ` · ${appt.paymentDetail.number}`}
          </p>
          {appt.refunds?.map((r) => (
            <p key={r.id} className={styles.refundLine}>
              <Icon name="undo" size={16} /> Refund {euro(r.amount)} · {REFUND_STATUS[r.status] ?? r.status} · {r.kind === "automatic" ? "automatic" : "manual"}
            </p>
          ))}
        </section>
      )}

      {role !== "patient" && appt.earning && (
        <section>
          <h3 className={styles.sectionTitle}>Doctor earning</h3>
          <p className={styles.muted}>
            {euro(appt.earning.gross)} list price · {appt.earning.percent}% platform ({euro(appt.earning.commission)}) · doctor {euro(appt.earning.net)} · {appt.earning.status.toLowerCase()}
          </p>
        </section>
      )}

      {appt.review && (
        <section>
          <h3 className={styles.sectionTitle}>Review</h3>
          <p className={styles.stars} aria-label={`${appt.review.rating} of 5`}>
            {"★".repeat(appt.review.rating)}
            <span>{"★".repeat(5 - appt.review.rating)}</span>
          </p>
          {appt.review.comment && <p className={styles.quote}>“{appt.review.comment}”</p>}
        </section>
      )}
    </div>
  );
}
