"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminDashboardData } from "@/services/clinical";
import { euro } from "@/lib/appointments";
import ChartCard from "@/ui-components/charts/ChartCard";
import ComboChart from "@/ui-components/charts/ComboChart";
import DonutChart from "@/ui-components/charts/DonutChart";
import Heatmap from "@/ui-components/charts/Heatmap";
import HorizontalBars from "@/ui-components/charts/HorizontalBars";
import KpiCard from "@/ui-components/data-display/KpiCard";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Segmented from "@/ui-components/inputs/Segmented";
import styles from "./dashboard.module.css";

const STATUS_LABEL = { CONFIRMED: "Upcoming", IN_SESSION: "In session", COMPLETED: "Completed", CANCELLED_BY_PATIENT: "Cancelled · patient", CANCELLED_BY_DOCTOR: "Cancelled · doctor", CANCELLED_BY_ADMIN: "Cancelled · admin", NO_SHOW_PATIENT: "No-show · patient", NO_SHOW_DOCTOR: "No-show · doctor" };
const PRESENCE = { available: ["success", "Available"], in_session: ["violet", "In session"], away: ["neutral", "Away"] };

/** Admin dashboard (Admin p.7-8, p.13): live KPIs, charts, happening now, needs attention, presence, activity. */
export default function DashboardMain() {
  const [range, setRange] = useState("30D");
  const [data, setData] = useState({ range: null, value: null, error: null });
  useEffect(() => {
    let live = true;
    const load = () => adminDashboardData(range).then((value) => live && setData({ range, value, error: null })).catch((e) => live && setData({ range, value: null, error: e.message }));
    load();
    const t = setInterval(load, 60000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [range]);
  if (data.error) return <ErrorState title="Couldn't load the dashboard" description={data.error} />;
  const d = data.value;
  if (!d) return <SkeletonLines lines={10} />;
  const k = d.kpis;
  const hour = new Date().getHours();
  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div>
          <h1>{hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"}, {d.user.name.split(" ")[0]}</h1>
          <p>Here&apos;s Clinicyza right now.</p>
        </div>
        <ul className={styles.chips}>
          <li className={d.health.status === "ok" ? styles.ok : styles.warn}>System {d.health.status === "ok" ? "healthy" : "degraded"}</li>
          <li>{d.happening.length} happening now</li>
          <li>{d.attention.length} need attention</li>
          {d.health.failedEmails24h > 0 && <li className={styles.warn}>{d.health.failedEmails24h} failed emails (24 h)</li>}
        </ul>
      </section>

      <div className={styles.kpis}>
        <KpiCard label="Revenue today" value={euro(k.revenueToday.value)} comparison={`Booked value ${euro(k.revenueToday.bookedValue)} · payments off`} delta={k.revenueToday.delta != null ? { value: k.revenueToday.delta, unit: "%", upIsGood: true } : undefined} />
        <KpiCard label="Consultations today" value={k.consultationsToday.value} delta={k.consultationsToday.delta != null ? { value: k.consultationsToday.delta, unit: "%", upIsGood: true } : undefined} trend={d.sparkline} />
        <KpiCard label="Active patients · 30d" value={k.activePatients30d.value} delta={k.activePatients30d.delta != null ? { value: k.activePatients30d.delta, unit: "%", upIsGood: true } : undefined} />
        <KpiCard label="Doctors online" value={k.doctorsOnline.value} />
        <KpiCard label="Avg wait · 30d" value={k.avgWaitMinutes.value != null ? `${k.avgWaitMinutes.value} min` : "–"} />
        <KpiCard label="Refund rate · 30d" value={`${k.refundRate.value}%`} delta={{ value: Math.round(k.refundRate.delta * 10) / 10, unit: "pt", upIsGood: false }} />
      </div>

      <ChartCard title="Bookings & booked value" actions={<Segmented size="small" value={range} onChange={setRange} options={["7D", "30D", "90D", "12M"]} />}>
        {d.series.labels.length ? <ComboChart labels={d.series.labels.map((l) => l.slice(5) || l)} bars={d.series.bookings} line={d.series.value} barLabel="Bookings" lineLabel="Booked value (€)" /> : <p className={styles.muted}>No bookings in this period.</p>}
      </ChartCard>

      <div className={styles.three}>
        <ChartCard title="Status">{d.statusMix.length ? <DonutChart segments={d.statusMix.map((s) => ({ label: STATUS_LABEL[s.label] ?? s.label, value: s.value }))} centerValue={d.statusMix.reduce((n, s) => n + s.value, 0)} centerLabel="bookings" /> : <p className={styles.muted}>No data</p>}</ChartCard>
        <ChartCard title="Bookings by country">{d.byCountry.length ? <HorizontalBars items={d.byCountry} /> : <p className={styles.muted}>No data</p>}</ChartCard>
        <ChartCard title="Top services">{d.topServices.length ? <HorizontalBars items={d.topServices} variant="violet" /> : <p className={styles.muted}>No data</p>}</ChartCard>
      </div>

      <ChartCard title="Peak hours" meta="Bookings by weekday and hour (Rome time)">
        <Heatmap values={d.heatmap.map((row) => row.slice(7, 22))} rowLabels={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]} colLabels={Array.from({ length: 15 }, (_, i) => String(i + 7).padStart(2, "0"))} />
      </ChartCard>

      <div className={styles.two}>
        <section className={styles.card} aria-labelledby="now">
          <h2 id="now">Happening now</h2>
          {d.happening.length ? (
            <ul className={styles.list}>
              {d.happening.map((h) => (
                <li key={h.id}>
                  <Link href={h.href}>
                    <strong>{h.patient}</strong> with {h.doctor} · {h.service}
                  </Link>
                  <StatusBadge tone={h.state === "In session" ? "violet" : "warning"} icon={null} size="sm">{h.state}</StatusBadge>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.muted}>No live consultations right now.</p>
          )}
        </section>
        <section className={styles.card} aria-labelledby="attention">
          <h2 id="attention">Needs attention</h2>
          {d.attention.length ? (
            <ul className={styles.list}>
              {d.attention.map((a, i) => (
                <li key={`${a.kind}-${i}`}>
                  <StatusBadge tone={a.kind === "Flagged chat" || a.kind === "Failed payment" ? "danger" : "warning"} icon={null} size="sm">{a.kind}</StatusBadge>
                  <Link href={a.href}>
                    <strong>{a.title}</strong> {a.detail && <small>· {a.detail}</small>}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.muted}>Nothing needs attention.</p>
          )}
        </section>
      </div>

      <div className={styles.two}>
        <section className={styles.card} aria-labelledby="avail">
          <h2 id="avail">Doctor availability</h2>
          <ul className={styles.list}>
            {d.presence.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/doctors/all/${p.id}`}>{p.name}</Link>
                <StatusBadge tone={PRESENCE[p.presence]?.[0] ?? "neutral"} icon={null} size="sm">{PRESENCE[p.presence]?.[1] ?? p.presence}</StatusBadge>
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.card} aria-labelledby="activity">
          <h2 id="activity">Recent activity</h2>
          <ul className={styles.list}>
            {d.activity.map((a) => (
              <li key={a.id}>
                <span>
                  <strong>{a.actor}</strong> {a.action.replace(/[._]/g, " ")} {a.target && <small>· {a.target}</small>}
                </span>
                <small>{new Date(a.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</small>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
