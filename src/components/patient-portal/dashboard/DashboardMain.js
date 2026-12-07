"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useNow } from "@/components/shared/call/useEngine";
import PdfViewer from "@/components/shared/documents/PdfViewer";
import { dayOnly, timeOnly } from "@/lib/appointments";
import { DOC_TYPES } from "@/lib/documents";
import { patientHome } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Icon from "@/ui-components/icons/Icon";
import styles from "../hub/hub.module.css";

const MISSING = { phone: "phone number", dateOfBirth: "date of birth", address: "address", allergies: "allergies", medications: "medications", pharmacy: "preferred pharmacy", emergencyContact: "emergency contact" };

/** Patient home (Patient p.5-8): new-user onboarding or the active home. */
export default function DashboardMain() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [viewing, setViewing] = useState(null);
  const now = useNow(1000);
  useEffect(() => {
    patientHome().then(setData).catch((e) => setError(e.message));
  }, []);
  if (error) return <ErrorState title="Couldn't load your home" description={error} />;
  if (!data) return <SkeletonLines lines={8} />;
  const first = data.user.name.split(" ")[0];
  const n = data.next;
  const left = n ? new Date(n.startsAt) - now : 0;
  const joinable = n && left < 10 * 60000;
  const p = data.profile.percent;

  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="home-hi">
        <h1 id="home-hi">Hello, {first}</h1>
        {n ? (
          <>
            <p>
              Your next consultation: {n.service.name} with {n.doctor?.name} · {dayOnly(n.startsAt)} at {timeOnly(n.startsAt)}
            </p>
            <div className={styles.heroRow}>
              <span className={`${styles.countdown} tabular`}>{left > 0 ? countdown(left) : "Starting now"}</span>
              <div className={styles.heroActions}>
                <Button href={`/patient/call/${n.id}`} variant="secondary" iconLeft="video">
                  {joinable ? "Join now" : "Prepare for your call"}
                </Button>
                <Button variant="secondary" href="/patient/appointments">
                  Reschedule or cancel
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className={styles.heroRow}>
            <p>{data.newUser ? "Welcome to Clinicyza. Three steps to get started below." : "No consultation booked right now."}</p>
            <Button href="/patient/book" variant="secondary" iconLeft="plus">
              Book a consultation
            </Button>
          </div>
        )}
      </section>

      {data.newUser && (
        <section className={styles.card} aria-labelledby="onboard">
          <div className={styles.cardHead}>
            <h2 id="onboard" className={styles.cardTitle}>
              Get started
            </h2>
          </div>
          <div className={styles.steps}>
            {[
              ["profile", "Complete your profile", "Phone, date of birth and address.", "/patient/profile"],
              ["health", "Add allergies & medications", "So every prescription is checked for you.", "/patient/profile#health"],
              ["booked", "Book your first consultation", "Video GP from €35, usually today.", "/patient/book"],
            ].map(([k, t, d, href], i) => (
              <div key={k} className={`${styles.step} ${data.onboarding[k] ? styles.stepDone : ""}`}>
                <span className={styles.chip}>{data.onboarding[k] ? "✓ Done" : `Step ${i + 1}`}</span>
                <strong>{t}</strong>
                <small className={styles.muted}>{d}</small>
                {!data.onboarding[k] && (
                  <Button size="sm" variant="secondary" href={href}>
                    Start
                  </Button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <div className={styles.stats}>
        <Stat value={data.stats.upcoming} label="Upcoming consultations" />
        <Stat value={data.stats.completed} label="Completed visits" />
        <Stat value={data.stats.activeMedications} label="Active medications" />
        <Stat value={data.stats.documents} label="Documents" />
      </div>

      <div className={styles.grid2}>
        <section className={styles.card} aria-labelledby="meds">
          <div className={styles.cardHead}>
            <h2 id="meds" className={styles.cardTitle}>
              Active medications
            </h2>
            <Link href="/patient/prescriptions">All prescriptions</Link>
          </div>
          {data.medications.length ? (
            <ul className={styles.list}>
              {data.medications.map((m) => (
                <li key={`${m.prescription}-${m.name}`} className={styles.row}>
                  <Icon name="pill" size={20} />
                  <span className={styles.grow}>
                    <strong>{m.name}</strong>
                    <small>{m.dose}</small>
                  </span>
                  <span className={`${styles.chip} ${m.refillDue ? styles.chipWarn : ""}`}>{m.refillDue ? `Refill due ${dayOnly(m.endsAt)}` : `Until ${dayOnly(m.endsAt)}`}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.muted}>No active medications from Clinicyza doctors.</p>
          )}
          {data.medications.some((m) => m.refillDue) && (
            <div className={styles.actions}>
              <Button size="sm" href="/patient/repeat-prescriptions">
                Request a repeat
              </Button>
            </div>
          )}
        </section>

        <section className={styles.card} aria-labelledby="docs">
          <div className={styles.cardHead}>
            <h2 id="docs" className={styles.cardTitle}>
              Recent documents
            </h2>
            <Link href="/patient/documents">My documents</Link>
          </div>
          {data.documents.length ? (
            <ul className={styles.list}>
              {data.documents.map((d) => (
                <li key={d.id} className={styles.row}>
                  <Icon name={DOC_TYPES[d.type]?.icon ?? "doc"} size={20} />
                  <span className={styles.grow}>
                    <strong>{DOC_TYPES[d.type]?.label}</strong>
                    <small>
                      {d.doctor} · {dayOnly(d.sentAt)}
                    </small>
                  </span>
                  {d.status === "sent" && <span className={styles.chip}>New</span>}
                  <Button size="sm" variant="secondary" onClick={() => setViewing({ ...d, typeLabel: DOC_TYPES[d.type]?.label })}>
                    Open
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.muted}>Prescriptions, certificates and summaries appear here.</p>
          )}
        </section>
      </div>

      <div className={styles.grid2}>
        <section className={styles.card} aria-labelledby="profile">
          <div className={styles.ringRow}>
            <span className={styles.ring} style={{ background: `conic-gradient(var(--color-violet) ${p * 3.6}deg, var(--color-lavender-100) 0)` }}>
              <span style={{ background: "#fff", borderRadius: "50%", width: 64, height: 64, display: "grid", placeItems: "center" }}>{p}%</span>
            </span>
            <div>
              <h2 id="profile" className={styles.cardTitle}>
                Profile {p === 100 ? "complete" : "completeness"}
              </h2>
              <p className={styles.muted}>{p === 100 ? "Thanks — doctors have everything they need." : `Add your ${data.profile.missing.map((k) => MISSING[k]).slice(0, 3).join(", ")}.`}</p>
              {p < 100 && (
                <Button size="sm" variant="secondary" href="/patient/profile">
                  Complete profile
                </Button>
              )}
            </div>
          </div>
        </section>
        <section className={styles.card} aria-labelledby="quick">
          <h2 id="quick" className={styles.cardTitle}>
            Quick actions
          </h2>
          <div className={styles.actions} style={{ justifyContent: "flex-start" }}>
            <Button size="sm" href="/patient/book" iconLeft="plus">
              Book a consultation
            </Button>
            <Button size="sm" variant="secondary" href="/patient/repeat-prescriptions" iconLeft="repeat">
              Repeat prescription
            </Button>
            <Button size="sm" variant="secondary" href="/patient/records" iconLeft="folder">
              Medical records
            </Button>
            <Button size="sm" variant="secondary" href="/patient/help" iconLeft="help">
              Help
            </Button>
          </div>
        </section>
      </div>
      <PdfViewer role="patient" doc={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}

function Stat({ value, label }) {
  return (
    <div className={styles.stat}>
      <strong className="tabular">{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function countdown(ms) {
  const m = Math.floor(ms / 60000);
  if (m >= 1440) return `in ${Math.floor(m / 1440)} d ${Math.floor((m % 1440) / 60)} h`;
  if (m >= 60) return `in ${Math.floor(m / 60)} h ${m % 60} min`;
  return `in ${m}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
}
