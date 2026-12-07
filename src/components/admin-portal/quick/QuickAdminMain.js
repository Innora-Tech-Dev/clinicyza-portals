"use client";

import { useCallback, useEffect, useState } from "react";
import { App } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { dayOnly, euro } from "@/lib/appointments";
import { doctorOptions } from "@/services/admin";
import { adminQuickRequests, adminQuickServices, assignQuick, quickStats, saveQuickService } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import Drawer from "@/ui-components/feedback/Drawer";
import Checkbox from "@/ui-components/inputs/Checkbox";
import SelectField from "@/ui-components/inputs/SelectField";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import TextField from "@/ui-components/inputs/TextField";
import Toggle from "@/ui-components/inputs/Toggle";
import Segmented from "@/ui-components/inputs/Segmented";
import DataTable from "@/ui-components/table/DataTable";
import styles from "../ops/ops.module.css";

const COUNTRIES = ["IT", "ES", "FR", "DE"];
const TYPES = [["text", "Text"], ["single", "Single choice"], ["multi", "Multiple choice"], ["yesno", "Yes / no"], ["file", "File upload"]];

/** Admin quick services: `view` = queue (p.18) | manage (p.35, p.70) | usage (p.71) | categories (p.72). */
export default function QuickAdminMain({ view = "manage" }) {
  if (view === "queue") return <Queue />;
  if (view === "usage" || view === "categories") return <Stats by={view === "usage" ? "byService" : "byCategory"} />;
  return <Manage />;
}

function Queue() {
  const { message } = App.useApp();
  const [status, setStatus] = useState("open");
  const [items, setItems] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const load = useCallback(() => adminQuickRequests(status === "unassigned" ? { unassigned: "true" } : status === "open" ? {} : { status }).then((xs) => setItems(status === "open" ? xs.filter((x) => ["submitted", "in_review"].includes(x.status)) : xs)).catch(() => setItems([])), [status]);
  useEffect(() => {
    const t = setTimeout(load, 0);
    doctorOptions().then(setDoctors).catch(() => {});
    return () => clearTimeout(t);
  }, [load]);
  return (
    <>
      <PageHeader title="Quick bookings" description="Questionnaire requests waiting for a doctor. Assign one, or let any available doctor pick it up." />
      <div className={styles.toolbar}>
        <Segmented value={status} onChange={setStatus} options={[{ value: "open", label: "Open" }, { value: "unassigned", label: "Unassigned" }, { value: "approved", label: "Approved" }, { value: "consultation", label: "Video needed" }, { value: "declined", label: "Declined" }]} />
      </div>
      {!items ? (
        <SkeletonLines lines={5} />
      ) : (
        <DataTable
          columns={[
            { title: "Request", key: "n", render: (_, r) => <span><strong>{r.number}</strong><br /><small className={styles.muted}>{dayOnly(r.createdAt)}</small></span> },
            { title: "Patient", key: "p", render: (_, r) => r.patient?.name },
            { title: "Service", key: "s", render: (_, r) => `${r.service} · ${r.country}` },
            { title: "Red flags", key: "f", render: (_, r) => (r.redFlags ? <StatusBadge tone="danger" icon="alert" size="sm">{r.redFlags}</StatusBadge> : "—") },
            { title: "Price", key: "pr", render: (_, r) => euro(r.priceCents) },
            { title: "Status", key: "st", render: (_, r) => <span>{r.statusLabel}{r.overdue && <><br /><small style={{ color: "var(--color-danger)" }}>Overdue</small></>}</span> },
            { title: "Doctor", key: "d", render: (_, r) => (["submitted", "in_review"].includes(r.status) ? <SelectField id={`qa-${r.id}`} aria-label="Assign doctor" placeholder="Assign" value={r.doctorId ?? undefined} onChange={async (v) => { try { await assignQuick(r.id, v); message.success("Doctor assigned"); load(); } catch (e) { message.error(e.message); } }} options={doctors.map((x) => ({ value: x.id, label: x.name }))} style={{ width: 180 }} /> : r.doctor ?? "—") },
          ]}
          data={items}
          empty={{ icon: "zap", title: "No requests" }}
        />
      )}
    </>
  );
}

const blank = () => ({ slug: "", name: "", category: "", summary: "", eligibility: "", slaHours: 24, prices: COUNTRIES.map((c) => ({ country: c, cents: 2500 })), questions: [], active: true });

