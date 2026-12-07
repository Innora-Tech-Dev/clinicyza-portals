"use client";

import { useState } from "react";
import Link from "next/link";
import { useNow } from "@/components/shared/call/useEngine";
import { DashboardError, DashboardLoading } from "@/components/shared/dashboard/DashboardState";
import { useDashboard } from "@/components/shared/dashboard/useDashboard";
import { euro, timeOnly } from "@/lib/appointments";
import Button from "@/ui-components/buttons/Button";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import ChartCard from "@/ui-components/charts/ChartCard";
import DonutChart from "@/ui-components/charts/DonutChart";
import HorizontalBars from "@/ui-components/charts/HorizontalBars";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import Icon from "@/ui-components/icons/Icon";
import ScheduleCard from "./ScheduleCard";
import styles from "./dashboard.module.css";

const WORK_KIND = { urgent: { label: "! Urgent", tone: "danger" }, to_sign: { label: "To sign", tone: "warning" }, repeat_rx: { label: "Repeat Rx", tone: "violet" }, message: { label: "Message", tone: "info" } };

/** Doctor dashboard — "Clinical hub" (Doctor p.7-8). */
export default function DashboardMain() {
  const { data, error, loading, retry } = useDashboard("doctor");
  if (loading) return <DashboardLoading />;
  if (error) return <DashboardError message={error} onRetry={retry} />;
  return <Hub data={data} />;
}

