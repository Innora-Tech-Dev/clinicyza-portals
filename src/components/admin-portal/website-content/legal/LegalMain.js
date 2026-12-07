"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { App, Checkbox, DatePicker, Input } from "antd";
import dayjs from "dayjs";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { env } from "@/config/env";
import { dateTime } from "@/lib/format";
import { createLegalDraft, discardLegalDraft, getLegal, listLegal, publishLegalVersion, updateLegalVersion } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import ConfirmModal from "@/ui-components/feedback/ConfirmModal";
import ErrorState from "@/ui-components/feedback/ErrorState";
import ContentStatus from "../contentStatus";
import RichTextEditor from "../RichTextEditor";
import { diffHtml } from "./diffHtml";
import styles from "../websiteContent.module.css";

const shortDate = (d) => (d ? dateTime(d).split(",")[0] : "—");

/** Admin › Website content › Legal documents (Admin p.39): versioned editor with effective date. */
export default function LegalMain() {
  return (
    <PermissionGate permission="website_content">
      <Legal />
    </PermissionGate>
  );
}

function Legal() {
  const { message } = App.useApp();
  const [docs, setDocs] = useState(null);
  const [key, setKey] = useState(null);
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState(null);
  const [draft, setDraft] = useState(null);
  const [compare, setCompare] = useState(false);
  const [saving, setSaving] = useState("saved");
  const [busy, setBusy] = useState(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [effectiveAt, setEffectiveAt] = useState(dayjs());
  const [discardOpen, setDiscardOpen] = useState(false);
  const pending = useRef({});
  const timer = useRef(null);

  const loadList = useCallback(() => listLegal().then(setDocs).catch((e) => setError(e.message)), []);

  const open = useCallback(async (k) => {
    setKey(k);
    setDoc(null);
    setCompare(false);
    try {
      const d = await getLegal(k);
      setDoc(d);
      setDraft(d.draft);
    } catch (e) {
      message.error(e.message);
    }
  }, [message]);

  useEffect(() => {
    let active = true;
    listLegal()
      .then((d) => {
        if (!active) return;
        setDocs(d);
        if (d[0]) open(d[0].key);
      })
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [open]);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const patch = pending.current;
    if (!draft || !Object.keys(patch).length) return;
    pending.current = {};
    setSaving("saving");
    try {
      await updateLegalVersion(draft.id, patch);
      setSaving("saved");
    } catch (e) {
      setSaving("error");
      message.error(e.message);
    }
  }, [draft, message]);

  const set = (field, value) => {
    setDraft((d) => ({ ...d, [field]: field === "options" ? { ...d.options, ...value } : value }));
    pending.current[field] = field === "options" ? { ...draft.options, ...pending.current.options, ...value } : value;
    setSaving("dirty");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 1000);
  };

  const startDraft = async () => {
    setBusy("draft");
    try {
      const d = await createLegalDraft(key);
      setDraft(d);
      await open(key);
      loadList();
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const publish = async () => {
    await flush();
    setBusy("publish");
    try {
      await publishLegalVersion(draft.id, effectiveAt?.toISOString());
      message.success(`Published v${draft.version} — live on the website within a minute`);
      setPublishOpen(false);
      await open(key);
      loadList();
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(null);
    }
  };

  const discard = async () => {
    setBusy("discard");
    try {
      await discardLegalDraft(draft.id);
      message.success("Draft discarded");
      setDiscardOpen(false);
      await open(key);
      loadList();
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const comparison = useMemo(() => (compare && draft && doc?.live ? diffHtml(doc.live.content, draft.content) : null), [compare, draft, doc]);

  if (error) return <ErrorState title="Couldn't load legal documents" description={error} />;

  return (
    <>
      <PageHeader title="Legal documents" description="Versioned policies shown on the website. Publishing archives the previous version — history is never edited." />
      <div className={`${styles.split} ${styles.split3}`}>
        <section className={styles.listCard} aria-label="Documents">
          <div className={styles.listHead}>
            <h3>Documents</h3>
          </div>
          {!docs ? (
            <div style={{ padding: 16 }}><SkeletonLines lines={6} /></div>
          ) : (
            <ul className={styles.listItems}>
              {docs.map((d) => (
                <li key={d.key}>
                  <button type="button" className={`${styles.listItem} ${key === d.key ? styles.listItemOn : ""}`} onClick={() => { flush(); open(d.key); }}>
                    <span className={styles.listRow}>
                      <strong>{d.title}</strong>
                      {d.draft && <ContentStatus status="draft">Draft</ContentStatus>}
                    </span>
                    <span className={styles.muted}>{d.live ? `v${d.live.version} · updated ${shortDate(d.live.publishedAt)}` : "Not published"}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={styles.panel} aria-label="Editor">
          {!doc ? (
            <SkeletonLines lines={10} />
          ) : (
            <>
              <div className={styles.panelHead}>
                <div>
                  <h3>{doc.title}</h3>
                  <p className={styles.muted}>
                    {draft ? `Editing draft v${draft.version}` : "No open draft"}
                    {doc.live ? ` · live version v${doc.live.version} · last updated ${shortDate(doc.live.publishedAt)}` : ""}
                    {draft && ` · ${{ saving: "Saving…", dirty: "Unsaved", saved: "Saved", error: "Not saved" }[saving]}`}
                  </p>
                </div>
                <div className={styles.panelActions}>
                  {doc.path && doc.live && (
                    <Button size="sm" variant="secondary" href={`${env.websiteUrl}${doc.path}`} target="_blank">
                      View live
                    </Button>
                  )}
                  {draft ? (
                    <>
                      {doc.live && (
                        <Button size="sm" variant="secondary" onClick={() => setCompare((c) => !c)}>
                          {compare ? "Back to editing" : `Compare with v${doc.live.version}`}
                        </Button>
                      )}
                      <Button size="sm" onClick={() => { flush(); setEffectiveAt(dayjs()); setPublishOpen(true); }}>
                        Publish v{draft.version}
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" loading={busy === "draft"} onClick={startDraft}>
                      {doc.live ? "Start new version" : "Write first version"}
                    </Button>
                  )}
                </div>
              </div>

              {draft ? (
                compare ? (
                  <>
                    <p className={styles.muted}>
                      {comparison.changes ? `${comparison.changes} change${comparison.changes === 1 ? "" : "s"} since v${doc.live.version}` : "No changes yet."}
                    </p>
                    <div className={styles.prose} dangerouslySetInnerHTML={{ __html: comparison.html }} />
                  </>
                ) : (
                  <>
                    <RichTextEditor key={draft.id} value={draft.content} onChange={(html) => set("content", html)} images={false} ariaLabel={`${doc.title} text`} />
                    <label className={styles.label} htmlFor="lg-summary">
                      Summary of changes (shown on the website banner and in emails)
                    </label>
                    <Input.TextArea id="lg-summary" autoSize={{ minRows: 2 }} maxLength={1000} value={draft.changeSummary} onChange={(e) => set("changeSummary", e.target.value)} />
                  </>
                )
              ) : doc.live ? (
                <div className={styles.prose} dangerouslySetInnerHTML={{ __html: doc.live.content }} />
              ) : (
                <p className={styles.muted}>This document hasn&apos;t been written yet.</p>
              )}
            </>
          )}
        </section>

        <aside className={styles.side}>
          <section className={styles.sideCard}>
            <h3>Version history</h3>
            <ul className={styles.versions}>
              {(doc?.versions ?? []).map((v) => (
                <li key={v.id}>
                  <div>
                    <strong>v{v.version}</strong>
                    <span className={styles.muted}>
                      {v.createdByName ?? "—"} · {shortDate(v.publishedAt ?? v.updatedAt)}
                    </span>
                  </div>
                  <ContentStatus status={v.status} />
                </li>
              ))}
              {doc && !doc.versions.length && <li className={styles.muted}>No versions yet.</li>}
            </ul>
          </section>
          {draft && (
            <section className={styles.sideCard}>
              <h3>On publish</h3>
              <div className={styles.options}>
                <Checkbox checked={draft.options.requireReaccept} onChange={(e) => set("options", { requireReaccept: e.target.checked })}>
                  Ask patients to re-accept
                </Checkbox>
                <Checkbox checked={draft.options.emailSummary} onChange={(e) => set("options", { emailSummary: e.target.checked })}>
                  Email summary of changes
                </Checkbox>
                <Checkbox checked={draft.options.showBanner} onChange={(e) => set("options", { showBanner: e.target.checked })}>
                  Show banner on website for 30 days
                </Checkbox>
              </div>
              <p className={styles.hint}>Re-acceptance and emails start with the notifications milestone; your choice is saved with this version.</p>
              <Button size="sm" variant="secondary" className={styles.dangerText} onClick={() => setDiscardOpen(true)}>
                Discard draft
              </Button>
            </section>
          )}
        </aside>
      </div>

      <ConfirmModal open={publishOpen} title={`Publish ${doc?.title} v${draft?.version}?`} confirmText="Publish" loading={busy === "publish"} onCancel={() => setPublishOpen(false)} onConfirm={publish}>
        <p className={styles.muted}>The current live version will be archived. &quot;Last updated&quot; is set automatically.</p>
        <label className={styles.label} htmlFor="lg-effective">Effective date</label>
        <DatePicker id="lg-effective" value={effectiveAt} onChange={setEffectiveAt} format="D MMM YYYY" style={{ width: "100%" }} />
      </ConfirmModal>
      <ConfirmModal open={discardOpen} destructive title="Discard this draft?" confirmText="Discard" loading={busy === "discard"} onCancel={() => setDiscardOpen(false)} onConfirm={discard}>
        <p>Your unpublished changes will be lost.</p>
      </ConfirmModal>
    </>
  );
}
