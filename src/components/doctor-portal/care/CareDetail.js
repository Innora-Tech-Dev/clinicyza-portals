"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Modal } from "antd";
import Link from "next/link";
import { dayOnly } from "@/lib/appointments";
import { careAction, careDetail } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Checkbox from "@/ui-components/inputs/Checkbox";
import SelectField from "@/ui-components/inputs/SelectField";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import TextField from "@/ui-components/inputs/TextField";
import styles from "./care.module.css";

const TONE = { done: "success", given: "success", due: "warning", overdue: "danger", upcoming: "neutral", scheduled: "neutral" };
const SITES = ["Left deltoid", "Right deltoid", "Left thigh", "Right thigh", "Oral"];

/** One enrolment (Doctor p.30-31; Admin p.58-60 read-only). */
export default function CareDetail({ id, role = "doctor" }) {
  const { message } = App.useApp();
  const ro = role !== "doctor";
  const [e, setE] = useState(null);
  const [error, setError] = useState(null);
  const [modal, setModal] = useState(null); // visit | result | dose
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => careDetail(role, id).then(setE).catch((x) => setError(x.message)), [role, id]);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);
  if (error) return <ErrorState title="Couldn't open this enrolment" description={error} />;
  if (!e) return <SkeletonLines lines={8} />;
  const act = async (action, body, ok = "Saved") => {
    setBusy(true);
    try {
      setE({ ...(await careAction(id, action, body)), patientInfo: e.patientInfo });
      message.success(ok);
      setModal(null);
      setForm({});
    } catch (x) {
      message.error(x.details?.[0]?.message ?? x.message);
    } finally {
      setBusy(false);
    }
  };
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }));
  const p = e.patientInfo;
  return (
    <div className={styles.page}>
      <Link href={ro ? "/admin/care-programmes" : e.programme === "antenatal" ? "/doctor/antenatal" : e.programme === "immunization" ? "/doctor/immunization" : `/doctor/patients/${p.id}`}>← {e.programmeLabel}</Link>
      <div className={styles.toolbar} style={{ justifyContent: "space-between" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24 }}>{p.name}</h1>
          <p className={styles.muted}>{[p.age != null && `${p.age} ${p.sex}`, p.patientNumber, `${e.programmeLabel} since ${dayOnly(e.startedAt)}`, e.doctor && `Dr: ${e.doctor}`].filter(Boolean).join(" · ")}</p>
        </div>
        <div className={styles.actions}>
          {p.allergies.length > 0 && <StatusBadge tone="warning" icon="alert">Allergies: {p.allergies.join(", ")}</StatusBadge>}
          <StatusBadge tone={e.status === "active" ? "success" : "neutral"} icon={null}>{e.status}</StatusBadge>
          {!ro && e.status === "active" && <Button size="sm" variant="secondary" onClick={() => act("status", { status: "completed" }, "Marked completed")}>Complete</Button>}
        </div>
      </div>

      {e.programme === "antenatal" && (
        <>
          <section className={styles.tracker} aria-label="Gestational age">
            <div>
              <small>Gestational age</small>
              <br />
              <strong>{e.gestation.weeks}+{e.gestation.days}</strong> <small>weeks · trimester {e.gestation.trimester}</small>
            </div>
            <div className={styles.bar} aria-hidden="true"><span style={{ width: `${Math.min(100, (e.gestation.totalDays / 280) * 100)}%` }} /></div>
            <div>
              <small>Due date</small>
              <br />
              <strong style={{ fontSize: 20 }}>{dayOnly(e.gestation.edd)}</strong>
            </div>
          </section>
          <div className={styles.grid2}>
            <section className={styles.card}>
              <h2>Visit schedule</h2>
              <ol className={styles.timeline}>
                {e.timeline.map((t) => (
                  <li key={t.week}>
                    <strong>{t.week} wk</strong>
                    <span>{t.label}<br /><small className={styles.muted}>{dayOnly(t.dueAt)}</small></span>
                    <StatusBadge tone={TONE[t.status]} icon={null} size="sm">{t.status}</StatusBadge>
                  </li>
                ))}
              </ol>
            </section>
            <section className={styles.card}>
              <div className={styles.toolbar} style={{ justifyContent: "space-between" }}>
                <h2 style={{ margin: 0 }}>Visits</h2>
                {!ro && <Button size="sm" onClick={() => setModal("visit")}>Record visit</Button>}
              </div>
              <ul className={styles.list}>
                {e.antenatal.visits.map((v) => <li key={v._id}><span><strong>{dayOnly(v.at)} · {v.gestationWeeks} wk</strong><br /><small className={styles.muted}>{[v.bp && `BP ${v.bp}`, v.weightKg && `${v.weightKg} kg`, v.fundalHeightCm && `SFH ${v.fundalHeightCm} cm`, v.fetalHeartRate && `FHR ${v.fetalHeartRate}`].filter(Boolean).join(" · ")}</small>{v.notes && <><br /><small>{v.notes}</small></>}</span></li>)}
                {!e.antenatal.visits.length && <p className={styles.muted}>No visits yet.</p>}
              </ul>
              <h2 style={{ marginTop: 20 }}>Scans & results</h2>
              <ul className={styles.list}>
                {e.antenatal.results.map((r) => <li key={r._id}><span><strong>{r.title}</strong> · {dayOnly(r.date)}{r.note && <><br /><small>{r.note}</small></>}</span></li>)}
              </ul>
              {!ro && <Button size="sm" variant="secondary" onClick={() => setModal("result")}>Add scan or result</Button>}
            </section>
          </div>
          <section className={styles.card}>
            <h2>Trimester checklists</h2>
            <div className={styles.grid2} style={{ gridTemplateColumns: "repeat(3, minmax(0,1fr))" }}>
              {Object.entries(e.checklists).map(([t, items]) => (
                <div key={t}>
                  <strong>Trimester {t}</strong>
                  {items.map(([key, label]) => (
                    <div key={key}><Checkbox disabled={ro || busy} checked={e.antenatal.checklist.includes(key)} onChange={(x) => act("checklist", { key, done: x.target.checked })}>{label}</Checkbox></div>
                  ))}
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {e.programme === "immunization" && (
        <section className={styles.card}>
          <div className={styles.toolbar} style={{ justifyContent: "space-between" }}>
            <h2 style={{ margin: 0 }}>Schedule · {e.given}/{e.total} given</h2>
            {!ro && <Button size="sm" variant="secondary" onClick={() => setModal("dose")}>Record other vaccine</Button>}
          </div>
          <table className={styles.grid}>
            <thead><tr><th>Vaccine</th><th>Dose</th><th>Due</th><th>Status</th><th>Given</th><th>Batch · site</th><th /></tr></thead>
            <tbody>
              {e.doses.map((d) => (
                <tr key={d.id}>
                  <td>{d.vaccine}</td><td>{d.doseNumber}</td><td>{dayOnly(d.dueAt)}</td>
                  <td><StatusBadge tone={TONE[d.status]} icon={null} size="sm">{d.status === "overdue" ? "Overdue" : d.status}</StatusBadge></td>
                  <td>{d.givenAt ? dayOnly(d.givenAt) : "—"}</td><td>{d.batch ? `${d.batch} · ${d.site}` : "—"}</td>
                  <td>{!ro && !d.givenAt && <Button size="xs" onClick={() => (setForm({ doseId: d.id, vaccine: d.vaccine, givenAt: new Date().toISOString().slice(0, 10), site: SITES[0] }), setModal("dose"))}>Record dose</Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {["chronic", "palliative"].includes(e.programme) && (
        <div className={styles.grid2}>
          <section className={styles.card}>
            <h2>{e.condition ? `${e.condition.code ? `${e.condition.code} · ` : ""}${e.condition.title}` : "Care plan"}</h2>
            <TextAreaField id="cp-plan" label="Care plan" rows={6} maxLength={5000} value={form.carePlan ?? e.plan.carePlan} onChange={set("carePlan")} disabled={ro} />
            <TextAreaField id="cp-goals" label="Goals" rows={3} maxLength={2000} value={form.goals ?? e.plan.goals} onChange={set("goals")} disabled={ro} />
            <TextField id="cp-every" label="Review every (days)" type="number" value={form.reviewEveryDays ?? e.plan.reviewEveryDays} onChange={set("reviewEveryDays")} disabled={ro} />
            {!ro && <div className={styles.actions} style={{ marginTop: 12 }}><Button loading={busy} onClick={() => act("plan", { carePlan: form.carePlan ?? e.plan.carePlan, goals: form.goals ?? e.plan.goals, reviewEveryDays: Number(form.reviewEveryDays ?? e.plan.reviewEveryDays) })}>Save plan</Button></div>}
          </section>
          <section className={styles.card}>
            <h2>Reviews · next {e.nextReviewAt ? dayOnly(e.nextReviewAt) : "—"} {e.reviewOverdue && <StatusBadge tone="danger" icon={null} size="sm">Overdue</StatusBadge>}</h2>
            {!ro && (
              <>
                <TextAreaField id="cp-note" label="Review note" rows={3} maxLength={2000} value={form.text ?? ""} onChange={set("text")} />
                <div className={styles.actions} style={{ margin: "8px 0 12px" }}><Button size="sm" disabled={(form.text ?? "").trim().length < 3} loading={busy} onClick={() => act("review", { text: form.text }, "Review recorded")}>Record review</Button></div>
              </>
            )}
            <ul className={styles.list}>{e.plan.notes.map((n) => <li key={n._id}><span><small className={styles.muted}>{dayOnly(n.at)}</small><br />{n.text}</span></li>)}</ul>
          </section>
        </div>
      )}

      <Modal open={Boolean(modal)} onCancel={() => (setModal(null), setForm({}))} title={{ visit: "Record antenatal visit", result: "Add scan or result", dose: "Record dose" }[modal]} footer={null} centered width={480}>
        <div className={styles.form} style={{ marginTop: 12 }}>
          {modal === "visit" && (
            <>
              <TextField id="v-at" label="Date" type="date" value={form.at ?? new Date().toISOString().slice(0, 10)} onChange={set("at")} />
              <TextField id="v-bp" label="Blood pressure" placeholder="118/76" value={form.bp ?? ""} onChange={set("bp")} />
              <TextField id="v-w" label="Weight (kg)" type="number" value={form.weightKg ?? ""} onChange={set("weightKg")} />
              <TextField id="v-sfh" label="Fundal height (cm)" type="number" value={form.fundalHeightCm ?? ""} onChange={set("fundalHeightCm")} />
              <TextField id="v-fhr" label="Fetal heart rate" type="number" value={form.fetalHeartRate ?? ""} onChange={set("fetalHeartRate")} />
              <TextAreaField id="v-notes" label="Notes" rows={3} maxLength={1000} value={form.notes ?? ""} onChange={set("notes")} fieldClassName={styles.span2} />
              <div className={`${styles.actions} ${styles.span2}`}><Button loading={busy} onClick={() => act("visit", { at: form.at, bp: form.bp || undefined, weightKg: form.weightKg ? Number(form.weightKg) : undefined, fundalHeightCm: form.fundalHeightCm ? Number(form.fundalHeightCm) : undefined, fetalHeartRate: form.fetalHeartRate ? Number(form.fetalHeartRate) : undefined, notes: form.notes || undefined }, "Visit recorded")}>Save visit</Button></div>
            </>
          )}
          {modal === "result" && (
            <>
              <TextField id="r-title" label="Title" placeholder="Anomaly scan" value={form.title ?? ""} onChange={set("title")} />
              <TextField id="r-date" label="Date" type="date" value={form.date ?? new Date().toISOString().slice(0, 10)} onChange={set("date")} />
              <TextAreaField id="r-note" label="Result / note" rows={3} maxLength={1000} value={form.note ?? ""} onChange={set("note")} fieldClassName={styles.span2} />
              <div className={`${styles.actions} ${styles.span2}`}><Button loading={busy} disabled={(form.title ?? "").length < 2} onClick={() => act("result", { title: form.title, date: form.date, note: form.note })}>Add</Button></div>
            </>
          )}
          {modal === "dose" && (
            <>
              <TextField id="d-vac" label="Vaccine" value={form.vaccine ?? ""} onChange={set("vaccine")} disabled={Boolean(form.doseId)} />
              <TextField id="d-date" label="Date given" type="date" value={form.givenAt ?? new Date().toISOString().slice(0, 10)} onChange={set("givenAt")} />
              <TextField id="d-batch" label="Batch number" value={form.batch ?? ""} onChange={set("batch")} />
              <SelectField id="d-site" label="Site" value={form.site ?? SITES[0]} onChange={set("site")} options={SITES.map((s) => ({ value: s, label: s }))} />
              <div className={`${styles.actions} ${styles.span2}`}><Button loading={busy} disabled={!form.batch || !(form.vaccine || form.doseId)} onClick={() => act("dose", { doseId: form.doseId, vaccine: form.vaccine, givenAt: form.givenAt ?? new Date().toISOString().slice(0, 10), batch: form.batch, site: form.site ?? SITES[0] }, "Dose recorded")}>Record dose</Button></div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}
