"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Checkbox, InputNumber, Modal } from "antd";
import { saveBlob } from "@/lib/api";
import { exportCsv } from "@/services/clinical";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { getPayment, listPayments, refundPayment } from "@/services/appointments";
import { euro, when } from "@/lib/appointments";
import Button from "@/ui-components/buttons/Button";
import KpiCard from "@/ui-components/data-display/KpiCard";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import Timeline from "@/ui-components/data-display/Timeline";
import Drawer from "@/ui-components/feedback/Drawer";
import ErrorState from "@/ui-components/feedback/ErrorState";
import SearchField from "@/ui-components/inputs/SearchField";
import Segmented from "@/ui-components/inputs/Segmented";
import SelectField from "@/ui-components/inputs/SelectField";
import DataTable from "@/ui-components/table/DataTable";
import styles from "./revenue.module.css";

export const PAYMENT_STATUS = {
  not_charged: { tone: "neutral", icon: "info", label: "Not charged" },
  pending: { tone: "info", icon: "clock", label: "Pending" },
  succeeded: { tone: "success", icon: "check", label: "Succeeded" },
  failed: { tone: "danger", icon: "circleX", label: "Failed" },
  partially_refunded: { tone: "warning", icon: "undo", label: "Partially refunded" },
  refunded: { tone: "neutral", icon: "undo", label: "Refunded" },
};
const METHOD = { none: "Payments off", no_charge: "No charge (admin)", revolut: "Revolut" };
const REASONS = ["Consultation shorter than booked", "Technical problem during the call", "Patient complaint — goodwill", "Duplicate payment", "Other"];

export const PaymentBadge = ({ status }) => {
  const p = PAYMENT_STATUS[status] ?? { tone: "neutral", label: status };
  return (
    <StatusBadge tone={p.tone} icon={p.icon} size="sm">
      {p.label}
    </StatusBadge>
  );
};

/** Revenue › Payments (Admin p.30). Online payment is off for now, so bookings show "Not charged". */
export default function PaymentsMain() {
  return (
    <PermissionGate permission="payments_refunds">
      <Payments />
    </PermissionGate>
  );
}