function Manage() {
  const { message } = App.useApp();
  const [items, setItems] = useState(null);
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => adminQuickServices().then(setItems).catch(() => setItems([])), []);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);
  const set = (patch) => setEdit((e) => ({ ...e, ...patch }));
  const setQ = (i, patch) => setEdit((e) => ({ ...e, questions: e.questions.map((q, j) => (j === i ? { ...q, ...patch } : q)) }));
  const move = (i, d) => setEdit((e) => {
    const qs = [...e.questions];
    const [x] = qs.splice(i, 1);
    qs.splice(Math.max(0, Math.min(qs.length, i + d)), 0, x);
    return { ...e, questions: qs };
  });
  const save = async () => {
    setBusy(true);
    try {
      const { id, price, ...body } = edit;
      await saveQuickService(id, { ...body, prices: body.prices.filter((p) => p.cents != null) });
      message.success("Saved");
      setEdit(null);
      load();
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHeader title="Quick services" description="Questionnaire services with a fixed price per country and a review time (SLA)." actions={<Button iconLeft="plus" onClick={() => setEdit(blank())}>New quick service</Button>} />
      {!items ? (
        <SkeletonLines lines={5} />
      ) : (
        <DataTable
          columns={[
            { title: "Service", key: "n", render: (_, s) => <span><strong>{s.name}</strong><br /><small className={styles.muted}>{s.category} · /{s.slug}</small></span> },
            { title: "Prices", key: "p", render: (_, s) => s.prices.map((p) => `${p.country} ${euro(p.cents)}`).join(" · ") },
            { title: "Questions", key: "q", render: (_, s) => `${s.questions.length} · ${s.questions.filter((q) => q.redFlags.length).length} with red flags` },
            { title: "SLA", key: "sla", render: (_, s) => `${s.slaHours} h` },
            { title: "Status", key: "st", render: (_, s) => <StatusBadge tone={s.active ? "success" : "neutral"} icon={null} size="sm">{s.active ? "Live" : "Hidden"}</StatusBadge> },
            { title: <span className="sr-only">Edit</span>, key: "e", hideable: false, render: (_, s) => <Button size="xs" variant="secondary" onClick={() => setEdit(JSON.parse(JSON.stringify(s)))}>Edit</Button> },
          ]}
          data={items}
          empty={{ icon: "zap", title: "No quick services" }}
        />
      )}
      <Drawer open={Boolean(edit)} onClose={() => setEdit(null)} eyebrow="Quick service" title={edit?.name || "New quick service"} width={720} footer={edit && <Button loading={busy} onClick={save}>Save</Button>}>
        {edit && (
          <div className={styles.stack}>
            <div className={styles.form}>
              <TextField id="qs-name" label="Name" value={edit.name} onChange={(e) => set({ name: e.target.value })} />
              <TextField id="qs-slug" label="URL slug" value={edit.slug} onChange={(e) => set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} />
              <TextField id="qs-cat" label="Category" value={edit.category} onChange={(e) => set({ category: e.target.value })} />
              <TextField id="qs-sla" label="Review within (hours)" type="number" value={edit.slaHours} onChange={(e) => set({ slaHours: Number(e.target.value) || 24 })} />
              <TextAreaField id="qs-summary" label="Summary" rows={2} maxLength={300} value={edit.summary} onChange={(e) => set({ summary: e.target.value })} fieldClassName={styles.span2} />
              <TextAreaField id="qs-elig" label="Eligibility notes" rows={2} maxLength={1000} value={edit.eligibility} onChange={(e) => set({ eligibility: e.target.value })} fieldClassName={styles.span2} />
              {COUNTRIES.map((c) => {
                const p = edit.prices.find((x) => x.country === c);
                return <TextField key={c} id={`qs-price-${c}`} label={`Price ${c} (€, empty = not offered)`} type="number" value={p ? p.cents / 100 : ""} onChange={(e) => set({ prices: [...edit.prices.filter((x) => x.country !== c), ...(e.target.value === "" ? [] : [{ country: c, cents: Math.round(Number(e.target.value) * 100) }])] })} />;
              })}
              <Toggle id="qs-active" label="Live for patients" checked={edit.active} onChange={(v) => set({ active: v })} />
            </div>
            <h3 style={{ margin: "8px 0 0" }}>Questions</h3>
            {edit.questions.map((q, i) => (
              <div key={i} className={styles.card} style={{ padding: 14 }}>
                <div className={styles.form}>
                  <TextField id={`q-label-${i}`} label={`Question ${i + 1}`} value={q.label} onChange={(e) => setQ(i, { label: e.target.value })} fieldClassName={styles.span2} />
                  <TextField id={`q-key-${i}`} label="Key" value={q.key} onChange={(e) => setQ(i, { key: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "_") })} />
                  <SelectField id={`q-type-${i}`} label="Type" value={q.type} onChange={(v) => setQ(i, { type: v, options: ["single", "multi"].includes(v) ? q.options : [], redFlags: v === "yesno" ? q.redFlags.filter((r) => ["yes", "no"].includes(r)) : q.redFlags })} options={TYPES.map(([value, label]) => ({ value, label }))} />
                  {["single", "multi"].includes(q.type) && <TextAreaField id={`q-opts-${i}`} label="Options (one per line)" rows={3} maxLength={2000} value={q.options.join("\n")} onChange={(e) => setQ(i, { options: e.target.value.split("\n") })} fieldClassName={styles.span2} />}
                  {["single", "multi", "yesno"].includes(q.type) && (
                    <div className={styles.span2}>
                      <span className={styles.muted}>Red-flag answers</span>
                      <div className={styles.actions}>
                        {(q.type === "yesno" ? ["yes", "no"] : q.options.filter(Boolean)).map((o) => (
                          <Checkbox key={o} checked={q.redFlags.includes(o)} onChange={(e) => setQ(i, { redFlags: e.target.checked ? [...q.redFlags, o] : q.redFlags.filter((r) => r !== o) })}>{o}</Checkbox>
                        ))}
                      </div>
                    </div>
                  )}
                  <Checkbox checked={q.required} onChange={(e) => setQ(i, { required: e.target.checked })}>Required</Checkbox>
                </div>
                <div className={styles.actions} style={{ justifyContent: "flex-end", marginTop: 8 }}>
                  <Button size="xs" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</Button>
                  <Button size="xs" variant="ghost" disabled={i === edit.questions.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</Button>
                  <Button size="xs" variant="ghost" onClick={() => set({ questions: edit.questions.filter((_, j) => j !== i) })}>Remove</Button>
                </div>
              </div>
            ))}
            <Button variant="soft" iconLeft="plus" onClick={() => set({ questions: [...edit.questions, { key: `q${edit.questions.length + 1}`, type: "yesno", label: "", help: "", options: [], required: true, redFlags: [] }] })}>Add question</Button>
          </div>
        )}
      </Drawer>
    </>
  );
}

