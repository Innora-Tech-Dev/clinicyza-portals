"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { dayOnly } from "@/lib/appointments";
import { adminPatients } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import KpiCard from "@/ui-components/data-display/KpiCard";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import SearchField from "@/ui-components/inputs/SearchField";
import SelectField from "@/ui-components/inputs/SelectField";
import DataTable from "@/ui-components/table/DataTable";
import styles from "./ops.module.css";

/** People › Patients (Admin p.20). */
export default function PatientsMain() {
  const [f, setF] = useState({ search: "", country: "", status: "", page: 1 });
  const [data, setData] = useState(null);
  const load = useCallback(() => adminPatients(f).then(setData).catch(() => setData({ items: [], total: 0, pageSize: 25, page: 1, stats: {} })), [f]);
  useEffect(() => {
    const t = setTimeout(load, f.search ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, f.search]);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v, page: 1 }));
  const s = data?.stats ?? {};
  return (
    <>
      <PageHeader title="Patients" description="Every patient account. Open a patient for appointments, records, payments, chats and activity." />
      <div className={styles.kpis}>
        <KpiCard label="Patients" value={s.total ?? "–"} loading={!data} />
        <KpiCard label="New · 30 days" value={s.new30d ?? "–"} loading={!data} />
        <KpiCard label="Active · 30 days" value={s.active30d ?? "–"} loading={!data} />
        <KpiCard label="Suspended" value={s.suspended ?? "–"} loading={!data} />
      </div>
      <div className={styles.toolbar}>
        <SearchField id="pt-search" aria-label="Search patients" placeholder="Name, email or patient ID" value={f.search} onChange={set("search")} />
        <SelectField id="pt-country" aria-label="Country" value={f.country} onChange={set("country")} options={[["", "All countries"], ["IT", "Italy"], ["ES", "Spain"], ["FR", "France"], ["DE", "Germany"]].map(([value, label]) => ({ value, label }))} style={{ width: 160 }} />
        <SelectField id="pt-status" aria-label="Status" value={f.status} onChange={set("status")} options={[["", "Any status"], ["active", "Active"], ["suspended", "Suspended"]].map(([value, label]) => ({ value, label }))} style={{ width: 150 }} />
      </div>
      {!data ? (
        <SkeletonLines lines={6} />
      ) : (
        <DataTable
          columns={[
            { title: "Patient", key: "n", render: (_, p) => <span><strong>{p.name}</strong><br /><small className={styles.muted}>{p.email}</small></span> },
            { title: "ID", key: "id", render: (_, p) => p.patientNumber ?? "—" },
            { title: "Country", key: "c", render: (_, p) => p.country ?? "—" },
            { title: "Visits", key: "v", render: (_, p) => p.visits },
            { title: "Last visit", key: "l", render: (_, p) => (p.lastVisit ? dayOnly(p.lastVisit) : "—") },
            { title: "Joined", key: "j", render: (_, p) => dayOnly(p.joined) },
            { title: "Status", key: "s", render: (_, p) => <StatusBadge tone={p.status === "active" ? "success" : "danger"} icon={null} size="sm">{p.status === "active" ? "Active" : "Suspended"}</StatusBadge> },
            { title: <span className="sr-only">Open</span>, key: "o", hideable: false, render: (_, p) => <Button size="xs" variant="secondary" href={`/admin/patients/all/${p.id}`}>Open</Button> },
          ]}
          data={data.items}
          empty={{ icon: "users", title: "No patients match" }}
          pagination={data.total > data.pageSize ? { current: data.page, pageSize: data.pageSize, total: data.total, onChange: (page) => setF((x) => ({ ...x, page })) } : false}
        />
      )}
    </>
  );
}
