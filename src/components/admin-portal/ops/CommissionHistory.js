"use client";

import { useEffect, useState } from "react";
import { adminLogs } from "@/services/clinical";
import styles from "./ops.module.css";

/** Commission change history (spec M11 "Commission rules screen with change history") — from the audit log. */
export default function CommissionHistory() {
  const [items, setItems] = useState(null);
  useEffect(() => {
    adminLogs("audit", { action: "commission.*", pageSize: 50 }).then((d) => setItems(d.items)).catch(() => setItems([]));
  }, []);
  return (
    <section className={styles.card} style={{ marginTop: 24 }} aria-labelledby="comm-history">
      <h2 id="comm-history" style={{ margin: "0 0 12px", fontSize: 18 }}>Change history</h2>
      {!items ? (
        <p className={styles.muted}>Loading…</p>
      ) : !items.length ? (
        <p className={styles.muted}>No changes yet.</p>
      ) : (
        <ol className={styles.timeline}>
          {items.map((a) => (
            <li key={a._id}>
              {a.action.replace("commission.", "").replace(/_/g, " ")} · {a.targetLabel}
              <small>{new Date(a.createdAt).toLocaleString("en-GB")} · {a.actorName}</small>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
