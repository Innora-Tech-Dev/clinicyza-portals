"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Checkbox, DatePicker, Input, InputNumber, Modal, Select } from "antd";
import dayjs from "dayjs";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { listServices } from "@/services/admin";
import { createCoupon, deleteCoupon, generateCouponCode, listCoupons, updateCoupon } from "@/services/appointments";
import { euro } from "@/lib/appointments";
import Button from "@/ui-components/buttons/Button";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import ConfirmModal from "@/ui-components/feedback/ConfirmModal";
import Segmented from "@/ui-components/inputs/Segmented";
import Toggle from "@/ui-components/inputs/Toggle";
import DataTable from "@/ui-components/table/DataTable";
import styles from "./revenue.module.css";

const STATUS = {
  active: { tone: "success", icon: "check", label: "Active" },
  scheduled: { tone: "violet", icon: "clock", label: "Scheduled" },
  paused: { tone: "danger", icon: "ban", label: "Paused" },
  expired: { tone: "neutral", icon: "history", label: "Expired" },
  limit_reached: { tone: "warning", icon: "alert", label: "Limit reached" },
};
const EMPTY = { code: "", description: "", type: "percent", value: null, maxRedemptions: null, perPatientLimit: 1, startsAt: null, endsAt: null, services: [], firstBookingOnly: false, paused: false };
const day = (d) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : null);

/** Revenue › Coupons (Admin p.32): % or fixed, window, limits, services, first booking only. */
export default function CouponsMain() {
  return (
    <PermissionGate permission="coupons">
      <Coupons />
    </PermissionGate>
  );
}

