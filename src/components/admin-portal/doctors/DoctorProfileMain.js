"use client";
/* eslint-disable @next/next/no-img-element -- photos and signatures are API uploads / blob: URLs, not static assets */

import { useCallback, useEffect, useState } from "react";
import { App, DatePicker, Input } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { AvailabilitySummary, WeeklyGrid, hoursLabel } from "@/components/shared/availability/WeeklyAvailability";
import { usePortal } from "@/components/shared/portal-shell/PortalContext";
import { timeAgo } from "@/lib/format";
import { getDoctor, getDoctorAvailability, getDoctorSignature, listServices, setDoctorServices, setDoctorStatus, updateDoctor } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import Avatar from "@/ui-components/cards/Avatar";
import KpiCard from "@/ui-components/data-display/KpiCard";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ConfirmModal from "@/ui-components/feedback/ConfirmModal";
import Drawer from "@/ui-components/feedback/Drawer";
import ErrorState from "@/ui-components/feedback/ErrorState";
import MultiSelectField from "@/ui-components/inputs/MultiSelectField";
import SelectField from "@/ui-components/inputs/SelectField";
import Tabs from "@/ui-components/navigation/Tabs";
import { COUNTRY_NAMES, SPECIALTIES, TIME_ZONES, countryName, zoneAbbr } from "../catalogue/catalogueOptions";
import { DoctorStatusBadge } from "./doctorStatus";
import styles from "./doctors.module.css";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "availability", label: "Availability" },
  { key: "services", label: "Services" },
  { key: "consultations", label: "Consultations" },
  { key: "prescriptions", label: "Prescriptions" },
  { key: "earnings", label: "Earnings" },
  { key: "chats", label: "Chats" },
  { key: "activity", label: "Activity log" },
];
const LATER = { consultations: 6, prescriptions: 8, earnings: 12, chats: 10 };
const ACTION_LABELS = {
  "doctor.profile_updated": "Updated their profile",
  "doctor.profile_updated_by_admin": "Profile edited by admin",
  "doctor.verified": "Licence verified",
  "doctor.verification_removed": "Verification removed",
  "doctor.suspended": "Suspended",
  "doctor.reactivated": "Reactivated",
  "doctor.photo_updated": "Changed profile photo",
  "doctor.signature_updated": "Uploaded a new signature",
  "doctor.services_changed": "Services changed",
  "availability.updated": "Changed availability",
  "auth.login.success": "Signed in",
  "auth.password.changed": "Changed password",
  "auth.password.set": "Set password",
  "session.revoked_by_user": "Signed out a device",
  "session.force_logout": "Force logged out",
};
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");

/** Admin › Doctors › doctor profile (Admin p.50). */
export default function DoctorProfileMain({ id }) {
  return (
    <PermissionGate permission="doctors">
      <DoctorProfile id={id} />
    </PermissionGate>
  );
}

