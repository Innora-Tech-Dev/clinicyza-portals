"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Input, Switch } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { env } from "@/config/env";
import { timeAgo } from "@/lib/format";
import { createLocation, deleteLocation, listLocations, updateLocation } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import ConfirmModal from "@/ui-components/feedback/ConfirmModal";
import Drawer from "@/ui-components/feedback/Drawer";
import SelectField from "@/ui-components/inputs/SelectField";
import TagInput from "@/ui-components/inputs/TagInput";
import DataTable from "@/ui-components/table/DataTable";
import ContentStatus from "../contentStatus";
import styles from "../websiteContent.module.css";

const COUNTRIES = [
  ["IT", "Italy"], ["ES", "Spain"], ["FR", "France"], ["DE", "Germany"], ["PT", "Portugal"], ["IE", "Ireland"], ["NL", "Netherlands"], ["BE", "Belgium"], ["AT", "Austria"],
].map(([value, label]) => ({ value, label }));
const EMPTY = { city: "", country: "IT", region: "", headline: "", intro: "", highlights: [], languages: [], seo: { metaTitle: "", metaDescription: "" }, published: false };
const slugOf = (city) => `online-doctor-${city.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;

/** Admin › Website content › City pages — location landing pages like /online-doctor-milan (spec M3). */
export default function LocationsMain() {
  return (
    <PermissionGate permission="website_content">
      <Locations />
    </PermissionGate>
  );
}

function Locations() {
  const { message } = App.useApp();
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // {…location} | null
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(null);
  const [confirm, setConfirm] = useState(false);

  const load = useCallback(() => listLocations().then((l) => (setItems(l), setError(null))).catch((e) => setError(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setBusy("save");
    setErrors({});
    const { id, city, country, region, headline, intro, highlights, languages, seo, published } = editing;
    const body = { city, country, region, headline, intro, highlights, languages, seo, published };
    try {
      if (id) await updateLocation(id, body);
      else await createLocation(body);
      message.success(published ? "Saved — live on the website within a minute" : "Saved as hidden");
      setEditing(null);
      load();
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
      await deleteLocation(editing.id);
      message.success("Deleted");
      setConfirm(false);
      setEditing(null);
      load();
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const set = (k, v) => setEditing((s) => ({ ...s, [k]: v }));
  const err = (k) => errors[k] && <p className={styles.hint} style={{ color: "var(--color-danger)" }}>{errors[k]}</p>;
  const columns = [
    { title: "City", key: "city", render: (_, l) => <div className={styles.titleCell}><strong>{l.city}</strong><span>{l.path}</span></div> },
    { title: "Country", dataIndex: "country", key: "country", width: 100 },
    { title: "Headline", dataIndex: "headline", key: "headline" },
    { title: "Status", key: "published", render: (_, l) => <ContentStatus status={l.published ? "live" : "hidden"} /> },
    { title: "Updated", dataIndex: "updatedAt", key: "updatedAt", render: (v) => timeAgo(v) },
  ];

  return (
    <>
      <PageHeader
        title="City pages"
        description="Landing pages for local search, e.g. /online-doctor-milan. Hidden pages return “not found” on the website."
        actions={
          <Button size="sm" iconLeft="plus" onClick={() => { setErrors({}); setEditing(EMPTY); }}>
            Add city
          </Button>
        }
      />
      <DataTable
        columns={columns}
        data={items ?? []}
        loading={!items && !error}
        error={error}
        onRetry={load}
        onRow={(l) => ({ onClick: () => { setErrors({}); setEditing({ ...EMPTY, ...l }); }, style: { cursor: "pointer" } })}
        empty={{ icon: "pin", title: "No city pages yet", description: "Add a city to create its landing page." }}
      />
      <Drawer
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        eyebrow="City page"
        title={editing?.id ? editing.city : "New city page"}
        footer={
          <div className={styles.formActions} style={{ marginTop: 0 }}>
            {editing?.id ? (
              <Button size="sm" variant="secondary" className={styles.dangerText} onClick={() => setConfirm(true)}>Delete</Button>
            ) : <span />}
            <Button size="sm" loading={busy === "save"} onClick={save}>Save</Button>
          </div>
        }
      >
        {editing && (
          <>
            <label className={styles.label} htmlFor="lc-city">City</label>
            <Input id="lc-city" value={editing.city} onChange={(e) => set("city", e.target.value)} maxLength={80} status={errors.city ? "error" : undefined} />
            {err("city")}
            {editing.city && <p className={styles.hint}>{new URL(env.websiteUrl).host}/{slugOf(editing.city)}</p>}
            <div className={styles.pair}>
              <div>
                <label className={styles.label} htmlFor="lc-country">Country</label>
                <SelectField id="lc-country" value={editing.country} options={COUNTRIES} onChange={(v) => set("country", v)} style={{ width: "100%" }} />
              </div>
              <div>
                <label className={styles.label} htmlFor="lc-region">Region</label>
                <Input id="lc-region" value={editing.region} onChange={(e) => set("region", e.target.value)} maxLength={80} />
              </div>
            </div>
            <label className={styles.label} htmlFor="lc-headline">Headline</label>
            <Input id="lc-headline" value={editing.headline} onChange={(e) => set("headline", e.target.value)} maxLength={120} placeholder={`See a doctor online in ${editing.city || "…"}`} />
            <label className={styles.label} htmlFor="lc-intro">Intro</label>
            <Input.TextArea id="lc-intro" value={editing.intro} onChange={(e) => set("intro", e.target.value)} maxLength={600} autoSize={{ minRows: 3 }} showCount />
            <label className={styles.label}>Highlights (press Enter after each)</label>
            <TagInput value={editing.highlights} onChange={(v) => set("highlights", v.slice(0, 8))} placeholder="Appointments 7 days a week" />
            <label className={styles.label}>Doctor languages</label>
            <TagInput value={editing.languages} onChange={(v) => set("languages", v.slice(0, 10))} placeholder="Italiano" />
            <label className={styles.label} htmlFor="lc-mt">Meta title</label>
            <Input id="lc-mt" value={editing.seo?.metaTitle} onChange={(e) => set("seo", { ...editing.seo, metaTitle: e.target.value })} maxLength={70} showCount />
            <label className={styles.label} htmlFor="lc-md">Meta description</label>
            <Input.TextArea id="lc-md" value={editing.seo?.metaDescription} onChange={(e) => set("seo", { ...editing.seo, metaDescription: e.target.value })} maxLength={170} showCount autoSize={{ minRows: 2 }} />
            <div className={styles.switchRow}>
              <span>Published on the website</span>
              <Switch checked={editing.published} onChange={(v) => set("published", v)} aria-label="Published" />
            </div>
          </>
        )}
      </Drawer>
      <ConfirmModal open={confirm} destructive title={`Delete the ${editing?.city} page?`} confirmText="Delete" loading={busy === "delete"} onCancel={() => setConfirm(false)} onConfirm={remove}>
        <p>The page stops working on the website within a minute.</p>
      </ConfirmModal>
    </>
  );
}
