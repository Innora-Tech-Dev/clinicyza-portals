"use client";
/* eslint-disable @next/next/no-img-element -- photos and signatures are API uploads / blob: URLs, not static assets */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { App } from "antd";
import { AvailabilitySummary } from "@/components/shared/availability/WeeklyAvailability";
import { countryName } from "@/components/admin-portal/catalogue/catalogueOptions";
import { getProfile, getSignature, previewAvailability, uploadPhoto } from "@/services/doctor";
import Button from "@/ui-components/buttons/Button";
import Avatar from "@/ui-components/cards/Avatar";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Icon from "@/ui-components/icons/Icon";
import styles from "./profile.module.css";

const LEVELS = { native: "native", fluent: "fluent", professional: "professional", basic: "basic" };
const GENDER = { female: "Female", male: "Male", other: "Other" };
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "—");

/** Doctor › Account › My profile (Doctor p.34): how your profile looks, with a patient-view preview. */
export default function ProfileMain() {
  const { message } = App.useApp();
  const [p, setP] = useState(null);
  const [error, setError] = useState(null);
  const [signatureUrl, setSignatureUrl] = useState(null);
  const [next, setNext] = useState(undefined);
  const [uploading, setUploading] = useState(false);
  const photoInput = useRef(null);

  const load = useCallback(() => getProfile().then((x) => (setP(x), setError(null))).catch((e) => setError(e.message)), []);
  useEffect(() => {
    load();
    previewAvailability({ days: 14 })
      .then((d) => setNext(d.slots[0] ? { date: d.slots[0].date, time: d.slots[0].slots[0].time, timezone: d.timezone } : null))
      .catch(() => setNext(null));
  }, [load]);
  useEffect(() => {
    if (!p?.hasSignature) return undefined;
    let url;
    getSignature()
      .then((b) => {
        url = URL.createObjectURL(b);
        setSignatureUrl(url);
      })
      .catch(() => {});
    return () => url && URL.revokeObjectURL(url);
  }, [p?.hasSignature, p?.signatureUpdatedAt]);

  const changePhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const { photoUrl } = await uploadPhoto(file);
      setP((x) => ({ ...x, photoUrl }));
      message.success("Photo updated");
    } catch (x) {
      message.error(x.details?.[0]?.message ?? x.message);
    } finally {
      setUploading(false);
    }
  };

  if (error) return <ErrorState title="Couldn't load your profile" description={error} onRetry={load} />;
  if (!p) return <SkeletonLines lines={10} />;

  const fromPrice = p.services.filter((s) => s.active && s.fromPrice != null).reduce((m, s) => Math.min(m, s.fromPrice), Infinity);
  const nextLabel =
    next === undefined
      ? "…"
      : next
        ? `${next.date === new Date().toLocaleDateString("en-CA", { timeZone: next.timezone }) ? "Today" : new Date(`${next.date}T12:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" })} ${next.time}`
        : "No free times";

  return (
    <div className={styles.layout}>
      <div className={styles.main}>
        <section className={styles.hero}>
          <div className={styles.banner} />
          <div className={styles.heroBody}>
            <button type="button" className={styles.photoBtn} onClick={() => photoInput.current?.click()} aria-label="Change profile photo" disabled={uploading}>
              {p.photoUrl ? <img src={p.photoUrl} alt="" className={styles.photo} /> : <span className={styles.photoInitials}><Avatar name={p.name} size="xl" /></span>}
              <span className={styles.photoEdit}>
                <Icon name="camera" size={16} />
              </span>
            </button>
            <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={changePhoto} />
            <div className={styles.heroText}>
              <h1>
                {p.name}
                {p.status === "active" && <StatusBadge tone="success" icon="check" size="sm">Active</StatusBadge>}
                {p.verified ? <StatusBadge tone="violet" icon="verified" size="sm">Verified</StatusBadge> : <StatusBadge tone="warning" icon="alert" size="sm">Verification pending</StatusBadge>}
              </h1>
              <p>{[p.title || p.specialty, p.publicEmail || p.email, p.phone, [p.city, p.country].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}</p>
            </div>
            <Button size="sm" variant="secondary" href="/doctor/settings">
              Edit profile
            </Button>
          </div>
          <dl className={styles.stats}>
            <div>
              <dt>Experience</dt>
              <dd>{p.yearsExperience != null ? `${p.yearsExperience} years` : "—"}</dd>
            </div>
            <div>
              <dt>Registration no.</dt>
              <dd>{p.registrationNumber || "—"}</dd>
            </div>
            <div>
              <dt>Licence no.</dt>
              <dd>{p.licenseNumber || "—"}</dd>
            </div>
            <div>
              <dt>Licensing authority</dt>
              <dd>{p.licensingAuthority || "—"}</dd>
            </div>
            <div>
              <dt>Based in</dt>
              <dd>{[p.city, countryName(p.country)].filter(Boolean).join(", ") || "—"}</dd>
            </div>
          </dl>
        </section>

        <section className={styles.card}>
          <h2>Personal details</h2>
          <dl className={styles.fields}>
            <div><dt>Full name</dt><dd>{[p.firstName, p.lastName].filter(Boolean).join(" ") || p.name}</dd></div>
            <div><dt>Date of birth</dt><dd>{fmtDate(p.dateOfBirth)}</dd></div>
            <div><dt>Gender</dt><dd>{GENDER[p.gender] ?? "—"}</dd></div>
            <div><dt>Nationality</dt><dd>{p.nationality || "—"}</dd></div>
          </dl>
        </section>

        <section className={styles.card}>
          <h2>Professional details</h2>
          <dl className={styles.fields}>
            <div><dt>Specialty</dt><dd>{p.specialty || "—"}</dd></div>
            <div><dt>Sub-interests</dt><dd>{p.subInterests.join(", ") || "—"}</dd></div>
            <div><dt>Clinic</dt><dd>{p.clinicAddress || "—"}</dd></div>
            <div><dt>Consultation types</dt><dd>{p.consultationTypes.map((t) => ({ video: "Video", chat: "Chat", in_person: "In person" })[t]).join(" · ")}</dd></div>
            <div><dt>Licensed in</dt><dd>{p.licensedCountries.map(countryName).join(", ") || "—"}</dd></div>
            <div><dt>Services</dt><dd>{p.services.map((s) => s.name).join(", ") || "None yet — Clinicyza assigns them"}</dd></div>
          </dl>
        </section>

        <section className={styles.card}>
          <h2>Education</h2>
          {p.education.length ? (
            <div className={styles.chips}>
              {p.education.map((e, i) => (
                <span key={i} className={styles.chip}>{[e.title, e.institution, e.year].filter(Boolean).join(" · ")}</span>
              ))}
            </div>
          ) : (
            <p className={styles.empty}>Add your degrees and certificates in <Link href="/doctor/settings#professional">Settings</Link>.</p>
          )}
        </section>

        <section className={styles.card}>
          <h2>Languages</h2>
          {p.languages.length ? (
            <div className={styles.chips}>
              {p.languages.map((l) => (
                <span key={l.code} className={styles.chip}>{l.code} · {LEVELS[l.level]}</span>
              ))}
            </div>
          ) : (
            <p className={styles.empty}>No languages yet.</p>
          )}
        </section>

        <section className={styles.card}>
          <h2>Bio</h2>
          <p className={styles.bio}>{p.bio || <span className={styles.empty}>Tell patients about your experience and approach — it appears on your public profile.</span>}</p>
        </section>

        <section className={styles.card}>
          <div className={styles.cardHead}>
            <h2>Availability summary</h2>
            <Link href="/doctor/schedule">Edit schedule</Link>
          </div>
          <AvailabilitySummary weekly={p.availability?.weekly ?? []} />
        </section>

        <section className={`${styles.card} ${styles.signatureCard}`}>
          <div>
            <h2>Digital signature</h2>
            <p className={styles.empty}>{p.hasSignature ? `Uploaded ${fmtDate(p.signatureUpdatedAt)} · used on all documents` : "Needed for prescriptions and certificates"}</p>
          </div>
          <div className={styles.signatureBox}>{signatureUrl ? <img src={signatureUrl} alt="Your signature" /> : <span className={styles.empty}>No signature yet</span>}</div>
          <Button size="sm" variant="secondary" href="/doctor/settings#signature">
            {p.hasSignature ? "Replace" : "Add signature"}
          </Button>
        </section>
      </div>

      <aside className={styles.aside}>
        <p className={styles.eyebrow}>How patients see you</p>
        <div className={styles.preview}>
          <div className={styles.previewHead}>
            {p.photoUrl ? <img src={p.photoUrl} alt="" className={styles.previewPhoto} /> : <Avatar name={p.name} size="lg" />}
            <div>
              <strong>{p.name}</strong>
              <span>{[p.title || p.specialty, p.city].filter(Boolean).join(" · ")}</span>
              <span>{p.rating != null ? `★ ${p.rating} · ${p.reviewCount} reviews` : "New on Clinicyza"}</span>
            </div>
          </div>
          <div className={styles.chips}>
            {p.languages.map((l) => (
              <span key={l.code} className={styles.chipSmall}>{l.code}</span>
            ))}
            {p.yearsExperience != null && <span className={styles.chipSmall}>{p.yearsExperience} yrs</span>}
          </div>
          {p.bio && <p className={styles.previewBio}>{p.bio.length > 110 ? `${p.bio.slice(0, 110)}…` : p.bio}</p>}
          <p className={styles.nextRow}>
            <span>Next available</span>
            <strong className="tabular">{nextLabel}</strong>
          </p>
          <span className={styles.bookBtn} aria-hidden="true">
            {Number.isFinite(fromPrice) ? `Book from €${fromPrice % 100 ? (fromPrice / 100).toFixed(2) : fromPrice / 100}` : "Book a consultation"}
          </span>
          {!p.verified && <p className={styles.empty}>Patients can book you once Clinicyza has verified your licence.</p>}
        </div>
      </aside>
    </div>
  );
}
