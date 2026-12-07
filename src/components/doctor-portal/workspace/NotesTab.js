"use client";

import { useEffect, useRef, useState } from "react";
import { DatePicker } from "antd";
import dayjs from "dayjs";
import { env } from "@/config/env";
import { DURATION_LABEL, timeOnly } from "@/lib/appointments";
import { saveConsultationNote } from "@/services/clinical";
import SelectField from "@/ui-components/inputs/SelectField";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import Toggle from "@/ui-components/inputs/Toggle";
import Icon from "@/ui-components/icons/Icon";
import IcdPicker from "../clinical/IcdPicker";
import styles from "./workspace.module.css";

const TEMPLATES = {
  "": null,
  general: { label: "General", objective: "General appearance: \nVital signs reported: \nExamination on video: " },
  dermatology: { label: "Dermatology", objective: "Distribution: \nMorphology: \nSigns of infection: \nPhotos reviewed: " },
  respiratory: { label: "Respiratory", objective: "Breathing on video: \nCough: \nTemperature reported: \nRed flags (SOB, chest pain): " },
  mental: { label: "Mental health", objective: "Mood: \nSleep: \nRisk assessment: \nPHQ-9 / GAD-7: " },
};

/**
 * SOAP notes with autosave (Doctor p.10): Subjective, Objective, Assessment with ICD-11 diagnoses, Plan,
 * follow-up toggle + date, and a private note the patient never sees.
 */
export default function NotesTab({ ws, onSaveState, onOverview }) {
  const [note, setNote] = useState(ws.note);
  const [saved, setSaved] = useState({ state: "idle", at: ws.note?.updatedAt ?? null });
  const pending = useRef(null);
  const timer = useRef(null);
  const editable = ws.editable;

  const flush = async () => {
    const body = pending.current;
    if (!body) return;
    pending.current = null;
    setSaved({ state: "saving", at: null });
    onSaveState?.({ state: "saving" });
    try {
      const r = await saveConsultationNote(ws.appointment.id, body);
      setSaved({ state: "saved", at: r.savedAt });
      onSaveState?.({ state: "saved", at: r.savedAt });
    } catch {
      pending.current = { ...body, ...pending.current };
      setSaved({ state: "error", at: null });
      onSaveState?.({ state: "error" });
      timer.current = setTimeout(flush, 4000);
    }
  };
  const update = (patch) => {
    setNote((n) => ({ ...n, ...patch }));
    pending.current = { ...pending.current, ...patch };
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 900);
  };
  // Save what's pending when leaving the tab, and when the page is closed or reloaded (keepalive request)
  useEffect(() => {
    const id = ws.appointment.id;
    const onHide = () => {
      if (!pending.current) return;
      const body = JSON.stringify(pending.current);
      pending.current = null;
      fetch(`${env.apiBaseUrl}/doctor/consultations/${id}/notes`, { method: "PUT", body, keepalive: true, credentials: "include", headers: { "Content-Type": "application/json", "X-Client": "web" } }).catch(() => {});
    };
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      clearTimeout(timer.current);
      if (pending.current) saveConsultationNote(id, pending.current).catch(() => {});
    };
  }, [ws.appointment.id]);

  const intake = ws.appointment.intake ?? {};
  return (
    <div className={styles.stack}>
      <section className={styles.card} aria-labelledby="from-overview">
        <div className={styles.cardHead}>
          <h2 id="from-overview" className={styles.eyebrow}>
            From the overview
          </h2>
          <button type="button" className={styles.link} onClick={onOverview}>
            Open overview
          </button>
        </div>
        <p className={styles.label}>Reason for visit</p>
        <p className={styles.reason}>{intake.reason || "No reason given."}</p>
        <ul className={styles.tags}>
          {intake.duration && <li>{DURATION_LABEL[intake.duration] ?? intake.duration}</li>}
          {intake.files?.length > 0 && <li>{intake.files.length} file{intake.files.length > 1 ? "s" : ""} uploaded</li>}
          {ws.previous && <li>Last visit {new Date(ws.previous.startsAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}{ws.previous.diagnoses[0] ? ` · ${ws.previous.diagnoses[0].title}` : ""}</li>}
          {(ws.patient.medications ?? []).length > 0 && <li>On {ws.patient.medications.join(", ")}</li>}
        </ul>
      </section>

      <section className={styles.card} aria-labelledby="soap-title">
        <div className={styles.cardHead}>
          <h2 id="soap-title" className={styles.cardTitle}>
            SOAP notes
          </h2>
          <span className={styles.headTools}>
            <span className={saved.state === "error" ? styles.saveErr : styles.saveOk} role="status">
              <Icon name={saved.state === "error" ? "alert" : "check"} size={14} strokeWidth={2.4} />
              {saved.state === "saving" ? "Saving…" : saved.state === "error" ? "Not saved — retrying" : saved.at ? `Autosaved ${timeOnly(saved.at)}` : "Autosave on"}
            </span>
            <SelectField
              id="soap-template"
              aria-label="Template"
              value={note.template ?? ""}
              disabled={!editable}
              style={{ width: 190 }}
              onChange={(v) => {
                const t = TEMPLATES[v];
                update({ template: v, ...(t && !note.objective?.trim() && { objective: t.objective }) });
              }}
              options={Object.entries(TEMPLATES).map(([value, t]) => ({ value, label: t ? `Template: ${t.label}` : "No template" }))}
            />
          </span>
        </div>
        {!editable && <p className={styles.notice}>This appointment was cancelled or missed — notes are read-only.</p>}
        <div className={styles.stack}>
          <TextAreaField id="soap-s" label="S · Subjective" rows={4} maxLength={5000} value={note.subjective} onChange={(e) => update({ subjective: e.target.value })} disabled={!editable} />
          <TextAreaField id="soap-o" label="O · Objective" rows={4} maxLength={5000} value={note.objective} onChange={(e) => update({ objective: e.target.value })} disabled={!editable} />
          <div>
            <IcdPicker id="soap-icd" label="A · Assessment — diagnosis (ICD-11)" value={note.diagnoses} onChange={(v) => update({ diagnoses: v })} disabled={!editable} />
            <TextAreaField id="soap-a" label="Assessment notes" rows={2} maxLength={3000} value={note.assessment} onChange={(e) => update({ assessment: e.target.value })} disabled={!editable} fieldClassName={styles.topGap} />
          </div>
          <TextAreaField id="soap-p" label="P · Plan" rows={4} maxLength={5000} value={note.plan} onChange={(e) => update({ plan: e.target.value })} disabled={!editable} />
          <div className={styles.followUp}>
            <Toggle id="soap-follow" label="Follow-up needed" checked={note.followUp?.needed} disabled={!editable} onChange={(v) => update({ followUp: { needed: v, at: v ? note.followUp?.at ?? null : null } })} />
            {note.followUp?.needed && (
              <label className={styles.inline}>
                Date
                <DatePicker
                  showTime={{ format: "HH:mm", minuteStep: 15 }}
                  format="DD MMM YYYY · HH:mm"
                  value={note.followUp.at ? dayjs(note.followUp.at) : null}
                  onChange={(d) => update({ followUp: { needed: true, at: d ? d.toISOString() : null } })}
                  disabled={!editable}
                  aria-label="Follow-up date"
                />
              </label>
            )}
          </div>
          <div className={styles.privateNote}>
            <TextAreaField id="soap-private" label="Private note (not visible to patient)" rows={2} maxLength={3000} value={note.privateNote} onChange={(e) => update({ privateNote: e.target.value })} disabled={!editable} />
          </div>
        </div>
      </section>
    </div>
  );
}
