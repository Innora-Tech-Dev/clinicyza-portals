"use client";

import { Drawer as AntDrawer } from "antd";
import Icon from "@/ui-components/icons/Icon";
import styles from "./feedback.module.css";

/**
 * Side drawer (Admin p.1): 480px, slides over content with a navy-tinted shadow, Esc closes.
 *   <Drawer open eyebrow="Appointment" title="APT-20481" onClose={…} footer={…}>…</Drawer>
 */
export default function Drawer({ open, onClose, eyebrow, title, footer, width = 480, children }) {
  return (
    <AntDrawer
      open={open}
      onClose={onClose}
      size={width}
      closable={false}
      destroyOnHidden
      keyboard
      classNames={{ section: styles.drawer, body: styles.drawerBody, footer: styles.drawerFooter }}
      styles={{ mask: { background: "rgba(15, 30, 74, 0.25)" } }}
      footer={footer}
      title={
        <div className={styles.drawerHead}>
          <div>
            {eyebrow && <p className={styles.drawerEyebrow}>{eyebrow}</p>}
            <h2 className={styles.drawerTitle}>{title}</h2>
          </div>
          <button type="button" className={styles.drawerClose} onClick={onClose} aria-label="Close">
            <Icon name="x" size={20} />
          </button>
        </div>
      }
    >
      {children}
    </AntDrawer>
  );
}

/** Label / value rows inside a drawer ("Patient — Laura Conti"). */
export function DetailList({ items }) {
  return (
    <dl className={styles.detailList}>
      {items.map((it) => (
        <div key={it.label} className={styles.detailRow}>
          <dt>{it.label}</dt>
          <dd>{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}
