"use client";

import { App } from "antd";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import styles from "./feedback.module.css";

const ICONS = { success: CircleCheck, error: CircleAlert, info: Info };

/** Static navy toast with Undo (Admin p.1) — for showcases; at runtime use useToast().withUndo(). */
export function UndoToast({ title, onUndo }) {
  return (
    <div className={styles.undoToast} role="status">
      <span className={`${styles.toastIcon} ${styles.toast_success}`}>
        <CircleCheck size={18} strokeWidth={2} />
      </span>
      <span className={styles.undoText}>{title}</span>
      <button type="button" className={styles.undoButton} onClick={onUndo}>
        Undo
      </button>
    </div>
  );
}

/**
 * Static toast card (e.g. "Prescription sent — Farmacia Centrale, Milan").
 * For pop-up toasts use the useToast() hook below.
 */
export default function Toast({ type = "success", title, description, onClose }) {
  const IconCmp = ICONS[type] ?? Info;
  return (
    <div className={styles.toast} role={type === "error" ? "alert" : "status"}>
      <span className={`${styles.toastIcon} ${styles[`toast_${type}`]}`}>
        <IconCmp size={18} strokeWidth={2} />
      </span>
      <div className={styles.toastText}>
        <p className={styles.toastTitle}>{title}</p>
        {description && <p className={styles.toastDescription}>{description}</p>}
      </div>
      {onClose && (
        <button type="button" className={styles.toastClose} onClick={onClose} aria-label="Close">
          <X size={16} strokeWidth={2} />
        </button>
      )}
    </div>
  );
}

/**
 * Pop-up toasts styled like the design.
 *   const toast = useToast();
 *   toast.success("Prescription sent", "Farmacia Centrale, Milan");
 */
export function useToast() {
  const { notification } = App.useApp();

  const open = (type) => (title, description) => {
    const IconCmp = ICONS[type];
    notification.open({
      title,
      description,
      placement: "topRight",
      icon: (
        <span className={`${styles.toastIcon} ${styles[`toast_${type}`]}`}>
          <IconCmp size={18} strokeWidth={2} />
        </span>
      ),
      className: styles.toastPopup,
    });
  };

  /** Toast with an Undo link (Admin p.1 "Refund of €45.00 issued for APT-20481 · Undo"). */
  const withUndo = (title, onUndo, { duration = 6 } = {}) => {
    const key = `undo-${Date.now()}`;
    notification.open({
      key,
      title,
      duration,
      placement: "bottom",
      className: styles.undoPopup,
      icon: (
        <span className={`${styles.toastIcon} ${styles.toast_success}`}>
          <CircleCheck size={18} strokeWidth={2} />
        </span>
      ),
      actions: (
        <button
          type="button"
          className={styles.undoButton}
          onClick={() => {
            notification.destroy(key);
            onUndo?.();
          }}
        >
          Undo
        </button>
      ),
    });
  };

  return { success: open("success"), error: open("error"), info: open("info"), withUndo };
}
