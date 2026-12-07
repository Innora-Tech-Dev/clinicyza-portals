"use client";

import { useState } from "react";
import { Modal as AntModal } from "antd";
import Icon from "@/ui-components/icons/Icon";
import Button from "@/ui-components/buttons/Button";
import styles from "./feedback.module.css";

/**
 * Confirm dialog (Admin p.1 "Reschedule appointment? · Cancel · Confirm").
 * destructive + confirmWord → type-to-confirm ("Type SUSPEND to confirm").
 */
export default function ConfirmModal({
  open,
  title,
  children,
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
  loading = false,
  destructive = false,
  confirmWord,
}) {
  const [typed, setTyped] = useState("");
  const blocked = Boolean(confirmWord) && typed.trim() !== confirmWord;
  const close = () => {
    setTyped("");
    onCancel?.();
  };

  return (
    <AntModal
      open={open}
      onCancel={close}
      width={440}
      centered
      destroyOnHidden
      closable={false}
      classNames={{ container: styles.confirm }}
      footer={
        <div className={styles.confirmFooter}>
          <Button size="sm" variant="ghost" onClick={close}>
            {cancelText}
          </Button>
          <Button size="sm" variant={destructive ? "destructive" : "primary"} disabled={blocked} loading={loading} onClick={onConfirm}>
            {confirmText}
          </Button>
        </div>
      }
    >
      <div className={styles.confirmHead}>
        {destructive && (
          <span className={styles.confirmIcon}>
            <Icon name="alert" size={20} />
          </span>
        )}
        <h2 className={styles.confirmTitle}>{title}</h2>
      </div>
      <div className={styles.confirmBody}>{children}</div>
      {confirmWord && (
        <>
          <label className="sr-only" htmlFor="cz-type-confirm">
            Type {confirmWord} to confirm
          </label>
          <input
            id="cz-type-confirm"
            className={styles.confirmInput}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={confirmWord}
            autoComplete="off"
          />
        </>
      )}
    </AntModal>
  );
}
