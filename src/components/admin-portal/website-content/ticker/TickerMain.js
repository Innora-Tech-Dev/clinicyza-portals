"use client";

import { useCallback, useEffect, useState } from "react";
import { App, DatePicker, Input, Switch } from "antd";
import dayjs from "dayjs";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { createItem, deleteItem, listItems, reorderItems, updateItem } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import ConfirmModal from "@/ui-components/feedback/ConfirmModal";
import ErrorState from "@/ui-components/feedback/ErrorState";
import SelectField from "@/ui-components/inputs/SelectField";
import SortableList from "./SortableList";
import styles from "../websiteContent.module.css";

// Keys match AUDIENCE_COUNTRIES in clinicyza-server/constants/content.js
const COUNTRIES = ["IT", "ES", "FR", "DE", "PT", "IE", "NL", "BE", "AT", "GB"].map((c) => ({ value: c, label: c }));
const BACKGROUNDS = [
  { key: "navy", color: "#0F1E4A" },
  { key: "lavender", color: "#F3E8FF" },
  { key: "white", color: "#FFFFFF" },
];
const fmt = (d) => dayjs(d).format("D MMM");

/** "IE, UK visitors · until 31 Dec" */
function audience(item) {
  const who = item.countries?.length ? `${item.countries.join(", ")} visitors` : "All countries";
  if (item.status === "ended") return `${who} · ended ${fmt(item.endsAt)}`;
  if (item.startsAt && item.status === "scheduled") return `${who} · from ${fmt(item.startsAt)}`;
  if (item.endsAt) return `${who} · until ${fmt(item.endsAt)}`;
  return `${who} · always`;
}

const EMPTY = {
  ticker: { text: "", href: "", countries: [], startsAt: null, endsAt: null, hidden: false },
  banners: { name: "", eyebrow: "", headline: "", accentWord: "", body: "", buttonLabel: "", href: "", background: "navy", countries: [], startsAt: null, endsAt: null, hidden: false },
};

/** Admin › Website content › Ticker & banner cards (Admin p.40). Changes go live within 1 minute. */
export default function TickerMain() {
  return (
    <PermissionGate permission="website_content">
      <Ticker />
    </PermissionGate>
  );
}

