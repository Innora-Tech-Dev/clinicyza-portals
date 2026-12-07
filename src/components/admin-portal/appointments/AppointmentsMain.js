"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Input, Modal } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { doctorOptions, listServices } from "@/services/admin";
import { bulkAppointments, exportAppointments, listAppointments } from "@/services/appointments";
import { saveBlob } from "@/lib/api";
import { paymentLabel, STATUS_BADGE, dayOnly, timeOnly, viewerZone } from "@/lib/appointments";
import { addDays, wallParts, zonedToUtc } from "@/lib/timezone";
import Button from "@/ui-components/buttons/Button";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import KpiCard from "@/ui-components/data-display/KpiCard";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import SearchField from "@/ui-components/inputs/SearchField";
import SelectField from "@/ui-components/inputs/SelectField";
import DataTable from "@/ui-components/table/DataTable";
import AdminAppointmentDrawer from "./AdminAppointmentDrawer";
import CreateAppointmentModal from "./CreateAppointmentModal";
import styles from "./appointments.module.css";

const STATUSES = [
  { value: "", label: "All statuses" },
  { value: "upcoming", label: "Upcoming" },
  { value: "in_session", label: "In session" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "no_show", label: "No-show" },
  { value: "holds", label: "Held (not confirmed)" },
];
const RANGES = [
  { value: "", label: "Any date" },
  { value: "today", label: "Today" },
  { value: "next7", label: "Next 7 days" },
  { value: "past7", label: "Last 7 days" },
  { value: "past30", label: "Last 30 days" },
];

function rangeFor(key, tz) {
  const today = wallParts(new Date(), tz).date;
  const at = (d) => zonedToUtc(d, "00:00", tz).toISOString();
  if (key === "today") return { from: at(today), to: at(addDays(today, 1)) };
  if (key === "next7") return { from: at(today), to: at(addDays(today, 7)) };
  if (key === "past7") return { from: at(addDays(today, -7)), to: at(addDays(today, 1)) };
  if (key === "past30") return { from: at(addDays(today, -30)), to: at(addDays(today, 1)) };
  return {};
}

/** Care operations › Appointments (Admin p.12, p.16 mobile). */
export default function AppointmentsMain() {
  return (
    <PermissionGate permission="appointments">
      <Appointments />
    </PermissionGate>
  );
}