function Stats({ by }) {
  const [days, setDays] = useState(90);
  const [data, setData] = useState(null);
  useEffect(() => {
    quickStats(days).then(setData).catch(() => setData({ byService: [], byCategory: [], total: 0, open: 0 }));
  }, [days]);
  return (
    <>
      <PageHeader title={by === "byService" ? "Quick services · usage" : "Quick services · category performance"} description={data ? `${data.total} requests · ${data.open} open` : ""} actions={<Segmented value={days} onChange={setDays} options={[{ value: 30, label: "30D" }, { value: 90, label: "90D" }, { value: 365, label: "12M" }]} />} />
      {!data ? (
        <SkeletonLines lines={5} />
      ) : (
        <DataTable
          columns={[
            { title: by === "byService" ? "Service" : "Category", key: "l", render: (_, r) => <strong>{r.label}</strong> },
            { title: "Requests", key: "r", render: (_, r) => r.requests },
            { title: "Approved", key: "a", render: (_, r) => r.approved },
            { title: "Video needed", key: "c", render: (_, r) => r.consultation },
            { title: "Declined", key: "d", render: (_, r) => r.declined },
            { title: "Open", key: "o", render: (_, r) => r.open },
            { title: "Approval rate", key: "ar", render: (_, r) => (r.approvalRate != null ? `${r.approvalRate}%` : "—") },
            { title: "Avg decision", key: "h", render: (_, r) => (r.avgHours != null ? `${r.avgHours} h` : "—") },
            { title: "With red flags", key: "rf", render: (_, r) => r.redFlags },
            { title: "Booked value", key: "v", render: (_, r) => euro(r.value) },
          ]}
          data={data[by].map((r) => ({ ...r, id: r.label }))}
          empty={{ icon: "zap", title: "No requests in this period" }}
        />
      )}
    </>
  );
}
