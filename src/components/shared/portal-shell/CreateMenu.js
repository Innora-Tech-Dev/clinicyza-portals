"use client";

import { Dropdown } from "antd";
import { useRouter } from "next/navigation";
import Icon from "@/ui-components/icons/Icon";
import styles from "./portalShell.module.css";

/** "+ Create ▾" (admin) / "New ▾" (doctor) quick-action menu (Doctor p.4). */
export default function CreateMenu({ label = "Create", items }) {
  const router = useRouter();
  const menu = {
    items: items.map((it) => ({
      key: it.label,
      label: (
        <span className={styles.menuRow}>
          <span>{it.label}</span>
          {it.shortcut && <kbd className={styles.menuShortcut}>{it.shortcut}</kbd>}
        </span>
      ),
    })),
    onClick: ({ key }) => {
      const it = items.find((x) => x.label === key);
      if (it?.onSelect) it.onSelect();
      else if (it?.href) router.push(it.href);
    },
  };

  return (
    <Dropdown menu={menu} trigger={["click"]} placement="bottomRight" classNames={{ root: styles.dropdown }}>
      <button type="button" className={styles.createButton}>
        <Icon name="plus" size={18} strokeWidth={2.2} />
        <span className={styles.createLabel}>{label}</span>
        <Icon name="down" size={16} strokeWidth={2.2} className={styles.createCaret} />
      </button>
    </Dropdown>
  );
}
