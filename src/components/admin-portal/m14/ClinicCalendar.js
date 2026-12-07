"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Modal } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { dayOnly, timeOnly } from "@/lib/appointments";
import { doctorOptions, listServices } from "@/services/admin";
import { patientOptions } from "@/services/appointments";
import { clinicBook, clinicCalendar, clinicCheckIn, clinicConfig } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import Segmented from "@/ui-components/inputs/Segmented";
import SelectField from "@/ui-components/inputs/SelectField";
import TextField from "@/ui-components/inputs/TextField";
import styles from "../ops/ops.module.css";

const STEP = { expected: ["Expected", "neutral", "arrived", "Mark arrived"], arrived: ["Arrived", "info", "in_room", "Into the room"], in_room: ["In room", "violet", "done", "Done"], done: ["Done", "success", null, null] };
const iso = (d) => d.toISOString().slice(0, 10);

/** Physical clinic calendar (Doctor p.21, Admin p.19): day / week, check-in Arrived → In room → Done. */
export default function ClinicCalendar({ role = "admin" }) {
  const { message } = App.useApp();
  const [view, setView] = useState("day");
  const [date, setDate] = useState(() => iso(new Date()));
  const [data, setData] = useState(null);
  const [booking, setBooking] = useState(false);
  const range = () => {
    const start = new Date(`${date}T00:00:00`);
    if (view === "week") start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const end = new Date(start);
    end.setDate(end.getDate() + (view === "week" ? 7 : 1));
    return { from: start.toISOString(), to: end.toISOString() };
  };
  const load = useCallback(() => clinicCalendar(role, range()).then(setData).catch(() => setData({ items: [], config: { locations: [] } })), [role, date, view]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);
  const step = async (a, to) => {
    try {
      await clinicCheckIn(role, a.id, to);
      load();
    } catch (e) {
      message.error(e.message);
    }
  };
  const byDay = {};
  for (const a of data?.items ?? []) (byDay[dayOnly(a.startsAt)] ??= []).push(a);
  return (
    <>
      <PageHeader title="Physical clinic" description={data?.config?.locations?.map((l) => `${l.name} · ${l.address}`).join(" · ") || "In-person visits"} actions={role === "admin" && <Button iconLeft="plus" onClick={() => setBooking(true)}>Book in-person visit</Button>} />
      <div className={styles.toolbar}>
        <Segmented value={view} onChange={setView} options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }]} />
        <input type="date" aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} style={{ height: 40, padding: "0 10px", borderRadius: 10, border: "1px solid var(--color-hairline)" }} />
        <Button size="sm" variant="ghost" onClick={() => setDate(iso(new Date()))}>Today</Button>
      </div>
      {!data ? (
        <SkeletonLines lines={5} />
      ) : !data.items.length ? (
        <p className={styles.muted}>No in-person visits {view === "day" ? "this day" : "this week"}.</p>
      ) : (
        Object.entries(byDay).map(([d, items]) => (
          <section key={d} className={styles.card} style={{ marginBottom: 12 }}>
            <h2 style={{ margin: "0 0 8px", fontSize: 16 }}>{d}</h2>
            <ul className={styles.list}>
              {items.map((a) => {
                const s = STEP[a.clinic?.checkIn ?? "expected"];
                return (
                  <li key={a.id}>
                    <span>
                      <strong className="tabular">{timeOnly(a.startsAt)}</strong> · {a.patient?.name ?? "Patient"} · {a.service.name}
                      <br />
                      <small>{a.doctor?.name} · {a.clinic?.address} · {a.number}</small>
                    </span>
                    <span className={styles.actions}>
                      <StatusBadge tone={s[1]} icon={null} size="sm">{s[0]}</StatusBadge>
                      {s[2] && a.status !== "CANCELLED_BY_PATIENT" && <Button size="xs" variant="secondary" onClick={() => step(a, s[2])}>{s[3]}</Button>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
      {booking && <BookModal onClose={() => setBooking(false)} onDone={() => (setBooking(false), load())} />}
    </>
  );
}

function BookModal({ onClose, onDone }) {
  const { message } = App.useApp();
  const [cfg, setCfg] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [services, setServices] = useState([]);
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [f, setF] = useState({ location: null, patient: null, doctor: null, service: null, date: "", time: "10:00" });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    clinicConfig().then((c) => { const t = new Date(); t.setDate(t.getDate() + 1); setCfg(c); setF((x) => ({ ...x, date: iso(t), location: c.locations[0]?.key ?? null })); }).catch(() => {});
    doctorOptions().then(setDoctors).catch(() => {});
    listServices().then(setServices).catch(() => {});
  }, []);
  useEffect(() => {
    const t = setTimeout(() => patientOptions(search).then(setPatients).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [search]);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v }));
  const loc = cfg?.locations.find((l) => l.key === f.location);
  const submit = async () => {
    setBusy(true);
    try {
      await clinicBook({ location: f.location, patient: f.patient, doctor: f.doctor, service: f.service, start: new Date(`${f.date}T${f.time}:00`).toISOString(), timezone: "Europe/Rome" });
      message.success("In-person visit booked");
      onDone();
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open onCancel={onClose} title="Book an in-person visit" footer={null} centered width={520}>
      <div className={styles.form} style={{ marginTop: 12 }}>
        <SelectField id="cb-loc" label="Clinic" value={f.location ?? undefined} onChange={set("location")} options={(cfg?.locations ?? []).map((l) => ({ value: l.key, label: `${l.name} · ${l.address}` }))} fieldClassName={styles.span2} />
        <SelectField id="cb-patient" label="Patient" showSearch={{ filterOption: false, onSearch: setSearch }} placeholder="Search patients" value={f.patient ?? undefined} onChange={set("patient")} options={patients.map((p) => ({ value: p.id, label: `${p.name} · ${p.email}` }))} fieldClassName={styles.span2} />
        <SelectField id="cb-service" label="Service" value={f.service ?? undefined} onChange={set("service")} options={services.map((s) => ({ value: s.slug, label: s.name }))} />
        <SelectField id="cb-doctor" label="Doctor" value={f.doctor ?? undefined} onChange={set("doctor")} options={doctors.map((d) => ({ value: d.id, label: d.name }))} />
        <TextField id="cb-date" label="Date" type="date" value={f.date} onChange={set("date")} />
        <TextField id="cb-time" label="Time" type="time" value={f.time} onChange={set("time")} />
        <p className={`${styles.muted} ${styles.span2}`}>Fixed in-person price{loc ? ` (${loc.country}): €${((cfg.inPersonPrices[loc.country] ?? 0) / 100).toFixed(2)}` : ""}. The time must be free in the doctor&apos;s availability. No video room is created.</p>
        <div className={`${styles.actions} ${styles.span2}`}>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={busy} disabled={!f.date || !f.patient || !f.service || !f.doctor || !f.location} onClick={submit}>Book</Button>
        </div>
      </div>
    </Modal>
  );
}
