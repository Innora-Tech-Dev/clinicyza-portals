"use client";

import { useMemo, useRef, useState } from "react";
import { Modal } from "antd";
import { useRouter } from "next/navigation";
import { flattenNavigation } from "@/constants/navigation";
import Icon from "@/ui-components/icons/Icon";
import { usePortal } from "./PortalContext";
import styles from "./commandPalette.module.css";

/** Quick actions offered by the palette, per portal. */
const ACTIONS = {
  admin: [
    { label: "Book appointment for a patient", hint: "Admin-created booking", href: "/admin/appointments", icon: "plus" },
    { label: "Issue refund…", hint: "Search a payment to refund", href: "/admin/refunds", icon: "euro" },
    { label: "Review doctor applications", hint: "People", href: "/admin/doctors/applications", icon: "stetho" },
  ],
  doctor: [
    { label: "New prescription", hint: "Orders & forms", href: "/doctor/prescriptions", icon: "pill" },
    { label: "New medical certificate", hint: "Orders & forms", href: "/doctor/certificates", icon: "doc" },
  ],
  patient: [{ label: "Book a consultation", hint: "Care hub", href: "/patient/book", icon: "plus" }],
};

const match = (text, query) => text.toLowerCase().includes(query);

/**
 * ⌘K command palette (Admin p.7): records · actions · pages, keyboard first.
 * ↑ ↓ navigate · ↵ open · ⌘↵ new tab · ">" filters to commands only · Esc closes.
 * Record search (patients, doctors, APT IDs, chats) plugs in with the people milestones.
 */
export default function CommandPalette({ open, onClose }) {
  const router = useRouter();
  const { portal, can } = usePortal();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef(null);

  const sections = useMemo(() => {
    const raw = query.trim().toLowerCase();
    const commandsOnly = raw.startsWith(">");
    const q = commandsOnly ? raw.slice(1).trim() : raw;
    const actions = ACTIONS[portal.key].filter((a) => !q || match(a.label, q));
    const pages = commandsOnly
      ? []
      : flattenNavigation(portal.key)
          .filter((p) => can(p.permission))
          .filter((p) => !q || match(`${p.group ?? ""} ${p.parent ?? ""} ${p.label}`, q))
          .slice(0, q ? 8 : 6)
          .map((p) => ({
            label: [p.parent, p.label].filter(Boolean).join(" › "),
            hint: p.group ?? "",
            href: p.href,
            icon: "arrow",
          }));
    return [
      { title: "Actions", items: actions },
      { title: "Pages", items: pages },
    ].filter((s) => s.items.length);
  }, [query, portal.key, can]);

  const flat = sections.flatMap((s) => s.items);
  const active = Math.min(cursor, Math.max(flat.length - 1, 0));

  const close = () => {
    setQuery("");
    setCursor(0);
    onClose();
  };

  const go = (entry, newTab = false) => {
    if (!entry) return;
    if (newTab) window.open(entry.href, "_blank", "noopener");
    else router.push(entry.href);
    close();
  };

  const onKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setCursor((active + 1) % Math.max(flat.length, 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setCursor((active - 1 + flat.length) % Math.max(flat.length, 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(flat[active], event.metaKey || event.ctrlKey);
    }
  };

  let index = -1;
  return (
    <Modal
      open={open}
      onCancel={close}
      footer={null}
      closable={false}
      width={640}
      destroyOnHidden
      afterOpenChange={(isOpen) => isOpen && inputRef.current?.focus()}
      classNames={{ container: styles.container, body: styles.body }}
      styles={{ mask: { background: "rgba(15, 30, 74, 0.35)" } }}
      style={{ top: 120 }}
      aria-label="Command palette"
    >
      <div className={styles.searchRow}>
        <Icon name="search" size={20} />
        <input
          ref={inputRef}
          className={styles.input}
          placeholder="Search pages and actions…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setCursor(0);
          }}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded="true"
          aria-controls="cz-palette-list"
          aria-activedescendant={flat.length ? `cz-palette-${active}` : undefined}
        />
        <kbd className={styles.esc}>esc</kbd>
      </div>

      <div id="cz-palette-list" role="listbox" className={styles.list}>
        {sections.map((section) => (
          <div key={section.title} role="group" aria-label={section.title}>
            <p className={styles.sectionTitle}>{section.title}</p>
            {section.items.map((entry) => {
              index += 1;
              const i = index;
              return (
                <button
                  key={`${section.title}-${entry.href}-${entry.label}`}
                  id={`cz-palette-${i}`}
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  className={`${styles.option} ${i === active ? styles.optionActive : ""}`}
                  onMouseEnter={() => setCursor(i)}
                  onClick={(e) => go(entry, e.metaKey || e.ctrlKey)}
                >
                  <span className={`${styles.optionIcon} ${section.title === "Actions" ? styles.optionIconAction : ""}`}>
                    <Icon name={entry.icon} size={16} strokeWidth={2} />
                  </span>
                  <span className={styles.optionText}>
                    <span className={styles.optionLabel}>{entry.label}</span>
                    {entry.hint && <span className={styles.optionHint}>{entry.hint}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
        {!flat.length && <p className={styles.empty}>No matches for “{query}”.</p>}
      </div>

      <div className={styles.footer}>
        <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
        <span><kbd>↵</kbd> open</span>
        <span><kbd>⌘</kbd><kbd>↵</kbd> open in new tab</span>
        <span className={styles.footerRight}><kbd>&gt;</kbd> commands only</span>
      </div>
    </Modal>
  );
}
