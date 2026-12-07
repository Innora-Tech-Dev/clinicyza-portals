"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { dayOnly, timeOnly } from "@/lib/appointments";
import { timeAgo } from "@/lib/format";
import { myPatients } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import KpiCard from "@/ui-components/data-display/KpiCard";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ErrorState from "@/ui-components/feedback/ErrorState";
import SearchField from "@/ui-components/inputs/SearchField";
import FilterTabs from "@/ui-components/navigation/FilterTabs";
import DataTable from "@/ui-components/table/DataTable";
import styles from "./patients.module.css";

const ENGAGEMENT = { frequent: { label: "Frequent", tone: "violet" }, returning: { label: "Returning", tone: "info" }, new: { label: "New", tone: "neutral" } };
const GENDER = { female: "Female", male: "Male", other: "Other" };

/** My patients (Doctor p.16): only people you've had an appointment with. */
export default function PatientsMain() {
  const [filters, setFilters] = useState({ tab: "all", search: "", page: 1 });
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => myPatients(filters).then((d) => (setData(d), setError(null))).catch((e) => setError(e.message)), [filters]);
  useEffect(() => {
    const t = setTimeout(load, filters.search ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, filters.search]);

  const columns = [
    {
      title: "Patient",
      key: "patient",
      render: (_, p) => (
        <span className={`${styles.who} ${p.followUp ? styles.followEdge : ""}`}>
          <Avatar name={p.name} size="sm" />
          <span>
            <strong>{p.name}</strong>
            <small>{[p.age != null && p.age, p.patientNumber].filter(Boolean).join(" · ")}</small>
            {p.followUp && <small className={styles.followTag}>Follow-up due</small>}
          </span>
        </span>
      ),
    },
    { title: "Gender", key: "gender", render: (_, p) => GENDER[p.gender] ?? "—" },
    { title: "Country", key: "country", render: (_, p) => p.country ?? "—" },
    { title: "Engagement", key: "engagement", render: (_, p) => <StatusBadge tone={ENGAGEMENT[p.engagement].tone} icon={null} size="sm">{ENGAGEMENT[p.engagement].label}</StatusBadge> },
    { title: "Visits", key: "visits", render: (_, p) => `${p.visits} · ${p.completed} completed` },
    { title: "Last visit", key: "last", render: (_, p) => (p.lastVisit ? <span className={styles.stack}>{dayOnly(p.lastVisit)}<small>{timeAgo(p.lastVisit)}</small></span> : "—") },
    { title: "Next appointment", key: "next", render: (_, p) => (p.nextVisit ? `${dayOnly(p.nextVisit)} ${timeOnly(p.nextVisit)}` : "No booking") },
    { title: "Allergy", key: "allergy", render: (_, p) => (p.allergies.length ? <StatusBadge tone="warning" icon="alert" size="sm">{p.allergies.join(", ")}</StatusBadge> : <span className={styles.muted}>None known</span>) },
    {
      title: <span className="sr-only">Actions</span>,
      key: "actions",
      hideable: false,
      render: (_, p) => (
        <span className={styles.rowActions}>
          <Button size="xs" variant="secondary" href={`/doctor/patients/${p.id}`}>
            Profile
          </Button>
          <Button size="xs" variant="ghost" href={`/doctor/medical-records?patient=${p.id}`}>
            Records
          </Button>
        </span>
      ),
    },
  ];

  const s = data?.stats;
  const c = data?.counts;
  return (
    <>
      <PageHeader title="My patients" description="Everyone you've had an appointment with. Violet edge = needs follow-up." />
      <div className={styles.kpis5}>
        <KpiCard label="Total patients" value={s?.total ?? "–"} loading={!s} />
        <KpiCard label="Seen this month" value={s?.seenThisMonth ?? "–"} loading={!s} />
        <KpiCard label="Frequent · 3+ visits" value={s?.frequent ?? "–"} loading={!s} />
        <KpiCard label="Needs follow-up" value={s?.followUp ?? "–"} loading={!s} highlight={s?.followUp ? "warning" : undefined} />
        <KpiCard label="Avg visits / patient" value={s?.avgVisits ?? "–"} loading={!s} />
      </div>
      <div className={styles.toolbar}>
        <FilterTabs
          value={filters.tab}
          onChange={(v) => setFilters((f) => ({ ...f, tab: v, page: 1 }))}
          options={[
            { value: "all", label: `All${c ? ` ${c.all}` : ""}` },
            { value: "recent", label: `Seen recently${c ? ` ${c.recent}` : ""}` },
            { value: "frequent", label: `Frequent${c ? ` ${c.frequent}` : ""}` },
            { value: "follow_up", label: `Needs follow-up${c ? ` ${c.followUp}` : ""}` },
          ]}
        />
        <SearchField id="patients-search" aria-label="Search patients" placeholder="Search name or patient ID" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))} />
      </div>
      {error ? (
        <ErrorState title="Couldn't load your patients" description={error} onRetry={load} />
      ) : !data ? (
        <SkeletonLines lines={6} />
      ) : (
        <DataTable
          columns={columns}
          data={data.items}
          rowKey="id"
          empty={{ icon: "users", title: filters.search || filters.tab !== "all" ? "No patients match" : "No patients yet", description: "Patients appear here after their first booking with you." }}
          pagination={data.total > data.pageSize ? { current: data.page, pageSize: data.pageSize, total: data.total, onChange: (page) => setFilters((f) => ({ ...f, page })) } : false}
        />
      )}
    </>
  );
}