function DoctorProfile({ id }) {
  const { message } = App.useApp();
  const { user } = usePortal();
  const [doctor, setDoctor] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("overview");
  const [editing, setEditing] = useState(false);
  const [suspend, setSuspend] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(null);
  const [signatureUrl, setSignatureUrl] = useState(null);
  const [now, setNow] = useState(0); // set when data loads (render must stay pure)

  const load = useCallback(() => getDoctor(id).then((d) => (setDoctor(d), setNow(Date.now()), setError(null))).catch((e) => setError(e.status === 404 ? "This doctor doesn't exist." : e.message)), [id]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (!doctor?.hasSignature) return undefined;
    let url;
    getDoctorSignature(id)
      .then((blob) => {
        url = URL.createObjectURL(blob);
        setSignatureUrl(url);
      })
      .catch(() => {});
    return () => url && URL.revokeObjectURL(url);
  }, [id, doctor?.hasSignature, doctor?.signatureUpdatedAt]);

  const act = async (key, fn, ok) => {
    setBusy(key);
    try {
      setDoctor(await fn());
      message.success(ok);
      return true;
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
      return false;
    } finally {
      setBusy(null);
    }
  };

  if (error) return <ErrorState title="Couldn't open this doctor" description={error} onRetry={load} />;
  if (!doctor) return <SkeletonLines lines={8} />;

  const canCatalogue = user?.permissions?.includes("catalogue");
  const a = doctor.availability;
  const licence = [doctor.licensingAuthority, doctor.licenseNumber].filter(Boolean).join(" ");

  return (
    <>
      <p style={{ margin: "0 0 12px" }}>
        <Link href="/admin/doctors/all">← All doctors</Link>
      </p>
      <section className={styles.profileHead}>
        <div className={styles.profileTop}>
          {doctor.photoUrl ? <img src={doctor.photoUrl} alt="" className={styles.photo} style={{ width: 80, height: 80 }} /> : <Avatar name={doctor.name} size="xl" />}
          <div>
            <h1>
              {doctor.name}
              <DoctorStatusBadge status={doctor.status} size="md" />
              {doctor.verified && (
                <StatusBadge tone="success" icon="verified">
                  Licence verified{licence ? ` · ${licence}` : ""}
                </StatusBadge>
              )}
            </h1>
            <p className={styles.meta}>
              {[doctor.doctorNumber, doctor.specialty || "Specialty not set", [doctor.city, countryName(doctor.country)].filter(Boolean).join(", "), doctor.languages.map((l) => l.code).join(", "), doctor.rating != null ? `★ ${doctor.rating} (${doctor.reviewCount} reviews)` : null, `joined ${new Date(doctor.joinedAt).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}`]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <div className={styles.actions}>
            {!doctor.verified && doctor.isActive && (
              <Button size="sm" loading={busy === "verify"} onClick={() => act("verify", () => updateDoctor(id, { verify: true }), "Licence marked as verified — the doctor can now be booked")}>
                Mark licence verified
              </Button>
            )}
            <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
              Edit profile
            </Button>
            {doctor.isActive ? (
              <Button size="sm" variant="secondary" className={styles.error} style={{ margin: 0 }} onClick={() => setSuspend(true)}>
                Suspend
              </Button>
            ) : (
              <Button size="sm" variant="secondary" loading={busy === "status"} onClick={() => act("status", () => setDoctorStatus(id, true), "Doctor reactivated")}>
                Reactivate
              </Button>
            )}
          </div>
        </div>
        <Tabs items={TABS} value={tab} onChange={setTab} className={styles.tabs} ariaLabel="Doctor profile sections" />
      </section>

      {tab === "overview" && (
        <>
          <div className={styles.kpis}>
            <KpiCard label="Consultations · 30d" value="—" comparison="Live from milestone 6" />
            <KpiCard label="Prescriptions · 30d" value="—" comparison="Live from milestone 8" />
            <KpiCard label="Earnings · this month" value="—" comparison="Live from milestone 12" />
            <KpiCard label="Chat reply time" value="—" comparison="Live from milestone 10" />
          </div>
          <div className={styles.twoCol}>
            <div>
              <section className={styles.panel}>
                <h2>Weekly availability</h2>
                {a?.weekly?.length ? (
                  <>
                    <WeeklyGrid weekly={a.weekly} />
                    <p className={styles.panelFoot}>
                      {hoursLabel(a.weeklyMinutes)} · {a.timezone} ({zoneAbbr(a.timezone)}) · {a.slotMinutes}-min slots · buffer {a.bufferMinutes} min · max {a.dailyCap || "∞"} per day
                    </p>
                  </>
                ) : (
                  <p className={styles.hint}>No weekly hours yet — the doctor sets them in Schedule & availability. Until then they can&apos;t be booked.</p>
                )}
              </section>
              <ActivityPanel doctor={doctor} />
            </div>
            <section className={styles.panel}>
              <h2>Signature & credentials</h2>
              <div className={styles.signatureBox}>{signatureUrl ? <img src={signatureUrl} alt={`Signature of ${doctor.name}`} /> : <span className={styles.hint}>No signature on file</span>}</div>
              <dl className={styles.dl}>
                <div>
                  <dt>Medical licence</dt>
                  <dd>{doctor.licenseValidUntil ? <StatusBadge tone={new Date(doctor.licenseValidUntil) > now ? "success" : "danger"} size="sm">Valid to {new Date(doctor.licenseValidUntil).getFullYear()}</StatusBadge> : doctor.licenseNumber || "—"}</dd>
                </div>
                <div>
                  <dt>Registration</dt>
                  <dd>{doctor.registrationNumber || "—"}</dd>
                </div>
                <div>
                  <dt>Indemnity insurance</dt>
                  <dd>{doctor.indemnityRenewsAt ? <StatusBadge tone={new Date(doctor.indemnityRenewsAt) - now < 30 * 86400000 ? "warning" : "success"} size="sm">Renews {fmtDate(doctor.indemnityRenewsAt)}</StatusBadge> : "—"}</dd>
                </div>
                <div>
                  <dt>Licensed countries</dt>
                  <dd>{doctor.licensedCountries.map(countryName).join(", ") || "—"}</dd>
                </div>
                <div>
                  <dt>2FA</dt>
                  <dd>{doctor.twoFactorEnabled ? "On" : "Not set up yet"}</dd>
                </div>
                <div>
                  <dt>Profile complete</dt>
                  <dd className="tabular">{doctor.completeness.percent}%</dd>
                </div>
                <div>
                  <dt>Payout</dt>
                  <dd className={styles.hint}>Bank details arrive with payouts (M12)</dd>
                </div>
              </dl>
            </section>
          </div>
        </>
      )}

      {tab === "availability" && <AvailabilityTab id={id} />}
      {tab === "services" && <ServicesTab doctor={doctor} canEdit={canCatalogue} onSaved={(services) => setDoctor((d) => ({ ...d, services }))} />}
      {tab === "activity" && <ActivityPanel doctor={doctor} />}
      {LATER[tab] && (
        <section className={styles.panel}>
          <h2>{TABS.find((t) => t.key === tab).label}</h2>
          <p className={styles.hint}>This view is built in milestone {LATER[tab]}.</p>
        </section>
      )}

      {editing && <EditDrawer doctor={doctor} onClose={() => setEditing(false)} onSaved={(d) => { setDoctor(d); setEditing(false); message.success("Profile saved"); }} />}

      <ConfirmModal
        open={suspend}
        title={`Suspend ${doctor.name}?`}
        destructive
        confirmWord="SUSPEND"
        confirmText="Suspend doctor"
        loading={busy === "status"}
        onCancel={() => setSuspend(false)}
        onConfirm={() =>
          reason.trim()
            ? act("status", () => setDoctorStatus(id, false, reason.trim()), "Doctor suspended — signed out everywhere").then((ok) => ok && (setSuspend(false), setReason("")))
            : message.error("Add a reason first")
        }
      >
        They are signed out on every device at once and can&apos;t be booked. Existing appointments stay — reassign them in Appointments.
        <label className={styles.label} htmlFor="suspend-reason">Reason (kept in the audit log)</label>
        <Input.TextArea id="suspend-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} autoSize={{ minRows: 2 }} />
      </ConfirmModal>
    </>
  );
}

