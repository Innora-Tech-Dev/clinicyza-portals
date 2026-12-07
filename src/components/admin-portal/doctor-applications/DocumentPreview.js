"use client";

import { useEffect, useState } from "react";
import { saveBlob } from "@/lib/api";
import { getApplicationDocument } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import styles from "./applications.module.css";

/**
 * Shows an uploaded application document in the browser (PDF or image). The file is fetched with the
 * admin's session — it's never public — and every view is recorded in the audit log by the API.
 */
export default function DocumentPreview({ applicationId, doc }) {
  const [state, setState] = useState({ status: "loading" });

  useEffect(() => {
    let url;
    let active = true;
    getApplicationDocument(applicationId, doc.id)
      .then((blob) => {
        if (!active) return;
        url = URL.createObjectURL(blob);
        setState({ status: "ready", url, blob });
      })
      .catch((e) => active && setState({ status: "error", message: e.message }));
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [applicationId, doc.id]);

  if (state.status === "loading") return <div className={styles.previewBox}><SkeletonLines lines={6} /></div>;
  if (state.status === "error") return <p className={styles.previewNote}>Couldn&apos;t open this document: {state.message}</p>;

  return (
    <div className={styles.previewBox}>
      {doc.contentType === "application/pdf" ? (
        <iframe src={state.url} title={doc.name} className={styles.previewFrame} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- local blob URL, not optimisable
        <img src={state.url} alt={doc.name} className={styles.previewImage} />
      )}
      <div className={styles.previewActions}>
        <Button size="xs" variant="secondary" iconLeft="download" onClick={() => saveBlob(state.blob, doc.name)}>
          Download
        </Button>
        <Button size="xs" variant="secondary" onClick={() => window.open(state.url, "_blank", "noopener")}>
          Open in new tab
        </Button>
      </div>
    </div>
  );
}
