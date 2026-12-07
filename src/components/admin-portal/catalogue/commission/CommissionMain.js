"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Input, InputNumber } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { createCommissionRule, deleteCommissionRule, doctorOptions, getCommission, listServices, previewCommission, setGlobalCommission, updateCommissionRule } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ConfirmModal from "@/ui-components/feedback/ConfirmModal";
import ErrorState from "@/ui-components/feedback/ErrorState";
import SelectField from "@/ui-components/inputs/SelectField";
import DataTable from "@/ui-components/table/DataTable";
import { countryName, euro } from "../catalogueOptions";
import styles from "../catalogue.module.css";

const SCOPE = { doctor_service: "Doctor + service", doctor: "Doctor", service: "Service", global: "Global default" };

/**
 * Commission settings (spec §3.4): global default % with service, doctor and doctor + service overrides.
 * The most specific rule wins; the preview runs the same server function the earnings rows will use.
 */
export default function CommissionMain() {
  return (
    <PermissionGate permission="earnings">
      <Commission />
    </PermissionGate>
  );
}

function Commission() {
  const { message } = App.useApp();
  const [data, setData] = useState(null);
  const [services, setServices] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [error, setError] = useState(null);
  const [globalDraft, setGlobalDraft] = useState(null);
  const [rule, setRule] = useState({ service: null, doctor: null, percent: null, note: "" });
  const [busy, setBusy] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [editingRule, setEditingRule] = useState(null); // { id, percent }

  const load = useCallback(
    () =>
      Promise.all([getCommission(), listServices().catch(() => []), doctorOptions().catch(() => [])])
        .then(([c, s, d]) => {
          setData(c);
          setServices(s);
          setDoctors(d);
          setError(null);
        })
        .catch((e) => setError(e.message)),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  const run = async (key, fn, success) => {
    setBusy(key);
    try {
      setData(await fn());
      if (success) message.success(success);
      return true;
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
      return false;
    } finally {
      setBusy(null);
    }
  };

  if (error) return <ErrorState title="Couldn't load commission settings" description={error} onRetry={load} />;
  if (!data) return <SkeletonLines lines={6} />;

  const range = `${data.minPercent}–${data.maxPercent}%`;
  const columns = [
    { title: "Applies to", key: "scope", render: (_, r) => <StatusBadge tone={r.scope === "doctor_service" ? "violet" : r.scope === "doctor" ? "info" : "lavender"} size="sm">{SCOPE[r.scope]}</StatusBadge> },
    { title: "Service", key: "service", render: (_, r) => r.service?.name ?? <span className={styles.muted}>Any</span> },
    { title: "Doctor", key: "doctor", render: (_, r) => r.doctor?.name ?? <span className={styles.muted}>Any</span> },
    {
      title: "Commission",
      key: "percent",
      width: 150,
      render: (_, r) =>
        editingRule?.id === r.id ? (
          <InputNumber
            autoFocus
            aria-label="Commission percent"
            size="small"
            value={editingRule.percent}
            min={data.minPercent}
            max={data.maxPercent}
            step={0.5}
            suffix="%"
            onChange={(v) => setEditingRule({ id: r.id, percent: v })}
            onPressEnter={() => run("rule", () => updateCommissionRule(r.id, { percent: editingRule.percent }), "Override saved").then((ok) => ok && setEditingRule(null))}
          />
        ) : (
          <strong className="tabular">{r.percent}%</strong>
        ),
    },
    { title: "Note", dataIndex: "note", key: "note", render: (v) => v || "—" },
    {
      title: <span className="sr-only">Actions</span>,
      key: "actions",
      width: 170,
      hideable: false,
      render: (_, r) =>
        editingRule?.id === r.id ? (
          <span className={styles.avatars}>
            <Button size="sm" loading={busy === "rule"} onClick={() => run("rule", () => updateCommissionRule(r.id, { percent: editingRule.percent }), "Override saved").then((ok) => ok && setEditingRule(null))}>
              Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditingRule(null)}>
              Cancel
            </Button>
          </span>
        ) : (
          <span className={styles.avatars}>
            <Button size="sm" variant="secondary" onClick={() => setEditingRule({ id: r.id, percent: r.percent })}>
              Edit
            </Button>
            <Button size="sm" variant="ghost" className={styles.dangerText} onClick={() => setRemoving(r)}>
              Remove
            </Button>
          </span>
        ),
    },
  ];

  return (
    <>
      <PageHeader title="Commission" description={`The platform's share of each consultation's list price (allowed ${range}). Coupons and payment fees are absorbed by the platform — the doctor's share is always based on the list price.`} />
      <div className={styles.commissionGrid}>
        <div>
          <section className={styles.card} aria-labelledby="global-title">
            <h2 id="global-title">Global default</h2>
            <p className={styles.hint}>Used when no override matches.</p>
            <div className={styles.avatars} style={{ gap: 16, marginTop: 12 }}>
              <span className={`${styles.bigNumber} tabular`}>{data.globalPercent}%</span>
              <InputNumber aria-label="Global commission percent" value={globalDraft ?? data.globalPercent} onChange={setGlobalDraft} min={data.minPercent} max={data.maxPercent} step={0.5} suffix="%" style={{ width: 130 }} />
              <Button size="sm" disabled={globalDraft == null || globalDraft === data.globalPercent} loading={busy === "global"} onClick={() => run("global", () => setGlobalCommission(globalDraft), "Default commission saved").then(() => setGlobalDraft(null))}>
                Save
              </Button>
            </div>
            <p className={styles.hint}>Changes apply to consultations completed from now on. Past earnings keep the % they were created with.</p>
          </section>

          <section className={styles.card} aria-labelledby="rules-title">
            <h2 id="rules-title">Overrides</h2>
            <p className={styles.hint}>The most specific rule wins: doctor + service → doctor → service → global default.</p>
            <div style={{ marginTop: 12 }}>
              <DataTable columns={columns} data={data.rules} empty={{ icon: "wallet", title: "No overrides", description: "Every consultation uses the global default." }} />
            </div>
            <div className={styles.inlineForm}>
              <div>
                <label className={styles.label} htmlFor="cr-service">Service</label>
                <SelectField id="cr-service" allowClear value={rule.service} onChange={(v) => setRule((r) => ({ ...r, service: v ?? null }))} options={services.map((s) => ({ value: s.id, label: s.name }))} placeholder="Any service" showSearch />
              </div>
              <div>
                <label className={styles.label} htmlFor="cr-doctor">Doctor</label>
                <SelectField id="cr-doctor" allowClear value={rule.doctor} onChange={(v) => setRule((r) => ({ ...r, doctor: v ?? null }))} options={doctors.map((d) => ({ value: d.id, label: d.name }))} placeholder="Any doctor" showSearch />
              </div>
              <div>
                <label className={styles.label} htmlFor="cr-percent">Commission</label>
                <InputNumber id="cr-percent" value={rule.percent} onChange={(v) => setRule((r) => ({ ...r, percent: v }))} min={data.minPercent} max={data.maxPercent} step={0.5} suffix="%" style={{ width: "100%" }} />
              </div>
              <Button
                size="sm"
                iconLeft="plus"
                disabled={(!rule.service && !rule.doctor) || rule.percent == null}
                loading={busy === "add"}
                onClick={() => run("add", () => createCommissionRule(rule), "Override added").then((ok) => ok && setRule({ service: null, doctor: null, percent: null, note: "" }))}
              >
                Add
              </Button>
            </div>
            <Input style={{ marginTop: 8 }} aria-label="Note for this override" value={rule.note} onChange={(e) => setRule((r) => ({ ...r, note: e.target.value }))} maxLength={200} placeholder="Why this override? (optional, e.g. launch agreement until March)" />
          </section>
        </div>

        <Preview services={services} doctors={doctors} rulesVersion={data} />
      </div>

      <ConfirmModal open={Boolean(removing)} title="Remove this override?" confirmText="Remove" destructive loading={busy === "remove"} onConfirm={() => run("remove", () => deleteCommissionRule(removing.id), "Override removed").then(() => setRemoving(null))} onCancel={() => setRemoving(null)}>
        Consultations completed from now on use the next matching rule. Past earnings don&apos;t change.
      </ConfirmModal>
    </>
  );
}

