"use client";

import { useCallback, useEffect, useState } from "react";
import { App } from "antd";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { saveBlob } from "@/lib/api";
import { dayOnly, euro } from "@/lib/appointments";
import { approveQuick, consultQuick, declineQuick, doctorQuickQueue, doctorQuickRequest, quickFile } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import Drawer from "@/ui-components/feedback/Drawer";
import EmptyState from "@/ui-components/feedback/EmptyState";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import FilterTabs from "@/ui-components/navigation/FilterTabs";
import DataTable from "@/ui-components/table/DataTable";
import styles from "../patients/patients.module.css";

/** Quick services review (Doctor p.20): list + detail with red-flag highlights; approve & prescribe, video, decline. */
export default function QuickReviewMain() {
  const { message } = App.useApp();
  const router = useRouter();
  const [tab, setTab] = useState("open");
  const [data, setData] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(null);
  const load = useCallback(() => doctorQuickQueue(tab).then(setData).catch(() => setData({ items: [], open: 0 })), [tab]);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);
  useEffect(() => {
    if (!openId) return;
    doctorQuickRequest(openId).then((d) => (setDetail(d), setNote(""))).catch((e) => message.error(e.message));
  }, [openId, message]);
  const act = async (key, fn) => {
    setBusy(key);
    try {
      await fn();
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(null);
    }
  };
  const d = detail?.id === openId ? detail : null;
  const decided = d && !["submitted", "in_review"].includes(d.status);
  return (
    <>
      <PageHeader title="Quick services" description="Questionnaires from patients — review without a call. Red flags first." />
      <div className={styles.toolbar}>
        <FilterTabs value={tab} onChange={setTab} options={[{ value: "open", label: `To review${data ? ` ${data.open}` : ""}` }, { value: "mine", label: "Decided by me" }]} />
      </div>
      {!data ? (
        <SkeletonLines lines={5} />
      ) : !data.items.length ? (
        <EmptyState icon="zap" title="Nothing to review" description="New quick-service requests appear here." />
      ) : (
        <DataTable
          columns={[
            { title: "Request", key: "n", render: (_, r) => <span className={styles.stack}><strong>{r.number}</strong><small>{dayOnly(r.createdAt)}</small></span> },
            { title: "Patient", key: "p", render: (_, r) => r.patient?.name },
            { title: "Service", key: "s", render: (_, r) => r.service },
            { title: "Red flags", key: "f", render: (_, r) => (r.redFlags ? <StatusBadge tone="danger" icon="alert" size="sm">{r.redFlags} red flag{r.redFlags > 1 ? "s" : ""}</StatusBadge> : <span className={styles.muted}>None</span>) },
            { title: "Due", key: "d", render: (_, r) => (r.overdue ? <StatusBadge tone="warning" icon={null} size="sm">Overdue</StatusBadge> : dayOnly(r.dueAt)) },
            { title: "Status", key: "st", render: (_, r) => r.statusLabel },
            { title: <span className="sr-only">Open</span>, key: "o", hideable: false, render: (_, r) => <Button size="xs" variant="secondary" onClick={() => setOpenId(r.id)}>Review</Button> },
          ]}
          data={data.items}
        />
      )}
      <Drawer
        open={Boolean(openId)}
        onClose={() => (setOpenId(null), load())}
        eyebrow={d?.service ?? "Quick service"}
        title={d?.number}
        width={600}
        footer={
          d &&
          !decided && (
            <div className={styles.headActions}>
              <Button variant="destructive" loading={busy === "decline"} disabled={note.trim().length < 5} onClick={() => act("decline", async () => { await declineQuick(d.id, note); message.success("Declined — refunded in full"); setOpenId(null); load(); })}>Decline</Button>
              <Button variant="secondary" loading={busy === "consult"} disabled={note.trim().length < 5} onClick={() => act("consult", async () => { await consultQuick(d.id, note); message.success("Patient asked to book a video consultation — fee credited"); setOpenId(null); load(); })}>Request video consultation</Button>
              <Button loading={busy === "approve"} onClick={() => act("approve", async () => { const r = await approveQuick(d.id); router.push(`/doctor/documents/${r.documentId}`); })}>Approve & prescribe</Button>
            </div>
          )
        }
      >
        {!d ? (
          <SkeletonLines lines={8} />
        ) : (
          <div className={styles.drawerStack}>
            <p className={styles.muted}>
              {d.patient?.name} · {[d.patientInfo.age != null && `${d.patientInfo.age} ${d.patientInfo.sex}`, d.country].filter(Boolean).join(" · ")} · {euro(d.priceCents)} · {d.pharmacy ?? "no pharmacy chosen"}
            </p>
            {d.patientInfo.allergies.length > 0 && <StatusBadge tone="warning" icon="alert">Allergies: {d.patientInfo.allergies.join(", ")}</StatusBadge>}
            {d.redFlags > 0 && <p className={styles.private} style={{ borderColor: "var(--color-danger)", color: "var(--color-danger)" }}><strong>{d.redFlags} red-flag answer{d.redFlags > 1 ? "s" : ""}</strong> — consider a video consultation or declining.</p>}
            <ul className={styles.list}>
              {d.answers.map((a) => (
                <li key={a.key} className={styles.row} style={a.redFlag ? { borderColor: "var(--color-danger)", background: "var(--color-danger-bg)" } : undefined}>
                  <span>
                    <small className={styles.block}>{a.label}</small>
                    <strong>{Array.isArray(a.value) ? a.value.join(", ") : a.value === "yes" ? "Yes" : a.value === "no" ? "No" : String(a.value)}</strong>
                    {a.redFlag && <small style={{ color: "var(--color-danger)", display: "block" }}>⚑ Red flag</small>}
                  </span>
                </li>
              ))}
            </ul>
            {d.files.length > 0 && (
              <div>
                <h3 style={{ fontSize: 14, margin: "0 0 6px" }}>Files</h3>
                {d.files.map((f) => <Button key={f.id} size="xs" variant="secondary" onClick={async () => saveBlob(await quickFile("doctor", d.id, f.id), f.name)}>{f.name}</Button>)}
              </div>
            )}
            {decided ? (
              <p className={styles.muted}>{d.statusLabel}{d.decisionNote ? ` — ${d.decisionNote}` : ""}</p>
            ) : (
              <TextAreaField id="qs-note" label="Note to the patient (required to decline or ask for a video consultation)" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
            )}
            {!decided && <p className={styles.muted}>Approve & prescribe opens the prescription builder with all safety checks. The request is approved when you send the prescription.</p>}
          </div>
        )}
      </Drawer>
    </>
  );
}
