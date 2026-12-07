"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Modal } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { saveBlob } from "@/lib/api";
import { dayOnly } from "@/lib/appointments";
import { auditCoverage, auditDashboard, auditIndicators, auditRegisters, catalogueHealth, controlledDrugs, createSavedAudit, exportSavedAudit, repeatAnalytics, runSavedAudit, savedAudits } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import ChartCard from "@/ui-components/charts/ChartCard";
import HorizontalBars from "@/ui-components/charts/HorizontalBars";
import StackedBar from "@/ui-components/charts/StackedBar";
import KpiCard from "@/ui-components/data-display/KpiCard";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import Checkbox from "@/ui-components/inputs/Checkbox";
import Segmented from "@/ui-components/inputs/Segmented";
import TextField from "@/ui-components/inputs/TextField";
import DataTable from "@/ui-components/table/DataTable";
import Link from "next/link";
import styles from "../ops/ops.module.css";

const LIGHT = { green: ["success", "On target"], amber: ["warning", "Close"], red: ["danger", "Off target"], grey: ["neutral", "No data"] };

function Scorecards({ items }) {
  return (
    <div className={styles.kpis} style={{ gridTemplateColumns: "repeat(4, minmax(0,1fr))" }}>
      {items.map((i) => (
        <div key={i.key} className={styles.card}>
          <small className={styles.muted}>{i.label}</small>
          <div style={{ fontSize: 28, fontWeight: 700, margin: "6px 0" }}>{i.value != null ? `${i.value}%` : "—"}</div>
          <small className={styles.muted}>{i.numerator}/{i.denominator} · target {i.lowerIsBetter ? "≤" : "≥"}{i.target}%</small>
          <div style={{ marginTop: 8 }}><StatusBadge tone={LIGHT[i.status][0]} icon={null} size="sm">{LIGHT[i.status][1]}</StatusBadge></div>
        </div>
      ))}
    </div>
  );
}

function CoverageChart({ items }) {
  return items.length ? <StackedBar series={["Given", "Due", "Overdue", "Scheduled"]} rows={items.map((c) => ({ label: `${c.vaccine} (${c.coverage ?? 0}%)`, values: [c.given, c.due, c.overdue, c.scheduled] }))} /> : <p className={styles.muted}>No immunization schedules yet.</p>;
}

/** Clinical audit pages (Admin p.29, p.61-64) and prescription audits (p.55-57). */
export default function AuditPages({ view }) {
  if (view === "dashboard") return <Dashboard />;
  if (view === "registers") return <Registers />;
  if (view === "vaccinations") return <Vaccinations />;
  if (view === "indicators") return <Indicators />;
  if (view === "saved") return <Saved />;
  if (view === "analytics") return <RepeatAnalyticsView />;
  if (view === "controlled") return <Controlled />;
  return <Catalogue />;
}

function Dashboard() {
  const [d, setD] = useState(null);
  useEffect(() => {
    auditDashboard({ days: 90 }).then(setD).catch(() => setD({ indicators: [], coverage: [], registers: [] }));
  }, []);
  if (!d) return <SkeletonLines lines={8} />;
  return (
    <>
      <PageHeader title="Clinical audit" description="Last 90 days. Indicators are computed from the records each time — targets are editable in code for now." />
      <Scorecards items={d.indicators} />
      <div className={styles.form}>
        <ChartCard title="Vaccination coverage"><CoverageChart items={d.coverage} /></ChartCard>
        <ChartCard title="Largest disease registers">{d.registers.length ? <HorizontalBars items={d.registers.map((r) => ({ label: `${r.code} · ${r.title}`, value: r.patients }))} /> : <p className={styles.muted}>No coded diagnoses yet.</p>}</ChartCard>
      </div>
    </>
  );
}