/** Preview calculator — server-side, so it is exactly what an earning row will contain. */
function Preview({ services, doctors, rulesVersion }) {
  const [serviceId, setServiceId] = useState(null);
  const [country, setCountry] = useState(null);
  const [doctorId, setDoctorId] = useState(null);
  const [result, setResult] = useState({ key: null, value: null, error: null });
  const service = services.find((s) => s.id === (serviceId ?? services[0]?.id));
  const priced = service?.prices ?? [];
  const chosenCountry = priced.some((p) => p.country === country) ? country : priced[0]?.country ?? null;
  const key = service ? JSON.stringify([service.id, chosenCountry, doctorId, rulesVersion.globalPercent, rulesVersion.rules.map((r) => `${r.id}:${r.percent}`)]) : null;

  useEffect(() => {
    if (!key) return undefined;
    let cancelled = false;
    previewCommission({ service: service.id, country: chosenCountry, doctor: doctorId })
      .then((value) => !cancelled && setResult({ key, value, error: null }))
      .catch((e) => !cancelled && setResult({ key, value: null, error: e.details?.[0]?.message ?? e.message }));
    return () => {
      cancelled = true;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const current = result.key === key ? result : null;
  const p = current?.value;
  return (
    <section className={styles.card} aria-labelledby="preview-title">
      <h2 id="preview-title">Preview</h2>
      <p className={styles.hint}>See exactly how a consultation&apos;s price is split.</p>
      <label className={styles.label} htmlFor="pv-service">Service</label>
      <SelectField id="pv-service" value={service?.id} onChange={setServiceId} options={services.map((s) => ({ value: s.id, label: s.name }))} showSearch placeholder="Choose a service" />
      <div className={styles.pair}>
        <div>
          <label className={styles.label} htmlFor="pv-country">Country</label>
          <SelectField id="pv-country" value={chosenCountry} onChange={setCountry} options={priced.map((x) => ({ value: x.country, label: `${countryName(x.country)} · ${euro(x.amount)}` }))} disabled={!priced.length} />
        </div>
        <div>
          <label className={styles.label} htmlFor="pv-doctor">Doctor</label>
          <SelectField id="pv-doctor" allowClear value={doctorId} onChange={(v) => setDoctorId(v ?? null)} options={doctors.map((d) => ({ value: d.id, label: d.name }))} placeholder="Any doctor" showSearch />
        </div>
      </div>
      <div className={styles.previewBox} role="status" aria-live="polite">
        {!service ? (
          <p>Add a service first.</p>
        ) : current?.error ? (
          <p>{current.error}</p>
        ) : !p ? (
          <p>Calculating…</p>
        ) : (
          <>
            <p className={styles.previewSource}>{p.service} · {countryName(p.country)}</p>
            <p className={`${styles.previewLine} tabular`} data-testid="commission-preview">
              {euro(p.gross)} → platform {euro(p.commission)}, doctor {euro(p.net)}
            </p>
            <p className={styles.previewSource}>
              {p.percent}% · {SCOPE[p.source]}
              {p.source !== "global" ? " override" : ""}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
