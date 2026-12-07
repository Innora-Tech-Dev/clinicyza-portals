"use client";

import { useMemo, useState } from "react";
import { App } from "antd";
import AvatarNameCell from "@/ui-components/data-display/AvatarNameCell";
import DataTable from "@/ui-components/table/DataTable";
import FilterBar, { FilterButton, SavedViews } from "@/ui-components/table/FilterBar";
import InlineStatusSelect from "@/ui-components/table/InlineStatusSelect";
import { APPOINTMENTS } from "../sampleData";
import Section, { Demo } from "../Section";
import styles from "../devUi.module.css";

const STATUS_OPTIONS = [
  { value: "upcoming", label: "Upcoming" },
  { value: "in_session", label: "Live" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export default function Tables() {
  const { message } = App.useApp();
  const [rows, setRows] = useState(APPOINTMENTS);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(["upcoming", "in_session"]);
  const [view, setView] = useState("clinic");

  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          (!status.length || status.includes(r.status)) &&
          (!search || `${r.id} ${r.patient} ${r.doctor}`.toLowerCase().includes(search.toLowerCase())),
      ),
    [rows, search, status],
  );

  const columns = [
    { title: "Appointment", dataIndex: "id", key: "id", sorter: (a, b) => a.id.localeCompare(b.id), render: (v) => <span className="tabular">{v}</span> },
    { title: "Patient", dataIndex: "patient", key: "patient", sorter: (a, b) => a.patient.localeCompare(b.patient), render: (v) => <AvatarNameCell name={v} size="sm" /> },
    { title: "Doctor", dataIndex: "doctor", key: "doctor" },
    { title: "Service", dataIndex: "service", key: "service" },
    { title: "Time", dataIndex: "time", key: "time", sorter: (a, b) => a.time.localeCompare(b.time), render: (v) => <span className="tabular">{v} CET</span> },
    { title: "Amount", dataIndex: "amount", key: "amount", align: "right", sorter: (a, b) => a.amount - b.amount, render: (v) => <span className="tabular">€{v.toFixed(2)}</span> },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (v, row) => (
        <InlineStatusSelect
          value={v}
          statuses={["upcoming", "in_session", "completed", "no_show", "cancelled"]}
          onChange={(next) => setRows((all) => all.map((r) => (r.id === row.id ? { ...r, status: next } : r)))}
        />
      ),
    },
  ];

  const bulk = [
    { label: "Reschedule", onClick: (keys) => message.info(`Reschedule ${keys.length}`) },
    { label: "Send reminder", onClick: (keys) => message.info(`Reminder to ${keys.length}`) },
    { label: "Export", onClick: (keys) => message.info(`Export ${keys.length}`) },
    { label: "Cancel", danger: true, onClick: (keys) => message.warning(`Cancel ${keys.length}`) },
  ];

  return (
    <Section id="tables" title="Filter bar & data table" refs="Admin p.1, p.4, p.12">
      <Demo wide>
        <div className={styles.stack}>
          <FilterBar
            search={{ value: search, onChange: setSearch, placeholder: "Search patients, IDs…" }}
            onClearAll={() => {
              setSearch("");
              setStatus([]);
            }}
            right={
              <SavedViews
                views={[{ key: "clinic", name: "My clinic" }, { key: "today", name: "Today" }]}
                current={view}
                onSelect={setView}
                onSave={() => message.success("View saved")}
              />
            }
          >
            <FilterButton label="Status" options={STATUS_OPTIONS} value={status} onChange={setStatus} />
          </FilterBar>
          <DataTable title="Appointments" columns={columns} data={filtered} bulkActions={bulk} empty={{ title: "Nothing here yet", description: "No appointments match these filters.", action: { label: "Clear filters", onClick: () => setStatus([]) } }} />
        </div>
      </Demo>
      <Demo label="Loading">
        <DataTable title="Payments" columns={columns.slice(0, 4)} data={[]} loading showTools={false} />
      </Demo>
      <Demo label="Empty · error">
        <DataTable title="Refunds" columns={columns.slice(0, 3)} data={[]} showTools={false} empty={{ title: "Nothing here yet", description: "No refunds in this period." }} />
        <DataTable title="Payments" columns={columns.slice(0, 3)} data={[]} error="Revolut didn't respond in time." onRetry={() => message.info("Retrying…")} />
      </Demo>
    </Section>
  );
}