function Hub({ data }) {
  const now = useNow(30_000);
  const tz = data.timezone;
  const k = data.kpis;
  const next = data.nextUp;
  const [queueTab, setQueueTab] = useState("all");
  const hour = Number(new Date(now).toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: tz }));
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const surname = data.user.name.replace(/^Dr\.?\s*/i, "").split(" ").slice(-1)[0];
  const work = data.workQueue.filter((w) => queueTab === "all" || w.kind === queueTab);
  const countOf = (kind) => data.workQueue.filter((w) => w.kind === kind).length;
  const mix = data.charts.caseMix;
  const mixTotal = mix.completed + mix.active + mix.cancelled + mix.noShow;

  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="hero-greeting">
        <p className={styles.clock}>
          <strong className="tabular">{new Date(now).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz })}</strong>
          <span>{new Date(now).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: tz })}</span>
        </p>
        <h1 id="hero-greeting" className={styles.greeting}>
          {greeting}, Dr. {surname}
        </h1>
        <p className={styles.heroLine}>
          You have {k.today} consultation{k.today === 1 ? "" : "s"} today
          {next ? (
            <>
              {" "}— next at <strong>{timeOnly(next.startsAt, tz)}</strong> with {next.patient?.name}.
            </>
          ) : (
            "."
          )}
        </p>
        <div className={styles.heroRow}>
          <ul className={styles.heroChips}>
            <li>Today {k.today}</li>
            <li>Active in queue {k.activeInQueue}</li>
            <li>To sign {countOf("to_sign")}</li>
          </ul>
          <div className={styles.heroActions}>
            <Button variant="secondary" href="/doctor/appointments">
              Open calendar
            </Button>
            <Button href="/doctor/queue">Consultation queue</Button>
          </div>
        </div>
      </section>

      <div className={styles.kpis}>
        <Kpi icon="calendar" value={k.today} label="Today's consultations" />
        <Kpi icon="list" value={k.activeInQueue} label="Active in queue" />
        <Kpi icon="check" value={k.completedToday} label="Completed today" />
        <Kpi icon="users" value={k.patientsOnRecord} label="Patients on record" />
        <Kpi icon="repeat" value={k.repeatRxPending ?? "—"} label="Repeat Rx pending" hint="Milestone 9" />
        <Kpi icon="star" value={k.rating != null ? k.rating.toFixed(1) : "—"} label={`Avg rating · ${k.reviewCount} review${k.reviewCount === 1 ? "" : "s"}`} />
      </div>

      <div className={styles.twoCol}>
        <section className={`${styles.card} ${styles.nextUp}`} aria-labelledby="next-up">
          <div className={styles.cardHead}>
            <h2 id="next-up" className={styles.eyebrow}>
              Next up
            </h2>
            {next && <span className={styles.countdown}>{relative(new Date(next.startsAt) - now)}</span>}
          </div>
          {next ? (
            <>
              <div className={styles.nextWho}>
                <Avatar name={next.patient?.name ?? "?"} size="lg" />
                <div>
                  <strong className={styles.nextName}>{next.patient?.name}</strong>
                  <p className={styles.muted}>{[next.patient?.age != null && `${next.patient.age} ${next.patientIdentity?.sex ?? ""}`.trim(), next.patient?.country, next.number].filter(Boolean).join(" · ")}</p>
                </div>
                {next.patientIdentity?.allergies?.length > 0 && (
                  <StatusBadge tone="warning" icon="alert">
                    Allergies: {next.patientIdentity.allergies.join(", ")}
                  </StatusBadge>
                )}
              </div>
              <div className={styles.reasonBox}>
                <p className={styles.eyebrow}>Reason for visit</p>
                <p>{next.reason || "No reason given."}</p>
              </div>
              <ul className={styles.tags}>
                <li>
                  {timeOnly(next.startsAt, tz)}–{timeOnly(next.endsAt, tz)} · {next.mode === "video" ? "Online · Video" : "In person"}
                </li>
                <li>{next.payment?.status === "paid" ? `✓ Paid ${euro(next.price.total)}` : next.noCharge || next.payment?.method === "none" ? "No charge" : euro(next.price.total)}</li>
                {next.photos > 0 && <li>{next.photos} file{next.photos > 1 ? "s" : ""} uploaded</li>}
              </ul>
              <div className={styles.actionsRow}>
                <Button href={`/doctor/consultations/${next.id}`}>Open consultation</Button>
                {next.mode === "video" && (
                  <Button variant="soft" href={`/doctor/call/${next.id}`}>
                    Join call
                  </Button>
                )}
              </div>
            </>
          ) : (
            <p className={styles.muted}>Nothing booked yet. New bookings appear here.</p>
          )}
        </section>

        <section className={styles.card} aria-labelledby="work-queue">
          <div className={styles.cardHead}>
            <h2 id="work-queue" className={styles.cardTitle}>
              Priority work queue
            </h2>
            <span className={styles.muted}>{data.workQueue.length} items</span>
          </div>
          <div className={styles.queueTabs} role="tablist">
            {[
              ["all", `All ${data.workQueue.length}`],
              ["urgent", `Urgent ${countOf("urgent")}`],
              ["repeat_rx", "Repeat Rx 0"],
              ["message", "Messages 0"],
              ["to_sign", `To sign ${countOf("to_sign")}`],
            ].map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={queueTab === key} className={queueTab === key ? styles.qTabOn : styles.qTab} onClick={() => setQueueTab(key)}>
                {label}
              </button>
            ))}
          </div>
          {work.length ? (
            <ul className={styles.workList}>
              {work.map((w) => (
                <li key={w.id}>
                  <StatusBadge tone={WORK_KIND[w.kind].tone} icon={null} size="sm">
                    {WORK_KIND[w.kind].label}
                  </StatusBadge>
                  <span>
                    <strong>{w.title}</strong>
                    <small>{w.detail}</small>
                  </span>
                  <Button size="xs" variant="secondary" href={w.action.href}>
                    {w.action.label}
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.clear}>
              <Icon name="check" size={18} /> Queue is clear — nothing {queueTab === "all" ? "urgent" : "here"} right now.
              {(queueTab === "repeat_rx" || queueTab === "message") && " (Arrives in a later milestone.)"}
            </p>
          )}
        </section>
      </div>

      <ScheduleCard timezone={tz} />

      <section className={styles.card} aria-labelledby="pipeline">
        <div className={styles.cardHead}>
          <h2 id="pipeline" className={styles.cardTitle}>
            Consultation pipeline
          </h2>
          <span className={styles.muted}>Today · open a card for the workspace</span>
        </div>
        <div className={styles.pipeline}>
          {[
            ["Upcoming", data.pipeline.upcoming],
            ["In session", data.pipeline.inSession],
            ["Completed today", data.pipeline.completed],
          ].map(([title, list]) => (
            <div key={title} className={styles.column}>
              <h3>
                {title} <span>{list.length}</span>
              </h3>
              {list.map((a) => (
                <Link key={a.id} href={`/doctor/consultations/${a.id}`} className={styles.kanbanCard}>
                  <Avatar name={a.patient?.name ?? "?"} size="sm" />
                  <span>
                    <strong>{a.patient?.name}</strong>
                    <small>{a.service.name}</small>
                  </span>
                  <span className="tabular">{timeOnly(a.startsAt, tz)}</span>
                </Link>
              ))}
              {!list.length && <p className={styles.muted}>None</p>}
            </div>
          ))}
        </div>
      </section>

      <div className={styles.threeCol}>
        <ChartCard title="Weekly workload" meta="Solid = held · light = booked">
          <WeekBars labels={data.charts.weekly.labels} held={data.charts.weekly.held} booked={data.charts.weekly.booked} />
        </ChartCard>
        <ChartCard title="Case mix · this month">
          {mixTotal ? (
            <DonutChart
              centerValue={mixTotal}
              centerLabel="consultations"
              segments={[
                { label: "Completed", value: mix.completed },
                { label: "Active", value: mix.active },
                { label: "Cancelled", value: mix.cancelled },
                { label: "No-show", value: mix.noShow },
              ]}
            />
          ) : (
            <p className={styles.muted}>No consultations this month yet.</p>
          )}
        </ChartCard>
        <ChartCard title="Top conditions this month">
          {data.charts.topConditions.length ? <HorizontalBars items={data.charts.topConditions} variant="violet" /> : <p className={styles.muted}>Diagnoses from your consultation notes appear here.</p>}
        </ChartCard>
      </div>

      <section className={styles.card} aria-labelledby="quick">
        <h2 id="quick" className={styles.cardTitle}>
          Quick actions
        </h2>
        <div className={styles.quick}>
          {[
            ["calendar", "Appointments", "/doctor/appointments"],
            ["users", "My patients", "/doctor/patients"],
            ["pill", "Prescriptions", "/doctor/prescriptions"],
            ["folder", "Medical records", "/doctor/medical-records"],
            ["calcheck", "Availability", "/doctor/schedule"],
            ["euro", "Earnings", "/doctor/earnings"],
          ].map(([icon, label, href]) => (
            <Link key={href} href={href} className={styles.quickItem}>
              <Icon name={icon} size={22} />
              {label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function Kpi({ icon, value, label, hint }) {
  return (
    <div className={styles.kpi}>
      <span className={styles.kpiIcon}>
        <Icon name={icon} size={18} />
      </span>
      <strong className="tabular">{value}</strong>
      <span>{label}</span>
      {hint && <small>{hint}</small>}
    </div>
  );
}

function WeekBars({ labels, held, booked }) {
  const max = Math.max(1, ...labels.map((_, i) => held[i] + booked[i]));
  return (
    <figure className={styles.weekBars} role="img" aria-label={labels.map((l, i) => `${l}: ${held[i]} held, ${booked[i]} booked`).join("; ")}>
      {labels.map((l, i) => (
        <div key={l} className={styles.weekCol}>
          <span className={styles.weekVal}>{held[i] + booked[i]}</span>
          <div className={styles.weekTrack}>
            <span className={styles.weekHeld} style={{ height: `${(held[i] / max) * 100}%` }} />
            <span className={styles.weekBooked} style={{ height: `${(booked[i] / max) * 100}%` }} />
          </div>
          <small>{l}</small>
        </div>
      ))}
    </figure>
  );
}

function relative(ms) {
  if (ms <= 0) return "now";
  const m = Math.round(ms / 60000);
  if (m < 60) return `in ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `in ${h} h ${m % 60} min`;
  return `in ${Math.round(h / 24)} days`;
}
