"use client";

import { useCallback, useEffect, useState } from "react";
import { App } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { dayOnly } from "@/lib/appointments";
import { approveRepeat, declineRepeat, doctorRepeats, reviewRepeat } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import Drawer from "@/ui-components/feedback/Drawer";
import EmptyState from "@/ui-components/feedback/EmptyState";
import ErrorState from "@/ui-components/feedback/ErrorState";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import FilterTabs from "@/ui-components/navigation/FilterTabs";
import DataTable from "@/ui-components/table/DataTable";
import styles from "../patients/patients.module.css";

const STATUS = { submitted: ["New", "info"], reviewing: ["Reviewing", "violet"], approved: ["Approved", "success"], sent_to_pharmacy: ["Sent to pharmacy", "success"], declined: ["Declined", "danger"] };

/** Repeat prescriptions review (Doctor p.29): approve (prescription issued), ask for a consultation, or decline. */
export default function RepeatReviewMain() {
  const { message } = App.useApp();
  const [tab, setTab] = useState("open");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(null);
  const load = useCallback(() => doctorRepeats(tab).then(setData).catch((e) => setError(e.message)), [tab]);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);
  const view = (r) => {
    setOpen(r);
    setNote("");
    if (r.status === "submitted") reviewRepeat(r.id).catch(() => {});
  };
  const act = async (key, fn, ok) => {
    setBusy(key);
    try {
      await fn();
      message.success(ok);
      setOpen(null);
      load();
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(null);
    }
  };
  const columns = [
    { title: "Request", key: "n", render: (_, r) => <span className={styles.stack}><strong>{r.number}</strong><small>{dayOnly(r.createdAt)}</small></span> },
    { title: "Patient", key: "p", render: (_, r) => <span className={styles.stack}><strong>{r.patient?.name}</strong>{r.patient?.allergies?.length > 0 && <small>⚠ {r.patient.allergies.join(", ")}</small>}</span> },
    { title: "Medicines", key: "m", render: (_, r) => r.items.map((i) => i.name).join(" · ") },
    { title: "Status", key: "s", render: (_, r) => <StatusBadge tone={STATUS[r.status][1]} icon={null} size="sm">{STATUS[r.status][0]}</StatusBadge> },
    { title: <span className="sr-only">Open</span>, key: "o", hideable: false, render: (_, r) => <Button size="xs" variant="secondary" onClick={() => view(r)}>Review</Button> },
  ];
  const decided = open && !["submitted", "reviewing"].includes(open.status);
  return (
    <>
      <PageHeader title="Repeat prescriptions" description="Requests from your patients for medicines you prescribed. Approving issues a signed prescription." />
      <div className={styles.toolbar}>
        <FilterTabs value={tab} onChange={setTab} options={[{ value: "open", label: `Open${data ? ` ${data.pending}` : ""}` }, { value: "all", label: "All" }]} />
      </div>
      {error ? <ErrorState title="Couldn't load requests" description={error} /> : !data ? <SkeletonLines lines={5} /> : data.items.length ? <DataTable columns={columns} data={data.items} /> : <EmptyState icon="repeat" title="No requests" description="New repeat requests appear here." />}
      <Drawer
        open={Boolean(open)}
        onClose={() => setOpen(null)}
        eyebrow="Repeat request"
        title={open?.number}
        width={560}
        footer={
          open &&
          !decided && (
            <div className={styles.headActions}>
              <Button variant="secondary" loading={busy === "consult"} disabled={note.trim().length < 5} onClick={() => act("consult", () => declineRepeat(open.id, { note, kind: "consultation" }), "Patient asked to book a consultation")}>
                Request consultation
              </Button>
              <Button variant="destructive" loading={busy === "decline"} disabled={note.trim().length < 5} onClick={() => act("decline", () => declineRepeat(open.id, { note, kind: "declined" }), "Request declined")}>
                Decline
              </Button>
              <Button loading={busy === "approve"} onClick={() => act("approve", () => approveRepeat(open.id, { note: note || undefined }), "Approved — prescription sent")}>
                Approve & send
              </Button>
            </div>
          )
        }
      >
        {open && (
          <div className={styles.drawerStack}>
            <p className={styles.muted}>
              {open.patient?.name} · requested {dayOnly(open.createdAt)} · {open.pharmacy ?? "no pharmacy chosen (PDF in the patient's account)"}
            </p>
            {open.patient?.allergies?.length > 0 && <StatusBadge tone="warning" icon="alert">Allergies: {open.patient.allergies.join(", ")}</StatusBadge>}
            <ul className={styles.list}>
              {open.items.map((i) => (
                <li key={i.name} className={styles.row}>
                  <span>
                    <strong>{i.name}</strong>
                    <small className={styles.block}>{i.how}{i.days ? ` · ${i.days} days` : ""} · from {i.sourceNumber}</small>
                  </span>
                </li>
              ))}
            </ul>
            <dl className={styles.facts}>
              <div><dt>Still taking as prescribed</dt><dd>{open.answers.stillTaking ? "Yes" : "No"}</dd></div>
              <div><dt>Side effects</dt><dd>{open.answers.sideEffects || "None reported"}</dd></div>
              <div><dt>Changes in health or medicines</dt><dd>{open.answers.changes || "None reported"}</dd></div>
            </dl>
            {decided ? (
              <p className={styles.muted}>Decided: {STATUS[open.status][0]}{open.decisionNote ? ` — ${open.decisionNote}` : ""}</p>
            ) : (
              <TextAreaField id="rr-note" label="Note to the patient (required to decline or request a consultation)" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
            )}
            <p className={styles.muted}>To change doses, approve here and reissue the prescription from Prescriptions, or ask for a consultation. Safety checks run again when the prescription is issued.</p>
          </div>
        )}
      </Drawer>
    </>
  );
}