function Registers() {
  const [items, setItems] = useState(null);
  const [open, setOpen] = useState(null);
  useEffect(() => {
    auditRegisters().then(setItems).catch(() => setItems([]));
  }, []);
  return (
    <>
      <PageHeader title="Disease registers" description="Patients per diagnosis, from consultation notes, and how many have a care plan." />
      {!items ? <SkeletonLines lines={5} /> : <DataTable columns={[{ title: "Code", key: "c", render: (_, r) => r.code }, { title: "Condition", key: "t", render: (_, r) => r.title }, { title: "Patients", key: "p", render: (_, r) => r.patients }, { title: "In a care plan", key: "i", render: (_, r) => r.inCarePlan }, { title: "Last diagnosed", key: "l", render: (_, r) => dayOnly(r.lastDiagnosed) }, { title: <span className="sr-only">Open</span>, key: "o", hideable: false, render: (_, r) => r.code !== "—" && <Button size="xs" variant="secondary" onClick={async () => setOpen((await auditRegisters(r.code))[0])}>Patients</Button> }]} data={items.map((r) => ({ ...r, id: `${r.code}-${r.title}` }))} empty={{ icon: "clipboard", title: "No coded diagnoses yet" }} />}
      <Modal open={Boolean(open)} onCancel={() => setOpen(null)} footer={null} title={open && `${open.code} · ${open.title}`} centered>
        <ul className={styles.list}>{open?.list.map((p) => <li key={p.id}><Link href={`/admin/patients/all/${p.id}`}>{p.name}</Link><small>{p.patientNumber} · {p.country}</small></li>)}</ul>
      </Modal>
    </>
  );
}

function Vaccinations() {
  const [items, setItems] = useState(null);
  useEffect(() => {
    auditCoverage().then(setItems).catch(() => setItems([]));
  }, []);
  return (
    <>
      <PageHeader title="Vaccinations" description="Coverage by vaccine across active immunization schedules." />
      {!items ? <SkeletonLines lines={5} /> : (
        <>
          <ChartCard title="Coverage"><CoverageChart items={items} /></ChartCard>
          <DataTable columns={[["Vaccine", "vaccine"], ["Given", "given"], ["Due", "due"], ["Overdue", "overdue"], ["Scheduled", "scheduled"]].map(([title, k]) => ({ title, key: k, render: (_, r) => r[k] })).concat([{ title: "Coverage", key: "cv", render: (_, r) => `${r.coverage ?? 0}%` }])} data={items.map((r) => ({ ...r, id: r.vaccine }))} empty={{ icon: "syringe", title: "No doses yet" }} />
        </>
      )}
    </>
  );
}

function Indicators() {
  const [days, setDays] = useState(90);
  const [d, setD] = useState(null);
  useEffect(() => {
    auditIndicators({ days }).then(setD).catch(() => setD({ items: [] }));
  }, [days]);
  return (
    <>
      <PageHeader title="Clinical indicators" description="Target vs actual for the period." actions={<Segmented value={days} onChange={setDays} options={[{ value: 30, label: "30D" }, { value: 90, label: "90D" }, { value: 365, label: "12M" }]} />} />
      {!d ? <SkeletonLines lines={5} /> : <DataTable columns={[{ title: "Indicator", key: "l", render: (_, i) => i.label }, { title: "Actual", key: "v", render: (_, i) => (i.value != null ? `${i.value}%` : "—") }, { title: "Numerator / denominator", key: "n", render: (_, i) => `${i.numerator} / ${i.denominator}` }, { title: "Target", key: "t", render: (_, i) => `${i.lowerIsBetter ? "≤" : "≥"}${i.target}%` }, { title: "Status", key: "s", render: (_, i) => <StatusBadge tone={LIGHT[i.status][0]} icon={null} size="sm">{LIGHT[i.status][1]}</StatusBadge> }]} data={d.items.map((i) => ({ ...i, id: i.key }))} />}
    </>
  );
}

