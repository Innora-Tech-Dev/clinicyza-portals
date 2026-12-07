"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Modal } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import PageHeader from "@/components/shared/page-header/PageHeader";
import ChatThread from "@/components/shared/chat/ChatThread";
import ConversationList from "@/components/shared/chat/ConversationList";
import { saveBlob } from "@/lib/api";
import { dayOnly } from "@/lib/appointments";
import { doctorOptions } from "@/services/admin";
import { chatAnalytics, chatRules, conversationContext, createChatRule, exportTranscript, listConversations, moderateConversation, updateChatRule } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import ChartCard from "@/ui-components/charts/ChartCard";
import HorizontalBars from "@/ui-components/charts/HorizontalBars";
import KpiCard from "@/ui-components/data-display/KpiCard";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import SelectField from "@/ui-components/inputs/SelectField";
import TextField from "@/ui-components/inputs/TextField";
import Toggle from "@/ui-components/inputs/Toggle";
import FilterTabs from "@/ui-components/navigation/FilterTabs";
import Tabs from "@/ui-components/navigation/Tabs";
import styles from "@/components/shared/chat/inbox.module.css";

/** Chat Monitor (Admin p.9-11): conversations with moderation, analytics, auto-flag rules. */
export default function ChatMonitorMain() {
  const [tab, setTab] = useState("conversations");
  return (
    <>
      <PageHeader title="Chat Monitor" description="Every patient–doctor conversation, with moderation tools. Actions are recorded in the moderation log." />
      <Tabs items={[{ key: "conversations", label: "Conversations" }, { key: "analytics", label: "Analytics" }, { key: "rules", label: "Auto-flag rules" }]} value={tab} onChange={setTab} />
      <div style={{ marginTop: 16 }}>{tab === "conversations" ? <Conversations /> : tab === "analytics" ? <Analytics /> : <Rules />}</div>
    </>
  );
}

