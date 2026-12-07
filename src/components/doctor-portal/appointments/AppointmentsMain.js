"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/shared/page-header/PageHeader";
import StatusActions from "@/components/shared/appointments/StatusActions";
import { listAppointments } from "@/services/appointments";
import { DURATION_LABEL, STATUS_BADGE, dayOnly, timeOnly, viewerZone, when } from "@/lib/appointments";
import { addDays, wallParts, zonedToUtc } from "@/lib/timezone";
import Button from "@/ui-components/buttons/Button";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import KpiCard from "@/ui-components/data-display/KpiCard";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ErrorState from "@/ui-components/feedback/ErrorState";
import SearchField from "@/ui-components/inputs/SearchField";
import Segmented from "@/ui-components/inputs/Segmented";
import SelectField from "@/ui-components/inputs/SelectField";
import DataTable from "@/ui-components/table/DataTable";
import DoctorAppointmentDrawer from "./DoctorAppointmentDrawer";
import styles from "./appointments.module.css";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "upcoming", label: "Active (upcoming)" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "no_show", label: "No-show" },
];

/** Doctor › Appointments (Doctor p.15): stats, filters, list with intake row detail, or a week calendar. */
export default function AppointmentsMain() {
  const tz = viewerZone();
  const [filters, setFilters] = useState({ status: "all", search: "", page: 1 });
  const [view, setView] = useState("list");
  const [week, setWeek] = useState(() => wallParts(new Date(), viewerZone()).date);
  const [data, setData] = useState({ key: null, value: null, error: null });
  const [openId, setOpenId] = useState(null);

  const params = useMemo(() => {
    if (view === "calendar") {
      const monday = addDays(week, -((new Date(`${week}T12:00:00Z`).getUTCDay() + 6) % 7));
      return { status: "all", from: zonedToUtc(monday, "00:00", tz).toISOString(), to: zonedToUtc(addDays(monday, 7), "00:00", tz).toISOString(), monday };
    }
    return { status: filters.status, search: filters.search || undefined, page: filters.page };
  }, [view, week, filters, tz]);
  const key = JSON.stringify(params);

  const load = useCallback(() => {
    const query = { ...params };
    delete query.monday;
    return listAppointments("doctor", query)
      .then((value) => setData({ key, value, error: null }))
      .catch((e) => setData({ key, value: null, error: e.message }));
  }, [params, key]);
  useEffect(() => {
    const t = setTimeout(load, filters.search ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, filters.search]);

  const current = data.key === key ? data : { value: null, error: null };
  const value = current.value ?? (data.value && data.key ? data.value : null);
  const stats = value?.stats;
  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v?.target ? v.target.value : v, page: 1 }));

  const columns = [
    {
      title: "Patient",
      key: "patient",
      render: (_, a) => (
        <span className={styles.who}>
          <Avatar name={a.patient?.name ?? "?"} size="sm" />
          <span>
            <strong>{a.patient?.name}</strong>
            <small>{[a.patient?.age != null && `${a.patient.age}`, a.patient?.gender?.[0]?.toUpperCase()].filter(Boolean).join(" ")}</small>
          </span>
          {a.allergies?.[0] && <StatusBadge tone="warning" size="sm" icon="alert">{a.allergies[0]}</StatusBadge>}
        </span>
      ),
    },
    { title: "Date & time", key: "when", render: (_, a) => <span className={styles.stack}><strong>{dayOnly(a.startsAt, tz)}</strong><small className="tabular">{timeOnly(a.startsAt, tz)}</small></span> },
    { title: "Service", key: "service", render: (_, a) => a.service.name },
    { title: "Status", key: "status", render: (_, a) => <StatusBadge status={STATUS_BADGE[a.status]?.status} size="sm">{STATUS_BADGE[a.status]?.label}</StatusBadge> },
    { title: "Booking", key: "booking", render: (_, a) => <StatusBadge tone={a.source === "admin" ? "info" : "lavender"} size="sm" icon={null}>{a.source === "admin" ? (a.noCharge ? "Admin · no charge" : "Admin-created") : "Patient"}</StatusBadge> },
    {
      title: <span className="sr-only">Actions</span>,
      key: "actions",
      hideable: false,
      width: 200,
      render: (_, a) => (
        <span className={styles.rowActions} onClick={(e) => e.stopPropagation()}>
          <Button size="sm" onClick={() => setOpenId(a.id)}>Open</Button>
          <StatusActions role="doctor" appt={a} onChanged={load} label="Status" />
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Appointments"
        description={stats ? `${value.total} appointments · ${stats.active} active · ${stats.today} today${stats.nextAt ? ` · next ${when(stats.nextAt, tz)}` : ""}` : "Your consultations."}
        actions={<Segmented value={view} onChange={setView} options={[{ value: "list", label: "List" }, { value: "calendar", label: "Calendar" }]} />}
      />
      <div className={styles.kpis}>
        <KpiCard label="Today" value={stats?.today ?? "–"} loading={!stats} />
        <KpiCard label="Active" value={stats?.active ?? "–"} loading={!stats} />
        <KpiCard label="Completed today" value={stats?.completedToday ?? "–"} loading={!stats} />
        <KpiCard label="Cancelled this week" value={stats?.cancelledWeek ?? "–"} loading={!stats} />
      </div>

      {view === "list" ? (
        <>
          <div className={styles.toolbar}>
            <SearchField id="ap-search" aria-label="Search appointments" placeholder="Search patient, email, service or APT ID" value={filters.search} onChange={set("search")} />
            <SelectField id="ap-status" aria-label="Status" value={filters.status} onChange={set("status")} options={STATUS_OPTIONS} style={{ width: 200 }} />
          </div>
          {current.error ? (
            <ErrorState title="Couldn't load appointments" description={current.error} onRetry={load} />
          ) : !value ? (
            <SkeletonLines lines={6} />
          ) : (
            <DataTable
              columns={columns}
              data={value.items}
              empty={{ icon: "calendar", title: "No appointments", description: "Bookings appear here as soon as patients book." }}
              expandable={{
                expandedRowRender: (a) => (
                  <div className={styles.expand}>
                    <div>
                      <p className={styles.eyebrow}>Reason for visit</p>
                      <p>{a.intake?.reason || "—"}</p>
                    </div>
                    <div>
                      <p className={styles.eyebrow}>Intake answers</p>
                      <p>
                        {[a.intake?.duration && `How long: ${DURATION_LABEL[a.intake.duration]}`, `Allergies: ${a.intake?.allergies?.join(", ") || "none"}`, `Medications: ${a.intake?.medications?.join(", ") || "none"}`, a.intake?.files?.length ? `${a.intake.files.length} file(s)` : null].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  </div>
                ),
                rowExpandable: (a) => Boolean(a.intake),
              }}
              pagination={value.total > value.pageSize ? { current: value.page, pageSize: value.pageSize, total: value.total, onChange: (page) => setFilters((f) => ({ ...f, page })) } : false}
            />
          )}
        </>
      ) : (
        <WeekCalendar monday={params.monday} tz={tz} items={value?.items} loading={!current.value} error={current.error} onWeek={(n) => setWeek(addDays(params.monday, 7 * n))} onOpen={setOpenId} />
      )}

      <DoctorAppointmentDrawer id={openId} onClose={() => setOpenId(null)} onChanged={load} />
    </>
  );
}

function WeekCalendar({ monday, tz, items, loading, error, onWeek, onOpen }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const label = (d, o) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", ...o });
  return (
    <section className={styles.calendar} aria-label="Week calendar">
      <div className={styles.calendarHead}>
        <Button size="sm" variant="ghost" iconLeft="left" onClick={() => onWeek(-1)}>Previous week</Button>
        <strong>{label(days[0], { day: "numeric", month: "short" })} – {label(days[6], { day: "numeric", month: "short", year: "numeric" })}</strong>
        <Button size="sm" variant="ghost" icon="right" onClick={() => onWeek(1)}>Next week</Button>
      </div>
      {error ? (
        <ErrorState title="Couldn't load this week" description={error} />
      ) : loading ? (
        <SkeletonLines lines={5} />
      ) : (
        <div className={styles.week}>
          {days.map((d) => {
            const list = (items ?? []).filter((a) => wallParts(a.startsAt, tz).date === d);
            return (
              <div key={d} className={styles.day}>
                <p className={styles.dayLabel}>
                  {label(d, { weekday: "short" })} <strong>{label(d, { day: "numeric" })}</strong>
                </p>
                {list.length ? (
                  list.map((a) => (
                    <button key={a.id} type="button" className={`${styles.event} ${styles[`ev_${STATUS_BADGE[a.status]?.status}`] ?? ""}`} onClick={() => onOpen(a.id)}>
                      <strong className="tabular">{timeOnly(a.startsAt, tz)}</strong>
                      <span>{a.patient?.name}</span>
                      <small>{a.service.name}</small>
                    </button>
                  ))
                ) : (
                  <p className={styles.free}>No bookings</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
