"use client";

import { useCallback, useEffect, useState } from "react";
import { App } from "antd";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/shared/page-header/PageHeader";
import DocStatusBadge from "@/components/shared/documents/DocStatusBadge";
import PdfViewer from "@/components/shared/documents/PdfViewer";
import { dayOnly } from "@/lib/appointments";
import { DOC_TYPES } from "@/lib/documents";
import { duplicateDocument, listDocuments, reissueDocument, voidDocument } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { Avatar } from "@/ui-components/data-display/AvatarNameCell";
import KpiCard from "@/ui-components/data-display/KpiCard";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import ErrorState from "@/ui-components/feedback/ErrorState";
import SearchField from "@/ui-components/inputs/SearchField";
import FilterTabs from "@/ui-components/navigation/FilterTabs";
import DataTable from "@/ui-components/table/DataTable";
import NewDocumentModal from "./NewDocumentModal";
import VoidModal from "./VoidModal";
import styles from "./documents.module.css";

const SUMMARY_TITLE = { prescription: "Medications", certificate: "Purpose", sick_note: "Period · adjustments", referral: "Referred to · urgency", lab_order: "Tests", radiology_order: "Modality · region" };

/** Orders & forms list pages (Doctor p.23-28) — one component, six document types. */
export default function DocumentListMain({ type }) {
  const router = useRouter();
  const { message } = App.useApp();
  const spec = DOC_TYPES[type];
  const [filters, setFilters] = useState({ status: "all", search: "", page: 1 });
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [voiding, setVoiding] = useState(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(
    () =>
      listDocuments({ type, status: filters.status === "all" ? undefined : filters.status, search: filters.search || undefined, page: filters.page })
        .then((d) => (setData(d), setError(null)))
        .catch((e) => setError(e.message)),
    [type, filters],
  );
  useEffect(() => {
    const t = setTimeout(load, filters.search ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, filters.search]);

  const act = async (fn, okMsg) => {
    try {
      const doc = await fn();
      message.success(okMsg(doc));
      return doc;
    } catch (e) {
      message.error(e.message);
      return null;
    }
  };
  const duplicate = async (d) => {
    const copy = await act(() => duplicateDocument(d.id), (c) => `Copy ${c.number} created as a draft`);
    if (copy) router.push(`/doctor/documents/${copy.id}`);
  };
  const reissue = async (d) => {
    const copy = await act(() => reissueDocument(d.id), (c) => `Draft ${c.number} ready — sending it voids ${d.number}`);
    if (copy) router.push(`/doctor/documents/${copy.id}`);
  };
  const open = (d) => (d.status === "draft" ? router.push(`/doctor/documents/${d.id}`) : setViewing(d));

  const columns = [
    {
      title: "Patient",
      key: "patient",
      render: (_, d) => (
        <span className={styles.who}>
          <Avatar name={d.patient?.name ?? "?"} size="sm" />
          <span>
            <strong>{d.patient?.name}</strong>
            <small>{d.number}</small>
          </span>
        </span>
      ),
    },
    { title: "Date", key: "date", render: (_, d) => <span className="tabular">{dayOnly(d.sentAt ?? d.createdAt)}</span> },
    { title: SUMMARY_TITLE[type], key: "summary", render: (_, d) => <span className={styles.summary}>{d.summary}{d.overrides?.length ? <small className={styles.overrideTag}>Safety override</small> : null}</span> },
    { title: "Type", key: "kind", render: (_, d) => d.kind },
    { title: "Status", key: "status", render: (_, d) => <DocStatusBadge status={d.status} /> },
    {
      title: "Actions",
      key: "actions",
      hideable: false,
      render: (_, d) => (
        <span className={styles.rowActions}>
          <Button size="xs" variant="secondary" onClick={() => open(d)}>
            {d.status === "draft" ? "Edit" : "View"}
          </Button>
          <Button size="xs" variant="ghost" onClick={() => duplicate(d)}>
            Duplicate
          </Button>
          <Button size="xs" variant="ghost" disabled={d.status !== "sent" && d.status !== "viewed"} onClick={() => reissue(d)}>
            Reissue
          </Button>
          <Button size="xs" variant="ghost" disabled={d.status === "void"} onClick={() => setVoiding(d)}>
            Void
          </Button>
        </span>
      ),
    },
  ];

  const c = data?.counts;
  const tabs = [
    { value: "all", label: `All${c ? ` ${c.all}` : ""}` },
    { value: "draft", label: `Draft${c ? ` ${c.draft}` : ""}` },
    { value: "sent", label: `Sent${c ? ` ${c.sent}` : ""}` },
    { value: "viewed", label: `Viewed by patient${c ? ` ${c.viewed}` : ""}` },
    { value: "void", label: `Void${c ? ` ${c.void}` : ""}` },
  ];
  return (
    <>
      <PageHeader title={spec.plural} description={spec.blurb} actions={<Button iconLeft="plus" onClick={() => setCreating(true)}>{spec.newLabel}</Button>} />
      <div className={styles.kpis}>
        {(data?.stats ?? [0, 1, 2, 3].map((k) => ({ key: k, label: "…", value: "–" }))).map((s) => (
          <KpiCard key={s.key} label={s.label} value={s.value} loading={!data} />
        ))}
      </div>
      <div className={styles.toolbar}>
        <FilterTabs options={tabs} value={filters.status} onChange={(v) => setFilters((f) => ({ ...f, status: v, page: 1 }))} />
        <SearchField id={`${type}-search`} aria-label={`Search ${spec.plural.toLowerCase()}`} placeholder="Search patient or number" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))} />
      </div>
      {error ? (
        <ErrorState title={`Couldn't load ${spec.plural.toLowerCase()}`} description={error} onRetry={load} />
      ) : !data ? (
        <SkeletonLines lines={6} />
      ) : (
        <DataTable
          columns={columns}
          data={data.items}
          empty={{ icon: spec.icon, title: `No ${spec.plural.toLowerCase()} yet`, description: "Create one here or from a consultation's workspace." }}
          pagination={data.total > data.pageSize ? { current: data.page, pageSize: data.pageSize, total: data.total, onChange: (page) => setFilters((f) => ({ ...f, page })) } : false}
        />
      )}
      <p className={styles.footnote}>Void asks for a reason and notifies the patient{type === "prescription" ? " and pharmacy" : ""}.</p>
      <PdfViewer
        role="doctor"
        doc={viewing}
        onClose={() => setViewing(null)}
        actions={
          viewing && (
            <Button variant="secondary" href={`/doctor/documents/${viewing.id}`}>
              Details & actions
            </Button>
          )
        }
      />
      <VoidModal
        doc={voiding}
        onClose={() => setVoiding(null)}
        onConfirm={async (reason) => {
          await voidDocument(voiding.id, reason);
          message.success(`${voiding.number} voided`);
          setVoiding(null);
          load();
        }}
      />
      <NewDocumentModal type={type} open={creating} onClose={() => setCreating(false)} />
    </>
  );
}