function Conversations() {
  const { message } = App.useApp();
  const router = useRouter();
  const params = useSearchParams();
  const active = params.get("c");
  const [filter, setFilter] = useState(params.get("filter") ?? "all");
  const [doctor, setDoctor] = useState("");
  const [country, setCountry] = useState("");
  const [doctors, setDoctors] = useState([]);
  const [data, setData] = useState(null);
  const [ctx, setCtx] = useState({ id: null, data: null });
  const load = useCallback(() => listConversations("admin", { filter, doctor, country }).then(setData).catch(() => setData({ items: [] })), [filter, doctor, country]);
  useEffect(() => {
    const t = setTimeout(load, 0);
    const i = setInterval(load, 5000);
    doctorOptions().then(setDoctors).catch(() => {});
    return () => (clearTimeout(t), clearInterval(i));
  }, [load]);
  const loadCtx = useCallback(() => active && conversationContext("admin", active).then((d) => setCtx({ id: active, data: d })).catch(() => {}), [active]);
  useEffect(() => {
    const t = setTimeout(loadCtx, 0);
    return () => clearTimeout(t);
  }, [loadCtx]);
  const conv = data?.items.find((c) => c.id === active);
  const context = ctx.id === active ? ctx.data : null;
  const act = async (action) => {
    let reason;
    if (action === "flag" || action === "lock") {
      reason = window.prompt(action === "flag" ? "Why flag this conversation?" : "Why lock this conversation?") ?? undefined;
      if (reason === undefined) return;
    }
    try {
      await moderateConversation(active, { action, reason });
      message.success("Done — recorded in the moderation log");
      load();
      loadCtx();
    } catch (e) {
      message.error(e.message);
    }
  };
  return (
    <div className={`${styles.inbox} ${styles.inbox3} ${active ? styles.hasThread : styles.noThread}`}>
      <section className={styles.pane} aria-label="Conversations">
        <FilterTabs size="small" value={filter} onChange={setFilter} options={[["all", "All"], ["unread", "Unread"], ["flagged", "Flagged"], ["admin", "Admin joined"], ["inactive", "Inactive 7d+"], ["locked", "Locked"]].map(([value, label]) => ({ value, label }))} />
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <SelectField id="cm-doctor" aria-label="Doctor" value={doctor} onChange={setDoctor} options={[{ value: "", label: "All doctors" }, ...doctors.map((d) => ({ value: d.id, label: d.name }))]} style={{ width: 150 }} />
          <SelectField id="cm-country" aria-label="Country" value={country} onChange={setCountry} options={[["", "All"], ["IT", "IT"], ["ES", "ES"], ["FR", "FR"], ["DE", "DE"]].map(([value, label]) => ({ value, label }))} style={{ width: 90 }} />
        </div>
        {!data ? <SkeletonLines lines={5} /> : data.items.length ? <ConversationList items={data.items} active={active} onOpen={(id) => router.replace(`/admin/chat-monitor?c=${id}`, { scroll: false })} show="both" admin /> : <p className={styles.muted}>No conversations.</p>}
      </section>
      <section className={styles.pane} aria-label="Conversation">
        {conv ? (
          <ChatThread
            role="admin"
            conversationId={active}
            header={
              <div className={styles.head}>
                <div>
                  <h2>
                    {conv.patient.name} · {conv.doctor.name}
                  </h2>
                  <small>{[conv.flagged && "Flagged", conv.locked && "Locked", conv.muted && "Muted"].filter(Boolean).join(" · ") || "Active"}</small>
                </div>
                <div className={styles.headActions}>
                  <Button size="xs" variant="secondary" onClick={() => act(conv.flagged ? "unflag" : "flag")}>{conv.flagged ? "Clear flag" : "Flag"}</Button>
                  <Button size="xs" variant="secondary" onClick={() => act(conv.locked ? "unlock" : "lock")}>{conv.locked ? "Unlock" : "Lock"}</Button>
                  <Button size="xs" variant="secondary" onClick={() => act(conv.muted ? "unmute" : "mute")}>{conv.muted ? "Unmute" : "Mute"}</Button>
                  <Button size="xs" variant="secondary" iconLeft="download" onClick={async () => saveBlob(await exportTranscript(active), "chat-transcript.pdf")}>Export PDF</Button>
                </div>
              </div>
            }
          />
        ) : (
          <p className={styles.muted}>Choose a conversation.</p>
        )}
      </section>
      <aside className={`${styles.pane} ${styles.side}`} aria-label="Context">
        {!context ? (
          <p className={styles.muted}>Patient, doctor and moderation log appear here.</p>
        ) : (
          <>
            <h3>Patient</h3>
            <p>
              <strong>{context.patient.name}</strong> · {context.patient.country} · {context.patient.patientNumber}
            </p>
            <p className={styles.muted}>Allergies: {context.patient.allergies.join(", ") || "none"}</p>
            <h3>Doctor</h3>
            <p>{context.doctor.name}</p>
            <h3>Appointments</h3>
            <ul>{context.appointments.map((a) => <li key={a.number}>{a.number} · {dayOnly(a.startsAt)} · {a.status.toLowerCase().replace(/_/g, " ")}</li>)}</ul>
            <h3>Shared files</h3>
            <ul>{context.files.map((f) => <li key={f.id}>{f.name}</li>)}</ul>
            {!context.files.length && <p className={styles.muted}>None</p>}
            <h3>Moderation log</h3>
            <ul>{context.log.map((l, i) => <li key={i}>{l.action.replace("chat.", "")} · {l.actor} · {new Date(l.at).toLocaleString("en-GB")}{l.reason ? ` — ${l.reason}` : ""}</li>)}</ul>
            {!context.log.length && <p className={styles.muted}>No actions yet</p>}
          </>
        )}
      </aside>
    </div>
  );
}