function Payments() {
  const [filters, setFilters] = useState({ search: "", status: "", from: "", to: "", page: 1 });
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [openId, setOpenId] = useState(null);
  // Deep link from the dashboard: ?open=<id> opens the record (wireframe p.3)
  useEffect(() => {
    const open = new URLSearchParams(window.location.search).get("open");
    if (!open) return undefined;
    const t = setTimeout(() => setOpenId(open), 0);
    return () => clearTimeout(t);
  }, []);

  const load = useCallback(() => listPayments({ search: filters.search || undefined, status: filters.status || undefined, from: filters.from || undefined, to: filters.to || undefined, page: filters.page }).then((d) => (setData(d), setError(null))).catch((e) => setError(e.message)), [filters]);
  useEffect(() => {
    const t = setTimeout(load, filters.search ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, filters.search]);
  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v?.target ? v.target.value : v, page: 1 }));
  const s = data?.stats;

  const columns = [
    { title: "Transaction", key: "number", render: (_, p) => <button type="button" className={styles.idLink} onClick={() => setOpenId(p.id)}>{p.number}</button> },
    { title: "Patient", key: "patient", render: (_, p) => p.patient.name },
    { title: "Service", key: "service", render: (_, p) => p.appointment?.service ?? "—" },
    { title: "Amount", key: "amount", align: "right", render: (_, p) => <span className="tabular">{euro(p.amount)}</span> },
    { title: "Method", key: "method", render: (_, p) => METHOD[p.method] ?? p.method },
    { title: "Status", key: "status", render: (_, p) => <PaymentBadge status={p.status} /> },
    { title: "Date", key: "date", render: (_, p) => <span className="tabular">{when(p.createdAt)}</span> },
  ];

  return (
    <>
      <PageHeader title="Payments" description="One row per booking. Online payment (Revolut) isn't switched on yet, so bookings are confirmed without charging." />
      {data && !data.paymentsLive && (
        <p className={styles.notice} role="status">
          Payments are off: amounts show what each booking would cost. Refund rules still run and are recorded as &quot;nothing charged&quot;.
        </p>
      )}
      <div className={styles.kpis}>
        <KpiCard label="Bookings · 30d" value={s?.bookings30d ?? "–"} loading={!s} />
        <KpiCard label="List value · 30d" value={s ? euro(s.listValue30d) : "–"} loading={!s} />
        <KpiCard label="Charged · 30d" value={s ? euro(s.charged30d) : "–"} loading={!s} />
        <KpiCard label="Coupon discounts · 30d" value={s ? euro(s.discount30d) : "–"} loading={!s} />
      </div>
      <div className={styles.toolbar}>
        <SearchField id="pay-search" aria-label="Search payments" placeholder="Transaction ID, patient, APT ID" value={filters.search} onChange={set("search")} />
        <SelectField id="pay-status" aria-label="Status" value={filters.status} onChange={set("status")} options={[{ value: "", label: "All statuses" }, ...Object.entries(PAYMENT_STATUS).map(([value, p]) => ({ value, label: p.label }))]} style={{ width: 200 }} />
      
        <input type="date" aria-label="From" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value, page: 1 }))} style={{ height: 40, padding: "0 10px", borderRadius: 10, border: "1px solid var(--color-hairline)" }} />
        <input type="date" aria-label="To" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value, page: 1 }))} style={{ height: 40, padding: "0 10px", borderRadius: 10, border: "1px solid var(--color-hairline)" }} />
        <Button size="sm" variant="secondary" iconLeft="download" onClick={async () => saveBlob(await exportCsv("payments", { ...filters, page: undefined }), "payments.csv")}>
          Export CSV
        </Button>
        {data?.totals && <span className={styles.muted}>Total {euro(data.totals.amount)} · refunded {euro(data.totals.refunded)}</span>}
      </div>
      <DataTable
        columns={columns}
        data={data?.items ?? []}
        loading={!data && !error}
        error={error}
        onRetry={load}
        empty={{ icon: "card", title: "No payments yet", description: "Each confirmed booking adds a row here." }}
        onRow={(p) => ({ onClick: () => setOpenId(p.id), style: { cursor: "pointer" } })}
        pagination={data && data.total > data.pageSize ? { current: data.page, pageSize: data.pageSize, total: data.total, onChange: (page) => setFilters((f) => ({ ...f, page })) } : false}
      />
      <PaymentDrawer id={openId} onClose={() => setOpenId(null)} onChanged={load} />
    </>
  );
}