function Saved() {
  const { message } = App.useApp();
  const [data, setData] = useState(null);
  const [creating, setCreating] = useState(false);
  const [f, setF] = useState(() => { const now = new Date(); const from = new Date(now); from.setDate(from.getDate() - 90); return { name: "", indicators: [], from: from.toISOString().slice(0, 10), to: now.toISOString().slice(0, 10) }; });
  const [results, setResults] = useState({});
  const load = useCallback(() => savedAudits().then(setData).catch(() => setData({ items: [], catalogue: [] })), []);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);
  const run = async (a) => {
    try {
      const r = await runSavedAudit(a.id);
      setResults((x) => ({ ...x, [a.id]: r.results }));
      message.success("Audit run");
      load();
    } catch (e) {
      message.error(e.message);
    }
  };
  return (
    <>
      <PageHeader title="Saved audits" description="A fixed set of indicators over a fixed period. Re-running gives the same figures for the same period; export to CSV or PDF." actions={<Button iconLeft="plus" onClick={() => setCreating(true)}>New audit</Button>} />
      {!data ? <SkeletonLines lines={5} /> : !data.items.length ? <p className={styles.muted}>No saved audits yet.</p> : data.items.map((a) => (
        <section key={a.id} className={styles.card} style={{ marginBottom: 12 }}>
          <div className={styles.head}>
            <div>
              <h2 style={{ margin: 0, fontSize: 18 }}>{a.name}</h2>
              <small className={styles.muted}>{dayOnly(a.from)} – {dayOnly(a.to)} · {a.indicators.length} indicators · {a.runs} runs{a.lastRun ? ` · last ${new Date(a.lastRun.at).toLocaleString("en-GB")}` : ""}</small>
            </div>
            <div className={styles.actions}>
              <Button size="sm" onClick={() => run(a)}>Run audit</Button>
              <Button size="sm" variant="secondary" disabled={!a.lastRun} onClick={async () => saveBlob(await exportSavedAudit(a.id, "csv"), `${a.name}.csv`)}>CSV</Button>
              <Button size="sm" variant="secondary" disabled={!a.lastRun} onClick={async () => saveBlob(await exportSavedAudit(a.id, "pdf"), `${a.name}.pdf`)}>PDF</Button>
            </div>
          </div>
          {(results[a.id] ?? a.lastRun?.results) && <Scorecards items={results[a.id] ?? a.lastRun.results} />}
        </section>
      ))}
      <Modal open={creating} onCancel={() => setCreating(false)} title="New saved audit" footer={null} centered width={520}>
        <div className={styles.stack} style={{ marginTop: 12 }}>
          <TextField id="sa-name" label="Name" value={f.name} onChange={(e) => setF((x) => ({ ...x, name: e.target.value }))} />
          <div className={styles.form}>
            <TextField id="sa-from" label="From" type="date" value={f.from} onChange={(e) => setF((x) => ({ ...x, from: e.target.value }))} />
            <TextField id="sa-to" label="To" type="date" value={f.to} onChange={(e) => setF((x) => ({ ...x, to: e.target.value }))} />
          </div>
          {(data?.catalogue ?? []).map((i) => <Checkbox key={i.key} checked={f.indicators.includes(i.key)} onChange={(e) => setF((x) => ({ ...x, indicators: e.target.checked ? [...x.indicators, i.key] : x.indicators.filter((k) => k !== i.key) }))}>{i.label}</Checkbox>)}
          <Button disabled={f.name.length < 2 || !f.indicators.length} onClick={async () => {
            try {
              await createSavedAudit(f);
              message.success("Audit saved");
              setCreating(false);
              load();
            } catch (e) {
              message.error(e.details?.[0]?.message ?? e.message);
            }
          }}>Save audit</Button>
        </div>
      </Modal>
    </>
  );
}

