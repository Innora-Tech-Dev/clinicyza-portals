"use client";

import { useId, useRef, useState } from "react";
import Icon from "@/ui-components/icons/Icon";
import styles from "./upload.module.css";

const MB = 1024 * 1024;

/**
 * File upload (Admin p.1): dashed drop zone + file rows with progress.
 * Checks type and size before handing files to onFiles; rejected files show an inline error.
 *
 * @param {string}   accept     e.g. ".pdf,.jpg,.jpeg,.png"
 * @param {number}   maxSizeMb  default 10 (spec: attachments 10 MB)
 * @param {Function} onFiles    (File[]) => void — upload them and report progress via `files`
 * @param {{name, progress?, error?, done?}[]} files  rows to show
 */
export default function FileDropzone({
  accept = ".pdf,.jpg,.jpeg,.png",
  maxSizeMb = 10,
  multiple = true,
  onFiles,
  files = [],
  onRemove,
  hint,
}) {
  const id = useId();
  const input = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [rejected, setRejected] = useState([]);

  const allowed = accept.split(",").map((a) => a.trim().toLowerCase());
  const check = (list) => {
    const ok = [];
    const bad = [];
    for (const file of list) {
      const ext = `.${file.name.split(".").pop().toLowerCase()}`;
      if (!allowed.includes(ext)) bad.push({ name: file.name, error: "File type not allowed" });
      else if (file.size > maxSizeMb * MB) bad.push({ name: file.name, error: `Larger than ${maxSizeMb} MB` });
      else ok.push(file);
    }
    setRejected(bad);
    if (ok.length) onFiles?.(multiple ? ok : ok.slice(0, 1));
  };

  const label = allowed.map((a) => a.replace(".", "").toUpperCase()).filter((a) => a !== "JPEG").join(", ");

  return (
    <div className={styles.wrap}>
      <div
        className={`${styles.zone} ${dragging ? styles.zoneActive : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          check([...e.dataTransfer.files]);
        }}
      >
        <Icon name="upload" size={22} className={styles.zoneIcon} />
        <p className={styles.zoneText}>
          Drop files or{" "}
          <button type="button" className={styles.browse} onClick={() => input.current?.click()} aria-describedby={`${id}-hint`}>
            browse
          </button>
        </p>
        <p id={`${id}-hint`} className={styles.zoneHint}>
          {hint ?? `${label} · max ${maxSizeMb} MB`}
        </p>
        <input
          ref={input}
          type="file"
          accept={accept}
          multiple={multiple}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            check([...e.target.files]);
            e.target.value = "";
          }}
        />
      </div>

      {[...files, ...rejected].map((f) => (
        <FileRow key={f.name} file={f} onRemove={onRemove} />
      ))}
    </div>
  );
}

/** One uploaded / uploading file ("medical_licence_bellini.pdf · 68%"). */
export function FileRow({ file, onRemove }) {
  const ext = file.name.split(".").pop().toUpperCase();
  const pct = Math.round(file.progress ?? (file.done ? 100 : 0));
  return (
    <div className={`${styles.row} ${file.error ? styles.rowError : ""}`}>
      <span className={`${styles.ext} ${ext === "PDF" ? styles.extPdf : ""}`}>{ext}</span>
      <span className={styles.rowBody}>
        <span className={styles.rowName}>{file.name}</span>
        {file.error ? (
          <span className={styles.rowError} role="alert">{file.error}</span>
        ) : (
          !file.done && (
            <span className={styles.progress} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Uploading ${file.name}`}>
              <span style={{ width: `${pct}%` }} />
            </span>
          )
        )}
      </span>
      {!file.error && <span className={`${styles.pct} tabular`}>{file.done ? <Icon name="check" size={16} /> : `${pct}%`}</span>}
      {onRemove && (
        <button type="button" className={styles.remove} onClick={() => onRemove(file)} aria-label={`Remove ${file.name}`}>
          <Icon name="x" size={16} />
        </button>
      )}
    </div>
  );
}
