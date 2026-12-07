"use client";

import { useEffect, useState } from "react";
import { saveBlob } from "@/lib/api";
import { documentPdf } from "@/services/clinical";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import Drawer from "@/ui-components/feedback/Drawer";
import ErrorState from "@/ui-components/feedback/ErrorState";
import DocStatusBadge from "./DocStatusBadge";
import styles from "./documents.module.css";

/**
 * The signed PDF in a drawer (drafts render with a DRAFT watermark). `doc` = list row
 * { id, number, typeLabel, status, voidReason }. Extra buttons go in `actions`.
 */
export default function PdfViewer({ role, doc, onClose, actions = null, width = 760 }) {
  const [state, setState] = useState({ id: null, url: null, blob: null, error: null });
  const id = doc?.id ?? null;

  useEffect(() => {
    if (!id) return undefined;
    let url = null;
    let cancelled = false;
    documentPdf(role, id)
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setState({ id, url, blob, error: null });
      })
      .catch((e) => !cancelled && setState({ id, url: null, blob: null, error: e.message }));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [role, id]);

  const current = state.id === id ? state : { url: null, error: null };
  return (
    <Drawer
      open={Boolean(doc)}
      onClose={onClose}
      eyebrow={doc?.typeLabel}
      title={doc?.number}
      width={width}
      footer={
        <div className={styles.viewerActions}>
          <Button variant="secondary" iconLeft="download" disabled={!current.url} onClick={() => saveBlob(state.blob, `${doc.number}.pdf`)}>
            Download PDF
          </Button>
          <Button variant="secondary" disabled={!current.url} onClick={() => window.open(current.url, "_blank", "noopener")}>
            Open in new tab
          </Button>
          {actions}
        </div>
      }
    >
      {doc && (
        <div className={styles.viewer}>
          <div className={styles.viewerMeta}>
            <DocStatusBadge status={doc.status} />
            {doc.patient?.name && <span>{doc.patient.name}</span>}
          </div>
          {doc.status === "void" && doc.voidReason && <p className={styles.voidNote}>Voided: {doc.voidReason}</p>}
          {current.error ? (
            <ErrorState title="Couldn't load the PDF" description={current.error} />
          ) : current.url ? (
            <iframe className={styles.frame} src={current.url} title={`${doc.number} PDF`} />
          ) : (
            <SkeletonLines lines={8} />
          )}
        </div>
      )}
    </Drawer>
  );
}
