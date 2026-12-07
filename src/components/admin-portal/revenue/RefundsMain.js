"use client";

import { useCallback, useEffect, useState } from "react";
import { saveBlob } from "@/lib/api";
import { exportCsv } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { listRefunds } from "@/services/appointments";
import { euro, when } from "@/lib/appointments";
import KpiCard from "@/ui-components/data-display/KpiCard";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import SelectField from "@/ui-components/inputs/SelectField";
import DataTable from "@/ui-components/table/DataTable";
import { PaymentDrawer } from "./PaymentsMain";
import styles from "./revenue.module.css";

const STATUS = {
  not_charged: { tone: "neutral", icon: "info", label: "Nothing charged" },
  pending: { tone: "info", icon: "clock", label: "Pending" },
  succeeded: { tone: "success", icon: "check", label: "Refunded" },
  failed: { tone: "danger", icon: "circleX", label: "Failed" },
};
const RULE = { free: "Cancelled 24 h+ before", late: "Late cancellation", staff: "Doctor / Clinicyza cancelled", manual: "Manual" };

/** Revenue › Refunds (Admin p.31): automatic (cancellation rules) and manual refunds. */
export default function RefundsMain() {
  return (
    <PermissionGate permission="payments_refunds">
      <Refunds />
    </PermissionGate>
  );
}

function Refunds() {
  const [filters, setFilters] = useState({ kind: "", status: "", from: "", to: "", page: 1 });
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [paymentId, setPaymentId] = useState(null);
  const load = useCallback(() => listRefunds({ kind: filters.kind || undefined, status: filters.status || undefined, from: filters.from || undefined, to: filters.to || undefined, page: filters.page }).then((d) => (setData(d), setError(null))).catch((e) => setError(e.message)), [filters]);
  useEffect(() => {
    load();
  }, [load]);
  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v, page: 1 }));
  const c = data?.counts ?? {};

  const columns = [
    { title: "Refund", key: "number", render: (_, r) => <strong>{r.number}</strong> },
    { title: "Patient", key: "patient", render: (_, r) => r.patient.name },
    { title: "Appointment", key: "appt", render: (_, r) => (r.appointment ? `${r.appointment.number} · ${r.appointment.service}` : "—") },
    { title: "Amount", key: "amount", align: "right", render: (_, r) => <span className="tabular">{euro(r.amount)}</span> },
    { title: "Type", key: "kind", render: (_, r) => <StatusBadge tone={r.kind === "automatic" ? "lavender" : "info"} size="sm" icon={null}>{r.kind === "automatic" ? "Automatic" : "Manual"}</StatusBadge> },
    { title: "Rule", key: "rule", render: (_, r) => RULE[r.rule] ?? r.rule ?? "—" },
    { title: "Status", key: "status", render: (_, r) => <StatusBadge tone={STATUS[r.status]?.tone} icon={STATUS[r.status]?.icon} size="sm">{STATUS[r.status]?.label ?? r.status}</StatusBadge> },
    { title: "Requested", key: "date", render: (_, r) => <span className="tabular">{when(r.createdAt)}{r.requestedBy ? ` · ${r.requestedBy}` : ""}</span> },
  ];

  return (
    <>
      <PageHeader title="Refunds" description="Automatic refunds from the cancellation rules, and manual ones issued from Payments." />
      <div className={styles.kpis}>
        <KpiCard label="Refunded" value={euro(c.succeeded?.amount ?? 0)} loading={!data} />
        <KpiCard label="Pending" value={c.pending?.count ?? 0} loading={!data} />
        <KpiCard label="Failed" value={c.failed?.count ?? 0} loading={!data} />
        <KpiCard label="Nothing charged" value={c.not_charged?.count ?? 0} loading={!data} />
      </div>
      <div className={styles.toolbar}>
        <SelectField id="rf-kind" aria-label="Type" value={filters.kind} onChange={set("kind")} options={[{ value: "", label: "All types" }, { value: "automatic", label: "Automatic" }, { value: "manual", label: "Manual" }]} style={{ width: 180 }} />
        <SelectField id="rf-status" aria-label="Status" value={filters.status} onChange={set("status")} options={[{ value: "", label: "All statuses" }, ...Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label }))]} style={{ width: 190 }} />
      
        <input type="date" aria-label="From" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value, page: 1 }))} style={{ height: 40, padding: "0 10px", borderRadius: 10, border: "1px solid var(--color-hairline)" }} />
        <input type="date" aria-label="To" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value, page: 1 }))} style={{ height: 40, padding: "0 10px", borderRadius: 10, border: "1px solid var(--color-hairline)" }} />
        <Button size="sm" variant="secondary" iconLeft="download" onClick={async () => saveBlob(await exportCsv("refunds", { ...filters, page: undefined }), "refunds.csv")}>
          Export CSV
        </Button>
        {data && <span className={styles.muted}>{data.total} refunds in this view</span>}
      </div>
      <DataTable
        columns={columns}
        data={data?.items ?? []}
        loading={!data && !error}
        error={error}
        onRetry={load}
        empty={{ icon: "undo", title: "No refunds", description: "Refunds appear when appointments are cancelled or refunded." }}
        onRow={(r) => ({ onClick: () => setPaymentId(r.paymentId), style: { cursor: "pointer" } })}
        pagination={data && data.total > data.pageSize ? { current: data.page, pageSize: data.pageSize, total: data.total, onChange: (page) => setFilters((f) => ({ ...f, page })) } : false}
      />
      <PaymentDrawer id={paymentId} onClose={() => setPaymentId(null)} onChanged={load} />
    </>
  );
}
