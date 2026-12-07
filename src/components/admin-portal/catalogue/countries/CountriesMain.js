"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Input, Switch } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { createCountry, listCountries, updateCountry } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ConfirmModal from "@/ui-components/feedback/ConfirmModal";
import Drawer from "@/ui-components/feedback/Drawer";
import MultiSelectField from "@/ui-components/inputs/MultiSelectField";
import SelectField from "@/ui-components/inputs/SelectField";
import TagInput from "@/ui-components/inputs/TagInput";
import DataTable from "@/ui-components/table/DataTable";
import { COUNTRY_NAMES, LANGUAGES, TIME_ZONES, zoneAbbr } from "../catalogueOptions";
import styles from "../catalogue.module.css";

/** Simplified flag colours (decorative; the country name is always shown). */
const FLAGS = {
  IT: ["#009246", "#fff", "#ce2b37"], ES: ["#aa151b", "#f1bf00", "#aa151b"], FR: ["#0055a4", "#fff", "#ef4135"], DE: ["#000", "#dd0000", "#ffce00"],
  PT: ["#006600", "#ff0000", "#ff0000"], IE: ["#169b62", "#fff", "#ff883e"], BE: ["#000", "#fdda24", "#ef3340"], AT: ["#ed2939", "#fff", "#ed2939"],
  NL: ["#ae1c28", "#fff", "#21468b"], LU: ["#ed2939", "#fff", "#00a1de"],
};
const vertical = new Set(["IT", "FR", "IE", "BE"]);
function Flag({ code }) {
  const colours = FLAGS[code] ?? ["#dcd8ea", "#f1edfb", "#dcd8ea"];
  return (
    <span className={styles.flag} aria-hidden="true" style={vertical.has(code) ? undefined : { flexDirection: "column" }}>
      {colours.map((c, i) => (
        <span key={i} style={{ background: c }} />
      ))}
    </span>
  );
}

const EMPTY = { code: "", name: "", enabled: false, beta: false, timezone: "Europe/Rome", emergencyNumbers: ["112"], languages: ["EN"] };

/** Admin › Catalogue › Countries (Admin p.37): where patients can book. */
export default function CountriesMain() {
  return (
    <PermissionGate permission="catalogue">
      <Countries />
    </PermissionGate>
  );
}

