"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Input, Switch } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { createMedication, deleteMedication, listMedications, updateMedication } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ConfirmModal from "@/ui-components/feedback/ConfirmModal";
import Drawer from "@/ui-components/feedback/Drawer";
import MultiSelectField from "@/ui-components/inputs/MultiSelectField";
import SearchField from "@/ui-components/inputs/SearchField";
import SelectField from "@/ui-components/inputs/SelectField";
import TagInput from "@/ui-components/inputs/TagInput";
import DataTable from "@/ui-components/table/DataTable";
import { ALLERGY_CLASSES, MEDICATION_FORMS, SEVERITIES } from "../catalogueOptions";
import styles from "../catalogue.module.css";

const EMPTY = { name: "", brandNames: [], atcCode: "", forms: [], strengths: [], allergyClasses: [], interactions: [], controlled: false, controlledSchedule: "", active: true };
const severity = (v) => SEVERITIES.find((s) => s.value === v) ?? SEVERITIES[0];

/**
 * Admin › Catalogue › Medications — the formulary the prescription builder uses (M8).
 * Interaction pairs are kept on both medicines automatically.
 */
export default function MedicationsMain() {
  return (
    <PermissionGate permission="catalogue">
      <Medications />
    </PermissionGate>
  );
}

function Medications() {
  const { message } = App.useApp();
  const [items, setItems] = useState(null);
  const [all, setAll] = useState([]);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [controlled, setControlled] = useState("");
  const [editing, setEditing] = useState(null);

  const load = useCallback(
    (params) =>
      Promise.all([listMedications(params), listMedications()])
        .then(([shown, everything]) => {
          setItems(shown);
          setAll(everything);
          setError(null);
        })
        .catch((e) => setError(e.message)),
    [],
  );
  useEffect(() => {
    const t = setTimeout(() => load({ search, controlled }), search ? 250 : 0);
    return () => clearTimeout(t);
  }, [search, controlled, load]);

  const columns = [
    { title: "Medication", key: "name", render: (_, m) => <div className={styles.cardBody} style={{ padding: 0, gap: 0 }}><strong style={{ fontSize: 14 }}>{m.name}</strong><span className={styles.cardMeta}>{[m.brandNames.join(", "), m.atcCode].filter(Boolean).join(" · ")}</span></div> },
    { title: "Forms", key: "forms", render: (_, m) => m.forms.join(", ") || "—" },
    { title: "Strengths", key: "strengths", render: (_, m) => <span className="tabular">{m.strengths.join(", ") || "—"}</span> },
    { title: "Allergy classes", key: "allergy", render: (_, m) => <span className={styles.chips}>{m.allergyClasses.map((a) => <span key={a} className={styles.chip}>{ALLERGY_CLASSES.find((x) => x.value === a)?.label ?? a}</span>)}</span> },
    { title: "Interactions", key: "interactions", align: "right", width: 110, render: (_, m) => <span className="tabular">{m.interactions.length}</span> },
    {
      title: "Flags",
      key: "flags",
      width: 170,
      render: (_, m) => (
        <span className={styles.chips}>
          {m.controlled && <StatusBadge tone="danger" icon="shieldAlert" size="sm">Controlled</StatusBadge>}
          {!m.active && <StatusBadge tone="neutral" icon="eyeOff" size="sm">Inactive</StatusBadge>}
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Medications"
        description={items ? `${all.length} medicines in the formulary · ${all.filter((m) => m.controlled).length} controlled` : "The formulary doctors prescribe from."}
        actions={
          <Button size="sm" iconLeft="plus" onClick={() => setEditing({ ...EMPTY })}>
            Add medication
          </Button>
        }
      />
      <div className={styles.toolbar}>
        <SearchField id="med-search" aria-label="Search medications" placeholder="Name, brand or ATC code" value={search} onChange={(e) => setSearch(e.target.value)} />
        <SelectField id="med-controlled" aria-label="Controlled" value={controlled} onChange={setControlled} options={[{ value: "", label: "All medicines" }, { value: "yes", label: "Controlled only" }, { value: "no", label: "Not controlled" }]} style={{ width: 170 }} />
      </div>
      <DataTable
        columns={columns}
        data={items ?? []}
        loading={!items && !error}
        error={error}
        onRetry={() => load({ search, controlled })}
        onRow={(m) => ({ onClick: () => setEditing(structuredClone(m)), style: { cursor: "pointer" } })}
        empty={{ icon: "pill", title: "No medicines found", description: "Try another search, or add a medication." }}
      />
      <MedicationDrawer
        key={editing?.id ?? (editing ? "new" : "closed")}
        medication={editing}
        all={all}
        onClose={() => setEditing(null)}
        onDone={(msg) => {
          setEditing(null);
          message.success(msg);
          load({ search, controlled });
        }}
      />
    </>
  );
}

function MedicationDrawer({ medication, all, onClose, onDone }) {
  const { message } = App.useApp();
  const [form, setForm] = useState(medication);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [pair, setPair] = useState({ medication: null, severity: "moderate", note: "" });
  if (!medication || !form) return null;

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const err = (k) => errors[k] && <p className={styles.error}>{errors[k]}</p>;
  const others = all.filter((m) => m.id !== form.id && !form.interactions.some((i) => i.medication === m.id));

  const addPair = () => {
    const other = all.find((m) => m.id === pair.medication);
    if (!other) return;
    set("interactions", [...form.interactions, { medication: other.id, name: other.name, severity: pair.severity, note: pair.note }]);
    setPair({ medication: null, severity: "moderate", note: "" });
  };

  const save = async () => {
    setBusy("save");
    setErrors({});
    const body = {
      name: form.name, brandNames: form.brandNames, atcCode: form.atcCode, forms: form.forms, strengths: form.strengths, allergyClasses: form.allergyClasses,
      interactions: form.interactions.map(({ medication: m, severity: s, note }) => ({ medication: m, severity: s, note })), controlled: form.controlled, controlledSchedule: form.controlledSchedule, active: form.active,
    };
    try {
      if (form.id) await updateMedication(form.id, body);
      else await createMedication(body);
      onDone(form.id ? "Medication saved" : "Medication added");
    } catch (e) {
      if (e.details?.length) setErrors(Object.fromEntries(e.details.map((d) => [d.field.split(".")[0], d.message])));
      else message.error(e.message);
      setBusy(null);
    }
  };
  const remove = async () => {
    setBusy("delete");
    try {
      await deleteMedication(form.id);
      onDone("Medication deleted");
    } catch (e) {
      message.error(e.message);
      setBusy(null);
    }
  };

  return (
    <Drawer
      open
      onClose={onClose}
      width={560}
      eyebrow={form.id ? "Edit medication" : "Add medication"}
      title={form.name || "New medication"}
      footer={
        <div className={styles.footer}>
          {form.id ? (
            <Button size="sm" variant="ghost" className={styles.dangerText} onClick={() => setConfirm(true)}>
              Delete
            </Button>
          ) : (
            <span />
          )}
          <div className={styles.footerRight}>
            <Button size="sm" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button size="sm" loading={busy === "save"} onClick={save}>
              Save
            </Button>
          </div>
        </div>
      }
    >
      <div className={styles.pair}>
        <div>
          <label className={styles.label} htmlFor="med-name">Generic name</label>
          <Input id="med-name" value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={120} status={errors.name ? "error" : undefined} />
          {err("name")}
        </div>
        <div>
          <label className={styles.label} htmlFor="med-atc">ATC code</label>
          <Input id="med-atc" value={form.atcCode} onChange={(e) => set("atcCode", e.target.value.toUpperCase())} maxLength={10} placeholder="N02BE01" status={errors.atcCode ? "error" : undefined} />
          {err("atcCode")}
        </div>
      </div>
      <p className={styles.label}>Brand names (press Enter after each)</p>
      <TagInput value={form.brandNames} onChange={(v) => set("brandNames", v.slice(0, 15))} placeholder="Tachipirina" />
      <label className={styles.label} htmlFor="med-forms">Forms</label>
      <MultiSelectField id="med-forms" value={form.forms} onChange={(v) => set("forms", v)} options={MEDICATION_FORMS} />
      <p className={styles.label}>Strengths (press Enter after each)</p>
      <TagInput value={form.strengths} onChange={(v) => set("strengths", v.slice(0, 30))} placeholder="500 mg" />
      <label className={styles.label} htmlFor="med-allergy">Allergy classes</label>
      <MultiSelectField id="med-allergy" value={form.allergyClasses} onChange={(v) => set("allergyClasses", v)} options={ALLERGY_CLASSES} placeholder="Used to warn about patient allergies" />

      <div className={styles.section}>
        <h3>Interactions</h3>
        <p className={styles.hint}>Saved on both medicines. The prescription builder warns when they&apos;re combined.</p>
        {form.interactions.map((i) => (
          <div key={i.medication} className={styles.faqRow} style={{ gridTemplateColumns: "1fr auto auto", alignItems: "center" }}>
            <span>
              <strong>{i.name}</strong>
              {i.note && <span className={styles.hint} style={{ display: "block" }}>{i.note}</span>}
            </span>
            <StatusBadge tone={severity(i.severity).tone} size="sm">{severity(i.severity).label}</StatusBadge>
            <Button size="sm" variant="ghost" className={styles.dangerText} onClick={() => set("interactions", form.interactions.filter((x) => x.medication !== i.medication))} aria-label={`Remove interaction with ${i.name}`}>
              Remove
            </Button>
          </div>
        ))}
        <div className={styles.pair} style={{ marginTop: 8 }}>
          <SelectField aria-label="Interacting medication" value={pair.medication} onChange={(v) => setPair((p) => ({ ...p, medication: v }))} options={others.map((m) => ({ value: m.id, label: m.name }))} showSearch placeholder="Choose a medication" />
          <SelectField aria-label="Severity" value={pair.severity} onChange={(v) => setPair((p) => ({ ...p, severity: v }))} options={SEVERITIES} />
        </div>
        <Input style={{ marginTop: 8 }} aria-label="Interaction note" value={pair.note} onChange={(e) => setPair((p) => ({ ...p, note: e.target.value }))} maxLength={300} placeholder="What the doctor should know (optional)" />
        <Button size="sm" variant="secondary" iconLeft="plus" style={{ marginTop: 8 }} disabled={!pair.medication} onClick={addPair}>
          Add interaction
        </Button>
        {err("interactions")}
      </div>

      <div className={styles.section}>
        <div className={styles.switchRow}>
          <span>
            <strong>Controlled drug</strong>
            <p className={styles.hint}>Can&apos;t be prescribed online by default; tracked in the controlled-drug audit.</p>
          </span>
          <Switch checked={form.controlled} onChange={(v) => set("controlled", v)} aria-label="Controlled drug" />
        </div>
        {form.controlled && (
          <>
            <label className={styles.label} htmlFor="med-schedule">Schedule</label>
            <Input id="med-schedule" value={form.controlledSchedule} onChange={(e) => set("controlledSchedule", e.target.value)} maxLength={40} placeholder="Schedule IV" />
          </>
        )}
        <div className={styles.switchRow}>
          <span>
            <strong>Active</strong>
            <p className={styles.hint}>Inactive medicines can&apos;t be added to new prescriptions.</p>
          </span>
          <Switch checked={form.active} onChange={(v) => set("active", v)} aria-label="Active" />
        </div>
      </div>

      <ConfirmModal open={confirm} title={`Delete ${form.name}?`} destructive confirmText="Delete medication" loading={busy === "delete"} onConfirm={remove} onCancel={() => setConfirm(false)}>
        It&apos;s removed from the formulary and from every interaction pair. To keep it on old prescriptions, switch Active off instead.
      </ConfirmModal>
    </Drawer>
  );
}