function Ticker() {
  const { message } = App.useApp();
  const [lists, setLists] = useState({ ticker: null, banners: null });
  const [error, setError] = useState(null);
  const [sel, setSel] = useState({ kind: "ticker", id: null }); // id null = new
  const [form, setForm] = useState(EMPTY.ticker);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(null);
  const [confirm, setConfirm] = useState(false);

  const load = useCallback(async () => {
    try {
      const [ticker, banners] = await Promise.all([listItems("ticker"), listItems("banners")]);
      setLists({ ticker, banners });
      return { ticker, banners };
    } catch (e) {
      setError(e.message);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([listItems("ticker"), listItems("banners")])
      .then(([ticker, banners]) => {
        if (!active) return;
        setLists({ ticker, banners });
        if (ticker[0]) select("ticker", ticker[0]);
      })
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, []);

  function select(kind, item) {
    setSel({ kind, id: item?.id ?? null });
    setErrors({});
    setForm(item ? { ...EMPTY[kind], ...item } : EMPTY[kind]);
  }

  const save = async () => {
    setBusy("save");
    setErrors({});
    const { kind, id } = sel;
    const keys = Object.keys(EMPTY[kind]);
    const body = Object.fromEntries(keys.map((k) => [k, form[k] === "" && !["text", "headline", "name"].includes(k) ? undefined : form[k]]));
    try {
      const item = id ? await updateItem(kind, id, body) : await createItem(kind, body);
      message.success(id ? "Saved — live on the website within a minute" : "Added — live on the website within a minute");
      const l = await load();
      select(kind, l?.[kind].find((i) => i.id === item.id) ?? item);
    } catch (e) {
      if (e.details?.length) setErrors(Object.fromEntries(e.details.map((d) => [d.field, d.message])));
      else message.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    setBusy("delete");
    try {
      await deleteItem(sel.kind, sel.id);
      message.success("Deleted");
      setConfirm(false);
      const l = await load();
      select(sel.kind, l?.[sel.kind][0]);
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const reorder = async (kind, ids) => {
    setLists((l) => ({ ...l, [kind]: ids.map((id) => l[kind].find((i) => i.id === id)) }));
    try {
      const items = await reorderItems(kind, ids);
      setLists((l) => ({ ...l, [kind]: items }));
    } catch (e) {
      message.error(e.message);
      load();
    }
  };

  if (error) return <ErrorState title="Couldn't load ticker & banners" description={error} />;
  const f = (k) => ({ value: form[k] ?? "", onChange: (e) => setForm((s) => ({ ...s, [k]: e.target.value })), status: errors[k] ? "error" : undefined });
  const err = (k) => errors[k] && <p className={styles.hint} style={{ color: "var(--color-danger)" }}>{errors[k]}</p>;
  const live = (lists.ticker ?? []).filter((t) => t.status === "live");
  const isBanner = sel.kind === "banners";
  const headline = form.headline || "Headline";
  const accentAt = form.accentWord ? headline.indexOf(form.accentWord) : -1;

  return (
    <>
      <PageHeader title="Ticker & banner cards" description="Homepage messaging on the website. Changes go live within 1 minute." />

      <section className={styles.previewBar} aria-label="Live preview">
        <p className={styles.previewLabel}>Live preview · website top bar</p>
        <div className={styles.tickerPreview}>{live.length ? live.map((t) => <span key={t.id}>{t.text}</span>) : <em>No live messages — the bar is hidden.</em>}</div>
      </section>

      <div className={styles.tickerGrid}>
        <div className={styles.side}>
          {["ticker", "banners"].map((kind) => (
            <section key={kind} className={styles.listCard}>
              <div className={styles.listHead}>
                <h3>{kind === "ticker" ? "Ticker messages" : "Banner cards"}</h3>
                <Button size="xs" variant="secondary" iconLeft="plus" onClick={() => select(kind, null)}>
                  Add
                </Button>
              </div>
              {!lists[kind] ? (
                <div style={{ padding: 16 }}><SkeletonLines lines={4} /></div>
              ) : lists[kind].length ? (
                <SortableList
                  items={lists[kind]}
                  selectedId={sel.kind === kind ? sel.id : null}
                  onSelect={(id) => select(kind, lists[kind].find((i) => i.id === id))}
                  onReorder={(ids) => reorder(kind, ids)}
                  label={(i) => (kind === "ticker" ? i.text : i.name)}
                  subtitle={audience}
                />
              ) : (
                <p className={styles.muted} style={{ padding: 16 }}>Nothing yet.</p>
              )}
            </section>
          ))}
        </div>

        <section className={styles.panel} aria-label="Editor">
          <div className={styles.panelHead}>
            <h3>
              {sel.id ? (isBanner ? `Banner card · ${form.name}` : "Ticker message") : isBanner ? "New banner card" : "New ticker message"}
            </h3>
          </div>
          <div className={isBanner ? styles.formGrid : undefined}>
            <div>
              {isBanner ? (
                <>
                  <label className={styles.label} htmlFor="bn-name">Name (internal)</label>
                  <Input id="bn-name" {...f("name")} maxLength={80} placeholder="Ireland launch" />
                  {err("name")}
                  <label className={styles.label} htmlFor="bn-eyebrow">Eyebrow</label>
                  <Input id="bn-eyebrow" {...f("eyebrow")} maxLength={40} />
                  <label className={styles.label} htmlFor="bn-headline">Headline</label>
                  <Input id="bn-headline" {...f("headline")} maxLength={90} />
                  {err("headline")}
                  <label className={styles.label} htmlFor="bn-accent">Italic accent word</label>
                  <Input id="bn-accent" {...f("accentWord")} maxLength={30} />
                  {err("accentWord")}
                  <label className={styles.label} htmlFor="bn-body">Text</label>
                  <Input.TextArea id="bn-body" {...f("body")} maxLength={200} autoSize={{ minRows: 2 }} />
                  <label className={styles.label} htmlFor="bn-button">Button label</label>
                  <Input id="bn-button" {...f("buttonLabel")} maxLength={30} />
                </>
              ) : (
                <>
                  <label className={styles.label} htmlFor="tk-text">Message</label>
                  <Input id="tk-text" {...f("text")} maxLength={120} showCount placeholder="Book a GP today from €35" />
                  {err("text")}
                </>
              )}
              <label className={styles.label} htmlFor="it-link">Link (optional)</label>
              <Input id="it-link" {...f("href")} placeholder="/services or https://…" />
              {err("href")}
              {isBanner && (
                <>
                  <p className={styles.label}>Background</p>
                  <div className={styles.swatches} role="radiogroup" aria-label="Background">
                    {BACKGROUNDS.map((b) => (
                      <button key={b.key} type="button" role="radio" aria-checked={form.background === b.key} aria-label={b.key} className={`${styles.swatch} ${form.background === b.key ? styles.swatchOn : ""}`} style={{ background: b.color }} onClick={() => setForm((s) => ({ ...s, background: b.key }))} />
                    ))}
                  </div>
                </>
              )}
              <label className={styles.label} htmlFor="it-countries">Audience</label>
              <SelectField id="it-countries" mode="multiple" allowClear placeholder="All countries" options={COUNTRIES} value={form.countries} onChange={(v) => setForm((s) => ({ ...s, countries: v }))} style={{ width: "100%" }} />
              <label className={styles.label}>Show from / until (optional)</label>
              <DatePicker.RangePicker
                allowEmpty={[true, true]}
                showTime={{ format: "HH:mm" }}
                format="D MMM YYYY HH:mm"
                value={[form.startsAt ? dayjs(form.startsAt) : null, form.endsAt ? dayjs(form.endsAt) : null]}
                onChange={(v) => setForm((s) => ({ ...s, startsAt: v?.[0]?.toISOString() ?? null, endsAt: v?.[1]?.toISOString() ?? null }))}
                style={{ width: "100%" }}
                aria-label="Dates"
              />
              {err("endsAt")}
              <div className={styles.switchRow}>
                <span>Hidden</span>
                <Switch checked={form.hidden} onChange={(v) => setForm((s) => ({ ...s, hidden: v }))} aria-label="Hidden" />
              </div>
            </div>

            {isBanner && (
              <div>
                <p className={styles.label}>Preview</p>
                <div className={`${styles.bannerPreview} ${styles[`bg_${form.background}`]}`}>
                  {form.eyebrow && <p className={styles.bannerEyebrow}>{form.eyebrow}</p>}
                  <h4>
                    {accentAt >= 0 ? (
                      <>
                        {headline.slice(0, accentAt)}
                        <em>{form.accentWord}</em>
                        {headline.slice(accentAt + form.accentWord.length)}
                      </>
                    ) : (
                      headline
                    )}
                  </h4>
                  {form.body && <p>{form.body}</p>}
                  {form.buttonLabel && <span className={styles.bannerButton}>{form.buttonLabel} →</span>}
                </div>
                <p className={styles.hint}>{audience({ ...form, status: sel.id ? lists.banners?.find((b) => b.id === sel.id)?.status : "live" })}</p>
              </div>
            )}
          </div>
          <div className={styles.formActions}>
            {sel.id ? (
              <Button size="sm" variant="secondary" className={styles.dangerText} onClick={() => setConfirm(true)}>
                Delete
              </Button>
            ) : (
              <span />
            )}
            <Button size="sm" loading={busy === "save"} onClick={save}>
              {sel.id ? "Save changes" : "Add"}
            </Button>
          </div>
        </section>
      </div>

      <ConfirmModal open={confirm} destructive title="Delete this item?" confirmText="Delete" loading={busy === "delete"} onCancel={() => setConfirm(false)} onConfirm={remove}>
        <p>It disappears from the website within a minute.</p>
      </ConfirmModal>
    </>
  );
}