function Countries() {
  const { message } = App.useApp();
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(null);
  const [confirmDisable, setConfirmDisable] = useState(null);

  const load = useCallback(() => listCountries().then((c) => (setItems(c), setError(null))).catch((e) => setError(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);

  const replace = (item) => setItems((list) => (list.some((c) => c.code === item.code) ? list.map((c) => (c.code === item.code ? { ...c, ...item, doctors: c.doctors, patients: c.patients } : c)) : [...list, item]));

  const toggle = async (country, enabled) => {
    setBusy(country.code);
    try {
      replace(await updateCountry(country.code, { enabled }));
      message.success(enabled ? `${country.name} enabled — its services are bookable` : `${country.name} disabled — new bookings stopped, existing appointments stay`);
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(null);
      setConfirmDisable(null);
    }
  };

  const save = async () => {
    setBusy("save");
    setErrors({});
    const { code, name, enabled, beta, timezone, emergencyNumbers, languages } = editing;
    try {
      const item = editing.isNew ? await createCountry({ code, name, enabled, beta, timezone, emergencyNumbers, languages }) : await updateCountry(code, { name, enabled, beta, timezone, emergencyNumbers, languages });
      replace(item);
      setEditing(null);
      message.success("Country saved");
    } catch (e) {
      if (e.details?.length) setErrors(Object.fromEntries(e.details.map((d) => [d.field.split(".")[0], d.message])));
      else message.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const set = (k, v) => setEditing((s) => ({ ...s, [k]: v }));
  const err = (k) => errors[k] && <p className={styles.error}>{errors[k]}</p>;

  const columns = [
    {
      title: "Enabled",
      key: "enabled",
      width: 96,
      hideable: false,
      render: (_, c) => (
        <Switch checked={c.enabled} loading={busy === c.code} aria-label={`${c.enabled ? "Disable" : "Enable"} ${c.name}`} onChange={(v) => (v ? toggle(c, true) : setConfirmDisable(c))} />
      ),
    },
    {
      title: "Country",
      key: "name",
      render: (_, c) => (
        <span>
          <Flag code={c.code} />
          <strong>{c.name}</strong> {c.beta && <StatusBadge tone="warning" size="sm">Beta</StatusBadge>}
        </span>
      ),
    },
    { title: "Currency", key: "currency", width: 100, render: (_, c) => `${c.currency} €` },
    { title: "Timezone", key: "timezone", render: (_, c) => `${c.timezone} · ${zoneAbbr(c.timezone)}` },
    { title: "Emergency no.", key: "emergency", render: (_, c) => <strong className="tabular">{c.emergencyNumbers.join(" · ")}</strong> },
    { title: "Languages", key: "languages", render: (_, c) => <span className={styles.chips}>{c.languages.map((l) => <span key={l} className={styles.chip}>{l}</span>)}</span> },
    { title: "Doctors", dataIndex: "doctors", key: "doctors", align: "right", width: 90, render: (v) => <span className="tabular">{v.toLocaleString()}</span> },
    { title: "Patients", dataIndex: "patients", key: "patients", align: "right", width: 100, render: (v) => <span className="tabular">{v.toLocaleString()}</span> },
    {
      title: <span className="sr-only">Actions</span>,
      key: "edit",
      width: 80,
      hideable: false,
      render: (_, c) => (
        <Button size="sm" variant="secondary" onClick={() => { setErrors({}); setEditing({ ...c }); }}>
          Edit
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Countries"
        description="Where patients can book. Disabling a country hides its services and stops new bookings; existing appointments stay."
        actions={
          <Button size="sm" iconLeft="plus" onClick={() => { setErrors({}); setEditing({ ...EMPTY, isNew: true }); }}>
            Add country
          </Button>
        }
      />
      <DataTable rowKey="code" columns={columns} data={items ?? []} loading={!items && !error} error={error} onRetry={load} empty={{ icon: "earth", title: "No countries yet", description: "Add the first country where patients can book." }} />

      <Drawer
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        eyebrow={editing?.isNew ? "Add country" : "Edit country"}
        title={editing?.name || "New country"}
        footer={
          <div className={styles.footerRight}>
            <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button size="sm" loading={busy === "save"} onClick={save}>
              Save
            </Button>
          </div>
        }
      >
        {editing && (
          <>
            <div className={styles.pair}>
              <div>
                <label className={styles.label} htmlFor="ct-code">Country code</label>
                <Input
                  id="ct-code"
                  value={editing.code}
                  maxLength={2}
                  disabled={!editing.isNew}
                  onChange={(e) => {
                    const code = e.target.value.toUpperCase().replace(/[^A-Z]/g, "");
                    setEditing((s) => ({ ...s, code, name: s.name || COUNTRY_NAMES[code] || "" }));
                  }}
                  placeholder="PT"
                  status={errors.code ? "error" : undefined}
                />
                {err("code")}
                <p className={styles.hint}>ISO code, e.g. IT, ES. Can&apos;t be changed later.</p>
              </div>
              <div>
                <label className={styles.label} htmlFor="ct-name">Name</label>
                <Input id="ct-name" value={editing.name} onChange={(e) => set("name", e.target.value)} maxLength={80} status={errors.name ? "error" : undefined} />
                {err("name")}
              </div>
            </div>
            <label className={styles.label} htmlFor="ct-tz">Time zone</label>
            <SelectField id="ct-tz" value={editing.timezone} onChange={(v) => set("timezone", v)} options={TIME_ZONES.some((z) => z.value === editing.timezone) ? TIME_ZONES : [{ value: editing.timezone, label: editing.timezone }, ...TIME_ZONES]} showSearch />
            {err("timezone")}
            <p className={styles.label}>Emergency numbers (press Enter after each)</p>
            <TagInput value={editing.emergencyNumbers} onChange={(v) => set("emergencyNumbers", v.map((n) => n.replace(/\D/g, "")).filter(Boolean).slice(0, 5))} placeholder="112" />
            {err("emergencyNumbers")}
            <p className={styles.hint}>Shown to patients in this country next to “Medical emergency? Call …”.</p>
            <label className={styles.label} htmlFor="ct-langs">Languages</label>
            <MultiSelectField id="ct-langs" value={editing.languages} onChange={(v) => set("languages", v)} options={LANGUAGES} />
            <div className={styles.section}>
              <div className={styles.switchRow}>
                <span>
                  <strong>Enabled</strong>
                  <p className={styles.hint}>Patients here can see services and book.</p>
                </span>
                <Switch checked={editing.enabled} onChange={(v) => set("enabled", v)} aria-label="Enabled" />
              </div>
              <div className={styles.switchRow}>
                <span>
                  <strong>Beta</strong>
                  <p className={styles.hint}>Marks the country as new in admin lists.</p>
                </span>
                <Switch checked={editing.beta} onChange={(v) => set("beta", v)} aria-label="Beta" />
              </div>
            </div>
          </>
        )}
      </Drawer>

      <ConfirmModal open={Boolean(confirmDisable)} title={`Disable ${confirmDisable?.name}?`} destructive confirmText="Disable country" loading={busy === confirmDisable?.code} onConfirm={() => toggle(confirmDisable, false)} onCancel={() => setConfirmDisable(null)}>
        Its services disappear from the website and booking, and new bookings stop. Existing appointments stay as they are.
      </ConfirmModal>
    </>
  );
}