export function PaymentDrawer({ id, onClose, onChanged }) {
  const { message } = App.useApp();
  const [state, setState] = useState({ id: null, p: null, error: null });
  const [refunding, setRefunding] = useState(false);
  const [mode, setMode] = useState("full");
  const [amount, setAmount] = useState(null);
  const [reason, setReason] = useState(REASONS[0]);
  const [emailReceipt, setEmailReceipt] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return undefined;
    let cancelled = false;
    getPayment(id)
      .then((p) => !cancelled && setState({ id, p, error: null }))
      .catch((e) => !cancelled && setState({ id, p: null, error: e.message }));
    return () => {
      cancelled = true;
    };
  }, [id]);
  const p = state.id === id ? state.p : null;
  const value = mode === "full" ? p?.refundable / 100 : amount;

  const submit = async () => {
    setBusy(true);
    try {
      const res = await refundPayment(p.id, { amount: Math.round(value * 100), reason, emailReceipt });
      message.success(`Refund ${res.refund.number} issued`);
      setState({ id, p: res.payment, error: null });
      setRefunding(false);
      onChanged?.();
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Drawer
        open={Boolean(id)}
        onClose={onClose}
        eyebrow="Payment"
        title={p ? `${p.number} · ${p.patient?.name ?? ""}` : "Loading…"}
        width={500}
        footer={
          p && (
            <div className={styles.footer}>
              <Button size="sm" variant="destructive" disabled={!p.refundable} title={p.refundable ? undefined : "Nothing was charged, so there's nothing to refund"} onClick={() => { setMode("full"); setAmount(null); setRefunding(true); }}>
                Refund…
              </Button>
            </div>
          )
        }
      >
        {state.id === id && state.error ? (
          <ErrorState title="Couldn't open this payment" description={state.error} />
        ) : !p ? (
          <SkeletonLines lines={8} />
        ) : (
          <div className={styles.detail}>
            <PaymentBadge status={p.status} />
            <dl className={styles.money}>
              <div>
                <dt>{p.appointment?.service ?? "Consultation"}</dt>
                <dd className="tabular">{euro(p.listPrice)}</dd>
              </div>
              {p.discount > 0 && (
                <div>
                  <dt>{p.method === "no_charge" ? "No-charge booking" : `Coupon ${p.couponCode ?? ""}`}</dt>
                  <dd className="tabular">−{euro(p.discount)}</dd>
                </div>
              )}
              <div className={styles.moneyTotal}>
                <dt>Total</dt>
                <dd className="tabular">{euro(p.amount)}</dd>
              </div>
              <div>
                <dt>Refunded</dt>
                <dd className="tabular">{euro(p.refunded)}</dd>
              </div>
              <div>
                <dt>Method</dt>
                <dd>{METHOD[p.method]}</dd>
              </div>
            </dl>
            {p.appointment && (
              <p className={styles.muted}>
                {p.appointment.number} · {p.appointment.doctor} · {when(p.appointment.startsAt)}
              </p>
            )}
            <h3 className={styles.sectionTitle}>Events</h3>
            <Timeline items={p.events.map((e) => ({ title: e.type === "refund" ? "Refund" : e.type === "created" ? "Created" : e.type, detail: e.message, time: when(e.at) }))} />
            {p.refunds.length > 0 && (
              <>
                <h3 className={styles.sectionTitle}>Refunds</h3>
                <ul className={styles.plainList}>
                  {p.refunds.map((r) => (
                    <li key={r.id}>
                      {r.number} · {euro(r.amount)} · {r.kind} · {r.status === "not_charged" ? "nothing charged" : r.status} · {r.reason}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </Drawer>

      <Modal open={refunding} onCancel={() => setRefunding(false)} title={p ? `Refund ${p.number} · ${p.patient?.name}` : "Refund"} okText={`Refund ${value ? euro(Math.round(value * 100)) : ""}`} okButtonProps={{ danger: true, disabled: !value || value <= 0, loading: busy }} onOk={submit} centered destroyOnHidden>
        {p && (
          <div className={styles.form}>
            <dl className={styles.money}>
              <div>
                <dt>{p.appointment?.service}</dt>
                <dd className="tabular">{euro(p.amount)}</dd>
              </div>
              <div>
                <dt>Already refunded</dt>
                <dd className="tabular">{euro(p.refunded)}</dd>
              </div>
              <div className={styles.moneyTotal}>
                <dt>Refundable</dt>
                <dd className="tabular">{euro(p.refundable)}</dd>
              </div>
            </dl>
            <Segmented value={mode} onChange={setMode} options={[{ value: "full", label: "Full refund" }, { value: "partial", label: "Partial" }]} />
            {mode === "partial" && (
              <div>
                <label className={styles.label} htmlFor="rf-amount">Amount</label>
                <InputNumber id="rf-amount" prefix="€" min={0.01} max={p.refundable / 100} step={1} precision={2} value={amount} onChange={setAmount} style={{ width: "100%" }} />
              </div>
            )}
            <SelectField id="rf-reason" label="Reason" value={reason} onChange={setReason} options={REASONS.map((r) => ({ value: r, label: r }))} />
            <Checkbox checked={emailReceipt} onChange={(e) => setEmailReceipt(e.target.checked)}>
              Email receipt to patient
            </Checkbox>
          </div>
        )}
      </Modal>
    </>
  );
}