function Appointments() {
  const { message, modal } = App.useApp();
  const tz = viewerZone();
  const [filters, setFilters] = useState({ search: "", status: "", service: "", doctor: "", range: "", page: 1 });
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [services, setServices] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [creating, setCreating] = useState(false);
  // Deep link from the dashboard: ?open=<id> opens the record (wireframe p.3)
  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    const open = qs.get("open");
    if (!open && qs.get("create") !== "1") return undefined;
    const t = setTimeout(() => (open ? setOpenId(open) : setCreating(true)), 0);
    return () => clearTimeout(t);
  }, []);
  const [bulkCancel, setBulkCancel] = useState(null); // ids
  const [bulkReason, setBulkReason] = useState("");
  const [busy, setBusy] = useState(false);

  const query = useCallback((f) => ({ search: f.search || undefined, status: f.status || undefined, service: f.service || undefined, doctor: f.doctor || undefined, page: f.page, ...rangeFor(f.range, tz) }), [tz]);
  const load = useCallback(() => listAppointments("admin", query(filters)).then((d) => (setData(d), setError(null))).catch((e) => setError(e.message)), [filters, query]);
  useEffect(() => {
    const t = setTimeout(load, filters.search ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, filters.search]);
  useEffect(() => {
    listServices().then(setServices).catch(() => {});
    doctorOptions().then(setDoctors).catch(() => {});
  }, []);
  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v?.target ? v.target.value : v, page: 1 }));

  const download = async (params, name) => {
    try {
      saveBlob(await exportAppointments(params), name);
    } catch (e) {
      message.error(e.message);
    }
  };
  const remind = (ids) =>
    modal.confirm({
      title: `Send a reminder to ${ids.length} patient${ids.length === 1 ? "" : "s"}?`,
      content: "Only upcoming appointments are reminded; others are skipped.",
      okText: "Send reminder",
      onOk: async () => {
        const r = await bulkAppointments("remind", ids);
        message.success(`Reminders sent: ${r.done}${r.skipped ? ` · skipped ${r.skipped}` : ""}`);
        load();
      },
    });
  const runBulkCancel = async () => {
    setBusy(true);
    try {
      const r = await bulkAppointments("cancel", bulkCancel, bulkReason.trim());
      message.success(`Cancelled ${r.done}${r.skipped ? ` · skipped ${r.skipped}` : ""}${r.errors.length ? ` · ${r.errors.length} failed` : ""}`);
      setBulkCancel(null);
      setBulkReason("");
      load();
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  };

  const s = data?.stats;
  const columns = [
    { title: "ID", key: "number", render: (_, a) => <button type="button" className={styles.idLink} onClick={() => setOpenId(a.id)}>{a.number}</button> },
    { title: "Patient", key: "patient", render: (_, a) => <span className={styles.who}><Avatar name={a.patient?.name ?? "?"} size="sm" /><span>{a.patient?.name}</span></span> },
    { title: "Doctor", key: "doctor", render: (_, a) => a.doctor?.name },
    { title: "Service", key: "service", render: (_, a) => a.service.name },
    { title: "Date & time", key: "when", render: (_, a) => <span className="tabular">{dayOnly(a.startsAt, tz)} · {timeOnly(a.startsAt, tz)}</span> },
    { title: "Status", key: "status", render: (_, a) => <StatusBadge status={STATUS_BADGE[a.status]?.status} size="sm">{STATUS_BADGE[a.status]?.label}</StatusBadge> },
    { title: "Payment", key: "payment", render: (_, a) => <span className={styles.muted}>{paymentLabel(a)}</span> },
    { title: "Country", key: "country", dataIndex: "country" },
  ];

  return (
    <>
      <PageHeader
        title="Appointments"
        description="Every consultation across the platform."
        actions={
          <>
            <Button size="sm" variant="secondary" iconLeft="download" onClick={() => download(query(filters), `appointments-${new Date().toISOString().slice(0, 10)}.csv`)}>
              Export CSV
            </Button>
            <Button size="sm" iconLeft="plus" onClick={() => setCreating(true)}>
              Create appointment
            </Button>
          </>
        }
      />
      <div className={styles.kpis}>
        <KpiCard label="Today" value={s?.today ?? "–"} loading={!s} />
        <KpiCard label="Upcoming" value={s?.upcoming ?? "–"} loading={!s} />
        <KpiCard label="In session" value={s?.inSession ?? "–"} loading={!s} />
        <KpiCard label="Completed" value={s?.completed ?? "–"} loading={!s} />
        <KpiCard label="Cancelled" value={s?.cancelled ?? "–"} loading={!s} />
      </div>
      <div className={styles.toolbar}>
        <SearchField id="aa-search" aria-label="Search appointments" placeholder="Search ID, patient, doctor" value={filters.search} onChange={set("search")} />
        <SelectField id="aa-status" aria-label="Status" value={filters.status} onChange={set("status")} options={STATUSES} style={{ width: 190 }} />
        <SelectField id="aa-service" aria-label="Service" value={filters.service} onChange={set("service")} options={[{ value: "", label: "All services" }, ...services.map((x) => ({ value: x.id, label: x.name }))]} style={{ width: 200 }} showSearch />
        <SelectField id="aa-doctor" aria-label="Doctor" value={filters.doctor} onChange={set("doctor")} options={[{ value: "", label: "All doctors" }, ...doctors.map((d) => ({ value: d.id, label: d.name }))]} style={{ width: 190 }} showSearch />
        <SelectField id="aa-range" aria-label="Date" value={filters.range} onChange={set("range")} options={RANGES} style={{ width: 160 }} />
        {(filters.search || filters.status || filters.service || filters.doctor || filters.range) && (
          <button type="button" className={styles.clear} onClick={() => setFilters({ search: "", status: "", service: "", doctor: "", range: "", page: 1 })}>
            Clear all
          </button>
        )}
      </div>
      <DataTable
        columns={columns}
        data={data?.items ?? []}
        loading={!data && !error}
        error={error}
        onRetry={load}
        empty={{ icon: "calendar", title: "No appointments match", description: "Try another filter, or create an appointment." }}
        onRow={(a) => ({ onClick: (e) => !e.target.closest("input,button,label") && setOpenId(a.id), style: { cursor: "pointer" } })}
        bulkActions={[
          { label: "Send reminder", onClick: remind },
          { label: "Export", onClick: (ids) => download({ ids: ids.join(",") }, "appointments-selected.csv") },
          { label: "Cancel", danger: true, onClick: (ids) => setBulkCancel(ids) },
        ]}
        pagination={data && data.total > data.pageSize ? { current: data.page, pageSize: data.pageSize, total: data.total, onChange: (page) => setFilters((f) => ({ ...f, page })) } : false}
      />

      <AdminAppointmentDrawer id={openId} onClose={() => setOpenId(null)} onChanged={load} />
      <CreateAppointmentModal open={creating} onClose={() => setCreating(false)} onCreated={(a) => { setCreating(false); load(); setOpenId(a.id); }} />
      <Modal open={Boolean(bulkCancel)} title={`Cancel ${bulkCancel?.length ?? 0} appointment${bulkCancel?.length === 1 ? "" : "s"}?`} okText="Cancel appointments" okButtonProps={{ danger: true, disabled: !bulkReason.trim(), loading: busy }} cancelText="Keep them" onOk={runBulkCancel} onCancel={() => setBulkCancel(null)} centered destroyOnHidden>
        <div className={styles.form}>
          <p className={styles.muted}>Patients get a full refund (cancelled by Clinicyza) and an email with a one-tap rebooking link. Appointments that can&apos;t be cancelled are skipped.</p>
          <label className={styles.label} htmlFor="bulk-reason">Reason — patients will see this</label>
          <Input.TextArea id="bulk-reason" rows={3} maxLength={500} value={bulkReason} onChange={(e) => setBulkReason(e.target.value)} />
        </div>
      </Modal>
    </>
  );
}