function Analytics() {
  const [a, setA] = useState(null);
  useEffect(() => {
    chatAnalytics().then(setA).catch(() => setA({ perDay: [], topRules: [], slowest: [] }));
  }, []);
  if (!a) return <SkeletonLines lines={6} />;
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 16 }}>
        <KpiCard label="Messages · 14 days" value={a.perDay.reduce((n, d) => n + d.count, 0)} />
        <KpiCard label="Avg doctor response" value={a.avgResponseMinutes != null ? `${a.avgResponseMinutes} min` : "–"} />
        <KpiCard label="Flagged threads" value={a.flagged ?? 0} highlight={a.flagged ? "warning" : undefined} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 16 }}>
        <ChartCard title="Messages per day">{a.perDay.length ? <HorizontalBars items={a.perDay.map((d) => ({ label: d.day.slice(5), value: d.count }))} /> : <p className={styles.muted}>No messages yet.</p>}</ChartCard>
        <ChartCard title="Top triggered rules">{a.topRules.length ? <HorizontalBars items={a.topRules} variant="violet" /> : <p className={styles.muted}>No rule hits.</p>}</ChartCard>
        <ChartCard title="Slowest responders (min)">{a.slowest.length ? <HorizontalBars items={a.slowest} /> : <p className={styles.muted}>Not enough replies yet.</p>}</ChartCard>
      </div>
    </div>
  );
}

function Rules() {
  const { message } = App.useApp();
  const [rules, setRules] = useState(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", kind: "keywords", pattern: "", action: "flag" });
  const load = useCallback(() => chatRules().then(setRules).catch(() => setRules([])), []);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);
  const save = async () => {
    try {
      await createChatRule({ ...form, enabled: true });
      message.success("Rule added");
      setAdding(false);
      setForm({ name: "", kind: "keywords", pattern: "", action: "flag" });
      load();
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    }
  };
  if (!rules) return <SkeletonLines lines={5} />;
  return (
    <>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
        <Button iconLeft="plus" onClick={() => setAdding(true)}>Add rule</Button>
      </div>
      <ul className={styles.list}>
        {rules.map((r) => (
          <li key={r._id} className={styles.pane} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <span style={{ flex: 1 }}>
              <strong>{r.name}</strong>
              <br />
              <small className={styles.muted}>{r.kind}{r.pattern ? `: ${r.pattern}` : ""} · {r.action === "emergency" ? "shows the emergency card" : "flags the conversation"} · {r.hits} hits</small>
            </span>
            <Toggle id={`rule-${r._id}`} aria-label={`Enable ${r.name}`} checked={r.enabled} onChange={async (v) => { await updateChatRule(r._id, { enabled: v }); load(); }} />
          </li>
        ))}
      </ul>
      <Modal open={adding} onCancel={() => setAdding(false)} title="Add auto-flag rule" footer={null} centered width={460}>
        <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
          <TextField id="rule-name" label="Name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          <SelectField id="rule-kind" label="Detects" value={form.kind} onChange={(v) => setForm((f) => ({ ...f, kind: v }))} options={[["keywords", "Keywords (comma separated)"], ["regex", "Pattern (regex)"], ["phone", "Phone numbers"], ["email", "Email addresses"]].map(([value, label]) => ({ value, label }))} />
          {["keywords", "regex"].includes(form.kind) && <TextField id="rule-pattern" label={form.kind === "keywords" ? "Keywords" : "Pattern"} value={form.pattern} onChange={(e) => setForm((f) => ({ ...f, pattern: e.target.value }))} />}
          <SelectField id="rule-action" label="Action" value={form.action} onChange={(v) => setForm((f) => ({ ...f, action: v }))} options={[{ value: "flag", label: "Flag the conversation" }, { value: "emergency", label: "Show the patient emergency card" }]} />
          <Button disabled={form.name.length < 2} onClick={save}>Add rule</Button>
        </div>
      </Modal>
    </>
  );
}
