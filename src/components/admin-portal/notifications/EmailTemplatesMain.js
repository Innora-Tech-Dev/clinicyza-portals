"use client";

import { useEffect, useState } from "react";
import { App } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { emailTemplates, previewEmailTemplate, saveEmailTemplate, testEmailTemplate } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import SelectField from "@/ui-components/inputs/SelectField";
import TextAreaField from "@/ui-components/inputs/TextAreaField";
import TextField from "@/ui-components/inputs/TextField";
import styles from "./notifications.module.css";

/** Email templates (Admin p.43): per event and language, variables panel, preview, test send, reset. */
export default function EmailTemplatesMain() {
  const { message } = App.useApp();
  const [items, setItems] = useState(null);
  const [event, setEvent] = useState(null);
  const [locale, setLocale] = useState("en");
  const [draft, setDraft] = useState({ subject: "", text: "" });
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(null);
  useEffect(() => {
    emailTemplates().then((t) => {
      setItems(t);
      setEvent(t[0]?.event);
    });
  }, []);
  const current = items?.find((t) => t.event === event);
  const override = current?.overrides.find((o) => o.locale === locale);
  useEffect(() => {
    if (!current) return;
    const t = setTimeout(() => setDraft(override ? { subject: override.subject, text: override.text } : current.default), 0);
    return () => clearTimeout(t);
  }, [current, override]);
  useEffect(() => {
    if (!event) return undefined;
    const t = setTimeout(() => previewEmailTemplate(event, draft).then(setPreview).catch(() => {}), 300);
    return () => clearTimeout(t);
  }, [event, draft]);
  const run = async (key, fn, ok) => {
    setBusy(key);
    try {
      const r = await fn();
      if (r?.overrides) setItems((xs) => xs.map((x) => (x.event === r.event ? r : x)));
      message.success(ok);
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(null);
    }
  };
  if (!items) return <SkeletonLines lines={8} />;
  return (
    <>
      <PageHeader title="Email templates" description="Every notification email, by event and language. Only the listed variables can be used — never clinical details." />
      <div className={styles.grid}>
        <section className={styles.card} aria-label="Events">
          <ul className={styles.list}>
            {items.map((t) => (
              <li key={t.event}>
                <button type="button" className={`${styles.item} ${t.event === event ? styles.itemOn : ""}`} onClick={() => setEvent(t.event)}>
                  {t.label}
                  <small>
                    {t.category} · {t.overrides.length ? `customised (${t.overrides.map((o) => o.locale).join(", ")})` : "default"}
                  </small>
                </button>
              </li>
            ))}
          </ul>
        </section>
        {current && (
          <section className={`${styles.card} ${styles.stack}`} aria-label="Edit template">
            <div className={styles.toolbar} style={{ justifyContent: "space-between", margin: 0 }}>
              <strong>{current.label}</strong>
              <SelectField id="tpl-locale" aria-label="Language" value={locale} onChange={setLocale} options={[["en", "English"], ["it", "Italiano"], ["fr", "Français"], ["es", "Español"], ["de", "Deutsch"]].map(([value, label]) => ({ value, label }))} style={{ width: 150 }} />
            </div>
            <div>
              <p className={styles.muted}>Variables — click to insert</p>
              <div className={styles.vars}>
                {current.variables.map((v) => (
                  <button key={v} type="button" className={styles.var} onClick={() => setDraft((d) => ({ ...d, text: `${d.text}{{${v}}}` }))}>
                    {`{{${v}}}`}
                  </button>
                ))}
              </div>
            </div>
            <TextField id="tpl-subject" label="Subject" value={draft.subject} onChange={(e) => setDraft((d) => ({ ...d, subject: e.target.value }))} />
            <TextAreaField id="tpl-text" label="Body" rows={10} maxLength={10000} value={draft.text} onChange={(e) => setDraft((d) => ({ ...d, text: e.target.value }))} />
            {preview && (
              <div>
                <p className={styles.muted}>Preview with sample values</p>
                <div className={styles.preview}>
                  <strong>{preview.subject}</strong>
                  {"\n\n"}
                  {preview.text}
                </div>
              </div>
            )}
            <div className={styles.actions}>
              {override && (
                <Button variant="ghost" loading={busy === "reset"} onClick={() => run("reset", () => saveEmailTemplate(event, { locale, reset: true }), "Back to the default")}>
                  Reset to default
                </Button>
              )}
              <Button variant="secondary" loading={busy === "test"} onClick={() => run("test", () => testEmailTemplate(event, draft), "Test email sent to you")}>
                Send test to me
              </Button>
              <Button loading={busy === "save"} onClick={() => run("save", () => saveEmailTemplate(event, { locale, ...draft }), "Template saved")}>
                Save
              </Button>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
