"use client";

import { useEffect, useRef, useState } from "react";
import { searchIcd } from "@/services/clinical";
import Icon from "@/ui-components/icons/Icon";
import styles from "./clinical.module.css";

/**
 * ICD-11 diagnosis search (Doctor p.10 "A · Assessment — diagnosis (ICD-11)"): type, pick with ↑↓ + Enter,
 * chips below with ✕. A diagnosis without a code can be added as free text.
 * value: [{ code, title }] · onChange(next)
 */
export default function IcdPicker({ id = "icd", value = [], onChange, label = "Diagnosis (ICD-11)", max = 6, disabled = false }) {
  const [q, setQ] = useState("");
  const [result, setResult] = useState({ q: "", items: [], source: null });
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return undefined;
    const t = setTimeout(() => {
      searchIcd(term)
        .then((r) => setResult({ q: term, items: r.items, source: r.source }))
        .catch(() => setResult({ q: term, items: [], source: null }));
    }, 200);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const close = (e) => !box.current?.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const term = q.trim();
  const items = term.length >= 2 && result.q === term ? result.items : [];
  const options = [...items.filter((i) => !value.some((v) => v.code === i.code)), ...(term.length >= 3 ? [{ code: "", title: term, free: true }] : [])];
  const add = (d) => {
    if (!d || value.length >= max) return;
    onChange?.([...value, { code: d.code ?? "", title: d.title }]);
    setQ("");
    setActive(0);
    setOpen(false);
  };
  const remove = (i) => onChange?.(value.filter((_, j) => j !== i));
  const onKey = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && options.length) {
      e.preventDefault();
      add(options[Math.min(active, options.length - 1)]);
    } else if (e.key === "Escape") setOpen(false);
  };

  return (
    <div className={styles.icd} ref={box}>
      {label && (
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
      )}
      <div className={styles.icdInput}>
        <Icon name="search" size={18} />
        <input
          id={id}
          role="combobox"
          aria-expanded={open && options.length > 0}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder={value.length ? "Add another diagnosis…" : "Search ICD-11 — e.g. contact dermatitis, EK02"}
          value={q}
          disabled={disabled || value.length >= max}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
        />
      </div>
      {open && options.length > 0 && (
        <ul id={`${id}-list`} role="listbox" className={styles.icdList}>
          {options.map((o, i) => (
            <li
              key={`${o.code}-${o.title}`}
              role="option"
              aria-selected={i === active}
              className={i === active ? styles.icdActive : undefined}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                add(o);
              }}
            >
              <strong>{o.free ? "—" : o.code}</strong>
              <span>{o.free ? `Add “${o.title}” without a code` : o.title}</span>
              {i === active && <small>↵ select</small>}
            </li>
          ))}
          {result.source === "starter" && items.length === 0 && term.length >= 2 && <li className={styles.icdHint}>Not in the starter list — add it without a code, or connect the WHO ICD API for the full classification.</li>}
        </ul>
      )}
      {value.length > 0 && (
        <ul className={styles.chips} aria-label="Selected diagnoses">
          {value.map((d, i) => (
            <li key={`${d.code}-${d.title}`} className={styles.chip}>
              {d.code ? `${d.code} · ${d.title}` : d.title}
              {!disabled && (
                <button type="button" onClick={() => remove(i)} aria-label={`Remove ${d.title}`}>
                  <Icon name="x" size={14} strokeWidth={2.2} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
