"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Modal } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import { saveBlob } from "@/lib/api";
import { dayOnly, euro } from "@/lib/appointments";
import { doctorOptions } from "@/services/admin";
import { adminCreatePayout, adminLedger, adminPayPayout, myEarnings, payoutStatement } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import KpiCard from "@/ui-components/data-display/KpiCard";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import SelectField from "@/ui-components/inputs/SelectField";
import TextField from "@/ui-components/inputs/TextField";
import Tabs from "@/ui-components/navigation/Tabs";
import DataTable from "@/ui-components/table/DataTable";
import styles from "./ops.module.css";

const TONE = { PENDING: "warning", AVAILABLE: "info", PAID: "success", REVERSED: "danger" };
const thisMonth = () => new Date().toISOString().slice(0, 7);

/**
 * Doctor earnings & payouts (spec M11, no design): admin ledger + monthly payouts, or the doctor's own Earnings
 * page (Doctor p.33) with `role="doctor"`.
 */
export default function EarningsMain({ role = "admin" }) {
  const { message } = App.useApp();
  const admin = role === "admin";
  const [f, setF] = useState({ doctor: "", status: "", period: "" });
  const [data, setData] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [tab, setTab] = useState("ledger");
  const [create, setCreate] = useState(null);
  const [paying, setPaying] = useState(null);
  const [ref, setRef] = useState("");
  const load = useCallback(() => (admin ? adminLedger(f) : myEarnings()).then(setData).catch(() => setData({ items: [], totals: {}, payouts: [] })), [admin, f]);
  useEffect(() => {
    const t = setTimeout(load, 0);
    if (admin) doctorOptions().then(setDoctors).catch(() => {});
    return () => clearTimeout(t);
  }, [load, admin]);
  const run = async (fn, ok) => {
    try {
      await fn();
      message.success(ok);
      load();
      return true;
    } catch (e) {
      message.error(e.details?.[0]?.message ?? e.message);
      return false;
    }
  };
  const t = data?.totals ?? {};
  return (
    <>
      <PageHeader
        title={admin ? "Doctor earnings & payouts" : "Earnings"}
        description={admin ? "Every completed consultation earns the doctor the list price minus Clinicyza's commission. Earnings become available after the 48-hour dispute window." : "What you earn per completed consultation, and your monthly payouts."}
        actions={admin && <Button iconLeft="plus" onClick={() => setCreate({ doctor: f.doctor, period: thisMonth() })}>Create monthly payout</Button>}
      />
      <div className={styles.kpis}>
        <KpiCard label="Pending (dispute window)" value={euro(t.pending)} loading={!data} />
        <KpiCard label="Available to pay" value={euro(t.available)} loading={!data} />
        <KpiCard label="Paid" value={euro(t.paid)} loading={!data} />
        <KpiCard label="Commission (gross)" value={`${euro(t.commission)} of ${euro(t.gross)}`} loading={!data} />
      </div>
      <Tabs items={[{ key: "ledger", label: "Ledger" }, { key: "payouts", label: `Payouts${data ? ` ${data.payouts.length}` : ""}` }]} value={tab} onChange={setTab} />
      {admin && tab === "ledger" && (
        <div className={styles.toolbar} style={{ marginTop: 16 }}>
          <SelectField id="er-doctor" aria-label="Doctor" value={f.doctor} onChange={(v) => setF((x) => ({ ...x, doctor: v }))} options={[{ value: "", label: "All doctors" }, ...doctors.map((d) => ({ value: d.id, label: d.name }))]} style={{ width: 220 }} />
          <SelectField id="er-status" aria-label="Status" value={f.status} onChange={(v) => setF((x) => ({ ...x, status: v }))} options={[["", "Any status"], ["PENDING", "Pending"], ["AVAILABLE", "Available"], ["PAID", "Paid"], ["REVERSED", "Reversed"]].map(([value, label]) => ({ value, label }))} style={{ width: 160 }} />
          <input type="month" aria-label="Month" value={f.period} onChange={(e) => setF((x) => ({ ...x, period: e.target.value }))} style={{ height: 40, padding: "0 10px", borderRadius: 10, border: "1px solid var(--color-hairline)" }} />
        </div>
      )}
      <div style={{ marginTop: 16 }}>
        {!data ? (
          <SkeletonLines lines={6} />
        ) : tab === "ledger" ? (
          <DataTable
            columns={[
              { title: "Date", key: "d", render: (_, e) => dayOnly(e.date) },
              ...(admin ? [{ title: "Doctor", key: "doc", render: (_, e) => e.doctor }] : []),
              { title: "Appointment", key: "a", render: (_, e) => <span>{e.appointment}<br /><small className={styles.muted}>{e.service}</small></span> },
              { title: "Gross", key: "g", render: (_, e) => euro(e.gross) },
              { title: "%", key: "p", render: (_, e) => `${e.percent}%` },
              { title: "Commission", key: "c", render: (_, e) => euro(e.commission) },
              { title: "Net", key: "n", render: (_, e) => <strong>{euro(e.net)}</strong> },
              { title: "Status", key: "s", render: (_, e) => <StatusBadge tone={TONE[e.status]} icon={null} size="sm">{e.status.toLowerCase()}</StatusBadge> },
            ]}
            data={data.items}
            empty={{ icon: "euro", title: "No earnings yet", description: "Earnings appear when consultations are completed." }}
          />
        ) : (
          <DataTable
            columns={[
              { title: "Payout", key: "n", render: (_, p) => <strong>{p.number}</strong> },
              ...(admin ? [{ title: "Doctor", key: "d", render: (_, p) => p.doctor }] : []),
              { title: "Month", key: "m", render: (_, p) => p.period },
              { title: "Consultations", key: "c", render: (_, p) => p.count },
              { title: "Net", key: "net", render: (_, p) => <strong>{euro(p.net)}</strong> },
              { title: "Status", key: "s", render: (_, p) => <StatusBadge tone={p.status === "paid" ? "success" : "warning"} icon={null} size="sm">{p.status === "paid" ? `Paid ${dayOnly(p.paidAt)}` : "Pending transfer"}</StatusBadge> },
              { title: "Bank reference", key: "r", render: (_, p) => p.bankReference || "—" },
              {
                title: <span className="sr-only">Actions</span>,
                key: "x",
                hideable: false,
                render: (_, p) => (
                  <span className={styles.actions}>
                    <Button size="xs" variant="secondary" iconLeft="download" onClick={async () => saveBlob(await payoutStatement(role, p.id), `${p.number}.pdf`)}>Statement</Button>
                    {admin && p.status === "pending" && <Button size="xs" onClick={() => (setPaying(p), setRef(""))}>Mark paid</Button>}
                  </span>
                ),
              },
            ]}
            data={data.payouts}
            empty={{ icon: "wallet", title: "No payouts yet" }}
          />
        )}
      </div>
      {admin && (
        <>
          <Modal open={Boolean(create)} onCancel={() => setCreate(null)} title="Create monthly payout" footer={null} centered width={440}>
            {create && (
              <div className={styles.stack} style={{ marginTop: 12 }}>
                <SelectField id="po-doctor" label="Doctor" value={create.doctor || undefined} onChange={(v) => setCreate((c) => ({ ...c, doctor: v }))} options={doctors.map((d) => ({ value: d.id, label: d.name }))} />
                <label>
                  <span className={styles.muted}>Month (includes every available earning up to its end)</span>
                  <br />
                  <input type="month" value={create.period} onChange={(e) => setCreate((c) => ({ ...c, period: e.target.value }))} style={{ height: 40, padding: "0 10px", borderRadius: 10, border: "1px solid var(--color-hairline)" }} />
                </label>
                <Button disabled={!create.doctor} onClick={async () => (await run(() => adminCreatePayout(create), "Payout created")) && (setCreate(null), setTab("payouts"))}>Create payout</Button>
              </div>
            )}
          </Modal>
          <Modal open={Boolean(paying)} onCancel={() => setPaying(null)} title={`Mark ${paying?.number ?? ""} paid`} footer={null} centered width={440}>
            <p className={styles.muted}>{paying && `${euro(paying.net)} to ${paying.doctor}. Enter the reference of the bank transfer you made.`}</p>
            <TextField id="po-ref" label="Bank transfer reference" value={ref} onChange={(e) => setRef(e.target.value)} />
            <div className={styles.actions} style={{ justifyContent: "flex-end", marginTop: 16 }}>
              <Button disabled={ref.trim().length < 3} onClick={async () => (await run(() => adminPayPayout(paying.id, ref.trim()), "Payout marked paid")) && setPaying(null)}>Mark paid</Button>
            </div>
          </Modal>
        </>
      )}
    </>
  );
}
