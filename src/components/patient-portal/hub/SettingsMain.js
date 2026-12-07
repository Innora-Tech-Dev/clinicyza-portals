"use client";

import { useEffect, useState } from "react";
import { App, Modal } from "antd";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { saveBlob } from "@/lib/api";
import { changeMyPassword, deleteMyAccount, exportMyData, myProfile, updateMyProfile } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import PasswordField from "@/ui-components/inputs/PasswordField";
import TextField from "@/ui-components/inputs/TextField";
import Toggle from "@/ui-components/inputs/Toggle";
import styles from "./hub.module.css";

const PREFS = [
  ["email", "Email notifications", "Booking confirmations and account messages."],
  ["reminders", "Appointment reminders", "24 hours and 15 minutes before your consultation."],
  ["documents", "New documents", "When a doctor sends you a prescription or document."],
  ["marketing", "Health tips & news", "Occasional emails. Never shared with third parties."],
];

/** Settings (Patient p.24): security, notifications, privacy & data (export, delete account). */
export default function SettingsMain() {
  const { message } = App.useApp();
  const router = useRouter();
  const [prefs, setPrefs] = useState(null);
  const [pw, setPw] = useState({ current: "", next: "" });
  const [busy, setBusy] = useState(null);
  const [del, setDel] = useState(false);
  const [confirm, setConfirm] = useState({ word: "", password: "" });
  useEffect(() => {
    myProfile().then((p) => setPrefs(p.notificationPrefs)).catch(() => setPrefs({ email: true, reminders: true, documents: true, marketing: false }));
  }, []);
  const run = async (key, fn, ok) => {
    setBusy(key);
    try {
      await fn();
      if (ok) message.success(ok);
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(null);
    }
  };
  const toggle = (k, v) => {
    const next = { ...prefs, [k]: v };
    setPrefs(next);
    run("prefs", () => updateMyProfile({ notificationPrefs: next }), "Notification settings saved");
  };
  return (
    <div className={styles.page}>
      <PageHeader title="Settings" description="Security, notifications and your data." />
      <section className={styles.card} aria-labelledby="sec">
        <h2 id="sec" className={styles.cardTitle}>Password</h2>
        <div className={styles.form} style={{ marginTop: 12 }}>
          <PasswordField id="st-current" label="Current password" value={pw.current} onChange={(e) => setPw((x) => ({ ...x, current: e.target.value }))} />
          <PasswordField id="st-next" label="New password" value={pw.next} onChange={(e) => setPw((x) => ({ ...x, next: e.target.value }))} />
        </div>
        <div className={styles.actions}>
          <Button disabled={!pw.current || pw.next.length < 8} loading={busy === "pw"} onClick={() => run("pw", async () => { await changeMyPassword(pw.current, pw.next); setPw({ current: "", next: "" }); }, "Password changed")}>
            Change password
          </Button>
        </div>
      </section>
      <section className={styles.card} aria-labelledby="notif">
        <h2 id="notif" className={styles.cardTitle}>Notifications</h2>
        {!prefs ? (
          <SkeletonLines lines={3} />
        ) : (
          <ul className={styles.list} style={{ marginTop: 12 }}>
            {PREFS.map(([k, label, hint]) => (
              <li key={k} className={styles.row}>
                <span className={styles.grow}>
                  <strong>{label}</strong>
                  <small>{hint}</small>
                </span>
                <Toggle id={`pref-${k}`} aria-label={label} checked={prefs[k]} onChange={(v) => toggle(k, v)} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className={styles.card} aria-labelledby="data">
        <h2 id="data" className={styles.cardTitle}>Privacy & data</h2>
        <p className={styles.muted}>Only you, the doctors you consult and authorised Clinicyza care staff can see your health information.</p>
        <div className={styles.actions} style={{ justifyContent: "flex-start" }}>
          <Button variant="secondary" iconLeft="download" loading={busy === "export"} onClick={() => run("export", async () => saveBlob(await exportMyData(), "clinicyza-my-data.json"), "Your data was downloaded")}>
            Download my data
          </Button>
          <Button variant="destructive" onClick={() => setDel(true)}>
            Delete my account
          </Button>
        </div>
      </section>
      <Modal open={del} onCancel={() => setDel(false)} title="Delete your account?" footer={null} centered width={460}>
        <p className={styles.muted}>Your personal details are removed and you can no longer sign in. Medical records are kept as the law requires, without your contact details. Cancel upcoming consultations first.</p>
        <div className={styles.page} style={{ gap: 12, marginTop: 12 }}>
          <TextField id="del-word" label="Type DELETE to confirm" value={confirm.word} onChange={(e) => setConfirm((c) => ({ ...c, word: e.target.value }))} />
          <PasswordField id="del-pw" label="Your password" value={confirm.password} onChange={(e) => setConfirm((c) => ({ ...c, password: e.target.value }))} />
          <div className={styles.actions}>
            <Button variant="secondary" onClick={() => setDel(false)}>Keep my account</Button>
            <Button variant="destructive" disabled={confirm.word !== "DELETE" || !confirm.password} loading={busy === "del"} onClick={() => run("del", async () => { await deleteMyAccount({ confirm: confirm.word, password: confirm.password }); router.replace("/patient/login"); }, "Your account was deleted")}>
              Delete account
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
