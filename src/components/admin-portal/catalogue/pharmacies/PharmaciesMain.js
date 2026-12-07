"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { App, Input, InputNumber, Modal, Switch } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { saveBlob } from "@/lib/api";
import { createPharmacy, deletePharmacy, importPharmacies, listCountries, listPharmacies, updatePharmacy } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ConfirmModal from "@/ui-components/feedback/ConfirmModal";
import Drawer from "@/ui-components/feedback/Drawer";
import SearchField from "@/ui-components/inputs/SearchField";
import Segmented from "@/ui-components/inputs/Segmented";
import SelectField from "@/ui-components/inputs/SelectField";
import DataTable from "@/ui-components/table/DataTable";
import { PHARMACY_STATUSES, countryName } from "../catalogueOptions";
import styles from "../catalogue.module.css";

const PharmacyMap = dynamic(() => import("./PharmacyMap"), { ssr: false });

const EMPTY = { name: "", address: "", city: "", postcode: "", country: "IT", phone: "", email: "", openingHours: "", lat: null, lng: null, eRx: true, status: "onboarding", externalId: "" };
const STATUS_TONE = { active: "success", paused: "warning", onboarding: "neutral" };
const CSV_HEADER = "name,address,city,postcode,country,phone,email,opening_hours,lat,lng,e_rx,status,external_id";
const CSV_EXAMPLE = `${CSV_HEADER}\nFarmacia Esempio,Via Roma 1,Milan,20121,IT,+39 02 0000 0000,ordini@example.it,Mon–Sat 08:30–20:00,45.4642,9.19,yes,active,PH-0001\n`;

/** Admin › Catalogue › Pharmacies (Admin p.36): table or split view with map, CRUD and CSV import. */
export default function PharmaciesMain() {
  return (
    <PermissionGate permission="catalogue">
      <Pharmacies />
    </PermissionGate>
  );
}

function Pharmacies() {
  const { message } = App.useApp();
  const [data, setData] = useState(null);
  const [countries, setCountries] = useState([]);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({ search: "", country: "", eRx: "", status: "" });
  const [view, setView] = useState("split");
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [importing, setImporting] = useState(false);

  const load = useCallback(
    (f) =>
      listPharmacies(f)
        .then((d) => {
          setData(d);
          setError(null);
        })
        .catch((e) => setError(e.message)),
    [],
  );
  useEffect(() => {
    const t = setTimeout(() => load(filters), filters.search ? 250 : 0);
    return () => clearTimeout(t);
  }, [filters, load]);
  useEffect(() => {
    listCountries().then(setCountries).catch(() => {});
  }, []);

  const setFilter = (k) => (v) => setFilters((f) => ({ ...f, [k]: v?.target ? v.target.value : v }));
  const countryOptions = (countries.length ? countries : [{ code: "IT", name: "Italy" }]).map((c) => ({ value: c.code, label: c.name }));
  const summary = data?.summary;

  const columns = [
    { title: "Pharmacy", key: "name", render: (_, p) => <div className={styles.cardBody} style={{ padding: 0, gap: 0 }}><strong style={{ fontSize: 14 }}>{p.name}</strong><span className={styles.cardMeta}>{p.address}</span></div> },
    { title: "City", key: "city", render: (_, p) => `${p.city}${view === "table" ? ` · ${p.country}` : ""}` },
    { title: "Rx · 30d", dataIndex: "rx30d", key: "rx", align: "right", width: 90, render: (v) => <span className="tabular">{v.toLocaleString()}</span> },
    { title: "e-Rx", key: "eRx", width: 80, render: (_, p) => (p.eRx ? "✓ Yes" : "— No") },
    { title: "Status", key: "status", width: 120, render: (_, p) => <StatusBadge tone={STATUS_TONE[p.status]} size="sm">{PHARMACY_STATUSES.find((s) => s.value === p.status)?.label}</StatusBadge> },
  ];

  const table = (
    <DataTable
      columns={columns}
      data={data?.items ?? []}
      loading={!data && !error}
      error={error}
      onRetry={() => load(filters)}
      onRow={(p) => ({
        onClick: () => (view === "split" && selected !== p.id ? setSelected(p.id) : setEditing({ ...EMPTY, ...p })),
        onDoubleClick: () => setEditing({ ...EMPTY, ...p }),
        className: p.id === selected ? styles.selectedRow : undefined,
        style: { cursor: "pointer" },
      })}
      empty={{ icon: "store", title: "No pharmacies found", description: summary?.total ? "Try another search or filter." : "Add a pharmacy or import a CSV file." }}
    />
  );

  return (
    <>
      <PageHeader
        title="Partner pharmacies"
        description={summary ? `${summary.total.toLocaleString()} pharmacies in ${summary.countries} countr${summary.countries === 1 ? "y" : "ies"} · e-prescription accepted by ${summary.eRx.toLocaleString()}` : "Where e-prescriptions are sent."}
        actions={
          <>
            <Segmented value={view} onChange={setView} options={[{ value: "table", label: "Table" }, { value: "split", label: "Split view" }]} />
            <Button size="sm" variant="secondary" iconLeft="upload" onClick={() => setImporting(true)}>
              Import CSV
            </Button>
            <Button size="sm" iconLeft="plus" onClick={() => setEditing({ ...EMPTY })}>
              Add pharmacy
            </Button>
          </>
        }
      />
      <div className={styles.toolbar}>
        <SearchField id="ph-search" aria-label="Search pharmacies" placeholder="Name, city, postcode" value={filters.search} onChange={setFilter("search")} />
        <SelectField id="ph-country" aria-label="Country" value={filters.country} onChange={setFilter("country")} options={[{ value: "", label: "All countries" }, ...countryOptions]} style={{ width: 160 }} />
        <SelectField id="ph-erx" aria-label="e-Rx" value={filters.eRx} onChange={setFilter("eRx")} options={[{ value: "", label: "e-Rx: any" }, { value: "yes", label: "e-Rx: yes" }, { value: "no", label: "e-Rx: no" }]} style={{ width: 130 }} />
        <SelectField id="ph-status" aria-label="Status" value={filters.status} onChange={setFilter("status")} options={[{ value: "", label: "All statuses" }, ...PHARMACY_STATUSES]} style={{ width: 150 }} />
      </div>

      {view === "split" ? (
        <div className={styles.split}>
          <div>
            {table}
            <p className={styles.mapNote}>Click a row to find it on the map; click again to edit.</p>
          </div>
          <div>
            <PharmacyMap items={data?.items ?? []} selectedId={selected} onSelect={setSelected} className={styles.map} />
            <p className={styles.mapNote}>{(data?.items ?? []).filter((p) => p.lat == null).length ? `${data.items.filter((p) => p.lat == null).length} without coordinates aren't shown.` : "Map data © OpenStreetMap contributors."}</p>
          </div>
        </div>
      ) : (
        table
      )}

      <PharmacyDrawer
        key={editing?.id ?? (editing ? "new" : "closed")}
        pharmacy={editing}
        countryOptions={countryOptions}
        onClose={() => setEditing(null)}
        onDone={(msg) => {
          setEditing(null);
          message.success(msg);
          load(filters);
        }}
      />
      <ImportModal
        open={importing}
        onClose={() => setImporting(false)}
        onDone={(r) => {
          setImporting(false);
          message.success(`Imported: ${r.created} new, ${r.updated} updated${r.skipped ? `, ${r.skipped} skipped` : ""}`);
          load(filters);
        }}
      />
    </>
  );
}

