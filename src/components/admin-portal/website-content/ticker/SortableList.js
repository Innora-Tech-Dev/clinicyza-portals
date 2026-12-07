"use client";

import { useState } from "react";
import Icon from "@/ui-components/icons/Icon";
import ContentStatus from "../contentStatus";
import styles from "../websiteContent.module.css";

/**
 * Drag-to-reorder list (native drag and drop) with keyboard support: focus the handle and use ↑ / ↓.
 * onReorder(ids) is called with the new order.
 */
export default function SortableList({ items, selectedId, onSelect, onReorder, label, subtitle }) {
  const [dragId, setDragId] = useState(null);
  const [overId, setOverId] = useState(null);

  const move = (from, to) => {
    if (to < 0 || to >= items.length || from === to) return;
    const ids = items.map((i) => i.id);
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    onReorder(ids);
  };

  return (
    <ul className={styles.listItems}>
      {items.map((item, index) => (
        <li
          key={item.id}
          draggable
          onDragStart={(e) => {
            setDragId(item.id);
            e.dataTransfer.effectAllowed = "move";
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setOverId(item.id);
          }}
          onDragLeave={() => setOverId((o) => (o === item.id ? null : o))}
          onDrop={(e) => {
            e.preventDefault();
            move(items.findIndex((i) => i.id === dragId), index);
            setDragId(null);
            setOverId(null);
          }}
          onDragEnd={() => {
            setDragId(null);
            setOverId(null);
          }}
          className={`${styles.dragItem} ${selectedId === item.id ? styles.listItemOn : ""} ${dragId === item.id ? styles.dragging : ""} ${overId === item.id && dragId !== item.id ? styles.dragOver : ""}`}
          onClick={() => onSelect(item.id)}
        >
          <button
            type="button"
            className={styles.handle}
            style={{ border: 0, background: "none", padding: 0 }}
            aria-label={`Reorder ${label(item)} (use arrow keys)`}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp") {
                e.preventDefault();
                move(index, index - 1);
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                move(index, index + 1);
              }
            }}
          >
            <Icon name="grip" size={16} />
          </button>
          <span className={styles.dragText}>
            <strong>{label(item)}</strong>
            <span className={styles.muted}>{subtitle(item)}</span>
          </span>
          <ContentStatus status={item.status} />
        </li>
      ))}
    </ul>
  );
}
