"use client";

import { useCallback, useEffect, useState } from "react";
import { App, DatePicker } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { listServices } from "@/services/admin";
import { createBroadcast, listBroadcasts } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import Checkbox from "@/ui-components/inputs/Checkbox";
import SelectField from "@/ui-components/inputs/SelectField";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import TextField from "@/ui-components/inputs/TextField";
import DataTable from "@/ui-components/table/DataTable";
import styles from "./notifications.module.css";

const AUDIENCE = { patients: "All patients", doctors: "All doctors", country: "Patients in a country", service: "Patients of a service", individual: "One person" };

/** Notifications composer + history (Admin p.17). */
export default function BroadcastsMain() {
  const { message } = App.useApp();
  const [form, setForm] = useState({ title: "", body: "", audience: { kind: "patients", country: "IT", service: "", email: "" }, channels: { inApp: true, email: false }, scheduledAt: null });
  const [services, setServices] = useState([]);
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => listBroadcasts().then(setHistory).catch(() => {}), []);
  useEffect(() => {
    const t = setTimeout(load, 0);
    listServices().then(setServices).catch(() => {});
    return () => clearTimeout(t);
  }, [load]);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setAud = (patch) => setForm((f) => ({ ...f, audience: { ...f.audience, ...patch } }));
  const submit = async () => {
    setBusy(true);
    try {
      const a = form.audience;
      const r = await createBroadcast({ ...form, audience: { kind: a.kind, ...(a.kind === "country" && { country: a.country }), ...(a.kind === "service" && { service: a.service }), ...(a.kind === "individual" && { email: a.email }) } });
      message.success(r.message ?? "Broadcast created");
      set({ title: "", body: "" });
      setTimeout(load, 1500);
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHeader title="Notifications" description="Send an announcement in-app and by email. Never include clinical details." />
      <section className={styles.card} aria-label="Composer">
        <div className={styles.form}>
          <TextField id="bc-title" label="Title" value={form.title} onChange={(e) => set({ title: e.target.value })} fieldClassName={styles.span2} />
          <TextAreaField id="bc-body" label="Message" rows={4} maxLength={1000} value={form.body} onChange={(e) => set({ body: e.target.value })} fieldClassName={styles.span2} />
          <SelectField id="bc-aud" label="Audience" value={form.audience.kind} onChange={(v) => setAud({ kind: v })} options={Object.entries(AUDIENCE).map(([value, label]) => ({ value, label }))} />
          {form.audience.kind === "country" && <SelectField id="bc-country" label="Country" value={form.audience.country} onChange={(v) => setAud({ country: v })} options={["IT", "ES", "FR", "DE"].map((c) => ({ value: c, label: c }))} />}
          {form.audience.kind === "service" && <SelectField id="bc-service" label="Service" value={form.audience.service || undefined} onChange={(v) => setAud({ service: v })} options={services.map((s) => ({ value: s.id ?? s._id, label: s.name }))} />}
          {form.audience.kind === "individual" && <TextField id="bc-email" label="Email" value={form.audience.email} onChange={(e) => setAud({ email: e.target.value })} />}
          <div>
            <p className={styles.muted}>Channels</p>
            <Checkbox checked={form.channels.inApp} onChange={(e) => set({ channels: { ...form.channels, inApp: e.target.checked } })}>In-app</Checkbox>
            <Checkbox checked={form.channels.email} onChange={(e) => set({ channels: { ...form.channels, email: e.target.checked } })}>Email</Checkbox>
            <p className={styles.muted}>SMS comes later.</p>
          </div>
          <label>
            <p className={styles.muted}>Schedule (optional)</p>
            <DatePicker showTime={{ format: "HH:mm" }} format="DD MMM YYYY · HH:mm" value={form.scheduledAt} onChange={(d) => set({ scheduledAt: d })} aria-label="Send at" />
          </label>
        </div>
        <div className={styles.actions}>
          <Button loading={busy} disabled={form.title.length < 3 || form.body.length < 3} onClick={() => submit()}>
            {form.scheduledAt ? "Schedule" : "Send now"}
          </Button>
        </div>
      </section>
      <h2 style={{ fontSize: 18, margin: "24px 0 12px" }}>History</h2>
      <DataTable
        columns={[
          { title: "Title", key: "t", render: (_, b) => b.title },
          { title: "Audience", key: "a", render: (_, b) => `${AUDIENCE[b.audience.kind]}${b.audience.country ? ` · ${b.audience.country}` : ""}${b.audience.email ? ` · ${b.audience.email}` : ""}` },
          { title: "Channels", key: "c", render: (_, b) => [b.channels.inApp && "In-app", b.channels.email && "Email"].filter(Boolean).join(" + ") },
          { title: "Status", key: "s", render: (_, b) => <StatusBadge tone={b.status === "sent" ? "success" : b.status === "failed" ? "danger" : "info"} icon={null} size="sm">{b.status}</StatusBadge> },
          { title: "When", key: "w", render: (_, b) => new Date(b.sentAt ?? b.scheduledAt ?? b.createdAt).toLocaleString("en-GB") },
          { title: "Recipients", key: "r", render: (_, b) => `${b.recipients}${b.channels.email ? ` · ${b.emailed} emailed` : ""}` },
          { title: "By", key: "b", render: (_, b) => b.createdBy },
        ]}
        data={history}
        empty={{ icon: "megaphone", title: "No broadcasts yet" }}
      />
    </>
  );
}
