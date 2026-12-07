"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { pastConsultations } from "@/services/appointments";
import { OUTCOME_LABEL, dayOnly, timeOnly, viewerZone } from "@/lib/appointments";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import KpiCard from "@/ui-components/data-display/KpiCard";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Button from "@/ui-components/buttons/Button";
import SearchField from "@/ui-components/inputs/SearchField";
import SelectField from "@/ui-components/inputs/SelectField";
import DataTable from "@/ui-components/table/DataTable";
import DoctorAppointmentDrawer from "./DoctorAppointmentDrawer";
import styles from "./appointments.module.css";

/**
 * Past consultations (Doctor p.19): completed consultations with outcome, diagnoses (from the notes) and the
 * documents issued.
 */
export default function PastMain() {
  const tz = viewerZone();
  const [filters, setFilters] = useState({ search: "", outcome: "", page: 1 });
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [openId, setOpenId] = useState(null);

  const load = useCallback(() => pastConsultations({ search: filters.search || undefined, outcome: filters.outcome || undefined, page: filters.page }).then((d) => (setData(d), setError(null))).catch((e) => setError(e.message)), [filters]);
  useEffect(() => {
    const t = setTimeout(load, filters.search ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, filters.search]);
  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v?.target ? v.target.value : v, page: 1 }));

  const columns = [
    { title: "Patient", key: "patient", render: (_, a) => <span className={styles.who}><Avatar name={a.patient?.name ?? "?"} size="sm" /><span><strong>{a.patient?.name}</strong><small>{a.number}</small></span></span> },
    { title: "Date", key: "date", render: (_, a) => <span className="tabular">{dayOnly(a.startsAt, tz)} · {timeOnly(a.startsAt, tz)}</span> },
    { title: "Service", key: "service", render: (_, a) => a.service.name },
    { title: "Outcome", key: "outcome", render: (_, a) => (a.outcome ? <StatusBadge tone="success" size="sm" icon="check">{OUTCOME_LABEL[a.outcome]}</StatusBadge> : "—") },
    { title: "Diagnosis", key: "diagnosis", render: (_, a) => (a.diagnoses?.length ? <span className={styles.stack}>{a.diagnoses.map((d) => <span key={`${d.code}${d.title}`}>{d.code ? `${d.code} · ` : ""}{d.title}</span>)}</span> : <span className={styles.free}>—</span>) },
    { title: "Documents", key: "documents", render: (_, a) => (a.documents?.length ? <span className={styles.docChips}>{a.documents.map((d) => <StatusBadge key={d.id} tone={d.status === "void" ? "danger" : "lavender"} icon={null} size="sm">{d.number}</StatusBadge>)}</span> : "—") },
    { title: "Follow-up", key: "followUp", render: (_, a) => (a.followUpAt ? dayOnly(a.followUpAt, tz) : a.outcome === "follow_up" ? "Yes" : "No") },
    {
      title: <span className="sr-only">Open</span>,
      key: "open",
      hideable: false,
      width: 200,
      render: (_, a) => (
        <span className={styles.rowActions}>
          <Button size="sm" variant="secondary" href={`/doctor/consultations/${a.id}`}>
            Workspace
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setOpenId(a.id)}>
            Details
          </Button>
        </span>
      ),
    },
  ];

  const s = data?.stats;
  return (
    <>
      <PageHeader title="Past consultations" description="Completed consultations, newest first." />
      <div className={styles.kpis}>
        <KpiCard label="Completed this month" value={s?.completedMonth ?? "–"} loading={!s} />
        <KpiCard label="Documents issued" value={s?.documentsIssued ?? "–"} loading={!s} />
        <KpiCard label="Follow-up needed" value={s?.followUps ?? "–"} loading={!s} />
        <KpiCard label="Avg duration" value={s?.averageMinutes != null ? `${s.averageMinutes} min` : "–"} loading={!s} />
      </div>
      <div className={styles.toolbar}>
        <SearchField id="past-search" aria-label="Search past consultations" placeholder="Search patient or APT ID" value={filters.search} onChange={set("search")} />
        <SelectField id="past-outcome" aria-label="Outcome" value={filters.outcome} onChange={set("outcome")} options={[{ value: "", label: "Any outcome" }, ...Object.entries(OUTCOME_LABEL).map(([value, label]) => ({ value, label }))]} style={{ width: 200 }} />
      </div>
      {error ? (
        <ErrorState title="Couldn't load past consultations" description={error} onRetry={load} />
      ) : !data ? (
        <SkeletonLines lines={6} />
      ) : (
        <DataTable
          columns={columns}
          data={data.items}
          empty={{ icon: "history", title: "No completed consultations yet", description: "When you complete a consultation it appears here." }}
          pagination={data.total > data.pageSize ? { current: data.page, pageSize: data.pageSize, total: data.total, onChange: (page) => setFilters((f) => ({ ...f, page })) } : false}
        />
      )}
      <DoctorAppointmentDrawer id={openId} onClose={() => setOpenId(null)} onChanged={load} />
    </>
  );
}
