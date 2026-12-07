"use client";

import { useEffect, useState } from "react";
import { App, InputNumber } from "antd";
import Link from "next/link";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { getAdminSettings, updateAdminSettings } from "@/services/settings";
import { integrationsStatus } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import TextField from "@/ui-components/inputs/TextField";
import Toggle from "@/ui-components/inputs/Toggle";
import Tabs from "@/ui-components/navigation/Tabs";
import styles from "./ops.module.css";

const NUM = (label, group, path, opts = {}) => ({ label, group, path, ...opts });
const BOOKING = [NUM("Hold minutes (pay within)", "booking", "holdMinutes"), NUM("Lead time (minutes before a slot)", "booking", "leadTimeMinutes"), NUM("Free cancellation (hours before)", "booking", "freeCancellationHours"), NUM("Late cancellation refund (%)", "booking", "lateCancellationRefundPercent"), NUM("Free reschedules", "booking", "freeReschedules"), NUM("No-show check (minutes after start)", "booking", "noShowAfterMinutes"), NUM("Waiting room opens (minutes before)", "booking", "patientJoinMinutesBefore"), NUM("Repeat prescription fee (€)", "booking", "repeatRxFeeCents", { cents: true })];
const CHAT = [NUM("Attachment limit (MB)", "chat", "attachmentMaxMb"), NUM("Edit window (minutes)", "chat", "editWindowMinutes"), NUM("Unread email after (minutes)", "chat", "unreadEmailDelayMinutes")];
const SECURITY = [NUM("Failed sign-ins before lockout", "security", "maxFailedLogins"), NUM("Admin lock (minutes)", "security", "adminLockMinutes"), NUM("Doctor lock (minutes)", "security", "doctorLockMinutes"), NUM("Remember device (days)", "security", "rememberDeviceDays"), NUM("Set-password link (days)", "security", "setPasswordLinkDays"), NUM("Minimum patient age", "security", "minimumPatientAge")];
const MARKETING = [NUM("Consultation from (€)", "general", "marketing.consultationFrom"), NUM("Average wait (minutes)", "general", "marketing.averageWaitMinutes"), NUM("Doctors", "general", "marketing.doctorsCount"), NUM("Countries", "general", "marketing.countriesCount"), NUM("Patient rating", "general", "marketing.patientRating", { step: 0.1 }), NUM("Consultations", "general", "marketing.consultationsCount")];

const get = (obj, path) => path.split(".").reduce((o, k) => o?.[k], obj);
const setIn = (obj, path, v) => {
  const [k, ...rest] = path.split(".");
  return { ...obj, [k]: rest.length ? setIn(obj?.[k] ?? {}, rest.join("."), v) : v };
};

/** System settings (Admin p.44): General, Booking rules, Chat rules, Security & 2FA, Integrations. */
export default function SettingsMain() {
  const { message } = App.useApp();
  const [s, setS] = useState(null);
  const [tab, setTab] = useState("general");
  const [ints, setInts] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    getAdminSettings().then(setS).catch((e) => message.error(e.message));
    integrationsStatus().then(setInts).catch(() => setInts([]));
  }, [message]);
  if (!s) return <SkeletonLines lines={8} />;
  const save = async (group) => {
    setBusy(true);
    try {
      setS(await updateAdminSettings({ [group]: s[group] }));
      message.success("Settings saved");
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  };
  const field = (f) => (
    <label key={f.path}>
      <span className={styles.muted}>{f.label}</span>
      <InputNumber style={{ width: "100%" }} step={f.step ?? 1} value={f.cents ? (get(s[f.group], f.path) ?? 0) / 100 : get(s[f.group], f.path)} onChange={(v) => setS((x) => ({ ...x, [f.group]: setIn(x[f.group], f.path, f.cents ? Math.round((v ?? 0) * 100) : v) }))} aria-label={f.label} />
    </label>
  );
  const saveBar = (group) => (
    <div className={styles.actions} style={{ justifyContent: "flex-end", marginTop: 16 }}>
      <Button loading={busy} onClick={() => save(group)}>Save</Button>
    </div>
  );
  return (
    <>
      <PageHeader title="System settings" description="Platform-wide rules. Changes apply immediately and are recorded in the audit log." />
      <Tabs items={[["general", "General"], ["booking", "Booking rules"], ["chat", "Chat rules"], ["security", "Security & 2FA"], ["integrations", "Integrations"]].map(([key, label]) => ({ key, label }))} value={tab} onChange={setTab} />
      <section className={styles.card} style={{ marginTop: 16 }}>
        {tab === "general" && (
          <>
            <div className={styles.toolbar}>
              <Toggle id="maint" label="Maintenance mode — portals show a banner, the website shows the maintenance page; the Control Center stays available" checked={s.general.maintenanceMode} onChange={(v) => setS((x) => ({ ...x, general: { ...x.general, maintenanceMode: v } }))} />
            </div>
            <h3>Marketing figures (website)</h3>
            <div className={styles.form}>{MARKETING.map(field)}</div>
            <h3>Contact details</h3>
            <div className={styles.form}>
              {["supportEmail", "phone", "whatsapp", "address"].map((k) => (
                <TextField key={k} id={`ct-${k}`} label={{ supportEmail: "Support email", phone: "Phone", whatsapp: "WhatsApp", address: "Address" }[k]} value={s.general.contact[k]} onChange={(e) => setS((x) => ({ ...x, general: { ...x.general, contact: { ...x.general.contact, [k]: e.target.value } } }))} />
              ))}
              <TextField id="ct-emergency" label="Emergency line" value={s.general.emergencyLine} onChange={(e) => setS((x) => ({ ...x, general: { ...x.general, emergencyLine: e.target.value } }))} fieldClassName={styles.span2} />
            </div>
            {saveBar("general")}
          </>
        )}
        {tab === "booking" && (
          <>
            <div className={styles.form}>{BOOKING.map(field)}</div>
            <p className={styles.muted}>Commission rates live in <Link href="/admin/commission">Commission</Link>.</p>
            {saveBar("booking")}
          </>
        )}
        {tab === "chat" && (
          <>
            <div className={styles.form}>{CHAT.map(field)}</div>
            <p className={styles.muted}>Flag keywords and emergency phrases: <Link href="/admin/chat-monitor">Chat Monitor › Auto-flag rules</Link>.</p>
            {saveBar("chat")}
          </>
        )}
        {tab === "security" && (
          <>
            <div className={styles.form}>{SECURITY.map(field)}</div>
            <p className={styles.muted}>Staff two-step verification is controlled by the server setting TWO_FACTOR_ENABLED (see Integrations).</p>
            {saveBar("security")}
          </>
        )}
        {tab === "integrations" && (
          <ul className={styles.list}>
            {(ints ?? []).map((i) => (
              <li key={i.key}>
                <span><strong>{i.label}</strong><br /><small>{i.note}</small></span>
                <StatusBadge tone={i.configured ? "success" : "warning"} icon={null} size="sm">{i.configured ? "Connected" : "Not configured"}</StatusBadge>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
