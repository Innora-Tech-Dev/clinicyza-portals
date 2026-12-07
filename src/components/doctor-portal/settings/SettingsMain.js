"use client";
/* eslint-disable @next/next/no-img-element -- photos and signatures are API uploads / blob: URLs, not static assets */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { App, Checkbox, DatePicker, Input, InputNumber, Modal, Switch } from "antd";
import dayjs from "dayjs";
import { COUNTRY_NAMES, LANGUAGES, TIME_ZONES, countryName } from "@/components/admin-portal/catalogue/catalogueOptions";
import { getMySessions, revokeMySession } from "@/services/auth";
import { changePassword, getProfile, getSignature, saveSignature, signOutOtherDevices, updateProfile, uploadPhoto, uploadSignature } from "@/services/doctor";
import { timeAgo } from "@/lib/format";
import Button from "@/ui-components/buttons/Button";
import Avatar from "@/ui-components/cards/Avatar";
import SignaturePad from "@/ui-components/clinical/SignaturePad";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Icon from "@/ui-components/icons/Icon";
import PasswordField from "@/ui-components/inputs/PasswordField";
import PasswordStrength, { passwordRules } from "@/ui-components/inputs/PasswordStrength";
import SelectField from "@/ui-components/inputs/SelectField";
import TagInput from "@/ui-components/inputs/TagInput";
import styles from "./settings.module.css";

const SECTIONS = [
  ["personal", "Personal"],
  ["contact", "Contact"],
  ["professional", "Professional"],
  ["signature", "Signature"],
  ["notifications", "Notifications"],
  ["chat", "Chat & auto-reply"],
  ["security", "Security"],
  ["language", "Language & timezone"],
];
const EVENTS = [
  ["new_booking", "New booking"],
  ["cancellation", "Cancellation"],
  ["patient_message", "New patient message"],
  ["repeat_rx", "Repeat Rx request"],
  ["admin_message", "Admin messages"],
];
const CHANNELS = [
  ["email", "Email"],
  ["push", "Push"],
  ["inApp", "In-app"],
];
const LEVELS = ["native", "fluent", "professional", "basic"].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }));
const MODES = [
  { value: "video", label: "Video" },
  { value: "chat", label: "Chat" },
  { value: "in_person", label: "In person" },
];
/** Doctor-editable fields (licensing is admin-only — the API rejects it). */
const EDITABLE = ["title", "subInterests", "practisingSince", "city", "country", "clinicAddress", "consultationTypes", "dateOfBirth", "gender", "nationality", "publicEmail", "phone", "languages", "education", "bio", "timezone", "portalLanguage", "notifications", "autoReply", "awayOutsideHours"];
const pick = (p) => Object.fromEntries(EDITABLE.map((k) => [k, structuredClone(p[k] ?? null)]));

