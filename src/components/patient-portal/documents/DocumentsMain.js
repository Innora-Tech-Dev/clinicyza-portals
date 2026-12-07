"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/shared/page-header/PageHeader";
import DocStatusBadge from "@/components/shared/documents/DocStatusBadge";
import PdfViewer from "@/components/shared/documents/PdfViewer";
import { dayOnly } from "@/lib/appointments";
import { DOC_TYPES } from "@/lib/documents";
import { saveBlob } from "@/lib/api";
import { documentPdf, myDocuments } from "@/services/clinical";
import SearchField from "@/ui-components/inputs/SearchField";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import EmptyState from "@/ui-components/feedback/EmptyState";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Icon from "@/ui-components/icons/Icon";
import FilterTabs from "@/ui-components/navigation/FilterTabs";
import styles from "./documents.module.css";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "prescription", label: "Prescriptions" },
  { value: "certificate", label: "Certificates" },
  { value: "sick_note", label: "Sick notes" },
  { value: "referral", label: "Referrals" },
  { value: "lab_order", label: "Lab & imaging" },
  { value: "summary", label: "Summaries" },
];

/**
 * My documents (Patient p.29) — first version (M8): every document your doctors sent you, as signed PDFs.
 * Opening one tells your doctor you've seen it. Search, type filters and the employer-safe sick note download (M9).
 */
export default function DocumentsMain() {
  const [filter, setFilter] = useState("all");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [search, setSearch] = useState("");

  const load = useCallback(() => myDocuments().then((d) => (setData(d), setError(null))).catch((e) => setError(e.message)), []);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  const q = search.trim().toLowerCase();
  const items = (data?.items ?? [])
    .filter((d) => filter === "all" || d.type === filter || (filter === "lab_order" && d.type === "radiology_order"))
    .filter((d) => !q || [d.number, d.typeLabel, d.doctor?.name].some((x) => x?.toLowerCase().includes(q)));
  const shareWithEmployer = async (d) => saveBlob(await documentPdf("patient", d.id), `${d.number}-sick-note.pdf`);
  return (
    <>
      <PageHeader title="My documents" description="Prescriptions, certificates, letters and summaries from your doctors. Every document can be checked with its QR code." />
      <div className={styles.toolbar}>
        <FilterTabs options={FILTERS} value={filter} onChange={setFilter} />
        <SearchField id="docs-search" aria-label="Search documents" placeholder="Search number, type or doctor" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {error ? (
        <ErrorState title="Couldn't load your documents" description={error} onRetry={load} />
      ) : !data ? (
        <SkeletonLines lines={5} />
      ) : !items.length ? (
        <EmptyState icon="doc" title="No documents yet" description="When a doctor sends you a prescription, certificate or summary, it appears here and we email you." />
      ) : (
        <ul className={styles.list}>
          {items.map((d) => (
            <li key={d.id} className={`${styles.card} ${d.status === "void" ? styles.void : ""}`}>
              <span className={styles.icon}>
                <Icon name={DOC_TYPES[d.type]?.icon ?? "doc"} size={22} />
              </span>
              <span className={styles.text}>
                <strong>{d.typeLabel}</strong>
                <small>
                  {d.doctor?.name} · {dayOnly(d.sentAt)} · {d.number}
                </small>
                {d.status === "void" && <small className={styles.voidText}>No longer valid{d.voidReason ? ` — ${d.voidReason}` : ""}</small>}
              </span>
              {d.status === "void" ? <DocStatusBadge status="void" /> : !d.viewedAt && <span className={styles.newTag}>New</span>}
              {d.type === "sick_note" && d.status !== "void" && (
                <Button size="sm" variant="ghost" onClick={() => shareWithEmployer(d)} title="Downloads the employer-safe PDF (no diagnosis) to send to your employer">
                  Share with employer
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={() => setViewing(d)}>
                Open
              </Button>
            </li>
          ))}
        </ul>
      )}
      <PdfViewer
        role="patient"
        doc={viewing && { ...viewing, status: viewing.status === "void" ? "void" : "viewed" }}
        onClose={() => {
          setViewing(null);
          load();
        }}
      />
    </>
  );
}