function PharmacyDrawer({ pharmacy, countryOptions, onClose, onDone }) {
  const { message } = App.useApp();
  const [form, setForm] = useState(pharmacy);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(null);
  const [confirm, setConfirm] = useState(false);
  if (!pharmacy || !form) return null;

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const err = (k) => errors[k] && <p className={styles.error}>{errors[k]}</p>;
  const text = (k, label, props = {}) => (
    <div>
      <label className={styles.label} htmlFor={`ph-${k}`}>{label}</label>
      <Input id={`ph-${k}`} value={form[k]} onChange={(e) => set(k, e.target.value)} status={errors[k] ? "error" : undefined} {...props} />
      {err(k)}
    </div>
  );

  const save = async () => {
    setBusy("save");
    setErrors({});
    const { id, rx30d, updatedAt, ...body } = form;
    try {
      if (id) await updatePharmacy(id, body);
      else await createPharmacy(body);
      onDone(id ? "Pharmacy saved" : "Pharmacy added");
    } catch (e) {
      if (e.details?.length) setErrors(Object.fromEntries(e.details.map((d) => [d.field, d.message])));
      else message.error(e.message);
      setBusy(null);
    }
  };
  const remove = async () => {
    setBusy("delete");
    try {
      await deletePharmacy(form.id);
      onDone("Pharmacy deleted");
    } catch (e) {
      message.error(e.message);
      setBusy(null);
    }
  };

  return (
    <Drawer
      open
      onClose={onClose}
      eyebrow={form.id ? "Edit pharmacy" : "Add pharmacy"}
      title={form.name || "New pharmacy"}
      width={520}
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
      {text("name", "Name", { maxLength: 160 })}
      {text("address", "Street address", { maxLength: 200 })}
      <div className={styles.triple}>
        {text("postcode", "Postcode", { maxLength: 20 })}
        {text("city", "City", { maxLength: 80 })}
        <div>
          <label className={styles.label} htmlFor="ph-country-f">Country</label>
          <SelectField id="ph-country-f" value={form.country} onChange={(v) => set("country", v)} options={countryOptions.some((o) => o.value === form.country) ? countryOptions : [...countryOptions, { value: form.country, label: countryName(form.country) }]} />
        </div>
      </div>
      <div className={styles.pair}>
        {text("phone", "Phone", { maxLength: 30 })}
        {text("email", "Email for e-prescriptions", { maxLength: 254, inputMode: "email" })}
      </div>
      {text("openingHours", "Opening hours", { maxLength: 120, placeholder: "Mon–Sat 08:30–20:00" })}

      <p className={styles.label}>Location</p>
      <div className={styles.pair}>
        <InputNumber aria-label="Latitude" placeholder="Latitude" value={form.lat} onChange={(v) => set("lat", v)} min={-90} max={90} step={0.0001} style={{ width: "100%" }} />
        <InputNumber aria-label="Longitude" placeholder="Longitude" value={form.lng} onChange={(v) => set("lng", v)} min={-180} max={180} step={0.0001} style={{ width: "100%" }} />
      </div>
      <PharmacyMap pick={{ lat: form.lat, lng: form.lng, onPick: (lat, lng) => setForm((f) => ({ ...f, lat, lng })) }} className={styles.mapSmall} label="Click to set the pharmacy location" />
      <p className={styles.mapNote}>Click the map to place the pharmacy.</p>

      <div className={styles.section}>
        <div className={styles.switchRow}>
          <span>
            <strong>Accepts e-prescriptions</strong>
          </span>
          <Switch checked={form.eRx} onChange={(v) => set("eRx", v)} aria-label="Accepts e-prescriptions" />
        </div>
        <label className={styles.label} htmlFor="ph-status-f">Status</label>
        <SelectField id="ph-status-f" value={form.status} onChange={(v) => set("status", v)} options={PHARMACY_STATUSES} />
        <p className={styles.hint}>Only active pharmacies are offered to patients.</p>
        {text("externalId", "Partner ID (optional)", { maxLength: 60, placeholder: "Used to match rows in CSV imports" })}
      </div>

      <ConfirmModal open={confirm} title={`Delete ${form.name}?`} destructive confirmText="Delete pharmacy" loading={busy === "delete"} onConfirm={remove} onCancel={() => setConfirm(false)}>
        Patients can no longer choose it. To stop it temporarily, set its status to Paused instead.
      </ConfirmModal>
    </Drawer>
  );
}