/** Doctor › Account › Settings (Doctor p.35): sections, completeness, live preview, sticky save bar. */
export default function SettingsMain() {
  const { message } = App.useApp();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [savedOnce, setSavedOnce] = useState(false);

  const load = useCallback(
    () =>
      getProfile()
        .then((p) => {
          setProfile(p);
          setForm(pick(p));
          setError(null);
        })
        .catch((e) => setError(e.message)),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  const dirty = useMemo(() => profile && form && JSON.stringify(pick(profile)) !== JSON.stringify(form), [profile, form]);

  if (error) return <ErrorState title="Couldn't load your settings" description={error} onRetry={load} />;
  if (!profile || !form) return <SkeletonLines lines={10} />;

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const err = (k) => errors[k] && <p className={styles.error}>{errors[k]}</p>;

  const save = async () => {
    setSaving(true);
    setErrors({});
    try {
      const body = { ...form, country: form.country || "", dateOfBirth: form.dateOfBirth || null, education: form.education.filter((e) => e.title.trim()), languages: form.languages.filter((l) => l.code) };
      const p = await updateProfile(body);
      setProfile(p);
      setForm(pick(p));
      setSavedOnce(true);
    } catch (e) {
      if (e.details?.length) {
        setErrors(Object.fromEntries(e.details.map((d) => [d.field.split(".")[0], d.message])));
        message.error("Check the highlighted fields");
      } else message.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const c = profile.completeness;
  return (
    <div className={styles.page}>
      <div className={styles.kpis}>
        <div className={styles.kpi}>
          <span>Profile complete</span>
          <strong className={styles.violet}>{c.percent}%</strong>
        </div>
        <div className={styles.kpi}>
          <span>Years experience</span>
          <strong>{profile.yearsExperience ?? "—"}</strong>
        </div>
        <div className={styles.kpi}>
          <span>Signature</span>
          <strong className={profile.hasSignature ? styles.good : styles.warn}>{profile.hasSignature ? "✓ On file" : "Missing"}</strong>
        </div>
        <div className={styles.kpi}>
          <span>Fields complete</span>
          <strong className="tabular">
            {c.done} / {c.total}
          </strong>
        </div>
      </div>

      <div className={styles.layout}>
        <nav className={styles.nav} aria-label="Settings sections">
          {SECTIONS.map(([id, label]) => (
            <a key={id} href={`#${id}`}>
              {label}
            </a>
          ))}
        </nav>

        <div className={styles.sections}>
          <section id="personal" className={styles.card}>
            <h2>Personal</h2>
            <div className={styles.pair}>
              <div>
                <p className={styles.label}>Full name</p>
                <p className={styles.locked}>
                  <Icon name="lock" size={14} /> {[profile.firstName, profile.lastName].join(" ").trim() || profile.name}
                </p>
                <p className={styles.hint}>Must match your licence — ask Clinicyza to change it.</p>
              </div>
              <div>
                <label className={styles.label} htmlFor="st-dob">Date of birth</label>
                <DatePicker id="st-dob" value={form.dateOfBirth ? dayjs(form.dateOfBirth) : null} onChange={(d) => set("dateOfBirth", d ? d.format("YYYY-MM-DD") : null)} format="D MMM YYYY" style={{ width: "100%" }} disabledDate={(d) => d.isAfter(dayjs().subtract(18, "year"))} />
              </div>
            </div>
            <div className={styles.pair}>
              <div>
                <label className={styles.label} htmlFor="st-gender">Gender</label>
                <SelectField id="st-gender" allowClear value={form.gender ?? undefined} onChange={(v) => set("gender", v ?? null)} options={[{ value: "female", label: "Female" }, { value: "male", label: "Male" }, { value: "other", label: "Other" }]} placeholder="Choose" />
              </div>
              <div>
                <label className={styles.label} htmlFor="st-nat">Nationality</label>
                <Input id="st-nat" value={form.nationality ?? ""} onChange={(e) => set("nationality", e.target.value)} maxLength={60} />
              </div>
            </div>
            <PhotoRow profile={profile} onChange={(photoUrl) => setProfile((p) => ({ ...p, photoUrl }))} />
          </section>

          <section id="contact" className={styles.card}>
            <h2>Contact</h2>
            <div className={styles.pair}>
              <div>
                <label className={styles.label} htmlFor="st-email">Email shown to patients</label>
                <Input id="st-email" value={form.publicEmail ?? ""} onChange={(e) => set("publicEmail", e.target.value)} placeholder={profile.email} inputMode="email" status={errors.publicEmail ? "error" : undefined} />
                {err("publicEmail")}
                <p className={styles.hint}>Sign-in email: {profile.email}</p>
              </div>
              <div>
                <label className={styles.label} htmlFor="st-phone">Phone</label>
                <Input id="st-phone" value={form.phone ?? ""} onChange={(e) => set("phone", e.target.value)} placeholder="+39 02 4000 1827" inputMode="tel" status={errors.phone ? "error" : undefined} />
                {err("phone")}
              </div>
            </div>
            <div className={styles.pair}>
              <div>
                <label className={styles.label} htmlFor="st-city">City</label>
                <Input id="st-city" value={form.city ?? ""} onChange={(e) => set("city", e.target.value)} maxLength={80} />
              </div>
              <div>
                <label className={styles.label} htmlFor="st-country">Country</label>
                <SelectField id="st-country" value={form.country || undefined} onChange={(v) => set("country", v)} options={Object.entries(COUNTRY_NAMES).map(([value, label]) => ({ value, label }))} showSearch placeholder="Choose" />
              </div>
            </div>
            <label className={styles.label} htmlFor="st-clinic">Clinic address (optional)</label>
            <Input id="st-clinic" value={form.clinicAddress ?? ""} onChange={(e) => set("clinicAddress", e.target.value)} maxLength={200} />
          </section>

          <section id="professional" className={styles.card}>
            <h2>Professional</h2>
            <div className={styles.lockedBox}>
              <p>
                <Icon name="lock" size={14} /> <strong>Set by Clinicyza from your verified licence.</strong> To change these, email doctors@clinicyza.com — the change is checked before it goes live.
              </p>
              <dl>
                <div><dt>Specialty</dt><dd>{profile.specialty || "—"}</dd></div>
                <div><dt>Registration no.</dt><dd>{profile.registrationNumber || "—"}</dd></div>
                <div><dt>Licence no.</dt><dd>{profile.licenseNumber || "—"}</dd></div>
                <div><dt>Licensing authority</dt><dd>{profile.licensingAuthority || "—"}</dd></div>
                <div><dt>Licensed in</dt><dd>{profile.licensedCountries.map(countryName).join(", ") || "—"}</dd></div>
              </dl>
            </div>
            <div className={styles.pair}>
              <div>
                <label className={styles.label} htmlFor="st-title">Title shown to patients</label>
                <Input id="st-title" value={form.title ?? ""} onChange={(e) => set("title", e.target.value)} maxLength={80} placeholder="General Practitioner" />
              </div>
              <div>
                <label className={styles.label} htmlFor="st-since">Practising since</label>
                <InputNumber id="st-since" value={form.practisingSince} onChange={(v) => set("practisingSince", v)} min={1950} max={new Date().getFullYear()} style={{ width: "100%" }} placeholder="2017" />
                {err("practisingSince")}
              </div>
            </div>
            <p className={styles.label}>Sub-interests (press Enter after each)</p>
            <TagInput value={form.subInterests ?? []} onChange={(v) => set("subInterests", v.slice(0, 10))} placeholder="Dermatology" />
            <p className={styles.label}>Consultation types</p>
            <Checkbox.Group value={form.consultationTypes ?? []} onChange={(v) => set("consultationTypes", v)} options={MODES} />

            <p className={styles.label}>Languages</p>
            {(form.languages ?? []).map((l, i) => (
              <div key={i} className={styles.row}>
                <SelectField aria-label={`Language ${i + 1}`} value={l.code} onChange={(v) => set("languages", form.languages.map((x, j) => (j === i ? { ...x, code: v } : x)))} options={LANGUAGES} showSearch />
                <SelectField aria-label={`Level for language ${i + 1}`} value={l.level} onChange={(v) => set("languages", form.languages.map((x, j) => (j === i ? { ...x, level: v } : x)))} options={LEVELS} />
                <button type="button" className={styles.x} aria-label={`Remove language ${i + 1}`} onClick={() => set("languages", form.languages.filter((_, j) => j !== i))}>
                  <Icon name="x" size={14} />
                </button>
              </div>
            ))}
            <Button size="sm" variant="secondary" iconLeft="plus" onClick={() => set("languages", [...(form.languages ?? []), { code: "EN", level: "fluent" }])} disabled={(form.languages ?? []).length >= 10}>
              Add language
            </Button>
            {err("languages")}

            <p className={styles.label}>Education</p>
            {(form.education ?? []).map((e, i) => (
              <div key={i} className={styles.row3}>
                <Input aria-label={`Qualification ${i + 1}`} value={e.title} placeholder="MD" maxLength={160} onChange={(ev) => set("education", form.education.map((x, j) => (j === i ? { ...x, title: ev.target.value } : x)))} />
                <Input aria-label={`Institution ${i + 1}`} value={e.institution} placeholder="University" maxLength={160} onChange={(ev) => set("education", form.education.map((x, j) => (j === i ? { ...x, institution: ev.target.value } : x)))} />
                <InputNumber aria-label={`Year ${i + 1}`} value={e.year} placeholder="Year" min={1950} max={2100} onChange={(v) => set("education", form.education.map((x, j) => (j === i ? { ...x, year: v } : x)))} />
                <button type="button" className={styles.x} aria-label={`Remove qualification ${i + 1}`} onClick={() => set("education", form.education.filter((_, j) => j !== i))}>
                  <Icon name="x" size={14} />
                </button>
              </div>
            ))}
            <Button size="sm" variant="secondary" iconLeft="plus" onClick={() => set("education", [...(form.education ?? []), { title: "", institution: "", year: null }])} disabled={(form.education ?? []).length >= 15}>
              Add qualification
            </Button>
            {err("education")}

            <label className={styles.label} htmlFor="st-bio">Bio</label>
            <Input.TextArea id="st-bio" value={form.bio ?? ""} onChange={(e) => set("bio", e.target.value)} maxLength={1500} showCount autoSize={{ minRows: 4 }} placeholder="Your experience, what you focus on and the languages you consult in." />
          </section>

          <SignatureSection profile={profile} onSaved={(s) => setProfile((p) => ({ ...p, ...s, completeness: p.completeness }))} reload={load} />

          <section id="notifications" className={styles.card}>
            <h2>Notifications</h2>
            <p className={styles.hint}>Choose how you hear about each event.</p>
            <table className={styles.matrix}>
              <thead>
                <tr>
                  <th scope="col">Event</th>
                  {CHANNELS.map(([k, l]) => (
                    <th key={k} scope="col">{l}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {EVENTS.map(([key, label]) => (
                  <tr key={key}>
                    <th scope="row">{label}</th>
                    {CHANNELS.map(([ch, chLabel]) => (
                      <td key={ch}>
                        <Switch
                          size="small"
                          aria-label={`${label} by ${chLabel}`}
                          checked={Boolean(form.notifications?.[key]?.[ch])}
                          onChange={(v) => set("notifications", { ...form.notifications, [key]: { ...form.notifications?.[key], [ch]: v } })}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={styles.hint}>Emails and push notifications start with milestone 11; your choices are kept until then.</p>
          </section>

          <section id="chat" className={styles.card}>
            <h2>Chat & auto-reply</h2>
            <label className={styles.label} htmlFor="st-auto">Working-hours auto-reply</label>
            <Input.TextArea id="st-auto" value={form.autoReply ?? ""} onChange={(e) => set("autoReply", e.target.value)} maxLength={500} showCount autoSize={{ minRows: 3 }} placeholder="Thanks for your message. I reply within working hours (Mon–Sat). For urgent symptoms please call 112." />
            <div className={styles.switchRow}>
              <Switch checked={form.awayOutsideHours} onChange={(v) => set("awayOutsideHours", v)} aria-label="Show me as away outside availability hours" />
              <span>Show me as away outside availability hours</span>
            </div>
          </section>

          <SecuritySection profile={profile} onPasswordChanged={(at) => setProfile((p) => ({ ...p, passwordChangedAt: at }))} />

          <section id="language" className={styles.card}>
            <h2>Language & timezone</h2>
            <div className={styles.pair}>
              <div>
                <label className={styles.label} htmlFor="st-lang">Portal language</label>
                <SelectField id="st-lang" value={form.portalLanguage ?? "en"} onChange={(v) => set("portalLanguage", v)} options={[{ value: "en", label: "English" }]} />
                <p className={styles.hint}>More languages are coming.</p>
              </div>
              <div>
                <label className={styles.label} htmlFor="st-tz">Timezone</label>
                <SelectField id="st-tz" value={form.timezone} onChange={(v) => set("timezone", v)} options={TIME_ZONES.some((z) => z.value === form.timezone) ? TIME_ZONES : [{ value: form.timezone, label: form.timezone }, ...TIME_ZONES]} showSearch />
                <p className={styles.hint}>Your weekly hours are read in this zone.</p>
              </div>
            </div>
          </section>
        </div>

        <aside className={styles.aside}>
          <div className={styles.card}>
            <p className={styles.eyebrow}>Live preview</p>
            <div className={styles.previewHead}>
              {profile.photoUrl ? <img src={profile.photoUrl} alt="" className={styles.previewPhoto} /> : <Avatar name={profile.name} size="md" />}
              <div>
                <strong>{profile.name}</strong>
                <span>{[form.title || profile.specialty, form.city, (form.languages ?? []).map((l) => l.code).join(" ")].filter(Boolean).join(" · ")}</span>
              </div>
            </div>
            <p className={styles.hint}>Updates as you edit profile fields.</p>
          </div>
          <div className={styles.card}>
            <div className={styles.checkHead}>
              <strong>Profile checklist</strong>
              <span className={styles.violet}>{c.percent}%</span>
            </div>
            <div className={styles.progress} role="progressbar" aria-valuenow={c.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Profile complete">
              <span style={{ width: `${c.percent}%` }} />
            </div>
            <ul className={styles.checklist}>
              {c.checklist.map((item) => (
                <li key={item.key} className={item.done ? styles.done : ""}>
                  <Icon name={item.done ? "circleCheck" : "circleDot"} size={16} /> {item.label}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      {(dirty || saving || savedOnce) && (
        <div className={styles.saveBar} role="region" aria-label="Save changes">
          <span>
            {dirty ? (
              <>
                <i className={styles.saveDot} aria-hidden="true" /> Unsaved changes
              </>
            ) : (
              "✓ All changes saved"
            )}
          </span>
          {dirty && (
            <span className={styles.saveActions}>
              <Button size="sm" variant="secondary" onClick={() => { setForm(pick(profile)); setErrors({}); }} disabled={saving}>
                Discard
              </Button>
              <Button size="sm" onClick={save} loading={saving}>
                Save changes
              </Button>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function PhotoRow({ profile, onChange }) {
  const { message } = App.useApp();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const pickFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      onChange((await uploadPhoto(file)).photoUrl);
      message.success("Photo updated");
    } catch (x) {
      message.error(x.details?.[0]?.message ?? x.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={styles.photoRow}>
      {profile.photoUrl ? <img src={profile.photoUrl} alt="" className={styles.previewPhoto} /> : <Avatar name={profile.name} size="lg" />}
      <div>
        <p className={styles.label} style={{ marginTop: 0 }}>Profile photo</p>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pickFile} />
        <Button size="sm" variant="secondary" loading={busy} onClick={() => input.current?.click()}>
          {profile.photoUrl ? "Change photo" : "Upload photo"}
        </Button>
        <p className={styles.hint}>A clear, friendly head-and-shoulders photo. Saved straight away.</p>
      </div>
    </div>
  );
}

function SignatureSection({ profile, onSaved, reload }) {
  const { message } = App.useApp();
  const [url, setUrl] = useState(null);
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  useEffect(() => {
    if (!profile.hasSignature) return undefined;
    let u;
    getSignature()
      .then((b) => {
        u = URL.createObjectURL(b);
        setUrl(u);
      })
      .catch(() => {});
    return () => u && URL.revokeObjectURL(u);
  }, [profile.hasSignature, profile.signatureUpdatedAt]);

  const done = async (promise) => {
    setBusy(true);
    try {
      onSaved(await promise);
      message.success("Signature saved — used on your prescriptions and certificates");
      reload();
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="signature" className={styles.card}>
      <h2>Signature</h2>
      {url && (
        <div className={styles.current}>
          <img src={url} alt="Your current signature" />
          <span className={styles.hint}>On file since {new Date(profile.signatureUpdatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
        </div>
      )}
      <p className={styles.hint}>Draw with your mouse, pen or finger, or upload a PNG / JPG scan.</p>
      <SignaturePad height={160} onSave={(dataUrl) => done(saveSignature(dataUrl))} />
      <input ref={input} type="file" accept="image/png,image/jpeg" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) done(uploadSignature(f)); }} />
      <Button size="sm" variant="ghost" iconLeft="upload" loading={busy} onClick={() => input.current?.click()}>
        Upload an image instead
      </Button>
    </section>
  );
}

function SecuritySection({ profile, onPasswordChanged }) {
  const { message } = App.useApp();
  const [sessions, setSessions] = useState(null);
  const [changing, setChanging] = useState(false);
  const [busy, setBusy] = useState(null);
  const loadSessions = useCallback(() => getMySessions("doctor").then((r) => setSessions(r.data.items)).catch(() => setSessions([])), []);
  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const others = (sessions ?? []).filter((s) => !s.current);
  const signOutOthers = async () => {
    setBusy("others");
    try {
      const r = await signOutOtherDevices();
      message.success(r.message ?? "Other devices signed out");
      loadSessions();
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(null);
    }
  };
  const signOutOne = async (id) => {
    setBusy(id);
    try {
      await revokeMySession("doctor", id);
      loadSessions();
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <section id="security" className={styles.card}>
      <h2>Security</h2>
      <div className={styles.secRow}>
        <div>
          <strong>Password</strong>
          <p className={styles.hint}>{profile.passwordChangedAt ? `Last changed ${timeAgo(profile.passwordChangedAt)}` : "Set when your account was approved"}</p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => setChanging(true)}>
          Change password
        </Button>
      </div>
      <div className={styles.secRow}>
        <div>
          <strong>Two-factor authentication</strong>
          <p className={styles.hint}>Authenticator app · required for clinicians</p>
        </div>
        {profile.twoFactorEnabled ? <StatusBadge tone="success" icon="check" size="sm">On</StatusBadge> : <StatusBadge tone="warning" icon="alert" size="sm">Set up at next sign-in</StatusBadge>}
      </div>
      <p className={styles.label}>Active sessions</p>
      {!sessions ? (
        <SkeletonLines lines={2} />
      ) : (
        <ul className={styles.sessions}>
          {sessions.map((s) => (
            <li key={s.id}>
              <span>
                {s.device}
                {s.ip ? <span className={styles.hint}> · {s.ip}</span> : null}
              </span>
              {s.current ? (
                <StatusBadge tone="success" size="sm">This device</StatusBadge>
              ) : (
                <span className={styles.sessionActions}>
                  <span className={styles.hint}>{timeAgo(s.lastActiveAt)}</span>
                  <Button size="sm" variant="ghost" loading={busy === s.id} onClick={() => signOutOne(s.id)} aria-label={`Sign out ${s.device}`}>
                    Sign out
                  </Button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <Button size="sm" variant="secondary" className={styles.danger} disabled={!others.length} loading={busy === "others"} onClick={signOutOthers}>
        Log out other devices
      </Button>
      <PasswordModal
        open={changing}
        onClose={() => setChanging(false)}
        onDone={(r) => {
          setChanging(false);
          onPasswordChanged(r.data?.passwordChangedAt ?? new Date().toISOString());
          message.success(r.data?.otherSessionsEnded ? `Password changed — ${r.data.otherSessionsEnded} other device(s) signed out` : "Password changed");
          loadSessions();
        }}
      />
    </section>
  );
}

function PasswordModal({ open, onClose, onDone }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const missing = passwordRules("doctor").filter((r) => !r.test(next));
  const close = () => {
    setCurrent("");
    setNext("");
    setConfirm("");
    setErrors({});
    onClose();
  };
  const submit = async () => {
    const local = {};
    if (!current) local.currentPassword = "Enter your current password";
    if (missing.length) local.password = `Still needed: ${missing.map((m) => m.label.toLowerCase()).join(", ")}`;
    if (next !== confirm) local.confirm = "The passwords don't match";
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      const r = await changePassword(current, next);
      setCurrent("");
      setNext("");
      setConfirm("");
      onDone(r);
    } catch (e) {
      setErrors(e.details?.length ? Object.fromEntries(e.details.map((d) => [d.field, d.message])) : { form: e.message });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      title="Change password"
      onCancel={close}
      destroyOnHidden
      footer={
        <span className={styles.saveActions}>
          <Button size="sm" variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button size="sm" loading={busy} onClick={submit}>
            Change password
          </Button>
        </span>
      }
    >
      <label className={styles.label} htmlFor="pw-current">Current password</label>
      <PasswordField id="pw-current" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" status={errors.currentPassword ? "error" : undefined} />
      {errors.currentPassword && <p className={styles.error}>{errors.currentPassword}</p>}
      <label className={styles.label} htmlFor="pw-new">New password</label>
      <PasswordField id="pw-new" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" status={errors.password ? "error" : undefined} />
      <PasswordStrength value={next} role="doctor" />
      {errors.password && <p className={styles.error}>{errors.password}</p>}
      <label className={styles.label} htmlFor="pw-confirm">Repeat new password</label>
      <PasswordField id="pw-confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" status={errors.confirm ? "error" : undefined} />
      {errors.confirm && <p className={styles.error}>{errors.confirm}</p>}
      {errors.form && <p className={styles.error} role="alert">{errors.form}</p>}
      <p className={styles.hint}>Your other devices are signed out; this one stays signed in.</p>
    </Modal>
  );
}
