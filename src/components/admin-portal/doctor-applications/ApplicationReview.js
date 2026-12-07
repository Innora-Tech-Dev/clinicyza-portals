"use client";

import { useEffect, useState } from "react";
import { App, Checkbox, Input } from "antd";
import { dateTime, fileSize } from "@/lib/format";
import { approveApplication, getApplication, rejectApplication, requestApplicationInfo, updateChecklist } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ConfirmModal from "@/ui-components/feedback/ConfirmModal";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Icon from "@/ui-components/icons/Icon";
import DocumentPreview from "./DocumentPreview";
import { APPLICATION_STATUS } from "./status";
import styles from "./applications.module.css";

const KIND_LABEL = { licence: "Medical licence", id: "ID / passport", cv: "CV", specialist: "Specialist certificate", insurance: "Indemnity insurance", other: "Document" };

/** Middle + right columns: documents, applicant details, checklist and decision (Admin p.23). */
export default function ApplicationReview({ id, onChanged }) {
  const { message } = App.useApp();
  const [app, setApp] = useState(null);
  const [error, setError] = useState(null);
  const [doc, setDoc] = useState(0);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(null);
  const [confirm, setConfirm] = useState(null); // "approve" | "reject"

  useEffect(() => {
    let active = true;
    getApplication(id)
      .then((a) => {
        if (!active) return;
        setApp(a);
        setNote(a.noteToApplicant ?? "");
      })
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [id]);

  if (error) return <ErrorState title="Couldn't load this application" description={error} />;
  if (!app) return <div className={styles.pad}><SkeletonLines lines={8} /></div>;

  const open = ["submitted", "in_review", "info_requested"].includes(app.status);
  const left = app.checklist.filter((c) => !c.done).length;
  const s = APPLICATION_STATUS[app.status];
  const current = app.documents[doc];

  const toggle = async (key, value) => {
    setBusy(key);
    try {
      setApp(await updateChecklist(app.id, { [key]: value }));
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const act = async (kind) => {
    setBusy(kind);
    try {
      if (kind === "approve") {
        const res = await approveApplication(app.id);
        setApp(res.data.application);
        message.success(`${app.name} approved — a set-password email is on its way.`);
      } else if (kind === "info") {
        const res = await requestApplicationInfo(app.id, note);
        setApp(res.data.application);
        message.success("Request sent to the applicant.");
      } else {
        const res = await rejectApplication(app.id, note);
        setApp(res.data.application);
        message.success("Application rejected and the applicant was emailed.");
      }
      setConfirm(null);
      onChanged();
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const noteOk = note.trim().length >= 10;

  return (
    <>
      <section className={styles.viewer} aria-label="Documents">
        <div className={styles.docTabs} role="tablist">
          {app.documents.map((d, i) => (
            <button key={d.id} type="button" role="tab" aria-selected={i === doc} className={`${styles.docTab} ${i === doc ? styles.docTabOn : ""}`} onClick={() => setDoc(i)}>
              {d.name}
            </button>
          ))}
        </div>
        <div className={styles.paper}>
          {current ? (
            current.available ? (
              <DocumentPreview key={current.id} applicationId={app.id} doc={current} />
            ) : (
              <div className={styles.paperInner}>
                <span className={styles.paperIcon}><Icon name={current.contentType === "application/pdf" ? "doc" : "image"} size={28} /></span>
                <p className={styles.paperKind}>{KIND_LABEL[current.kind]}</p>
                <h4>{current.name}</h4>
                <p className={styles.muted}>
                  {fileSize(current.size)} · Document {doc + 1} of {app.documents.length}
                </p>
                <p className={styles.previewNote}>This demo application has no stored file. Documents uploaded from the website open here.</p>
              </div>
            )
          ) : (
            <p className={styles.muted}>No documents uploaded.</p>
          )}
        </div>
      </section>

      <aside className={styles.panel} aria-label="Applicant and decision">
        <div className={styles.applicant}>
          <Avatar name={app.name} size="lg" />
          <div>
            <h3>{app.name}</h3>
            <p className={styles.muted}>
              {app.specialty} · {app.city}, {app.country}
            </p>
          </div>
          <StatusBadge tone={s.tone} icon={s.icon} size="sm">{s.label}</StatusBadge>
        </div>
        <dl className={styles.facts}>
          <div><dt>Submitted</dt><dd className="tabular">{dateTime(app.submittedAt)}</dd></div>
          <div><dt>Email</dt><dd>{app.email}</dd></div>
          <div><dt>Licence</dt><dd className="tabular">{app.licenseNumber}</dd></div>
          {app.licensingAuthority && <div><dt>Authority</dt><dd>{app.licensingAuthority}</dd></div>}
          <div><dt>Experience</dt><dd>{app.experienceSummary ?? (app.yearsExperience != null ? `${app.yearsExperience} years` : "—")}</dd></div>
          <div><dt>Languages</dt><dd>{app.languages.join(", ") || "—"}</dd></div>
          <div><dt>Wants to practise in</dt><dd>{app.licensedCountries.join(", ") || "—"}</dd></div>
          {app.licensingAuthority && <div><dt>Licensing authority</dt><dd>{app.licensingAuthority}</dd></div>}
          {app.medicalSchool && <div><dt>Medical school</dt><dd>{app.medicalSchool}{app.graduationYear ? ` · ${app.graduationYear}` : ""}</dd></div>}
          {app.currentPractice && <div><dt>Current practice</dt><dd>{app.currentPractice}</dd></div>}
          {app.hoursPerWeek != null && <div><dt>Hours per week</dt><dd>{app.hoursPerWeek}</dd></div>}
          <div><dt>Disciplinary history</dt><dd>{app.disciplinaryHistory ? <strong className={styles.flagged}>Yes — {app.disciplinaryDetails}</strong> : "None declared"}</dd></div>
        </dl>
        {app.bio && <p className={styles.muted} style={{ marginTop: 12 }}>{app.bio}</p>}

        <div className={styles.section}>
          <p className={styles.sectionTitle}>Verification checklist</p>
          <ul className={styles.checklist}>
            {app.checklist.map((c) => (
              <li key={c.key}>
                <Checkbox checked={c.done} disabled={!open || busy === c.key} onChange={(e) => toggle(c.key, e.target.checked)}>
                  <span className={styles.checkLabel}>{c.label}</span>
                  <span className={styles.checkHint}>{c.hint}</span>
                </Checkbox>
              </li>
            ))}
          </ul>
          <div className={styles.progress} role="progressbar" aria-valuenow={app.checklist.length - left} aria-valuemin={0} aria-valuemax={app.checklist.length}>
            <span style={{ width: `${((app.checklist.length - left) / app.checklist.length) * 100}%` }} />
          </div>
          <p className={styles.muted}>
            {app.checklist.length - left} of {app.checklist.length} checks complete
          </p>
        </div>

        {open ? (
          <div className={styles.decision}>
            <label htmlFor="applicant-note" className={styles.noteLabel}>Note to applicant (required for reject / more info)</label>
            <Input.TextArea id="applicant-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={2000} placeholder="e.g. Please upload a certified copy of your specialist certificate." />
            <div className={styles.decisionRow}>
              <Button size="sm" variant="secondary" disabled={!noteOk} loading={busy === "info"} onClick={() => act("info")}>Request more info</Button>
              <Button size="sm" variant="secondary" className={styles.rejectBtn} disabled={!noteOk} onClick={() => setConfirm("reject")}>Reject</Button>
            </div>
            <Button block disabled={left > 0} onClick={() => setConfirm("approve")}>
              {left > 0 ? `Approve doctor · ${left} check${left === 1 ? "" : "s"} left` : "Approve doctor"}
            </Button>
          </div>
        ) : (
          <div className={styles.decided}>
            <p><strong>{s.label}</strong>{app.decidedAt ? ` · ${dateTime(app.decidedAt)}` : ""}</p>
            {app.noteToApplicant && <p className={styles.muted}>Note sent: {app.noteToApplicant}</p>}
          </div>
        )}
      </aside>

      <ConfirmModal
        open={confirm === "approve"}
        title={`Approve ${app.name}?`}
        confirmText="Approve and send email"
        loading={busy === "approve"}
        onCancel={() => setConfirm(null)}
        onConfirm={() => act("approve")}
      >
        This creates the doctor account and emails a link to set a password. Two-step verification is required on their first sign-in.
      </ConfirmModal>
      <ConfirmModal
        open={confirm === "reject"}
        destructive
        title="Reject application"
        confirmText="Reject"
        loading={busy === "reject"}
        onCancel={() => setConfirm(null)}
        onConfirm={() => act("reject")}
      >
        {app.name} will be emailed your note. This can&apos;t be undone — they would need to apply again.
      </ConfirmModal>
    </>
  );
}