function ImportModal({ open, onClose, onDone }) {
  const { message } = App.useApp();
  const [file, setFile] = useState(null);
  const [check, setCheck] = useState(null);
  const [busy, setBusy] = useState(null);

  const reset = () => {
    setFile(null);
    setCheck(null);
    setBusy(null);
  };
  const run = async (dryRun) => {
    setBusy(dryRun ? "check" : "import");
    try {
      const result = await importPharmacies(file, { dryRun });
      if (dryRun) setCheck(result);
      else {
        reset();
        onDone(result);
      }
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal
      open={open}
      title="Import pharmacies from CSV"
      onCancel={() => {
        reset();
        onClose();
      }}
      footer={
        <div className={styles.footerRight}>
          <Button size="sm" variant="ghost" onClick={() => { reset(); onClose(); }}>
            Cancel
          </Button>
          {check ? (
            <Button size="sm" loading={busy === "import"} disabled={!check.created && !check.updated} onClick={() => run(false)}>
              Import {check.created + check.updated} row{check.created + check.updated === 1 ? "" : "s"}
            </Button>
          ) : (
            <Button size="sm" loading={busy === "check"} disabled={!file} onClick={() => run(true)}>
              Check file
            </Button>
          )}
        </div>
      }
    >
      <p className={styles.hint} style={{ fontSize: 14 }}>
        One row per pharmacy. Required columns: <strong>name, address, city, country</strong>. Rows with the same <code>external_id</code> — or the same name, postcode and country — update the existing pharmacy.
      </p>
      <p>
        <button type="button" className={styles.removePrice} style={{ width: "auto", padding: "0 8px", color: "var(--color-violet)" }} onClick={() => saveBlob(new Blob([CSV_EXAMPLE], { type: "text/csv" }), "pharmacies-template.csv")}>
          Download template
        </button>
      </p>
      <input
        type="file"
        accept=".csv,text/csv"
        aria-label="CSV file"
        onChange={(e) => {
          setFile(e.target.files?.[0] ?? null);
          setCheck(null);
        }}
      />
      {check && (
        <div className={styles.importResult} role="status">
          <strong>{check.rows} rows checked:</strong> {check.created} new · {check.updated} updates · {check.skipped} with problems
          {check.errors.length > 0 && (
            <ul>
              {check.errors.map((e) => (
                <li key={e.row}>
                  Row {e.row}: {e.message}
                </li>
              ))}
            </ul>
          )}
          {check.skipped > 0 && <p className={styles.hint}>Rows with problems are skipped. Fix them and import again any time.</p>}
        </div>
      )}
    </Modal>
  );
}
