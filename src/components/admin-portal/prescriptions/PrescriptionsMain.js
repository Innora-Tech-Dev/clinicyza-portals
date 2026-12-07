"use client";

import { useCallback, useEffect, useState } from "react";
import { App } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PdfViewer from "@/components/shared/documents/PdfViewer";
import { dayOnly } from "@/lib/appointments";
import { adminPrescriptions, adminResend } from "@/services/clinical";
import { doctorOptions } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Checkbox from "@/ui-components/inputs/Checkbox";
import SearchField from "@/ui-components/inputs/SearchField";
import SelectField from "@/ui-components/inputs/SelectField";
import DataTable from "@/ui-components/table/DataTable";
import styles from "./prescriptions.module.css";

const STATUS = {
  draft: { label: "Draft", tone: "neutral", icon: "pencil" },
  sent: { label: "Sent", tone: "info", icon: "send" },
  viewed: { label: "Sent", tone: "info", icon: "send" },
  dispensed: { label: "Dispensed", tone: "success", icon: "check" },
  void: { label: "Cancelled", tone: "danger", icon: "circleX" },
};
const statusOf = (d) => (d.status === "void" ? "void" : d.dispensedAt ? "dispensed" : d.status);

/** Clinical › Prescriptions (Admin p.26): every prescription issued, with pharmacy delivery. */
export default function PrescriptionsMain() {
  const { message } = App.useApp();
  const [filters, setFilters] = useState({ doctor: "", status: "", controlled: false, days: "30", search: "", page: 1 });
  const [doctors, setDoctors] = useState([]);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [viewing, setViewing] = useState(null);

  useEffect(() => {
    doctorOptions().then(setDoctors).catch(() => {});
  }, []);
  const load = useCallback(() => adminPrescriptions(filters).then((d) => (setData(d), setError(null))).catch((e) => setError(e.message)), [filters]);
  useEffect(() => {
    const t = setTimeout(load, filters.search ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, filters.search]);
  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v?.target ? (v.target.type === "checkbox" ? v.target.checked : v.target.value) : v, page: 1 }));

  const columns = [
    { title: "RX ID", key: "number", render: (_, d) => <strong className="tabular">{d.number}</strong> },
    { title: "Patient", key: "patient", render: (_, d) => d.patient?.name },
    {
      title: "Medication",
      key: "med",
      render: (_, d) => (
        <span className={styles.stack}>
          <strong>
            {d.firstItem?.name ?? "—"}
            {d.itemCount > 1 ? ` +${d.itemCount - 1}` : ""}
          </strong>
          <small>{d.firstItem?.detail}</small>
        </span>
      ),
    },
    { title: "Doctor", key: "doctor", render: (_, d) => d.doctor?.name },
    { title: "Issued", key: "issued", render: (_, d) => dayOnly(d.sentAt ?? d.createdAt) },
    { title: "Pharmacy", key: "pharmacy", render: (_, d) => (d.sentToPharmacyAt ? d.pharmacy?.name : "—") },
    {
      title: "Status",
      key: "status",
      render: (_, d) => {
        const s = STATUS[statusOf(d)];
        return (
          <span className={styles.badges}>
            <StatusBadge tone={s.tone} icon={s.icon} size="sm">
              {s.label}
            </StatusBadge>
            {d.controlled && <StatusBadge tone="warning" icon="shieldAlert" size="sm">Controlled</StatusBadge>}
            {d.overrides?.length > 0 && <StatusBadge tone="danger" icon="alert" size="sm">Override</StatusBadge>}
          </span>
        );
      },
    },
    { title: <span className="sr-only">Open</span>, key: "open", hideable: false, render: (_, d) => <Button size="xs" variant="secondary" disabled={d.status === "draft"} onClick={() => setViewing(d)}>View</Button> },
  ];

  const s = data?.stats;
  return (
    <>
      <PageHeader title="Prescriptions" description={s ? `${s.issued} issued in the last ${s.days} days${s.withinHourRate != null ? ` · ${s.withinHourRate}% sent to pharmacy within 1 h` : ""}` : "Every prescription issued on Clinicyza."} />
      <div className={styles.toolbar}>
        <SearchField id="rx-search" aria-label="Search prescriptions" placeholder="Search RX, patient, doctor or medication" value={filters.search} onChange={set("search")} />
        <SelectField id="rx-doctor" aria-label="Doctor" value={filters.doctor} onChange={set("doctor")} options={[{ value: "", label: "All doctors" }, ...doctors.map((d) => ({ value: d.id, label: d.name }))]} style={{ width: 200 }} />
        <SelectField id="rx-status" aria-label="Status" value={filters.status} onChange={set("status")} options={[{ value: "", label: "Any status" }, { value: "sent", label: "Sent" }, { value: "dispensed", label: "Dispensed" }, { value: "draft", label: "Draft" }, { value: "void", label: "Cancelled" }]} style={{ width: 160 }} />
        <SelectField id="rx-days" aria-label="Period" value={filters.days} onChange={set("days")} options={[{ value: "7", label: "Last 7 days" }, { value: "30", label: "Last 30 days" }, { value: "90", label: "Last 90 days" }, { value: "365", label: "Last 12 months" }]} style={{ width: 160 }} />
        <Checkbox checked={filters.controlled} onChange={set("controlled")}>
          Controlled only
        </Checkbox>
      </div>
      {error ? (
        <ErrorState title="Couldn't load prescriptions" description={error} onRetry={load} />
      ) : !data ? (
        <SkeletonLines lines={6} />
      ) : (
        <DataTable
          columns={columns}
          data={data.items}
          empty={{ icon: "pill", title: "No prescriptions in this period" }}
          pagination={data.total > data.pageSize ? { current: data.page, pageSize: data.pageSize, total: data.total, onChange: (page) => setFilters((f) => ({ ...f, page })) } : false}
        />
      )}
      <PdfViewer
        role="admin"
        doc={viewing}
        onClose={() => setViewing(null)}
        actions={
          viewing?.sentToPharmacyAt &&
          viewing.status !== "void" && (
            <Button
              variant="secondary"
              onClick={async () => {
                try {
                  await adminResend(viewing.id);
                  message.success("Secure link sent to the pharmacy again");
                } catch (e) {
                  message.error(e.message);
                }
              }}
            >
              Resend to pharmacy
            </Button>
          )
        }
      />
    </>
  );
}