function ActivityPanel({ doctor }) {
  return (
    <section className={styles.panel}>
      <h2>Activity log</h2>
      {doctor.activity.length ? (
        <ul className={styles.activity}>
          {doctor.activity.map((a) => (
            <li key={a.id}>
              <span className={styles.dot} aria-hidden="true" />
              <span>
                {ACTION_LABELS[a.action] ?? a.action}
                {!a.byDoctor && a.actorName ? <span className={styles.hint}> · by {a.actorName}</span> : null}
              </span>
              <time dateTime={a.at}>{timeAgo(a.at)}</time>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.hint}>Nothing yet.</p>
      )}
    </section>
  );
}

function AvailabilityTab({ id }) {
  const [timezone, setTimezone] = useState(null);
  const [state, setState] = useState({ key: null, data: null, error: null });
  const key = `${id}:${timezone ?? ""}`;
  useEffect(() => {
    let cancelled = false;
    getDoctorAvailability(id, { timezone: timezone ?? undefined, days: 7 })
      .then((data) => !cancelled && setState({ key, data, error: null }))
      .catch((e) => !cancelled && setState({ key, data: null, error: e.message }));
    return () => {
      cancelled = true;
    };
  }, [id, timezone, key]);

  if (state.error) return <ErrorState title="Couldn't load availability" description={state.error} />;
  if (!state.data) return <SkeletonLines lines={6} />;
  const { availability: a, preview } = state.data;
  return (
    <div className={styles.twoCol}>
      <div>
        <section className={styles.panel}>
          <h2>Weekly hours</h2>
          <AvailabilitySummary weekly={a.weekly} />
          <p className={styles.panelFoot}>
            {hoursLabel(a.weeklyMinutes)} · {a.timezone} · {a.slotMinutes}-min slots · buffer {a.bufferMinutes} min · max {a.dailyCap || "∞"} per day
          </p>
        </section>
        <section className={styles.panel}>
          <h2>Free slots · next 7 days</h2>
          <div className={styles.pair} style={{ marginBottom: 12 }}>
            <SelectField aria-label="Show times in" value={preview.timezone} onChange={setTimezone} options={TIME_ZONES.some((z) => z.value === preview.timezone) ? TIME_ZONES : [{ value: preview.timezone, label: preview.timezone }, ...TIME_ZONES]} showSearch />
          </div>
          {preview.slots.length ? (
            <div className={styles.slotDays}>
              {preview.slots.map((d) => (
                <div key={d.date} className={styles.slotDay}>
                  <strong>{new Date(`${d.date}T12:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" })}</strong>
                  <span className={`${styles.slotTimes} tabular`}>
                    {d.slots.map((s) => (
                      <span key={s.start}>{s.time}</span>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className={styles.hint}>No free slots in the next 7 days.</p>
          )}
          <p className={styles.panelFoot}>Shown in {preview.timezone}. Slots use the doctor&apos;s slot length; each service may be longer.</p>
        </section>
      </div>
      <section className={styles.panel}>
        <h2>Days off</h2>
        {a.exceptions.length ? (
          <ul className={styles.activity}>
            {a.exceptions.map((e) => (
              <li key={e.id ?? e.from}>
                <span className={styles.dot} aria-hidden="true" />
                <span>
                  <strong>{e.from === e.to ? fmtDate(e.from) : `${fmtDate(e.from)} – ${fmtDate(e.to)}`}</strong>
                  {e.note ? <span className={styles.hint}> · {e.note}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.hint}>No days off planned.</p>
        )}
      </section>
    </div>
  );
}

function ServicesTab({ doctor, canEdit, onSaved }) {
  const { message } = App.useApp();
  const [all, setAll] = useState(null);
  const [value, setValue] = useState(doctor.services.map((s) => s.id));
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!canEdit) return;
    listServices().then(setAll).catch(() => setAll([]));
  }, [canEdit]);

  const save = async () => {
    setBusy(true);
    try {
      onSaved(await setDoctorServices(doctor.id, value));
      message.success("Services updated — booking uses them within a minute");
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={styles.panel}>
      <h2>Services offered</h2>
      <p className={styles.hint}>Prices are set per service in Catalogue › Services — doctors never set prices.</p>
      {canEdit ? (
        <>
          <MultiSelectField aria-label="Services" value={value} onChange={setValue} options={(all ?? doctor.services).map((s) => ({ value: s.id, label: s.active ? s.name : `${s.name} (inactive)` }))} loading={!all} style={{ marginTop: 12 }} />
          <Button size="sm" style={{ marginTop: 12 }} loading={busy} onClick={save}>
            Save services
          </Button>
        </>
      ) : (
        <ul className={styles.activity} style={{ marginTop: 12 }}>
          {doctor.services.map((s) => (
            <li key={s.id}>
              <span className={styles.dot} aria-hidden="true" /> {s.name}
            </li>
          ))}
        </ul>
      )}
      {!doctor.licensedCountries.length && <p className={styles.error}>No licensed countries — this doctor can&apos;t be booked anywhere yet.</p>}
    </section>
  );
}

/** Admin edit: everything including licensing (spec M5: licensing fields are admin-only). */
function EditDrawer({ doctor, onClose, onSaved }) {
  const { message } = App.useApp();
  const [f, setF] = useState({
    firstName: doctor.firstName, lastName: doctor.lastName, specialty: doctor.specialty, title: doctor.title, registrationNumber: doctor.registrationNumber,
    licenseNumber: doctor.licenseNumber, licensingAuthority: doctor.licensingAuthority, licensedCountries: doctor.licensedCountries,
    licenseValidUntil: doctor.licenseValidUntil, indemnityRenewsAt: doctor.indemnityRenewsAt, city: doctor.city, country: doctor.country, timezone: doctor.timezone, publicListed: doctor.publicListed,
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));
  const text = (k, label, props) => (
    <div>
      <label className={styles.label} htmlFor={`ed-${k}`}>{label}</label>
      <Input id={`ed-${k}`} value={f[k]} onChange={(e) => set(k, e.target.value)} status={errors[k] ? "error" : undefined} {...props} />
      {errors[k] && <p className={styles.error}>{errors[k]}</p>}
    </div>
  );
  const countries = Object.entries(COUNTRY_NAMES).map(([value, label]) => ({ value, label }));

  const save = async () => {
    setBusy(true);
    setErrors({});
    try {
      onSaved(await updateDoctor(doctor.id, { ...f, country: f.country || "" }));
    } catch (e) {
      if (e.details?.length) setErrors(Object.fromEntries(e.details.map((d) => [d.field.split(".")[0], d.message])));
      else message.error(e.message);
      setBusy(false);
    }
  };

  return (
    <Drawer
      open
      onClose={onClose}
      width={540}
      eyebrow="Edit doctor"
      title={doctor.name}
      footer={
        <div className={styles.footerRight}>
          <Button size="sm" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" loading={busy} onClick={save}>
            Save
          </Button>
        </div>
      }
    >
      <div className={styles.pair}>
        {text("firstName", "First name", { maxLength: 60 })}
        {text("lastName", "Last name", { maxLength: 60 })}
      </div>
      <p className={styles.label} style={{ marginTop: 24 }}>Licensing (admin only)</p>
      <div className={styles.pair}>
        <div>
          <label className={styles.label} htmlFor="ed-specialty">Specialty</label>
          <SelectField id="ed-specialty" value={f.specialty || undefined} onChange={(v) => set("specialty", v)} options={SPECIALTIES.some((s) => s.value === f.specialty) || !f.specialty ? SPECIALTIES : [{ value: f.specialty, label: f.specialty }, ...SPECIALTIES]} showSearch placeholder="Choose" />
        </div>
        {text("registrationNumber", "Registration no.", { maxLength: 60 })}
      </div>
      <div className={styles.pair}>
        {text("licenseNumber", "Licence no.", { maxLength: 60 })}
        {text("licensingAuthority", "Licensing authority", { maxLength: 120 })}
      </div>
      <label className={styles.label} htmlFor="ed-countries">Licensed countries</label>
      <MultiSelectField id="ed-countries" value={f.licensedCountries} onChange={(v) => set("licensedCountries", v)} options={countries} />
      <p className={styles.hint}>Patients can book this doctor only in these countries.</p>
      <div className={styles.pair}>
        <div>
          <label className={styles.label} htmlFor="ed-valid">Licence valid until</label>
          <DatePicker id="ed-valid" value={f.licenseValidUntil ? dayjs(f.licenseValidUntil) : null} onChange={(d) => set("licenseValidUntil", d ? d.format("YYYY-MM-DD") : null)} style={{ width: "100%" }} format="D MMM YYYY" />
        </div>
        <div>
          <label className={styles.label} htmlFor="ed-indemnity">Indemnity renews</label>
          <DatePicker id="ed-indemnity" value={f.indemnityRenewsAt ? dayjs(f.indemnityRenewsAt) : null} onChange={(d) => set("indemnityRenewsAt", d ? d.format("YYYY-MM-DD") : null)} style={{ width: "100%" }} format="D MMM YYYY" />
        </div>
      </div>
      <p className={styles.label} style={{ marginTop: 24 }}>Practice</p>
      {text("title", "Title shown to patients", { maxLength: 80, placeholder: "General Practitioner" })}
      <div className={styles.pair}>
        {text("city", "Based in (city)", { maxLength: 80 })}
        <div>
          <label className={styles.label} htmlFor="ed-country">Country</label>
          <SelectField id="ed-country" value={f.country || undefined} onChange={(v) => set("country", v)} options={countries} showSearch placeholder="Choose" />
        </div>
      </div>
      <label className={styles.label} htmlFor="ed-tz">Time zone</label>
      <SelectField id="ed-tz" value={f.timezone} onChange={(v) => set("timezone", v)} options={TIME_ZONES} showSearch />
    </Drawer>
  );
}
