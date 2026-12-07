"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Modal } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { dayOnly } from "@/lib/appointments";
import { careEnrol, careList, careSchedules, myPatients } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import SearchField from "@/ui-components/inputs/SearchField";
import SelectField from "@/ui-components/inputs/SelectField";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import TextField from "@/ui-components/inputs/TextField";
import Segmented from "@/ui-components/inputs/Segmented";
import DataTable from "@/ui-components/table/DataTable";
import IcdPicker from "../clinical/IcdPicker";
import styles from "./care.module.css";

const TITLES = { antenatal: ["Antenatal care", "Pregnancies you follow: gestational age, contacts due and overdue."], immunization: ["Immunization", "Vaccine schedules and doses — overdue doses first."], chronic: ["Chronic disease", "Care plans and review dates for long-term conditions."], palliative: ["Palliative care", "Care plans, goals and frequent reviews."] };

/** Care programme list (Doctor p.30-31; Admin p.28, p.58-60). `role="admin"` is read-only across all doctors. */
export default function CareList({ programme, role = "doctor" }) {
  const [status, setStatus] = useState("active");
  const [search, setSearch] = useState("");
  const [data, setData] = useState(null);
  const [enrolling, setEnrolling] = useState(false);
  const load = useCallback(() => careList(role, { programme, status, search }).then(setData).catch(() => setData({ items: [], stats: {} })), [role, programme, status, search]);
  useEffect(() => {
    const t = setTimeout(load, search ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, search]);
  const base = role === "admin" ? `/admin/care-programmes/view` : "/doctor/care";
  const cols = [
    { title: "Patient", key: "p", render: (_, e) => <strong>{e.patient.name}</strong> },
    ...(role === "admin" ? [{ title: "Doctor", key: "d", render: (_, e) => e.doctor }] : []),
    ...(programme === "antenatal"
      ? [
          { title: "Gestation", key: "g", render: (_, e) => (e.gestation ? `${e.gestation.weeks}+${e.gestation.days} wk · T${e.gestation.trimester}` : "—") },
          { title: "Due date", key: "edd", render: (_, e) => (e.gestation ? dayOnly(e.gestation.edd) : "—") },
          { title: "Next contact", key: "n", render: (_, e) => (e.nextContact ? `${e.nextContact.week} wk · ${e.nextContact.label.split(" · ")[0]}` : "—") },
          { title: "Status", key: "s", render: (_, e) => (e.overdueContacts ? <StatusBadge tone="danger" icon="alert" size="sm">{e.overdueContacts} overdue</StatusBadge> : <StatusBadge tone="success" icon={null} size="sm">On track</StatusBadge>) },
          { title: "Risk", key: "r", render: (_, e) => (e.risk === "high" ? <StatusBadge tone="warning" icon={null} size="sm">High</StatusBadge> : "Low") },
        ]
      : programme === "immunization"
        ? [
            { title: "Schedule", key: "sc", render: (_, e) => e.schedule },
            { title: "Given", key: "g", render: (_, e) => `${e.given} / ${e.total}` },
            { title: "Status", key: "s", render: (_, e) => (e.overdue ? <StatusBadge tone="danger" icon="alert" size="sm">{e.overdue} overdue</StatusBadge> : e.due ? <StatusBadge tone="warning" icon={null} size="sm">{e.due} due</StatusBadge> : <StatusBadge tone="success" icon={null} size="sm">Up to date</StatusBadge>) },
          ]
        : [
            { title: "Condition", key: "c", render: (_, e) => (e.condition ? `${e.condition.code ? `${e.condition.code} · ` : ""}${e.condition.title}` : "—") },
            { title: "Next review", key: "r", render: (_, e) => (e.nextReviewAt ? <span>{dayOnly(e.nextReviewAt)} {e.reviewOverdue && <StatusBadge tone="danger" icon={null} size="sm">Overdue</StatusBadge>}</span> : "—") },
          ]),
    { title: "Since", key: "since", render: (_, e) => dayOnly(e.startedAt) },
    { title: <span className="sr-only">Open</span>, key: "o", hideable: false, render: (_, e) => <Button size="xs" variant="secondary" href={`${base}/${e.id}`}>Open</Button> },
  ];
  return (
    <>
      <PageHeader title={TITLES[programme][0]} description={TITLES[programme][1]} actions={role === "doctor" && <Button iconLeft="plus" onClick={() => setEnrolling(true)}>Enrol patient</Button>} />
      <div className={styles.toolbar}>
        <Segmented value={status} onChange={setStatus} options={[{ value: "active", label: "Active" }, { value: "completed", label: "Completed" }, { value: "all", label: "All" }]} />
        <SearchField id="care-search" aria-label="Search patients" placeholder="Search patients" value={search} onChange={(e) => setSearch(e.target.value)} />
        {data && <span className={styles.muted}>{data.stats.total} enrolled · {data.stats.overdue} need attention</span>}
      </div>
      {!data ? <SkeletonLines lines={5} /> : <DataTable columns={cols} data={data.items} empty={{ icon: "heart", title: "Nobody enrolled yet" }} />}
      {enrolling && <EnrolModal programme={programme} onClose={() => setEnrolling(false)} onDone={() => (setEnrolling(false), load())} />}
    </>
  );
}

export function EnrolModal({ programme: fixed, patientId, onClose, onDone }) {
  const { message } = App.useApp();
  const [patients, setPatients] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [f, setF] = useState({ programme: fixed ?? "chronic", patient: patientId ?? null, lmp: "", risk: "low", schedule: "adult_routine", startAt: new Date().toISOString().slice(0, 10), condition: [], carePlan: "", goals: "", reviewEveryDays: 90 });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!patientId) myPatients({}).then((d) => setPatients(d.items)).catch(() => {});
    careSchedules().then(setSchedules).catch(() => {});
  }, [patientId]);
  const set = (patch) => setF((x) => ({ ...x, ...patch }));
  const submit = async () => {
    setBusy(true);
    try {
      const body = { patient: f.patient, programme: f.programme };
      if (f.programme === "antenatal") Object.assign(body, { lmp: f.lmp, risk: f.risk });
      if (f.programme === "immunization") Object.assign(body, { schedule: f.schedule, startAt: f.startAt });
      if (["chronic", "palliative"].includes(f.programme)) Object.assign(body, { condition: f.condition[0], carePlan: f.carePlan, goals: f.goals, reviewEveryDays: Number(f.reviewEveryDays) || 90 });
      const e = await careEnrol(body);
      message.success("Enrolled");
      onDone(e);
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open onCancel={onClose} title="Enrol in a care programme" footer={null} centered width={520}>
      <div className={styles.page} style={{ gap: 12, marginTop: 12 }}>
        {!fixed && <SelectField id="en-prog" label="Programme" value={f.programme} onChange={(v) => set({ programme: v })} options={[["antenatal", "Antenatal care"], ["immunization", "Immunization"], ["chronic", "Chronic disease"], ["palliative", "Palliative care"]].map(([value, label]) => ({ value, label }))} />}
        {!patientId && <SelectField id="en-patient" label="Patient" showSearch={{ optionFilterProp: "label" }} value={f.patient ?? undefined} onChange={(v) => set({ patient: v })} options={patients.map((p) => ({ value: p.id, label: p.name }))} />}
        {f.programme === "antenatal" && (
          <>
            <TextField id="en-lmp" label="First day of the last period" type="date" value={f.lmp} onChange={(e) => set({ lmp: e.target.value })} />
            <SelectField id="en-risk" label="Risk" value={f.risk} onChange={(v) => set({ risk: v })} options={[{ value: "low", label: "Low" }, { value: "high", label: "High" }]} />
          </>
        )}
        {f.programme === "immunization" && (
          <>
            <SelectField id="en-sched" label="Schedule" value={f.schedule} onChange={(v) => set({ schedule: v })} options={schedules.map((s) => ({ value: s.key, label: `${s.label} · ${s.doses.length} doses` }))} />
            <TextField id="en-start" label="Start date" type="date" value={f.startAt} onChange={(e) => set({ startAt: e.target.value })} />
          </>
        )}
        {["chronic", "palliative"].includes(f.programme) && (
          <>
            <IcdPicker id="en-icd" label="Condition" value={f.condition} onChange={(v) => set({ condition: v.slice(-1) })} max={1} />
            <TextAreaField id="en-plan" label="Care plan" rows={3} maxLength={5000} value={f.carePlan} onChange={(e) => set({ carePlan: e.target.value })} />
            <TextAreaField id="en-goals" label="Goals" rows={2} maxLength={2000} value={f.goals} onChange={(e) => set({ goals: e.target.value })} />
            <TextField id="en-review" label="Review every (days)" type="number" value={f.reviewEveryDays} onChange={(e) => set({ reviewEveryDays: e.target.value })} />
          </>
        )}
        <div className={styles.actions}>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={busy} disabled={!f.patient || (f.programme === "antenatal" && !f.lmp) || (["chronic", "palliative"].includes(f.programme) && !f.condition.length)} onClick={submit}>Enrol</Button>
        </div>
      </div>
    </Modal>
  );
}