function Coupons() {
  const { message } = App.useApp();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [services, setServices] = useState([]);
  const [editing, setEditing] = useState(null); // coupon form | null
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(null);

  const load = useCallback(() => listCoupons().then((d) => (setData(d), setError(null))).catch((e) => setError(e.message)), []);
  useEffect(() => {
    load();
    listServices().then(setServices).catch(() => {});
  }, [load]);

  const open = (c) => {
    setErrors({});
    setEditing(c ? { ...c, value: c.type === "fixed" ? c.value / 100 : c.value, services: c.services.map((s) => s.id) } : { ...EMPTY });
  };
  const set = (patch) => setEditing((e) => ({ ...e, ...patch }));

  const save = async () => {
    setBusy(true);
    setErrors({});
    const body = {
      code: editing.code,
      description: editing.description || undefined,
      type: editing.type,
      value: editing.type === "fixed" ? Math.round((editing.value ?? 0) * 100) : editing.value ?? 0,
      maxRedemptions: editing.maxRedemptions || null,
      perPatientLimit: editing.perPatientLimit || null,
      startsAt: editing.startsAt || null,
      endsAt: editing.endsAt || null,
      services: editing.services,
      firstBookingOnly: editing.firstBookingOnly,
      paused: editing.paused,
    };
    try {
      if (editing.id) await updateCoupon(editing.id, body);
      else await createCoupon(body);
      message.success(editing.id ? "Coupon saved" : `Coupon ${body.code.toUpperCase()} created`);
      setEditing(null);
      load();
    } catch (e) {
      setErrors(Object.fromEntries((e.details ?? []).map((d) => [d.field, d.message])));
      message.error(e.details?.[0]?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    { title: "Code", key: "code", render: (_, c) => <code className={styles.code}>{c.code}</code> },
    { title: "Discount", key: "label", render: (_, c) => <strong>{c.label}</strong> },
    { title: "Used", key: "used", render: (_, c) => <span className="tabular">{c.redemptions}{c.maxRedemptions ? ` / ${c.maxRedemptions}` : ""}</span> },
    { title: "Valid", key: "valid", render: (_, c) => (c.startsAt || c.endsAt ? `${day(c.startsAt) ?? "Now"} – ${day(c.endsAt) ?? "no end"}` : "Always") },
    { title: "Services", key: "services", render: (_, c) => (c.services.length ? c.services.map((s) => s.name).join(", ") : "All services") },
    { title: "Rules", key: "rules", render: (_, c) => [c.perPatientLimit && `${c.perPatientLimit} per patient`, c.firstBookingOnly && "new patients only"].filter(Boolean).join(" · ") || "—" },
    { title: "Status", key: "status", render: (_, c) => <StatusBadge tone={STATUS[c.status]?.tone} icon={STATUS[c.status]?.icon} size="sm">{STATUS[c.status]?.label}</StatusBadge> },
    {
      title: <span className="sr-only">Actions</span>,
      key: "actions",
      hideable: false,
      width: 170,
      render: (_, c) => (
        <span className={styles.rowActions}>
          <Button size="sm" variant="secondary" onClick={() => open(c)}>Edit</Button>
          {!c.redemptions && <Button size="sm" variant="ghost" onClick={() => setRemoving(c)}>Delete</Button>}
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Coupons"
        description={data ? `${data.active} active · ${euro(data.discounted30d)} discounted in the last 30 days (${data.redeemed30d} bookings). Coupons are absorbed by the platform — doctors are paid on the list price.` : "Discount codes for bookings."}
        actions={<Button size="sm" iconLeft="plus" onClick={() => open(null)}>Create coupon</Button>}
      />
      <DataTable columns={columns} data={data?.items ?? []} loading={!data && !error} error={error} onRetry={load} empty={{ icon: "tag", title: "No coupons yet", description: "Create a code patients can enter at booking." }} />

      <Modal open={Boolean(editing)} onCancel={() => setEditing(null)} title={editing?.id ? `Edit ${editing.code}` : "Create coupon"} okText={editing?.id ? "Save" : "Create coupon"} onOk={save} okButtonProps={{ loading: busy, disabled: !editing?.code || !editing?.value }} width={620} centered destroyOnHidden>
        {editing && (
          <div className={styles.form}>
            <div>
              <label className={styles.label} htmlFor="cp-code">Code</label>
              <div className={styles.inline}>
                <Input id="cp-code" value={editing.code} onChange={(e) => set({ code: e.target.value.toUpperCase().replace(/\s+/g, "") })} maxLength={40} placeholder="WINTER25" status={errors.code ? "error" : undefined} disabled={Boolean(editing.id && editing.redemptions)} className={styles.mono} />
                {!editing.id && (
                  <Button size="sm" variant="secondary" onClick={async () => set({ code: await generateCouponCode() })}>
                    Generate
                  </Button>
                )}
              </div>
              {errors.code && <small className={styles.fieldError}>{errors.code}</small>}
            </div>
            <div>
              <p className={styles.label}>Discount type</p>
              <Segmented value={editing.type} onChange={(type) => set({ type, value: null })} options={[{ value: "percent", label: "Percentage %" }, { value: "fixed", label: "Fixed amount €" }]} />
            </div>
            <div className={styles.triple}>
              <div>
                <label className={styles.label} htmlFor="cp-value">Value</label>
                <InputNumber id="cp-value" value={editing.value} onChange={(value) => set({ value })} min={editing.type === "percent" ? 1 : 0.5} max={editing.type === "percent" ? 100 : 1000} precision={editing.type === "percent" ? 0 : 2} suffix={editing.type === "percent" ? "%" : undefined} prefix={editing.type === "fixed" ? "€" : undefined} style={{ width: "100%" }} status={errors.value ? "error" : undefined} />
              </div>
              <div>
                <label className={styles.label} htmlFor="cp-max">Total uses</label>
                <InputNumber id="cp-max" value={editing.maxRedemptions} onChange={(v) => set({ maxRedemptions: v })} min={1} precision={0} placeholder="No limit" style={{ width: "100%" }} />
              </div>
              <div>
                <label className={styles.label} htmlFor="cp-per">Per patient</label>
                <InputNumber id="cp-per" value={editing.perPatientLimit} onChange={(v) => set({ perPatientLimit: v })} min={1} precision={0} placeholder="No limit" style={{ width: "100%" }} />
              </div>
            </div>
            <div className={styles.pair}>
              <div>
                <label className={styles.label} htmlFor="cp-start">Starts</label>
                <DatePicker id="cp-start" value={editing.startsAt ? dayjs(editing.startsAt) : null} onChange={(d) => set({ startsAt: d ? d.startOf("day").toISOString() : null })} format="D MMM YYYY" placeholder="Now" style={{ width: "100%" }} />
              </div>
              <div>
                <label className={styles.label} htmlFor="cp-end">Expires</label>
                <DatePicker id="cp-end" value={editing.endsAt ? dayjs(editing.endsAt) : null} onChange={(d) => set({ endsAt: d ? d.endOf("day").toISOString() : null })} format="D MMM YYYY" placeholder="No end" style={{ width: "100%" }} status={errors.endsAt ? "error" : undefined} />
                {errors.endsAt && <small className={styles.fieldError}>{errors.endsAt}</small>}
              </div>
            </div>
            <div>
              <label className={styles.label} htmlFor="cp-services">Applicable services</label>
              <Select id="cp-services" mode="multiple" allowClear value={editing.services} onChange={(v) => set({ services: v })} options={services.map((s) => ({ value: s.id, label: s.name }))} placeholder="All services" style={{ width: "100%" }} optionFilterProp="label" />
            </div>
            <div>
              <label className={styles.label} htmlFor="cp-desc">Internal note (optional)</label>
              <Input id="cp-desc" value={editing.description} onChange={(e) => set({ description: e.target.value })} maxLength={200} placeholder="e.g. Winter campaign, newsletter #12" />
            </div>
            <Checkbox checked={editing.firstBookingOnly} onChange={(e) => set({ firstBookingOnly: e.target.checked })}>
              New patients only (first booking)
            </Checkbox>
            {editing.id && <Toggle id="cp-paused" checked={editing.paused} onChange={(paused) => set({ paused })} label="Paused — patients can't use it" />}
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(removing)}
        title={`Delete ${removing?.code}?`}
        confirmText="Delete"
        destructive
        loading={busy}
        onConfirm={async () => {
          setBusy(true);
          try {
            await deleteCoupon(removing.id);
            message.success("Coupon deleted");
            setRemoving(null);
            load();
          } catch (e) {
            message.error(e.message);
          } finally {
            setBusy(false);
          }
        }}
        onCancel={() => setRemoving(null)}
      >
        It hasn&apos;t been used yet, so it can be deleted. Used coupons are kept — pause them instead.
      </ConfirmModal>
    </>
  );
}
