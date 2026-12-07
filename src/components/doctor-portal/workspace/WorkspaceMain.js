"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { STATUS_BADGE, dayOnly, timeOnly, viewerZone } from "@/lib/appointments";
import { getWorkspace } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Icon from "@/ui-components/icons/Icon";
import Tabs from "@/ui-components/navigation/Tabs";
import CompleteModal from "./CompleteModal";
import DocumentsTab from "./DocumentsTab";
import HistoryTab from "./HistoryTab";
import NotesTab from "./NotesTab";
import OverviewTab from "./OverviewTab";
import RightRail from "./RightRail";
import styles from "./workspace.module.css";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "notes", label: "Consultation notes" },
  { key: "documents", label: "Create & send documents" },
  { key: "history", label: "History" },
];

/**
 * Consultation workspace (Doctor p.10-13): sticky header with the identity strip and actions, four tabs,
 * right rail with the call, chat and session guidelines.
 */
export default function WorkspaceMain({ id }) {
  const router = useRouter();
  const params = useSearchParams();
  const tz = viewerZone();
  const [ws, setWs] = useState(null);
  const [error, setError] = useState(null);
  const [saveState, setSaveState] = useState({ state: "idle", at: null });
  const [completing, setCompleting] = useState(params.get("complete") === "1");
  const tab = TABS.some((t) => t.key === params.get("tab")) ? params.get("tab") : "notes";
  const docType = params.get("doc") ?? "prescription";

  const [version, setVersion] = useState(0);
  const load = useCallback(() => setVersion((v) => v + 1), []);
  useEffect(() => {
    let live = true;
    getWorkspace(id)
      .then((w) => {
        if (!live) return;
        setWs(w);
        setError(null);
      })
      .catch((e) => live && setError(e));
    return () => {
      live = false;
    };
  }, [id, version]);

  const go = useCallback(
    (next, extra = {}) => {
      const q = new URLSearchParams({ tab: next, ...extra });
      router.replace(`/doctor/consultations/${id}?${q}`, { scroll: false });
    },
    [router, id],
  );

  // Keyboard: N = new prescription (outside text fields)
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea|select/i.test(e.target.tagName) || e.target.isContentEditable) return;
      if (e.key === "n" || e.key === "N") go("documents", { doc: "prescription" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  if (error) {
    return <ErrorState title={error.status === 404 ? "Consultation not found" : "Couldn't open the consultation"} description={error.message} onRetry={load} />;
  }
  if (!ws) return <SkeletonLines lines={10} />;

  const a = ws.appointment;
  const p = ws.patient;
  const sent = ws.documents.filter((d) => d.status !== "draft" && d.status !== "void").length;
  const open = ["CONFIRMED", "IN_SESSION"].includes(a.status);
  const badge = STATUS_BADGE[a.status];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headTop}>
          <span className={styles.crumbs}>
            <Link href="/doctor/appointments" className={styles.back}>
              <Icon name="back" size={16} /> Appointments
            </Link>
            <span className={styles.muted}>{a.number}</span>
          </span>
          <span className={styles.headChips}>
            <span className={styles.apptChip}>
              {dayOnly(a.startsAt, tz)} · {timeOnly(a.startsAt, tz)} · {a.service.name} · {a.mode === "video" ? "Video" : "In person"}
            </span>
            {badge && <StatusBadge status={badge.status} size="sm">{a.status === "IN_SESSION" ? "Live" : badge.label}</StatusBadge>}
          </span>
        </div>
        <div className={styles.identityRow}>
          <div className={styles.identity}>
            <Avatar name={p.name} size="lg" />
            <div>
              <h1 className={styles.name}>{p.name}</h1>
              <p className={styles.muted}>
                {[p.age != null && `${p.age} ${p.sex}`.trim(), p.dob && `DOB ${dayOnly(p.dob, "UTC")}`, p.country, p.patientNumber].filter(Boolean).join(" · ")}
              </p>
            </div>
            {p.allergies.length ? (
              <span className={styles.allergyChip} data-testid="allergy-chip">
                <Icon name="alert" size={18} strokeWidth={2} /> Allergies: {p.allergies.join(", ")}
              </span>
            ) : (
              <span className={styles.noAllergy}>
                <Icon name="check" size={16} /> No known allergies
              </span>
            )}
          </div>
          <div className={styles.headActions}>
            {a.mode === "video" && open && (
              <Button variant="soft" href={`/doctor/call/${id}`} iconLeft="video">
                Join meeting
              </Button>
            )}
            <Button variant="secondary" href="/doctor/chats">
              Message patient
            </Button>
            {open ? (
              <Button onClick={() => setCompleting(true)}>Complete consultation</Button>
            ) : (
              <StatusBadge tone={a.status === "COMPLETED" ? "success" : "neutral"} icon={a.status === "COMPLETED" ? "check" : "info"}>
                {a.status === "COMPLETED" ? "Completed" : a.statusLabel}
              </StatusBadge>
            )}
          </div>
        </div>
        <p className={styles.metaLine}>
          <span>
            <Icon name="doc" size={14} /> Documents sent: <strong>{sent}</strong>
          </span>
          <span data-testid="save-state">
            <Icon name={saveState.state === "error" ? "alert" : "check"} size={14} />{" "}
            {saveState.state === "saving" ? "Saving notes…" : saveState.state === "error" ? "Notes not saved — retrying" : saveState.at ? `Notes: draft saved ${timeOnly(saveState.at, tz)}` : "Notes: up to date"}
          </span>
          <span className={styles.muted}>
            Keyboard: <kbd>N</kbd> new prescription
          </span>
        </p>
        <Tabs items={TABS} value={tab} onChange={(k) => go(k)} ariaLabel="Consultation" />
      </header>

      <div className={tab === "documents" ? styles.bodyWide : styles.body}>
        <main className={styles.main}>
          {tab === "overview" && <OverviewTab ws={ws} onNotes={() => go("notes")} />}
          {tab === "notes" && <NotesTab ws={ws} onSaveState={setSaveState} onOverview={() => go("overview")} />}
          {tab === "documents" && <DocumentsTab ws={ws} type={docType} onType={(t) => go("documents", { doc: t })} onChanged={load} />}
          {tab === "history" && <HistoryTab ws={ws} />}
        </main>
        {tab !== "documents" && <RightRail ws={ws} id={id} onChanged={load} />}
      </div>

      <CompleteModal key={completing ? `open-${ws.documents.length}` : "closed"} open={completing} ws={ws} id={id} onClose={() => setCompleting(false)} onDone={(next) => (setWs(next), setCompleting(false))} />
    </div>
  );
}