function RepeatAnalyticsView() {
  const [days, setDays] = useState(90);
  const [d, setD] = useState(null);
  useEffect(() => {
    repeatAnalytics(days).then(setD).catch(() => setD({ total: 0, byStatus: {}, byDoctor: [], topMedicines: [] }));
  }, [days]);
  if (!d) return <SkeletonLines lines={5} />;
  return (
    <>
      <PageHeader title="Repeat-Rx analytics" actions={<Segmented value={days} onChange={setDays} options={[{ value: 30, label: "30D" }, { value: 90, label: "90D" }, { value: 365, label: "12M" }]} />} />
      <div className={styles.kpis}>
        <KpiCard label="Requests" value={d.total} />
        <KpiCard label="Approved / sent" value={(d.byStatus.approved ?? 0) + (d.byStatus.sent_to_pharmacy ?? 0)} />
        <KpiCard label="Declined" value={d.byStatus.declined ?? 0} />
        <KpiCard label="Open" value={(d.byStatus.submitted ?? 0) + (d.byStatus.reviewing ?? 0)} />
      </div>
      <div className={styles.form}>
        <ChartCard title="Most requested medicines">{d.topMedicines.length ? <HorizontalBars items={d.topMedicines} variant="violet" /> : <p className={styles.muted}>No requests.</p>}</ChartCard>
        <DataTable columns={[{ title: "Doctor", key: "l", render: (_, r) => r.label }, { title: "Requests", key: "r", render: (_, r) => r.requests }, { title: "Approved", key: "a", render: (_, r) => r.approved }, { title: "Declined", key: "d", render: (_, r) => r.declined }, { title: "Avg decision", key: "h", render: (_, r) => (r.avgHours != null ? `${r.avgHours} h` : "—") }]} data={d.byDoctor.map((r) => ({ ...r, id: r.label }))} />
      </div>
    </>
  );
}

function Controlled() {
  const [items, setItems] = useState(null);
  useEffect(() => {
    controlledDrugs(90).then(setItems).catch(() => setItems([]));
  }, []);
  return (
    <>
      <PageHeader title="Controlled-drug audit" description="Every controlled prescription in the last 90 days, with risk badges." />
      {!items ? <SkeletonLines lines={5} /> : <DataTable columns={[{ title: "Prescription", key: "n", render: (_, r) => <span><strong>{r.number}</strong><br /><small className={styles.muted}>{dayOnly(r.sentAt)} · {r.status}</small></span> }, { title: "Patient", key: "p", render: (_, r) => r.patient && <Link href={`/admin/patients/all/${r.patient.id}`}>{r.patient.name}</Link> }, { title: "Doctor", key: "d", render: (_, r) => r.doctor }, { title: "Medicines", key: "m", render: (_, r) => r.medicines.join("; ") }, { title: "Risk", key: "r", render: (_, r) => <span><StatusBadge tone={r.risk === "high" ? "danger" : r.risk === "medium" ? "warning" : "success"} icon={null} size="sm">{r.risk}</StatusBadge>{r.risks.map((x) => <small key={x} className={styles.muted} style={{ display: "block" }}>{x}</small>)}</span> }]} data={items} empty={{ icon: "shieldAlert", title: "No controlled prescriptions in this period" }} />}
    </>
  );
}

function Catalogue() {
  const [items, setItems] = useState(null);
  useEffect(() => {
    catalogueHealth().then(setItems).catch(() => setItems([]));
  }, []);
  return (
    <>
      <PageHeader title="Catalogue health" description="Formulary entries with missing data — fix them in Catalogue › Medications." />
      {!items ? <SkeletonLines lines={5} /> : <DataTable columns={[{ title: "Medication", key: "n", render: (_, m) => <span><strong>{m.name}</strong>{!m.active && <small className={styles.muted}> · inactive</small>}</span> }, { title: "ATC", key: "a", render: (_, m) => m.atcCode || "—" }, { title: "Issues", key: "i", render: (_, m) => (m.issues.length ? m.issues.map((x) => <StatusBadge key={x} tone="warning" icon={null} size="sm">{x}</StatusBadge>) : <StatusBadge tone="success" icon={null} size="sm">Complete</StatusBadge>) }]} data={items} />}
    </>
  );
}
