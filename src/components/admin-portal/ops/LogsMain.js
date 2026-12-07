"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { adminLogs } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import Drawer from "@/ui-components/feedback/Drawer";
import EmptyState from "@/ui-components/feedback/EmptyState";
import SelectField from "@/ui-components/inputs/SelectField";
import DataTable from "@/ui-components/table/DataTable";
import styles from "./ops.module.css";

const TITLES = { api: "API log", errors: "Error log", audit: "Audit log", payments: "Payments (Revolut) log" };

/** Logs (Admin p.74-76) + global audit log: level badges, time filter, JSON payload drawer. */
export default function LogsMain({ kind }) {
  const [hours, setHours] = useState(24);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(null);
  const load = useCallback(() => (kind === "payments" ? Promise.resolve({ items: [], total: 0, pageSize: 25, page: 1 }) : adminLogs(kind, { hours: hours || undefined, page, pageSize: 50 })).then(setData).catch(() => setData({ items: [], total: 0, pageSize: 50, page: 1 })), [kind, hours, page]);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);
  const level = (r) => (kind === "api" ? (r.status >= 500 ? ["danger", r.status] : r.status >= 400 ? ["warning", r.status] : ["success", r.status]) : kind === "errors" ? ["danger", r.source ?? "error"] : ["info", r.actorRole ?? "system"]);
  const columns = [
    { title: "Time", key: "t", render: (_, r) => new Date(r.createdAt).toLocaleString("en-GB") },
    { title: "Level", key: "l", render: (_, r) => { const [tone, label] = level(r); return <StatusBadge tone={tone} icon={null} size="sm">{label}</StatusBadge>; } },
    { title: kind === "audit" ? "Action" : kind === "api" ? "Request" : "Message", key: "m", render: (_, r) => (kind === "api" ? `${r.method} ${r.path} · ${r.durationMs ?? "?"} ms` : kind === "audit" ? `${r.action}${r.targetLabel ? ` · ${r.targetLabel}` : ""}` : r.message) },
    { title: kind === "audit" ? "Who" : "Ref", key: "w", render: (_, r) => (kind === "audit" ? r.actorName ?? "system" : r.requestId ?? "") },
    { title: <span className="sr-only">Details</span>, key: "d", hideable: false, render: (_, r) => <Button size="xs" variant="ghost" onClick={() => setOpen(r)}>JSON</Button> },
  ];
  return (
    <>
      <PageHeader title={TITLES[kind]} description={kind === "payments" ? "Revolut webhook events appear here once payments are connected." : "Newest first. Open a row for the full JSON payload."} />
      <div className={styles.toolbar}>
        <SelectField id="log-hours" aria-label="Time range" value={hours} onChange={(v) => (setHours(v), setPage(1))} options={[[1, "Last hour"], [24, "Last 24 hours"], [168, "Last 7 days"], [720, "Last 30 days"], [0, "All time"]].map(([value, label]) => ({ value, label }))} style={{ width: 180 }} />
      </div>
      {!data ? (
        <SkeletonLines lines={6} />
      ) : kind === "payments" ? (
        <EmptyState icon="card" title="No payment webhooks yet" description="Bookings confirm without payment until Revolut is connected." />
      ) : (
        <DataTable columns={columns} data={data.items.map((r) => ({ ...r, id: r._id }))} empty={{ icon: "terminal", title: "Nothing logged in this period" }} pagination={data.total > data.pageSize ? { current: data.page, pageSize: data.pageSize, total: data.total, onChange: setPage } : false} />
      )}
      <Drawer open={Boolean(open)} onClose={() => setOpen(null)} eyebrow={TITLES[kind]} title="Payload" width={640}>
        {open && <pre className={styles.pre}>{JSON.stringify(open, null, 2)}</pre>}
      </Drawer>
    </>
  );
}
